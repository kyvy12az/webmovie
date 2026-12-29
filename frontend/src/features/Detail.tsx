"use client";
import { useState } from "react";
import { useParams, notFound } from "next/navigation";
import Link from "next/link";
import { Share2, Play, Users } from "lucide-react";
import { toast } from "sonner";
import { useData, useDominantColor } from "@/hooks/data";
import { Meta, Like, PlaylistButton, Rail } from "@/components/Movies";
import { Dialog } from "@/components/ui/dialog";
import { Art, HeroArt } from "@/components/common";
import type { MovieDetail } from "@/types";
import { useRemoteFilm } from "@/hooks/vsmov";
import Loading from "@/app/loading";
export function Episodes({ m }: { m: MovieDetail }) {
  const [s, set] = useState(0),
    [list, mode] = useState(false),
    [history, save] = useData("history");
  return (
    <>
      <div className="row">
        <select aria-label="Phần" onChange={(e) => set(e.target.selectedIndex)}>
          {m.seasons.map((a) => (
            <option key={a.number}>Phần {a.number}</option>
          ))}
        </select>
        <button onClick={() => mode(!list)}>
          {list ? "Lưới" : "Danh sách"}
        </button>
      </div>
      <div className={list ? "" : "row"}>
        {m.seasons[s]?.episodes.map((e) => {
          const episode = s + 1 + "-" + e.number,
            h = history.find((a) => a.slug === m.slug && a.episode === episode);
          return (
            <div className="panel relative row" key={episode}>
              <Link href={"/watch/" + m.slug + "?ep=" + episode}>
                Tập {e.label || e.number}
              </Link>
              <button
                onClick={() =>
                  save([
                    ...history.filter((a) => a !== h),
                    {
                      slug: m.slug,
                      episode,
                      time: m.servers ? m.duration * 60 : 36,
                      duration: m.servers ? m.duration * 60 : 36,
                      date: Date.now(),
                    },
                  ])
                }
              >
                {h && h.duration > 0 && h.time >= h.duration
                  ? "Đã xem"
                  : "Đánh dấu"}
              </button>
              <progress value={h?.time || 0} max={h?.duration || 36} />
            </div>
          );
        })}
      </div>
    </>
  );
}
export function Reviews({ m }: { m: MovieDetail }) {
  const [comments, save] = useData("comments"),
    [ratings, rate] = useData("ratings"),
    [text, set] = useState("");
  return (
    <>
      <h2>Đánh giá & bình luận</h2>
      <div className="row">
        <select
          aria-label="Đánh giá"
          value={ratings.find((r) => r.slug === m.slug)?.score || 0}
          onChange={(e) =>
            rate([
              ...ratings.filter((r) => r.slug !== m.slug),
              { slug: m.slug, score: +e.target.value },
            ])
          }
        >
          <option disabled value="0">
            Chấm điểm
          </option>
          {Array.from({ length: 10 }, (_, i) => (
            <option key={i} value={i + 1}>
              {i + 1}/10
            </option>
          ))}
        </select>
        <input
          placeholder="Viết bình luận"
          value={text}
          onChange={(e) => set(e.target.value)}
        />
        <button
          disabled={!text.trim()}
          onClick={() => {
            save([
              { slug: m.slug, text, status: "Chờ duyệt", spoiler: false },
              ...comments,
            ]);
            set("");
          }}
        >
          Gửi
        </button>
      </div>
      {comments
        .filter((c) => c.slug === m.slug && c.status !== "Ẩn")
        .map((c, i) =>
          c.spoiler ? (
            <details key={i}>
              <summary>Spoiler</summary>
              {c.text}
            </details>
          ) : (
            <p key={i}>{c.text}</p>
          ),
        )}
    </>
  );
}
export default function Detail() {
  const { slug } = useParams(),
    [items, , loading] = useData("movies"),
    [m, pending] = useRemoteFilm(String(slug), items, loading, true),
    [actors] = useData("actors"),
    [tab, set] = useState(0),
    color = useDominantColor(m?.poster || "");
  if (pending) return <Loading />;
  if (!m) return notFound();
  return (
    <>
      <div className="hero detail" style={{ backgroundColor: color }}>
        <HeroArt src={m.cover} active />
        <div className="copy">
          <strong>
            MORIFLIX　/　{m.original.toUpperCase()}
            {m.servers &&
              (m.slug.startsWith("nguonc-") ? " · NGUỒN C" : " · VSMOV")}
          </strong>
          <h1>{m.title.toUpperCase()}</h1>
          <Meta m={m} />
          <p className="line-clamp-4">{m.description}</p>
          <div className="row">
            {m.servers?.length === 0 ? (
              <span>Chưa có nguồn phát</span>
            ) : (
              <Link className="btn" href={"/watch/" + slug}>
                <Play fill="currentColor" />
                Xem ngay
              </Link>
            )}
            {m.source.url && (
              <Dialog title="Trailer demo" trigger={<button>Trailer</button>}>
                <video controls autoPlay src={m.source.url} />
              </Dialog>
            )}
            <Like m={m} />
            <PlaylistButton m={m} />
            {m.servers?.length !== 0 && (
              <Link
                aria-label="Xem cùng bạn"
                href={"/watch-party/create?movie=" + slug}
              >
                <Users />
              </Link>
            )}
            <button
              aria-label="Chia sẻ"
              onClick={() =>
                navigator.clipboard
                  .writeText(location.href)
                  .then(() => toast.success("Đã sao chép"))
              }
            >
              <Share2 />
            </button>
          </div>
        </div>
      </div>
      <section className="pad">
        <div className="row film-tabs">
          {[
            "Tổng quan",
            "Danh sách tập",
            "Diễn viên",
            "Đánh giá",
            "Phim liên quan",
          ].map((n, i) => (
            <button
              key={n}
              className={tab === i ? "btn" : ""}
              onClick={() => set(i)}
            >
              {n}
            </button>
          ))}
        </div>
        {tab === 0 && m.slug === "chan-troi-do" && (
          <section>
            <h2>Hậu trường và trailer</h2>
            <div className="tiles">
              {[
                "Minh • Phi hành gia",
                "An • Kỹ sư",
                "Trailer demo",
                "Hành trình quay phim",
              ].map((label, i) => {
                const still = (
                  <span className="tile">
                    <Art
                      src={
                        [
                          "/images/16.webp",
                          "/images/17.webp",
                          "/images/5.webp",
                          "/images/waves.webp",
                        ][i]
                      }
                    />
                    <b>{label}</b>
                  </span>
                );
                return i === 2 ? (
                  <Dialog
                    key={label}
                    title="Trailer demo"
                    trigger={<button className="still-play">{still}</button>}
                  >
                    <video controls autoPlay src={m.source.url} />
                  </Dialog>
                ) : (
                  <div key={label}>{still}</div>
                );
              })}
            </div>
          </section>
        )}
        {tab === 0 && (
          <div className="row my-6">
            <div className="portrait">
              <Art src={m.poster} />
            </div>
            <div>
              <h2>{m.title}</h2>
              <p>
                {m.countryNames?.join(", ") || m.country} · {m.language} ·{" "}
                {m.status}
              </p>
              <p>Đạo diễn • {m.director}</p>
              <p>{m.description}</p>
            </div>
          </div>
        )}
        {(tab === 1 || tab === 0) &&
          (m.servers?.length === 0 ? (
            <p>Chưa có tập phim.</p>
          ) : (
            <Episodes m={m} />
          ))}
        {(tab === 2 || !tab) && (
          <div className="row my-6">
            {(m.people || actors)
              .filter((a) => m.cast.includes(a.slug))
              .map((a) => (
                <Link key={a.slug} href={"/actor/" + a.slug}>
                  <span className="avatar">
                    <Art src={a.image} />
                  </span>
                  {a.name}
                </Link>
              ))}
          </div>
        )}
        {tab === 3 && <Reviews m={m} />}
        {(!tab || tab === 4) && (
          <Rail
            title="Phim liên quan"
            items={items.filter(
              (a) => a.genre === m.genre && a.slug !== m.slug,
            )}
          />
        )}
      </section>
    </>
  );
}
