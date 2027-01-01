import { seed, type DB } from "@/mocks/data";
export { normalize, slugify, seasons } from "@/mocks/data";
export type { DB };
import type { Account } from "./account";
import { live, countries } from "./countries";
const prefix = live ? "mori:nguonc:" : "mori:";
let account: Account | undefined;
export function currentAccount() {
  return account;
}
export function bindAccount(next?: Account) {
  account = next;
}
function personal(key: keyof DB) {
  return !["users", "movies", "actors"].includes(key);
}
export function read<K extends keyof DB>(key: K): DB[K] {
  if (account && personal(key))
    return (account.read(key) ?? (key === "chats" ? [[]] : [])) as DB[K];
  const value =
    typeof window !== "undefined" &&
    (localStorage.getItem(prefix + key) ??
      (live && personal(key)
        ? localStorage.getItem("mori:vsmov:" + key)
        : null));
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
  return read(key);
}
export async function put<K extends keyof DB>(key: K, value: DB[K]) {
  if (account && personal(key)) return account.save(key, value);
  localStorage.setItem(prefix + key, JSON.stringify(value));
}
