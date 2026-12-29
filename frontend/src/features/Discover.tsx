"use client";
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
import Loading from "@/app/loading";
export default function Discover() {
  const path = usePathname(),
    name = path.slice(1),
    params = useSearchParams(),
    router = useRouter(),
    [movies, , loading] = useData("movies"),
    [actors, , pending] = useData("actors"),
    q = params.get("q") || "",
    keys = Object.keys(filters) as Filter[],
    limit = Number(params.get("limit")) || 18;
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
        keys.every((k) => !params.get(k) || field(m, k) === params.get(k)),
    )
    .sort((a, b) =>
      sort === "views"
        ? b.views - a.views
        : sort === "rating"
          ? b.rating - a.rating
          : b.year - a.year,
    );
  const category =
    name === "genres" ? "genre" : name === "countries" ? "country" : null;
  return (
    <section className="page discover">
      <strong>
        {actor
          ? "DIỄN VIÊN"
          : name === "trending"
            ? "BẢNG XẾP HẠNG"
            : "THƯ VIỆN PHIM"}
      </strong>
      {actor && (
        <div className="portrait">
          <Art src={actor.image} alt={actor.name} />
        </div>
      )}
      <h1>{actor?.name || links[name] || "Kết quả tìm kiếm"}</h1>
      {category && !params.get(category) && (
        <div className="tiles category-grid">
          {options(movies, category).map((g) => (
            <Link className="tile" key={g} href={url(category, g)}>
              <Art src={movies.find((m) => m[category] === g)!.cover} />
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
      <div className="row my-6">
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
      {list.length > 0 && ["movies", "series", "anime"].includes(name) && (
        <Link className="tile strip" href={"/movie/" + list[0].slug}>
          <Art wide src={list[0].cover} />
          <b>
            <small>NỔI BẬT TUẦN NÀY</small>
            {list[0].title}
            <span className="btn">Xem chi tiết →</span>
          </b>
        </Link>
      )}
      <h2>
        {list.length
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
    </section>
  );
}
