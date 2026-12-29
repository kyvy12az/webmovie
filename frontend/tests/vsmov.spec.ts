import { test, expect } from "@playwright/test";
import { allowed, countries, live } from "../src/services/countries";
import type { MovieDetail } from "../src/types";
const origin = "http://127.0.0.1:3421";
test.use({ channel: "chrome" });
test("only approved countries", () => {
  expect(allowed([])).toBe(false);
  expect(allowed([{ slug: "viet-nam" }, { slug: "my" }])).toBe(false);
  expect(allowed([{ slug: "nhat-ban" }, { slug: "han-quoc" }])).toBe(true);
});
test("live catalog and embedded episodes", async ({ page, request }) => {
  test.skip(!live);
  test.setTimeout(90000);
  const r = await request.get(origin + "/api/catalog");
  expect(r.status()).toBe(200);
  const films: MovieDetail[] = (await r.json()).movies;
  console.log(
    "VSMov",
    films.length,
    films.map((m) => [
      m.country,
      m.type,
      m.servers?.length,
      m.servers?.[0]?.episodes.length,
    ]),
  );
  const origins = new Set(films.flatMap((f) => f.countryNames || []));
  expect(origins).toEqual(new Set(countries.values()));
  expect((await request.get(origin + "/api/catalog?country=my")).status()).toBe(
    400,
  );
  expect(
    (
      await request.get(origin + "/api/catalog?slug=mau-xanh-cuoi-cung")
    ).status(),
  ).toBe(404);
  const search = await request.get(origin + "/api/catalog?q=mai");
  expect(search.ok()).toBeTruthy();
  const hits: MovieDetail[] = (await search.json()).movies;
  expect(
    hits.every((m) => m.countryNames?.every((c) => origins.has(c))),
  ).toBeTruthy();
  console.log("search results", hits.length);
  await page.goto(origin + "/home");
  await expect(page.locator(".hero h1")).toBeVisible();
  await expect
    .poll(() =>
      page
        .locator(".hero img")
        .first()
        .evaluate((e) => (e as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  console.log(
    "cover",
    await page.locator(".hero img").first().getAttribute("src"),
  );
  const f = films.find((m) => (m.servers?.[0]?.episodes.length || 0) > 1)!;
  await page.goto(origin + "/movie/" + f.slug);
  await expect(page.locator("main h1")).toBeVisible();
  await page.locator('a[href$="ep=1-2"]').first().click();
  await expect(page.locator("iframe")).toHaveAttribute(
    "src",
    f.servers![0].episodes[1].url,
  );
  console.log("iframe", await page.locator("iframe").getAttribute("src"));
  await page.goto(origin + "/countries");
  await expect(page.locator(".category-grid a")).toHaveCount(5);
});
