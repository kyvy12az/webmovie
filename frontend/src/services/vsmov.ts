import { nguoncFilm, nguoncCatalog } from "./nguonc";
import { vsmovCountries } from "./countries";
import { z } from "zod";
import {
  allowed,
  isAnimationFrom,
  isSeries,
  PAGE_SIZE,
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
  if (slug.startsWith("nguonc-")) return nguoncFilm(slug.slice(7));
  if (!/^[a-z0-9_-]{1,240}$/i.test(slug)) return null;
  const result = detail.safeParse(await request("phim/" + slug));
  if (!result.success) return null;
  const { movie: m, episodes } = result.data;
  if (
    m.type !== "series" ||
    !allowed(m.country) ||
    !m.country.every((c) => vsmovCountries.has(c.slug)) ||
    m.slug !== slug
  )
    return null;
  const servers = (episodes || [])
    .map((s) => ({
      name: "VSMov · " + s.server_name.replace(/\s+/g, " "),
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
  const animated = m.category.some((c) =>
    [c.slug, slugify(c.name)].some((s) =>
      ["hoat-hinh", "anime", "animation"].includes(s),
    ),
  );
  return {
    slug,
    title: m.name,
    original: m.origin_name,
    country: countryNames[0],
    countryNames,
    genre: animated ? "Hoạt hình" : m.category[0]?.name || "Khác",
    year: m.year,
    rating: m.tmdb?.vote_average || 0,
    views: m.view,
    poster: images[0] || "/images/0.webp",
    cover: images[1] || images[0] || "/images/0.webp",
    description: m.content.replace(/<[^>]*>/g, " ").trim(),
    type: animated ? "anime" : "series",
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
export async function catalog(
  page = 1,
  q = "",
  country = "",
  animation = false,
  seriesOnly = false,
) {
  if (country && !countries.has(country)) throw Error("Quốc gia không hợp lệ");
  const jobs = [nguoncCatalog(page, q, country, animation, seriesOnly)];
  if (!country || vsmovCountries.has(country))
    jobs.push(vsmovCatalog(page, q, country, animation));
  const settled = await Promise.allSettled(jobs);
  const feeds = settled.flatMap((r) =>
    r.status === "fulfilled" ? [r.value] : [],
  );
  if (!feeds.length) throw Error("Không tải được nguồn phim");
  const unique = new Map<string, MovieDetail>();
  for (let i = 0; i < PAGE_SIZE; i++)
    for (const feed of feeds) {
      const movie = feed.movies[i];
      if (
        !movie ||
        (seriesOnly && !isSeries(movie)) ||
        (animation &&
          country &&
          !isAnimationFrom(movie, countries.get(country)!))
      )
        continue;
      const key = [
        slugify(movie.title) || movie.slug,
        movie.year,
        movie.country,
        movie.type,
      ].join(":");
      const previous = unique.get(key);
      if (!previous || (!previous.servers?.length && movie.servers?.length))
        unique.set(key, movie);
    }
  const totalPages = Math.min(
    2000,
    Math.max(...feeds.map((f) => f.totalPages)),
  );
  return {
    movies: [...unique.values()].slice(0, PAGE_SIZE),
    totalPages,
    more: totalPages > page,
    partial: feeds.length < jobs.length || feeds.some((f) => f.partial),
  };
}
async function vsmovCatalog(
  page: number,
  q: string,
  country: string,
  animation: boolean,
) {
  const codes = country ? [country] : [...vsmovCountries];
  if (!codes.every((c) => countries.has(c)))
    throw Error("Quốc gia không hợp lệ");
  const limit = q || animation ? 20 : 20 / codes.length;
  const paths = q
    ? ["tim-kiem?keyword=" + encodeURIComponent(q) + "&limit=" + limit]
    : animation
      ? ["the-loai/hoat-hinh?limit=" + limit]
      : codes.map((c) => "quoc-gia/" + c + "?limit=" + limit);
  const results = await Promise.allSettled(
    paths.map(async (p) => listing.parse(await request(p + "&page=" + page))),
  );
  const lists = results.flatMap((r, i) =>
    r.status === "fulfilled" ? [{ ...r.value, code: codes[i] }] : [],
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
  // Co-productions can occur at different offsets in each country feed.
  // In the combined view, count them only in their primary country.
  const owner = new Map(
    lists.map((l) => [
      countries.get(l.code),
      new Set(l.items.map((item) => item.slug)),
    ]),
  );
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
        (!animation || r.value.type === "anime") &&
        (animation ||
          q ||
          country ||
          owner.get(r.value.country)?.has(r.value.slug)) &&
        (!country || r.value.countryNames?.includes(countries.get(country)!))
      )
        movies.push(r.value);
    }
  }
  if (slugs.length && errors >= slugs.length && !movies.length)
    throw Error("Không tải được chi tiết phim");
  return {
    movies: movies.slice(0, PAGE_SIZE),
    totalPages: Math.min(
      2000,
      Math.max(1, ...lists.map((l) => l.pagination?.totalPages || 1)),
    ),
    more: lists.some((l) => (l.pagination?.totalPages || 1) > page),
    partial: errors > 0,
  };
}
