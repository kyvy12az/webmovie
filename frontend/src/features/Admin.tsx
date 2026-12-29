"use client";
import { useAdminStatistics } from "@/hooks/catalog";
import { live } from "@/services/countries";
import { useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { normalize, seasons, slugify } from "@/services/api-client";
import { useData } from "@/hooks/data";
import { Art, Logo } from "@/components/common";
import { Dialog, Confirm } from "@/components/ui/dialog";
import { Chart } from "./Library";
import type { MovieDetail } from "@/types";
import { toast } from "sonner";
const pages: Record<string, string> = {
  "/admin": "Tổng quan",
  "/admin/movies": "Quản lý phim",
  "/admin/users": "Người dùng",
  "/admin/comments": "Bình luận",
  "/admin/analytics": "Phân tích",
};
function Editor({ movie }: { movie?: MovieDetail }) {
  const [items, save] = useData("movies"),
    [open, set] = useState(false),
    m = movie || items[0],
    [poster, pick] = useState(m?.poster || "/images/12.webp"),
    [cover, select] = useState(m?.cover || "/images/0.webp");
  if (!m) return null;
  return (
    <Dialog
      open={open}
      change={set}
      title={movie ? "Sửa phim" : "Thêm phim"}
      trigger={<button>{movie ? "Sửa" : "Thêm phim"}</button>}
    >
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            title = String(f.get("title")).trim(),
            slug = movie?.slug || slugify(title);
          if (!slug || (!movie && items.some((a) => a.slug === slug)))
            return toast.error("Tên không hợp lệ hoặc đã tồn tại");
          const updated = {
            ...m,
            title,
            slug,
            poster,
            cover,
            original: String(f.get("original")),
            genre: String(f.get("genre")),
            description: String(f.get("summary")),
            source: { ...m.source, url: String(f.get("url")) },
            seasons: seasons(Number(f.get("parts")), Number(f.get("episodes"))),
          };
          save(
            movie
              ? items.map((a) => (a.slug === slug ? updated : a))
              : [updated, ...items],
          );
          set(false);
        }}
      >
        <input
          required
          name="title"
          placeholder="Tên phim"
          defaultValue={movie?.title}
        />
        <input
          name="original"
          placeholder="Tên gốc"
          defaultValue={movie?.original}
        />
        <input
          name="genre"
          placeholder="Thể loại"
          required
          defaultValue={m.genre}
        />
        <textarea
          name="summary"
          placeholder="Mô tả"
          defaultValue={movie?.description}
        />
        <label>
          Số phần{" "}
          <input
            type="number"
            min={1}
            max={20}
            required
            name="parts"
            defaultValue={m.seasons.length}
          />
        </label>
        <label>
          Tập mỗi phần{" "}
          <input
            type="number"
            min={1}
            max={100}
            required
            name="episodes"
            defaultValue={m.seasons[0].episodes.length}
          />
        </label>
        <label>
          Nguồn MP4 / HLS
          <input
            className="w-full"
            required
            name="url"
            defaultValue={m.source.url}
          />
        </label>
        <div className="row">
          {[poster, cover].map((src, i) => (
            <div key={i}>
              <div className="portrait">
                <Art src={src} />
              </div>
              <label>
                {i ? "Ảnh nền" : "Poster"}{" "}
                <select
                  value={src}
                  onChange={(e) => (i ? select : pick)(e.target.value)}
                >
                  {Array.from({ length: 16 }, (_, j) => (
                    <option key={j} value={"/images/" + j + ".webp"}>
                      {j}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ))}
        </div>
        <button className="btn">Lưu</button>
      </form>
    </Dialog>
  );
}
export default function Admin() {
  const stats = useAdminStatistics();
  const p = usePathname(),
    [movies, save] = useData("movies"),
    [users, update] = useData("users"),
    [comments, edit] = useData("comments"),
    [q, set] = useState(""),
    [page, go] = useState(0),
    [period, time] = useState(7),
    [filter, pick] = useState("");
  const rows = p.endsWith("movies")
    ? movies.map((a) => ({
        image: a.poster,
        name: a.title,
        tag: a.genre,
        detail: a.year,
        actions: (
          <>
            {!live && <Editor movie={a} />}
            {live ? (
              <Link href={"/movie/" + a.slug}>Xem phim</Link>
            ) : (
              <Confirm action={() => save(movies.filter((b) => a !== b))} />
            )}
          </>
        ),
      }))
    : p.endsWith("users")
      ? users.map((a) => ({
          image: "/images/" + (users.indexOf(a) % 16) + ".webp",
          name: a.name,
          tag: a.role,
          detail: a.locked ? "Đã khóa" : "Hoạt động",
          actions: (
            <>
              <Dialog title={a.name} trigger={<button>Chi tiết</button>}>
                <p>
                  {a.role} · {a.locked ? "Khóa" : "Hoạt động"}
                </p>
              </Dialog>
              <button
                onClick={() =>
                  update(
                    users.map((b) =>
                      a === b
                        ? {
                            ...a,
                            role:
                              a.role === "Quản trị" ? "Thành viên" : "Quản trị",
                          }
                        : b,
                    ),
                  )
                }
              >
                Đổi vai trò
              </button>
              <button
                onClick={() =>
                  update(
                    users.map((b) =>
                      a === b ? { ...a, locked: !a.locked } : b,
                    ),
                  )
                }
              >
                {a.locked ? "Mở" : "Khóa"}
              </button>
            </>
          ),
        }))
      : comments.map((a) => ({
          image: movies.find((m) => m.slug === a.slug)?.cover,
          name: a.text,
          tag: a.status,
          detail: movies.find((m) => m.slug === a.slug)?.title ?? a.slug,
          actions: (
            <>
              {["Duyệt", "Ẩn", "Spoiler"].map((t) => (
                <button
                  key={t}
                  className={t === "Spoiler" && a.spoiler ? "active" : ""}
                  onClick={() =>
                    edit(
                      comments.map((b) =>
                        a === b
                          ? t === "Spoiler"
                            ? { ...a, spoiler: !a.spoiler }
                            : { ...a, status: t }
                          : b,
                      ),
                    )
                  }
                >
                  {t}
                </button>
              ))}
              <Confirm action={() => edit(comments.filter((b) => a !== b))} />
            </>
          ),
        }));
  const list = rows.filter(
    (a) =>
      normalize(a.name).includes(normalize(q)) && (!filter || a.tag === filter),
  );
  return (
    <section className="admin split">
      <aside>
        <Logo />
        {Object.entries(pages).map(([u, n], i) => (
          <Link href={u} key={u} className={p === u ? "active" : ""}>
            <span>0{i + 1}</span> {n}
          </Link>
        ))}
      </aside>
      <div>
        <strong>QUẢN TRỊ　/　DEMO</strong>
        <h1>{pages[p]}</h1>
        {p === "/admin" || p.endsWith("analytics") ? (
          <>
            <div className="tiles">
              {stats.map((v, i) => (
                <div className="panel" key={i}>
                  {["Phim", "Người dùng", "Lượt xem", "Chờ duyệt"][i]}
                  <h2>{v}</h2>
                </div>
              ))}
            </div>
            <select onChange={(e) => time(+e.target.value)}>
              <option value="7">7 ngày</option>
              <option value="30">30 ngày</option>
            </select>
            <div className="tiles charts">
              {[
                "Lượt xem",
                "Thời gian (giờ)",
                "Hoàn thành (%)",
                "Người dùng hoạt động",
              ]
                .slice(0, p === "/admin" ? 1 : 4)
                .map((title, j) => (
                  <Chart
                    key={title}
                    title={title}
                    data={Array.from({ length: period }, (_, i) => ({
                      name: String(i + 1),
                      value: Math.round(
                        (65 + Math.sin(i + j) * 19 + (i % 5)) *
                          [200, 67, 1, 9][j],
                      ),
                    }))}
                  />
                ))}
              <Chart
                title="Thể loại"
                data={[...new Set(movies.map((m) => m.genre))].map((name) => ({
                  name,
                  value: movies.filter((m) => m.genre === name).length,
                }))}
              />
            </div>
            <h2>{p === "/admin" ? "Phim nổi bật" : "Hiệu suất nội dung"}</h2>
            {[...movies]
              .sort((a, b) => b.views - a.views)
              .slice(0, 5)
              .map((m) => (
                <Link
                  className="top-film"
                  href={"/movie/" + m.slug}
                  key={m.slug}
                >
                  <span className="tile">
                    <Art src={m.cover} />
                  </span>
                  <b>{m.title}</b>
                  <span>{m.genre}</span>
                  <span>{m.views.toLocaleString("vi-VN")} lượt xem</span>
                </Link>
              ))}
          </>
        ) : (
          <>
            <div className="row my-6 admin-tools">
              <input
                placeholder="Tìm kiếm"
                value={q}
                onChange={(e) => {
                  set(e.target.value);
                  go(0);
                }}
              />
              <select
                value={filter}
                onChange={(e) => {
                  pick(e.target.value);
                  go(0);
                }}
              >
                <option value="">Tất cả</option>
                {[...new Set(rows.map((r) => r.tag))].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              {p.endsWith("movies") &&
                (live ? <span>VSMov & Nguồn C · Chỉ đọc</span> : <Editor />)}
            </div>
            <div className="overflow-x-auto">
              <table>
                <thead>
                  <tr>
                    {(p.endsWith("movies")
                      ? ["Tên phim", "Thể loại", "Năm", "Thao tác"]
                      : p.endsWith("users")
                        ? ["Thành viên", "Vai trò", "Trạng thái", "Thao tác"]
                        : ["Bình luận", "Trạng thái", "Phim", "Thao tác"]
                    ).map((s) => (
                      <th key={s}>{s}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {list.slice(page * 8, page * 8 + 8).map((r, i) => (
                    <tr key={r.name + i}>
                      <td>
                        <div className="row">
                          {r.image && (
                            <span
                              className={
                                p.endsWith("movies") ? "admin-poster" : "avatar"
                              }
                            >
                              <Art src={r.image} />
                            </span>
                          )}
                          {r.name}
                        </div>
                      </td>
                      <td>{r.tag}</td>
                      <td>{r.detail}</td>
                      <td>{r.actions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button disabled={!page} onClick={() => go(page - 1)}>
              Trước
            </button>{" "}
            {page + 1}{" "}
            <button
              disabled={list.length <= (page + 1) * 8}
              onClick={() => go(page + 1)}
            >
              Sau
            </button>
          </>
        )}
      </div>
    </section>
  );
}
