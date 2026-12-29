"use client";
import {
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useEffect } from "react";
import { countries, live } from "@/services/countries";
import type { MovieDetail } from "@/types";
import { read } from "@/services/api-client";
type Page = {
  movies: MovieDetail[];
  totalPages: number;
  more: boolean;
  partial: boolean;
};
async function fetchPage(page: number, q = "", country = ""): Promise<Page> {
  const r = await fetch(
    "/api/catalog?" + new URLSearchParams({ page: String(page), q, country }),
  );
  if (!r.ok) throw Error("Không tải được danh sách VSMov");
  return r.json();
}
export function mergeMovies(...groups: MovieDetail[][]) {
  return [...new Map(groups.flat().map((m) => [m.slug, m])).values()];
}
export async function fetchFilm(slug: string): Promise<MovieDetail | null> {
  const r = await fetch("/api/catalog?slug=" + encodeURIComponent(slug));
  if (r.status === 404) return null;
  if (!r.ok) throw Error("Không tải được phim VSMov");
  return r.json();
}
function pageQuery(page: number, keyword = "", code = "") {
  return {
    queryKey: ["catalog-page", page, keyword, code],
    queryFn: () => fetchPage(page, keyword, code),
    staleTime: 900000,
    retry: 1,
  };
}
export async function fetchCatalog(client: QueryClient) {
  const first = await client.fetchQuery(pageQuery(1));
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
  return [...first.movies, ...extra];
}
export function useRemoteFilm(
  slug: string | undefined,
  items: MovieDetail[],
  loading: boolean,
) {
  const client = useQueryClient();
  const existing = items.find((a) => a.slug === slug);
  const q = useQuery({
    queryKey: ["film", slug],
    enabled: live && !!slug && !existing && !loading,
    queryFn: () => fetchFilm(slug!),
    throwOnError: true,
  });
  useEffect(() => {
    const movie = q.data;
    if (!movie || existing) return;
    client.setQueryData<MovieDetail[]>(["movies"], (old) =>
      mergeMovies(old || [], [movie]),
    );
    void client.invalidateQueries({ queryKey: ["actors"] });
  }, [q.data, existing, client]);
  return [existing || q.data, loading || q.isLoading] as const;
}
export function useDiscovery(
  page: number,
  keyword: string,
  countryName: string,
  enabled: boolean,
) {
  const code = [...countries].find(([, n]) => n === countryName)?.[0] || "";
  return useQuery({
    ...pageQuery(page, keyword, code),
    enabled: live && enabled,
  });
}
