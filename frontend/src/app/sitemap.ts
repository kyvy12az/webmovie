import { initialMovies } from "@/services/nguonc";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  return [
    "",
    "home",
    "series",
    "anime",
    "hoathinh3d",
    ...(await initialMovies()).map((m) => "movie/" + m.slug),
  ].map((p) => ({
    url:
      (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000") + "/" + p,
  }));
}
