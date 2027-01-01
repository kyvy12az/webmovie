"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { social } from "@/services/community";
import { fetchFilm } from "./movie-catalog";
import { useAuthStore } from "@/stores";
import type { MovieDetail } from "@/types";
export type Entry = {
  id: string;
  parent_id: string | null;
  name: string;
  avatar: number;
  body: string;
  created_at: string;
  likes: number;
  liked: boolean;
  hidden: boolean;
  reported: boolean;
};
type Summary = {
  average: number | null;
  mine: number | null;
  votes: number;
  views: number;
  comments: Entry[];
};
export function useReviews(slug: string) {
  return useQuery({
    queryKey: ["reviews", slug],
    queryFn: () => social<Summary>("read", slug),
    staleTime: 15000,
  });
}
export function useRanking(
  period: number,
  movies: MovieDetail[],
  enabled = true,
) {
  const client = useQueryClient();
  return useQuery({
    queryKey: ["ranking", period],
    enabled: enabled && !!movies.length,
    staleTime: 30000,
    queryFn: async () => {
      const ranks = await social<{ slug: string; views: number }[]>(
        "top",
        undefined,
        { period },
      );
      const hits = await Promise.all(
        ranks.map(async (r) => {
          const m =
            movies.find((m) => m.slug === r.slug) ??
            (await client
              .fetchQuery({
                queryKey: ["film", r.slug],
                queryFn: () => fetchFilm(r.slug),
              })
              .catch(() => null));
          return m ? { ...m, views: r.views } : null;
        }),
      );
      return hits.filter((m): m is MovieDetail => !!m);
    },
  });
}
export function useCountView(slug?: string) {
  const client = useQueryClient(),
    signedIn = useAuthStore((s) => s.signedIn);
  useEffect(() => {
    if (!slug || !signedIn) return;
    const id = setTimeout(() => {
      if (document.hidden) return;
      void social("view", slug)
        .then(() => {
          void client.invalidateQueries({ queryKey: ["ranking"] });
          void client.invalidateQueries({ queryKey: ["reviews", slug] });
        })
        .catch(() => {});
    }, 15000);
    return () => clearTimeout(id);
  }, [client, slug, signedIn]);
}
