import { catalog, getFilm } from "@/services/vsmov";
import { countries } from "@/services/countries";
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams,
    slug = p.get("slug"),
    page = Number(p.get("page") || 1),
    country = p.get("country") || "",
    q = p.get("q")?.trim() || "";
  if (
    !Number.isInteger(page) ||
    page < 1 ||
    page > 2000 ||
    q.length > 120 ||
    (country && !countries.has(country))
  )
    return new Response(null, { status: 400 });
  try {
    const data = slug ? await getFilm(slug) : await catalog(page, q, country);
    return Response.json(data, {
      status: data ? 200 : 404,
      headers: { "Cache-Control": "public, max-age=120, s-maxage=600" },
    });
  } catch {
    return Response.json(
      { error: "Không kết nối được VSMov" },
      { status: 502 },
    );
  }
}
