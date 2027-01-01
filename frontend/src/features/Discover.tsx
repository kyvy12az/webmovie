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
import { Pagination, pageNumber } from "@/components/Pagination";
import {
  live,
  PAGE_SIZE,
  animationCountry,
  isAnimationFrom,
  isSeries,
  seriesCountries,
} from "@/services/countries";
import { useDiscovery } from "@/hooks/movie-catalog";
import Loading from "@/app/loading";
import { useRanking } from "@/hooks/community";
export default function Discover() {
  const [period, setPeriod] = useState(0);
  const [scan, setScan] = useState(1);
  const path = usePathname(),
    name = path.slice(1),
    params = useSearchParams(),
    router = useRouter(),
    [movies, , loading] = useData("movies"),
    [actors, , pending] = useData("actors"),
    q = params.get("q") || "",
    series = name === "series",
    keys = Object.keys(filters) as Filter[],
    requested = pageNumber(params.get("page")),
    lockedCountry = animationCountry(name),
    country = lockedCountry || params.get("country") || "",
    paged = live && !path.startsWith("/actor/") && name !== "trending";
  const ranking = useRanking(period, movies, name === "trending");
  const invalidSeriesFilter =
    series &&
    ((!!country && !seriesCountries.includes(country)) ||
      /hoạt hình|anime|animation/i.test(params.get("genre") || ""));
  const remote = useDiscovery(
    requested,
    q.trim(),
    country,
    paged && !invalidSeriesFilter,
    !series && (lockedCountry || params.get("genre") === "Hoạt hình")
      ? "hoat-hinh"
      : "",
    series || lockedCountry
      ? {
          animation: lockedCountry,
          filters: Object.fromEntries(
            keys
              .filter(
                (k) =>
                  k !== "country" &&
                  !(lockedCountry && k === "genre") &&
                  params.get(k),
              )
              .map((k) => [k, params.get(k)!]),
          ),
          scan,
        }
      : undefined,
  );
  function url(k: string, v: string) {
    const s = new URLSearchParams(params);
    s.delete("limit");
    s.delete("page");
    if (v) s.set(k, v);
    else s.delete(k);
    return path + "?" + s;
  }
  if (invalidSeriesFilter)
    return (
      <section className="page">
        <h1>Phim bộ</h1>
        <p>Chỉ có phim bộ Trung Quốc và Hàn Quốc tại đây.</p>
        <Link className="btn" href="/series">
          Đặt lại bộ lọc
        </Link>
      </section>
    );
  if (loading || pending || remote.isLoading || ranking.isLoading)
    return <Loading />;
  if (remote.isError)
    return (
      <section className="page">
        <p>Không tải được danh sách phim.</p>
        <button onClick={() => void remote.refetch()}>Thử lại</button>
      </section>
    );
  const source =
    name === "trending"
      ? (ranking.data ?? [])
      : paged
        ? (remote.data?.movies ?? [])
        : movies;
  const choices = [...movies, ...source].filter((m) => !series || isSeries(m));
  const actor = actors.find((a) => name === "actor/" + a.slug);
  if (path.startsWith("/actor/") && !actor) return notFound();
  const sort = params.get("sort") || (name === "trending" ? "views" : "year");
  const filtered = source
    .filter(
      (m) =>
        (!actor || m.cast.includes(actor.slug)) &&
        (!lockedCountry || isAnimationFrom(m, lockedCountry)) &&
        (!series || isSeries(m)) &&
        (paged || matches(m, q)) &&
        keys.every(
          (k) =>
            (lockedCountry !== "" && (k === "country" || k === "genre")) ||
            !params.get(k) ||
            (k === "country" && m.countryNames?.includes(params.get(k)!)) ||
            field(m, k) === params.get(k),
        ),
    )
    .sort((a, b) =>
      sort === "views"
        ? b.views - a.views
        : sort === "rating"
          ? b.rating - a.rating
          : b.year - a.year,
    );
  const total = paged
    ? (remote.data?.totalPages ?? 1)
    : Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(requested, total);
  if (paged && requested > total)
    return (
      <section className="page">
        <p>Trang này không tồn tại.</p>
        <Link className="btn" href={url("page", String(total))}>
          Đến trang {total}
        </Link>
      </section>
    );
  const list = paged
    ? filtered.slice(0, PAGE_SIZE)
    : filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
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
            {lockedCountry
              ? "HOẠT HÌNH • " + lockedCountry.toUpperCase()
              : name === "trending"
                ? "BẢNG XẾP HẠNG"
                : "THƯ VIỆN PHIM"}
          </strong>
          <h1>{links[name] || "Kết quả tìm kiếm"}</h1>
        </>
      )}
      {category && !params.get(category) && (
        <div className="tiles category-grid">
          {options(choices, category).map((g) => (
            <Link className="tile" key={g} href={url(category, g)}>
              <Art
                src={
                  choices.find(
                    (m) =>
                      m[category] === g ||
                      (category === "country" && m.countryNames?.includes(g)),
                  )?.cover ?? "/images/0.webp"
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
        {keys
          .filter((k) => !lockedCountry || (k !== "genre" && k !== "country"))
          .map((k) => (
            <select
              aria-label={filters[k]}
              key={k}
              value={params.get(k) || ""}
              onChange={(e) => router.replace(url(k, e.target.value))}
            >
              <option value="">{filters[k]}</option>
              {[
                ...new Set([
                  ...(series && k === "country"
                    ? seriesCountries
                    : options(choices, k)),
                  ...(params.get(k) &&
                  k !== "country" &&
                  !(series && k === "genre")
                    ? [params.get(k)!]
                    : []),
                ]),
              ].map((v) => (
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
        ["series", "anime", "hoathinh3d", "search"].includes(name) && (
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
      {remote.data?.partial && (
        <p role="status">
          Một số phim chưa tải được.{" "}
          <button onClick={() => void remote.refetch()}>Thử lại</button>
        </p>
      )}
      <h2>
        {actor
          ? "Phim có " + actor.name
          : list.length
            ? (name === "trending" ? Math.min(10, list.length) : list.length) +
              " phim"
            : total > 1
              ? "Không có phim phù hợp trên trang này"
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
        list.length > 0 && <Grid items={list} />
      )}
      {remote.data?.scanMore && (
        <button className="btn my-6" onClick={() => setScan((n) => n + 1)}>
          Tiếp tục tìm phim phù hợp
        </button>
      )}
      {name !== "trending" && (
        <Pagination
          page={page}
          total={total}
          openEnded={!!(series || lockedCountry) && remote.data?.more}
        />
      )}
    </section>
  );
}
