"use client";
import {
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { preload } from "react-dom";
import { useEffect } from "react";
import { field, type Filter } from "@/services/search.service";
import { slugify } from "@/services/api-client";
import {
  countries,
  imagePattern,
  live,
  PAGE_SIZE,
  isAnimationFrom,
  isSeries,
} from "@/services/countries";
import type { MovieDetail } from "@/types";
import { read } from "@/services/api-client";
type Page = {
  movies: MovieDetail[];
  totalPages: number;
  more: boolean;
  partial: boolean;
  scanMore?: boolean;
};
// Avoid a series of failed proxy calls when the upstream is unreachable from Vercel.
let directUntil = 0;
async function requestCatalog<T>(
  query: string,
  direct: () => Promise<T>,
): Promise<T> {
  if (Date.now() >= directUntil) {
    const response = await fetch("/api/catalog?" + query).catch(() => null);
    if (response && response.status < 500) {
      if (response.status === 404) return null as T;
      if (!response.ok) throw Error("Yêu cầu phim không hợp lệ");
      return response.json();
    }
    directUntil = Date.now() + 60000;
  }
  try {
    return await direct();
  } catch (error) {
    directUntil = 0;
    throw error;
  }
}
async function fetchPage(
  page: number,
  q = "",
  country = "",
  genre = "",
  seriesOnly = false,
): Promise<Page> {
  const query = new URLSearchParams({
    page: String(page),
    q,
    country,
    genre,
    ...(seriesOnly ? { type: "series" } : {}),
  });
  return requestCatalog<Page>(query.toString(), async () => {
    const { catalog } = await import("@/services/nguonc");
    return catalog(page, q, country, genre === "hoat-hinh", seriesOnly);
  });
}
export function mergeMovies(...groups: MovieDetail[][]) {
  return [...new Map(groups.flat().map((m) => [m.slug, m])).values()];
}
export async function fetchFilm(slug: string): Promise<MovieDetail | null> {
  return requestCatalog("slug=" + encodeURIComponent(slug), async () => {
    const { getFilm } = await import("@/services/nguonc");
    return getFilm(slug);
  });
}
function pageQuery(page: number, keyword = "", code = "", genre = "") {
  return {
    queryKey: ["catalog-page", page, keyword, code, genre],
    queryFn: () => fetchPage(page, keyword, code, genre),
    staleTime: 900000,
    retry: 1,
  };
}
export async function fetchCatalog(client: QueryClient) {
  const first = await client.fetchQuery(pageQuery(1));
  // Start the banner request while saved titles are still being resolved.
  const cover = first.movies[0]?.cover;
  if (
    typeof window !== "undefined" &&
    window.location.pathname === "/home" &&
    cover &&
    imagePattern.test(cover)
  ) {
    preload(cover, { as: "image", fetchPriority: "high" });
  }
  const saved = [
    ...read("favorites"),
    ...read("history").map((h) => h.slug),
    ...read("playlists").flatMap((l) => l.movies),
    ...read("rooms").map((r) => r.slug),
  ];
  const missing = [...new Set(saved)].filter(
    (s) => !first.movies.some((m) => m.slug === s),
  );
  const extra: MovieDetail[] = [];
  for (let i = 0; i < missing.length; i += 5) {
    const items = await Promise.all(
      missing.slice(i, i + 5).map((s) => fetchFilm(s).catch(() => null)),
    );
    for (const m of items) if (m) extra.push(m);
  }
  return mergeMovies(first.movies, extra);
}
export function useRemoteFilm(
  slug: string | undefined,
  items: MovieDetail[],
  loading: boolean,
  parallel = false,
) {
  const client = useQueryClient();
  const existing = items.find(
    (a) => a.slug === slug || (live && a.slug === "nguonc-" + slug),
  );
  const q = useQuery({
    queryKey: ["film", slug],
    enabled: live && !!slug && !existing && (parallel || !loading),
    queryFn: () => fetchFilm(slug!),
    throwOnError: true,
  });
  useEffect(() => {
    const movie = q.data;
    if (loading || !movie || existing) return;
    client.setQueryData<MovieDetail[]>(["movies"], (old) =>
      mergeMovies(old || [], [movie]),
    );
    void client.invalidateQueries({ queryKey: ["actors"] });
  }, [q.data, existing, client, loading]);
  const movie = existing || q.data;
  return [movie, !movie && (loading || q.isLoading)] as const;
}
type PagingOptions = {
  animation: string;
  filters: Partial<Record<Filter, string>>;
  scan: number;
};
// Nguồn C paginates before applying our restrictions. Keep a stable order
// across batches and count only distinct, eligible titles toward UI pages.
async function filteredPage(
  client: QueryClient,
  page: number,
  q: string,
  code: string,
  opts: PagingOptions,
  signal: AbortSignal,
): Promise<Page> {
  const end = page * PAGE_SIZE,
    seen = new Set<string>(),
    eligible: MovieDetail[] = [];
  let more = true,
    partial = false,
    batch = 0;
  const filters = Object.entries(opts.filters) as [Filter, string][];
  const cached = client.getQueriesData({
    queryKey: ["filtered-batch", opts.animation, q, code],
  }).length;
  const width = opts.animation ? 4 : 1;
  const maxBatches = cached + opts.scan * (opts.animation ? 40 : 12);
  while (more && eligible.length <= end && batch < maxBatches) {
    signal.throwIfAborted();
    const results = await Promise.all(
      Array.from(
        { length: Math.min(width, maxBatches - batch, 2000 - batch) },
        (_, i) => {
          const n = batch + i + 1;
          return client.fetchQuery({
            queryKey: ["filtered-batch", opts.animation, q, code, n],
            queryFn: () =>
              fetchPage(
                n,
                q,
                code,
                opts.animation ? "hoat-hinh" : "",
                !opts.animation,
              ),
            staleTime: 900000,
            retry: 1,
          });
        },
      ),
    );
    for (const result of results) {
      batch++;
      more = result.more && batch < 2000;
      partial ||= result.partial;
      for (const m of result.movies) {
        if (
          !(opts.animation
            ? isAnimationFrom(m, opts.animation)
            : isSeries(m)) ||
          filters.some(([key, value]) => field(m, key) !== value)
        )
          continue;
        const key = [slugify(m.title) || m.slug, m.year].join(":");
        if (seen.has(key)) continue;
        seen.add(key);
        eligible.push(m);
      }
      if (!more) break;
    }
  }
  return {
    movies: eligible.slice(end - PAGE_SIZE, end),
    totalPages: Math.max(
      more ? page : 1,
      Math.ceil(eligible.length / PAGE_SIZE),
    ),
    partial,
    more,
    scanMore: more && eligible.length <= end,
  };
}
export function useDiscovery(
  page: number,
  keyword: string,
  countryName: string,
  enabled: boolean,
  genre = "",
  paging?: PagingOptions,
) {
  const client = useQueryClient();
  const code = [...countries].find(([, n]) => n === countryName)?.[0] || "";
  return useQuery({
    ...pageQuery(page, keyword, code, genre),
    ...(paging
      ? {
          queryKey: ["filtered-page", page, keyword, code, paging],
          queryFn: ({ signal }: { signal: AbortSignal }) =>
            filteredPage(client, page, keyword, code, paging, signal),
        }
      : {}),
    enabled: live && enabled,
  });
}
