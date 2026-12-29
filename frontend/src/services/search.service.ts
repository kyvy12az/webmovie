import { normalize } from "./api-client";
import type { Movie } from "@/types";
export function matches(m: Movie, q: string) {
  return normalize(
    m.title + " " + m.original + " " + m.cast.join(" ").replaceAll("-", " "),
  ).includes(normalize(q.trim()));
}
export const filters = {
  genre: "Thể loại",
  country: "Quốc gia",
  year: "Năm",
  quality: "Chất lượng",
  language: "Ngôn ngữ",
  status: "Trạng thái",
};
export type Filter = keyof typeof filters;
export function field(m: Movie, k: Filter) {
  return String(k === "quality" ? m.source.quality : m[k]);
}
export function options(list: Movie[], k: Filter) {
  return [
    ...new Set(
      list.flatMap((m) =>
        k === "country" && m.countryNames ? m.countryNames : [field(m, k)],
      ),
    ),
  ];
}
