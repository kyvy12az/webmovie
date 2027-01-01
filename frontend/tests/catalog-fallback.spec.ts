import { test, expect } from "@playwright/test";
test.use({ channel: "chrome" });
test("home and movie detail survive a catalog 502", async ({ page }) => {
  test.setTimeout(90000);
  const base = "http://localhost:3421";
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/api/catalog?*", (route) =>
    route.fulfill({ status: 502 }),
  );
  await page.goto(base + "/home");
  await expect(page.locator(".hero h1")).toBeVisible({ timeout: 40000 });
  await page.goto(base + "/movie/nguonc-tien-nghich");
  await expect(page.locator(".hero h1")).toContainText(/tiên nghịch/i, {
    timeout: 30000,
  });
  expect(errors).toEqual([]);
});
test("a complete outage keeps the header and retry button available", async ({
  page,
}) => {
  await page.route("**/api/catalog?*", (route) =>
    route.fulfill({ status: 502 }),
  );
  await page.route("https://phim.nguonc.com/api/**", (route) => route.abort());
  await page.goto("http://localhost:3421/home");
  await expect(page.getByRole("button", { name: "Thử lại" })).toBeVisible({
    timeout: 20000,
  });
  await expect(page.locator("header")).toBeVisible();
});
