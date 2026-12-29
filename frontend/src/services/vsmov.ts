import { z } from "zod";
import {
  allowed,
  countries,
  embedPattern,
  imagePattern,
  live,
} from "./countries";
import type { MovieDetail } from "@/types";

import { movies as demo, slugify } from "@/mocks/data";
export async function initialMovies() {
  if (!live) return demo;
  return (await catalog().catch(() => ({ movies: [] }))).movies;
}

const text = z
  .string()
  .nullish()
  .transform((x) => x?.trim() || "");
const names = z
  .array(z.string())
  .nullish()
  .transform((x) => x ?? []);
const number = z.coerce.number().catch(0);
const film = z.object({
  name: z.string(),
  slug: z.string(),
  origin_name: text,
  content: text,
  year: number,
  view: number,
  poster_url: text,
  thumb_url: text,
  lang: text,
  type: text,
  status: text,
  time: text,
  quality: text,
  actor: names,
  director: names,
  tmdb: z.object({ vote_average: number }).nullish(),
  country: z.array(z.object({ slug: z.string() })),
  category: z.array(z.object({ name: z.string(), slug: z.string() })).catch([]),
});
const detail = z.object({
  movie: film,
  episodes: z
    .array(
      z.object({
        server_name: text,
        server_data: z.array(z.object({ name: text, link_embed: text })),
      }),
    )
    .nullish(),
});
const listing = z.object({
  items: z.array(z.object({ slug: z.string() })),
  pagination: z.object({ totalPages: number }).optional(),
});
async function request(path: string) {
  const r = await fetch("https://vsmov.com/api/" + path, {
    next: { revalidate: 900 },
    signal: AbortSignal.timeout(9000),
    redirect: "error",
  });
  if (r.status === 404) return null;
  if (!r.ok) throw Error("VSMov " + r.status);
  return r.json();
}
export async function getFilm(slug: string): Promise<MovieDetail | null> {
  if (!/^[a-z0-9_-]{1,240}$/i.test(slug)) return null;
  const result = detail.safeParse(await request("phim/" + slug));
  if (!result.success) return null;
  const { movie: m, episodes } = result.data;
  if (!allowed(m.country) || m.slug !== slug) return null;
  const servers = (episodes || [])
    .map((s) => ({
      name: s.server_name.replace(/\s+/g, " "),
      episodes: s.server_data
        .filter((e) => embedPattern.test(e.link_embed))
        .map((e) => ({ label: e.name, url: e.link_embed })),
    }))
    .filter((s) => s.episodes.length);
  const countryNames = m.country.map((c) => countries.get(c.slug)!);
  const images = [m.poster_url, m.thumb_url].filter((v) =>
    imagePattern.test(v),
  );
  const people = m.actor
    .map((name) => ({
      name,
      slug: slugify(name),
      image: images[0] || "/images/0.webp",
    }))
    .filter((a) => a.slug && a.slug !== "-");
  return {
    slug,
    title: m.name,
    original: m.origin_name,
    country: countryNames[0],
    countryNames,
    genre: m.category[0]?.name || "Khác",
    year: m.year,
    rating: m.tmdb?.vote_average || 0,
    views: m.view,
    poster: images[0] || "/images/0.webp",
    cover: images[1] || images[0] || "/images/0.webp",
    description: m.content.replace(/<[^>]*>/g, " ").trim(),
    type:
      countryNames.includes("Nhật Bản") &&
      m.category.some((c) => c.slug === "hoat-hinh")
        ? "anime"
        : m.type === "series"
          ? "series"
          : "movies",
    language: m.lang || "Chưa rõ",
    duration: parseInt(m.time) || 0,
    status:
      m.status === "ongoing"
        ? "Đang chiếu"
        : m.status === "completed"
          ? "Hoàn tất"
          : m.status === "trailer"
            ? "Sắp chiếu"
            : m.status,
    source: { quality: m.quality || "HD", url: "" },
    cast: people.map((a) => a.slug),
    people,
    director: m.director.join(", ") || "Đang cập nhật",
    subtitles: [],
    servers,
    seasons: [
      {
        number: 1,
        episodes: (servers[0]?.episodes || []).map((ep, i) => ({
          number: i + 1,
          intro: 0,
          label: ep.label,
        })),
      },
    ],
  };
}
export async function catalog(page = 1, q = "", country = "") {
  const codes = country ? [country] : [...countries.keys()];
  if (!codes.every((c) => countries.has(c)))
    throw Error("Quốc gia không hợp lệ");
  const paths = q
    ? ["tim-kiem?keyword=" + encodeURIComponent(q) + "&limit=15"]
    : codes.map((c) => "quoc-gia/" + c + "?limit=6");
  const results = await Promise.allSettled(
    paths.map(async (p) => listing.parse(await request(p + "&page=" + page))),
  );
  const lists = results.flatMap((r) =>
    r.status === "fulfilled" ? [r.value] : [],
  );
  if (!lists.length) throw Error("Không tải được danh sách");
  const slugs = [
    ...new Set(
      Array.from(
        { length: Math.max(...lists.map((l) => l.items.length)) },
        (_, i) => lists.flatMap((l) => (l.items[i] ? [l.items[i].slug] : [])),
      ).flat(),
    ),
  ];
  const movies: MovieDetail[] = [];
  let errors = results.length - lists.length;
  for (let i = 0; i < slugs.length; i += 6) {
    const batch = await Promise.allSettled(slugs.slice(i, i + 6).map(getFilm));
    for (const r of batch) {
      if (r.status === "rejected") {
        errors++;
        continue;
      }
      if (
        r.value &&
        (!country || r.value.countryNames?.includes(countries.get(country)!))
      )
        movies.push(r.value);
    }
  }
  if (slugs.length && errors >= slugs.length && !movies.length)
    throw Error("Không tải được chi tiết phim");
  return {
    movies,
    more: lists.some((l) => (l.pagination?.totalPages || 1) > page),
    partial: errors > 0,
  };
}
