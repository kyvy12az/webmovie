"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { resources } from "@/services/resources";
import { type DB } from "@/services/api-client";
import { toast } from "sonner";
export function useData<K extends keyof DB>(key: K) {
  const client = useQueryClient(),
    q = useQuery<DB[K]>({
      queryKey: [key],
      queryFn: () => resources[key].list(),
      throwOnError: true,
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
  return [q.data ?? ([] as unknown as DB[K]), save, q.isLoading] as const;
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
