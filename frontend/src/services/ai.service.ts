import { isAnimationFrom } from "./countries";
import { normalize } from "./api-client";
import type { Movie } from "@/types";
export async function recommend(text: string, movies: Movie[]) {
  await new Promise((r) => setTimeout(r, 750));
  const s = normalize(text);
  const list = movies.filter(
    (m) =>
      (!s.includes("anime") || isAnimationFrom(m, "Nhật Bản")) &&
      (!s.includes("hoat hinh 3d") || isAnimationFrom(m, "Trung Quốc")) &&
      (!s.includes("nhat ban") || m.country === "Nhật Bản") &&
      (!s.includes("han quoc") || m.country === "Hàn Quốc") &&
      (!s.includes("trung quoc") || m.country === "Trung Quốc") &&
      (!s.includes("2 tieng") || m.duration < 120) &&
      (!s.includes("tinh cam") || m.genre === "Tình cảm") &&
      (!/vien tuong|khong gian/.test(s) || m.genre === "Viễn tưởng") &&
      (!s.includes("buon") || m.genre === "Hài hước"),
  );
  return {
    from: "Mori",
    text: list.length
      ? "Mình chọn những phim này cho bạn."
      : "Bạn thử bớt một điều kiện nhé.",
    movies: list.slice(0, 4).map((a) => a.slug),
  };
}
