import { get } from "@/services/api-client";
export default async function sitemap() {
  return [
    "",
    "home",
    "series",
    "movies",
    "anime",
    ...(await get("movies")).map((m) => "movie/" + m.slug),
  ].map((p) => ({
    url:
      (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000") + "/" + p,
  }));
}
