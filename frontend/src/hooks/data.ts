"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { resources } from "@/services/resources";
import { type DB } from "@/services/api-client";
import { live } from "@/services/countries";
import { fetchCatalog } from "./movie-catalog";
import { toast } from "sonner";
export function useData<K extends keyof DB>(key: K) {
  const client = useQueryClient(),
    q = useQuery<DB[K]>({
      queryKey: [key],
      queryFn: async () => {
        if (live && key === "movies")
          return (await fetchCatalog(client)) as DB[K];
        if (live && key === "actors") {
          const films = await client.ensureQueryData({
            queryKey: ["movies"],
            queryFn: () => fetchCatalog(client),
          });
          return [
            ...new Map(
              films.flatMap((m) => m.people || []).map((a) => [a.slug, a]),
            ).values(),
          ] as DB[K];
        }
        return resources[key].list();
      },
      throwOnError: key !== "movies" && key !== "actors",
    });
  function save(value: DB[K], msg = "Đã lưu") {
    resources[key]
      .replace(value)
      .then(() => {
        client.setQueryData([key], value);
        void client.invalidateQueries({ queryKey: [key] });
        if (msg) toast.success(msg);
      })
      .catch(() => toast.error("Không thể lưu"));
  }
  return [
    q.data ?? ([] as unknown as DB[K]),
    save,
    q.isLoading,
    q.isError,
    q.refetch,
  ] as const;
}
export function useDominantColor(url: string) {
  return (
    useQuery({
      queryKey: ["color", url],
      staleTime: Infinity,
      gcTime: 3600000,
      enabled: !!url,
      queryFn: async () => {
        try {
          const { Vibrant } = await import("node-vibrant/browser");
          return (
            (await Vibrant.from(url).getPalette()).DarkVibrant?.hex ?? "#24151f"
          );
        } catch {
          return "#24151f";
        }
      },
    }).data ?? "#18181f"
  );
}
