"use client";
import { useState } from "react";
import Link from "next/link";
import {
  usePathname,
  useRouter,
  useSearchParams,
  notFound,
} from "next/navigation";
import { useData } from "@/hooks/data";
import { Grid } from "@/components/Movies";
import { Art } from "@/components/common";
import { links } from "@/components/Header";
import {
  filters,
  field,
  options,
  matches,
  type Filter,
} from "@/services/search.service";
import { live } from "@/services/countries";
import { useDiscovery } from "@/hooks/vsmov";
import Loading from "@/app/loading";
export default function Discover() {
  const [period, setPeriod] = useState(0);
  const path = usePathname(),
    name = path.slice(1),
    params = useSearchParams(),
    router = useRouter(),
    [movies, , loading] = useData("movies"),
    [actors, , pending] = useData("actors"),
    q = params.get("q") || "",
    keys = Object.keys(filters) as Filter[],
    limit = Number(params.get("limit")) || 18;
  const remote = useDiscovery(q.trim(), params.get("country") || "", loading);
  function url(k: string, v: string) {
    const s = new URLSearchParams(params);
    if (k !== "limit") s.delete("limit");
    if (v) s.set(k, v);
    else s.delete(k);
    return path + "?" + s;
  }
  if (loading || pending) return <Loading />;
  const actor = actors.find((a) => name === "actor/" + a.slug);
  if (path.startsWith("/actor/") && !actor) return notFound();
  const sort = params.get("sort") || (name === "trending" ? "views" : "year");
  const list = movies
    .filter(
      (m) =>
        (!actor || m.cast.includes(actor.slug)) &&
        (!["movies", "series", "anime"].includes(name) || m.type === name) &&
        matches(m, q) &&
        keys.every(
          (k) =>
            !params.get(k) ||
            (k === "country" && m.countryNames?.includes(params.get(k)!)) ||
            field(m, k) === params.get(k),
        ),
    )
    .sort((a, b) =>
      sort === "views"
        ? name !== "trending" || !period
          ? b.views - a.views
          : period === 1
            ? b.views * b.rating - a.views * a.rating
            : b.views * (b.year - 2020) - a.views * (a.year - 2020)
        : sort === "rating"
          ? b.rating - a.rating
          : b.year - a.year,
    );
  const category =
    name === "genres" ? "genre" : name === "countries" ? "country" : null;
  return (
    <section className="page discover">
      {actor ? (
        <section className="actor-bio">
          <div className="portrait">
            <Art hero src={actor.image} alt={actor.name} />
          </div>
          <div>
            <strong>DIỄN VIÊN</strong>
            <h1>{actor.name}</h1>
            <p>
              {movies.filter((m) => m.cast.includes(actor.slug)).length} phim
              trên MoriFlix
            </p>
            <p>
              {actor.slug === "minh-anh"
                ? "Minh Anh vào vai một phi hành gia đi tìm em gái trong Chân trời đỏ. Vai diễn đưa khán giả từ Trái Đất đến rìa hệ Mặt Trời."
                : "Góp mặt trong " +
                  movies
                    .filter((m) => m.cast.includes(actor.slug))
                    .slice(0, 3)
                    .map((m) => m.title)
                    .join(", ")}
            </p>
            <a className="btn" href="#filmography">
              Xem phim đã tham gia
            </a>
          </div>
        </section>
      ) : (
        <>
          <strong>
            {name === "trending" ? "BẢNG XẾP HẠNG" : "THƯ VIỆN PHIM"}
          </strong>
          <h1>{links[name] || "Kết quả tìm kiếm"}</h1>
        </>
      )}
      {category && !params.get(category) && (
        <div className="tiles category-grid">
          {options(movies, category).map((g) => (
            <Link className="tile" key={g} href={url(category, g)}>
              <Art
                src={
                  movies.find(
                    (m) =>
                      m[category] === g ||
                      (category === "country" && m.countryNames?.includes(g)),
                  )!.cover
                }
              />
              <b>{g}</b>
            </Link>
          ))}
        </div>
      )}
      {name === "search" && (
        <form action="/search">
          <input name="q" defaultValue={q} placeholder="Tìm tên phim" />
          <button className="btn">Tìm kiếm</button>
        </form>
      )}
      {name === "trending" && (
        <div className="row film-tabs">
          {["Hôm nay", "Tuần này", "Tháng này"].map((s, i) => (
            <button
              key={s}
              className={period === i ? "btn" : ""}
              onClick={() => {
                setPeriod(i);
                router.replace(url("sort", "views"));
              }}
            >
              {s}
            </button>
          ))}
        </div>
      )}
      <div className="row my-6" id="filmography">
        {keys.map((k) => (
          <select
            aria-label={filters[k]}
            key={k}
            value={params.get(k) || ""}
            onChange={(e) => router.replace(url(k, e.target.value))}
          >
            <option value="">{filters[k]}</option>
            {options(movies, k).map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        ))}
        <select
          aria-label="Sắp xếp"
          value={sort}
          onChange={(e) => router.replace(url("sort", e.target.value))}
        >
          <option value="year">Mới nhất</option>
          <option value="rating">Điểm cao</option>
          <option value="views">Lượt xem</option>
        </select>
        <Link href={path}>Đặt lại</Link>
      </div>
      {list.length > 0 &&
        ["movies", "series", "anime", "search"].includes(name) && (
          <Link
            className="tile strip"
            href={
              (list[0].servers?.length === 0 ? "/movie/" : "/watch/") +
              list[0].slug
            }
          >
            <Art wide src={list[0].cover} />
            <b>
              <small>
                {name === "search"
                  ? "KẾT QUẢ PHÙ HỢP NHẤT"
                  : "NỔI BẬT TUẦN NÀY"}
              </small>
              {list[0].title}
              <span className="btn">
                {list[0].servers?.length === 0 ? "Chi tiết" : "▶　Xem ngay"}
              </span>
            </b>
          </Link>
        )}
      <h2>
        {actor
          ? "Phim có " + actor.name
          : list.length
            ? (name === "trending" ? Math.min(10, list.length) : list.length) +
              " phim"
            : "Không tìm thấy phim phù hợp"}
      </h2>
      {name === "trending" && list.length ? (
        <div className="top-list">
          {list.slice(0, 10).map((m, i) => (
            <Link key={m.slug} href={"/movie/" + m.slug}>
              <em>{String(i + 1).padStart(2, "0")}</em>
              <span className="tile">
                <Art src={m.cover} />
              </span>
              <div>
                <b>{m.title}</b>
                <p>
                  {m.genre} • {m.views.toLocaleString("vi-VN")} lượt xem
                </p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <Grid items={list.slice(0, limit)} />
      )}
      {name !== "trending" && list.length > limit && (
        <Link
          scroll={false}
          className="btn my-8"
          href={url("limit", String(limit + 18))}
        >
          Xem thêm
        </Link>
      )}
      {live && name !== "trending" && list.length <= limit && (
        <div className="row my-6">
          {remote.isError && <p>Không tải được dữ liệu VSMov.</p>}
          {remote.isFetching ? (
            <p>Đang tải phim…</p>
          ) : (
            (!remote.data || remote.hasNextPage) && (
              <button onClick={() => void remote.fetchNextPage()}>
                Tải thêm từ VSMov
              </button>
            )
          )}
        </div>
      )}
    </section>
  );
}
