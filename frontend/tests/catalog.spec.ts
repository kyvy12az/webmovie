import { test, expect } from "@playwright/test";
import { catalog, getFilm } from "../src/services/nguonc";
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

test("Nguồn C only: country, series, search and detail filters", async () => {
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
      if (url.pathname.includes("/film/")) {
        const [type, codes] = data[slug];
        return Response.json({
          movie: {
            slug,
            name: slug,
            category: {
              country: {
                group: { name: "Quốc gia" },
                list: codes.map((name) => ({ name })),
              },
              format: {
                group: { name: "Định dạng" },
                list: [{ name: type === "series" ? "Phim bộ" : "Phim lẻ" }],
              },
            },
          },
        });
      }
      return Response.json({
        items: Object.keys(data).map((slug) => ({ slug })),
        paginate: { total_page: 4 },
      });
    };
    const page = await catalog(2, "", "", false, true);
    expect(page.movies.map((m) => m.slug)).toEqual([
      "nguonc-cn",
      "nguonc-kr",
      "nguonc-shared",
    ]);
    expect(page.totalPages).toBe(4);
    expect(
      calls
        .filter((u) => u.pathname.includes("/quoc-gia/"))
        .map((u) => u.pathname + u.search),
    ).toEqual([
      "/api/films/quoc-gia/trung-quoc?page=2",
      "/api/films/quoc-gia/han-quoc?page=2",
    ]);
    const search = await catalog(1, "phim", "han-quoc");
    expect(search.movies.map((m) => m.slug)).toEqual([
      "nguonc-kr",
      "nguonc-single",
      "nguonc-shared",
    ]);
    expect(
      calls
        .find((u) => u.pathname.endsWith("/search"))
        ?.searchParams.get("keyword"),
    ).toBe("phim");
    expect((await getFilm("cn"))?.slug).toBe("nguonc-cn");
    expect((await getFilm("nguonc-single"))?.type).toBe("movies");
    expect(await getFilm("mixed")).toBeNull();
    expect(await getFilm("unknown")).toBeNull();
    expect(calls.every((u) => u.origin === "https://phim.nguonc.com")).toBe(
      true,
    );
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
