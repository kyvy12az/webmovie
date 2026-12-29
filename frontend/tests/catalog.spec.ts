import { test, expect } from "@playwright/test";
import { catalog, getFilm } from "../src/services/vsmov";
import { isSeries } from "../src/services/countries";
test("series excludes animation, single films and unsupported countries", () => {
  const film = { type: "series", genre: "Chính kịch", country: "Trung Quốc" };
  expect(isSeries(film)).toBeTruthy();
  expect(isSeries({ ...film, country: "Hàn Quốc" })).toBeTruthy();
  expect(isSeries({ ...film, country: "Nhật Bản" })).toBeFalsy();
  expect(
    isSeries({ ...film, countryNames: ["Trung Quốc", "Nhật Bản"] }),
  ).toBeFalsy();
  expect(isSeries({ ...film, type: "movies" })).toBeFalsy();
  expect(isSeries({ ...film, type: "anime" })).toBeFalsy();
  expect(isSeries({ ...film, genre: "Hoạt hình" })).toBeFalsy();
});
import { GET } from "../src/app/api/catalog/route";

test("VSMov restricts lists, searches and direct detail URLs to Chinese and Korean series", async () => {
  const original = globalThis.fetch;
  const calls: URL[] = [];
  const data: Record<string, [string, string[]]> = {
    cn: ["series", ["trung-quoc"]],
    kr: ["series", ["han-quoc"]],
    other: ["series", ["nhat-ban"]],
    mixed: ["series", ["trung-quoc", "thai-lan"]],
    single: ["single", ["han-quoc"]],
    unknown: ["series", []],
    shared: ["series", ["trung-quoc", "han-quoc"]],
  };
  try {
    globalThis.fetch = async (input) => {
      const url = new URL(String(input));
      calls.push(url);
      const slug = url.pathname.split("/").pop()!;
      if (url.pathname.includes("/phim/")) {
        const [type, codes] = data[slug];
        return Response.json({
          movie: {
            slug,
            name: slug,
            type,
            country: codes.map((slug) => ({ slug })),
          },
        });
      }
      return Response.json({
        items: Object.keys(data).map((slug) => ({ slug })),
        pagination: { totalPages: 4 },
      });
    };
    const page = await catalog(2);
    expect(page.movies.map((m) => m.slug)).toEqual(["cn", "kr", "shared"]);
    expect(page.totalPages).toBe(4);
    expect(
      calls
        .filter((u) => u.hostname === "vsmov.com")
        .slice(0, 2)
        .map((u) => u.search),
    ).toEqual(["?limit=10&page=2", "?limit=10&page=2"]);
    const search = await catalog(1, "phim", "han-quoc");
    expect(search.movies.map((m) => m.slug)).toEqual(["kr", "shared"]);
    expect(
      calls
        .find((u) => u.pathname.endsWith("/tim-kiem"))
        ?.searchParams.get("limit"),
    ).toBe("20");
    expect(await getFilm("single")).toBeNull();
    expect(await getFilm("mixed")).toBeNull();
    for (const query of [
      "country=thai-lan",
      "country=viet-nam",
      "page=0",
      "page=1.5",
    ]) {
      expect(
        (await GET(new Request("http://localhost/api/catalog?" + query)))
          .status,
      ).toBe(400);
    }
  } finally {
    globalThis.fetch = original;
  }
});
