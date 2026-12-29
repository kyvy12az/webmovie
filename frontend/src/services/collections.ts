import { get, put, type DB } from "./api-client";
export function collection<K extends keyof DB>(key: K) {
  return {
    list: () => get(key),
    replace: (data: DB[K]) => put(key, data),
    async page(
      offset: number,
      limit: number,
      filter: (entry: DB[K][number]) => boolean = () => true,
    ) {
      const result = ((await get(key)) as DB[K][number][]).filter(filter);
      return {
        total: result.length,
        data: result.slice(offset, offset + limit),
      };
    },
  };
}
