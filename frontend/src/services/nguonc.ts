import { z } from "zod";
import { movies as demo } from "@/mocks/data";
import {
  countries,
  isAnimationFrom,
  isSeries,
  live,
  PAGE_SIZE,
  seriesCountryCodes,
  allowed,
  embedPattern,
  imagePattern,
} from "./countries";
import { slugify } from "@/mocks/data";
import type { MovieDetail } from "@/types";

const text = z
  .string()
  .nullish()
  .transform((s) => s?.trim() || "");
const group = z.object({
  group: z.object({ name: z.string() }),
  list: z.array(z.object({ name: z.string() })),
});
const detail = z.object({
  slug: z.string(),
  name: z.string(),
  original_name: text,
  description: text,
  year: z.coerce.number().catch(0),
  current_episode: text,
  time: text,
  quality: text,
  language: text,
  director: text,
  casts: text,
  category: z.record(z.string(), group),
  thumb_url: text,
  poster_url: text,
  thumb_url_webp: text,
  poster_url_webp: text,
  episodes: z
    .array(
      z.object({
        server_name: text,
        items: z.array(z.object({ name: text, embed: text })),
      }),
    )
    .nullish(),
});
const list = z.object({
  items: z.array(z.object({ slug: z.string() })),
  paginate: z.object({ total_page: z.coerce.number() }),
});
async function load(path: string) {
  const res = await fetch("https://phim.nguonc.com/api/" + path, {
    next: { revalidate: 900 },
    signal: AbortSignal.timeout(8000),
    redirect: "error",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw Error("Nguồn C " + res.status);
  return res.json();
}
async function nguoncFilm(id: string): Promise<MovieDetail | null> {
  if (!/^[a-z0-9_-]{1,240}$/i.test(id)) return null;
  const data = await load("film/" + id);
  const parsed = detail.safeParse(data?.movie);
  if (!parsed.success || parsed.data.slug !== id) return null;
  const m = parsed.data;
  function category(name: string) {
    return Object.values(m.category)
      .filter((g) => slugify(g.group.name) === name)
      .flatMap((g) => g.list.map((n) => n.name));
  }
  const codes = category("quoc-gia").map((name) => ({ slug: slugify(name) }));
  if (!allowed(codes)) return null;
  const countryNames = codes.map((c) => countries.get(c.slug)!);
  const genres = category("the-loai"),
    animation = genres.some((g) =>
      ["hoat-hinh", "anime", "animation"].includes(slugify(g)),
    );
  const series = category("dinh-dang").some((g) => slugify(g) === "phim-bo");
  const servers = (m.episodes || [])
    .map((s) => ({
      name: "Nguồn C · " + s.server_name,
      episodes: s.items
        .filter((e) => embedPattern.test(e.embed))
        .map((e) => ({ url: e.embed, label: e.name })),
    }))
    .filter((s) => s.episodes.length);
  servers.sort((a, b) => b.episodes.length - a.episodes.length);
  const poster =
    [m.thumb_url_webp, m.thumb_url, m.poster_url].find((s) =>
      imagePattern.test(s),
    ) || "/images/0.webp";
  const cover =
    [m.poster_url_webp, m.poster_url].find((s) => imagePattern.test(s)) ||
    poster;
  const people = m.casts
    .split(",")
    .map((n) => ({ name: n.trim(), slug: slugify(n), image: poster }))
    .filter((a) => a.slug && a.slug !== "-");
  return {
    slug: "nguonc-" + id,
    title: m.name,
    original: m.original_name,
    genre: animation ? "Hoạt hình" : genres[0] || "Khác",
    country: countryNames[0],
    countryNames,
    year: m.year,
    rating: 0,
    views: 0,
    poster,
    cover,
    duration: parseInt(m.time) || 0,
    type: animation ? "anime" : series ? "series" : "movies",
    language: m.language || "Đang cập nhật",
    status: !servers.length
      ? "Sắp chiếu"
      : !series || /hoàn tất|full/i.test(m.current_episode)
        ? "Hoàn tất"
        : "Đang chiếu",
    source: { quality: m.quality || "HD", url: "" },
    seasons: [
      {
        number: 1,
        episodes: (servers[0]?.episodes || []).map((e, i) => ({
          number: i + 1,
          label: e.label,
          intro: 0,
        })),
      },
    ],
    description: m.description.replace(/<[^>]*>/g, " ").trim(),
    director: m.director || "Đang cập nhật",
    cast: people.map((a) => a.slug),
    people,
    servers,
    subtitles: [],
  };
}
export async function initialMovies() {
  if (!live) return demo;
  return (await catalog().catch(() => ({ movies: [] }))).movies;
}
export function getFilm(slug: string) {
  return nguoncFilm(slug.replace(/^nguonc-/, ""));
}
export async function catalog(
  page = 1,
  q = "",
  country = "",
  animation = false,
  seriesOnly = false,
) {
  if (country && !(seriesOnly ? seriesCountryCodes : countries).has(country))
    throw Error("Quốc gia không hợp lệ");
  const paths = q
    ? ["search?keyword=" + encodeURIComponent(q) + "&"]
    : animation
      ? ["the-loai/hoat-hinh?"]
      : (country
          ? [country]
          : seriesOnly
            ? [...seriesCountryCodes]
            : [...countries.keys()]
        ).map((c) => "quoc-gia/" + c + "?");
  const lists = await Promise.allSettled(
    paths.map(async (path) =>
      list.parse(await load("films/" + path + "page=" + page)),
    ),
  );
  const valid = lists.flatMap((r) =>
    r.status === "fulfilled" ? [r.value] : [],
  );
  if (!valid.length) {
    const failure = lists.find((r) => r.status === "rejected");
    throw failure?.reason ?? Error("Không tải được Nguồn C");
  }
  const feeds = valid.filter((l) => page <= l.paginate.total_page);
  const ids = [
    ...new Set(
      Array.from(
        { length: Math.max(0, ...feeds.map((l) => l.items.length)) },
        (_, i) => feeds.flatMap((l) => (l.items[i] ? [l.items[i].slug] : [])),
      ).flat(),
    ),
  ];
  let partial = valid.length < paths.length;
  const distinct = new Map<string, MovieDetail>();
  let failed = 0;
  for (let i = 0; i < ids.length; i += 5) {
    const batch = await Promise.allSettled(ids.slice(i, i + 5).map(nguoncFilm));
    for (const r of batch) {
      if (r.status === "rejected") {
        partial = true;
        failed++;
        continue;
      }
      const film = r.value;
      if (
        film &&
        (!country || film.countryNames?.includes(countries.get(country)!)) &&
        (!seriesOnly || isSeries(film)) &&
        (!animation ||
          (country
            ? isAnimationFrom(film, countries.get(country)!)
            : film.type === "anime"))
      ) {
        const key = [
          slugify(film.title) || film.slug,
          film.year,
          film.country,
          film.type,
        ].join(":");
        if (
          !distinct.has(key) ||
          (!distinct.get(key)?.servers?.length && film.servers?.length)
        )
          distinct.set(key, film);
      }
    }
  }
  if (ids.length && failed === ids.length)
    throw Error("Không tải được chi tiết phim");
  const totalPages = Math.min(
    2000,
    Math.max(1, ...valid.map((l) => l.paginate.total_page)),
  );
  return {
    movies: [...distinct.values()].slice(0, PAGE_SIZE),
    partial,
    totalPages,
    more: page < totalPages,
  };
}
