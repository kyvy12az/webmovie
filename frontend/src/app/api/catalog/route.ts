import { catalog, getFilm } from "@/services/nguonc";
import { countries, seriesCountryCodes } from "@/services/countries";
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams,
    seriesOnly = p.get("type") === "series",
    slug = p.get("slug"),
    page = Number(p.get("page") || 1),
    country = p.get("country") || "",
    q = p.get("q")?.trim() || "";
  if (
    !Number.isInteger(page) ||
    page < 1 ||
    page > 2000 ||
    q.length > 120 ||
    (country && !(seriesOnly ? seriesCountryCodes : countries).has(country)) ||
    (seriesOnly && (slug || p.get("genre") === "hoat-hinh"))
  )
    return new Response(null, { status: 400 });
  try {
    const data = slug
      ? await getFilm(slug)
      : await catalog(
          page,
          q,
          country,
          p.get("genre") === "hoat-hinh",
          seriesOnly,
        );
    return Response.json(data, {
      status: data ? 200 : 404,
      headers: { "Cache-Control": "public, max-age=120, s-maxage=600" },
    });
  } catch (error) {
    console.error(
      "Nguồn C:",
      error instanceof Error ? error.message.slice(0, 150) : "unknown",
    );
    return Response.json(
      { error: "Không kết nối được nguồn phim" },
      { status: 502 },
    );
  }
}
