import { seed, type DB } from "@/mocks/data";
export { normalize, slugify, seasons } from "@/mocks/data";
export type { DB };
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(process.env.NEXT_PUBLIC_API_URL + "/" + path, init);
  if (!r.ok) throw Error("Lỗi kết nối");
  return r.json();
}
import { live, countries } from "./countries";
const prefix = live ? "mori:vsmov:" : "mori:";
const mock = process.env.NEXT_PUBLIC_USE_MOCK !== "false";
export function read<K extends keyof DB>(key: K): DB[K] {
  const value =
    typeof window !== "undefined" && localStorage.getItem(prefix + key);
  if (value) {
    if (key === "movies") {
      const stored: DB["movies"] = JSON.parse(value);
      return stored.filter(
        (m) =>
          ["series", "anime"].includes(m.type) &&
          [...countries.values()].includes(m.country),
      ) as DB[K];
    }
    return JSON.parse(value);
  }
  if (live && key !== "users")
    return (key === "chats" ? [[]] : []) as unknown as DB[K];
  return seed[key];
}
export async function get<K extends keyof DB>(key: K): Promise<DB[K]> {
  if (!mock) return api(key);
  await new Promise((r) => setTimeout(r, 120));
  return read(key);
}
export async function put<K extends keyof DB>(key: K, value: DB[K]) {
  if (!mock)
    return api(key, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(value),
    });
  localStorage.setItem(prefix + key, JSON.stringify(value));
}
