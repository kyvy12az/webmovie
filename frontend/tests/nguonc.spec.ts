import { test, expect } from "@playwright/test";
import { allowed, countries, live } from "../src/services/countries";
import type { MovieDetail } from "../src/types";
const origin = "http://localhost:3421";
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
    "Nguồn C",
    films.length,
    films.map((m) => [
      m.country,
      m.type,
      m.servers?.length,
      m.servers?.[0]?.episodes.length,
    ]),
  );
  const origins = new Set(films.flatMap((f) => f.countryNames || []));
  expect(origins.size).toBeGreaterThan(0);
  expect(
    [...origins].every((c) => [...countries.values()].includes(c)),
  ).toBeTruthy();
  expect(
    films.every(
      (m) =>
        m.slug.startsWith("nguonc-") &&
        m.servers?.every((s) => s.name.startsWith("Nguồn C")),
    ),
  ).toBeTruthy();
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
    hits.every((m) =>
      m.countryNames?.every((c) => [...countries.values()].includes(c)),
    ),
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
  await expect(page.locator(".category-grid a")).toHaveCount(3);
});
test("Nguồn C • Hoạt hình, phân trang và tập phim", async ({
  page,
  request,
}) => {
  test.skip(!live);
  test.setTimeout(90000);
  async function checkPages() {
    const cards = page.locator("article");
    const links = () =>
      cards.evaluateAll((items) =>
        items.map((item) => item.querySelector("a")!.href),
      );
    const first = await links();
    await page.getByRole("link", { name: "Trang sau" }).click();
    await expect(page.locator('[aria-current="page"]')).toHaveText("2", {
      timeout: 45000,
    });
    await expect(cards).toHaveCount(30);
    expect(new Set([...first, ...(await links())]).size).toBe(60);
    await page.getByRole("link", { name: "Trang trước" }).click();
    await expect(page.locator('[aria-current="page"]')).toHaveText("1");
    expect(await links()).toEqual(first);
  }
  const r = await request.get(
    origin + "/api/catalog?genre=hoat-hinh&country=trung-quoc",
  );
  expect(r.status()).toBe(200);
  const data = await r.json();
  const movies: MovieDetail[] = data.movies;
  console.log(
    "Hoạt hình",
    movies.map((m) => [m.slug, m.country, m.servers?.length]),
  );
  expect(data.totalPages).toBeGreaterThan(1);
  expect(
    movies.every(
      (m) =>
        m.type === "anime" &&
        m.genre === "Hoạt hình" &&
        m.countryNames?.every((c) => [...countries.values()].includes(c)),
    ),
  ).toBeTruthy();
  const film = movies.find(
    (m) => m.slug.startsWith("nguonc-") && m.servers?.length,
  )!;
  expect(film).toBeTruthy();
  expect(movies.every((m) => m.country === "Trung Quốc")).toBe(true);
  await page.goto(origin + "/anime?country=Trung%20Quốc");
  const jp = await request.get(
    origin + "/api/catalog?genre=hoat-hinh&country=nhat-ban",
  );
  const titles: MovieDetail[] = (await jp.json()).movies;
  expect(titles.length).toBeGreaterThan(0);
  expect(
    titles.every((m) => m.country === "Nhật Bản" && m.type === "anime"),
  ).toBe(true);
  await expect(page.locator("article")).toHaveCount(30, { timeout: 45000 });
  await checkPages();
  for (const m of titles)
    await expect(
      page.locator('article a[href="/movie/' + m.slug + '"]').first(),
    ).toBeVisible();
  await expect(page.locator('select[aria-label="Quốc gia"]')).toHaveCount(0);
  await page.goto(origin + "/hoathinh3d");
  await expect(page.locator("h1")).toHaveText("Hoạt hình 3D");
  await expect(page.locator("article")).toHaveCount(30, { timeout: 45000 });
  await checkPages();
  await page
    .locator('article a[href="/movie/' + film.slug + '"]')
    .first()
    .click();
  await expect(page.locator("main h1")).toBeVisible();
  await page
    .locator('main a[href="/watch/' + film.slug + '"]')
    .first()
    .click();
  await expect(page.locator("iframe")).toHaveAttribute(
    "src",
    film.servers![0].episodes[0].url,
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin + "/hoathinh3d?page=2");
  await expect(page.locator("article")).toHaveCount(30, { timeout: 45000 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBe(0);
});
test("Phim bộ • hai trang 30 phim khác nhau và chỉ hai quốc gia", async ({
  page,
}) => {
  test.skip(!live);
  test.setTimeout(120000);
  const films = new Map<string, MovieDetail>();
  page.on("response", async (response) => {
    if (
      new URL(response.url()).searchParams.get("type") === "series" &&
      response.ok()
    ) {
      const result = await response.json();
      for (const m of result.movies) films.set(m.slug, m);
    }
  });
  await page.goto(origin + "/series");
  const cards = page.locator("article");
  const collect = async () => {
    await expect(cards).toHaveCount(30, { timeout: 45000 });
    const slugs = await cards.evaluateAll((items) =>
      items.map((item) =>
        item.querySelector("a")!.getAttribute("href")!.split("/").pop()!,
      ),
    );
    for (const slug of slugs) {
      const m = films.get(slug)!;
      expect(m.type).toBe("series");
      expect(
        m.countryNames?.every((c) => ["Trung Quốc", "Hàn Quốc"].includes(c)),
      ).toBe(true);
      expect(m.genre).not.toMatch(/hoạt hình|anime/i);
    }
    return slugs;
  };
  const first = await collect();
  const filters = page.locator('select[aria-label="Quốc gia"] option');
  expect(await filters.allTextContents()).toEqual([
    "Quốc gia",
    "Trung Quốc",
    "Hàn Quốc",
  ]);
  await page.getByRole("link", { name: "Trang sau" }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.locator('[aria-current="page"]')).toHaveText("2", {
    timeout: 45000,
  });
  const second = await collect();
  expect(new Set([...first, ...second]).size).toBe(60);
  await page.getByRole("link", { name: "Trang trước" }).click();
  await expect(page.locator('[aria-current="page"]')).toHaveText("1");
  expect(await collect()).toEqual(first);
});
