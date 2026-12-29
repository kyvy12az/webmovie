import { test, expect } from "@playwright/test";
const base = "http://localhost:3421";
test.use({ channel: "chrome" });
test("compact account menu and guest restrictions", async ({
  page,
  request,
}) => {
  test.setTimeout(75000);
  await page.goto(base + "/home", { waitUntil: "domcontentloaded" });
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page
      .getByRole("button", { name: "Menu tài khoản" })
      .click({ timeout: 20000 });
    const menu = page.locator(".um-panel").first();
    await expect(menu).toBeVisible();
    expect(
      await menu.evaluate(
        (el) =>
          el.scrollHeight <= el.clientHeight &&
          el.getBoundingClientRect().left >= 0 &&
          el.getBoundingClientRect().right <= innerWidth,
      ),
    ).toBe(true);
    await expect(menu.locator(".um-grid a")).toHaveCount(3);
    await expect(menu.locator('a[href^="/admin"]')).toHaveCount(0);
    await page.keyboard.press("Escape");
  }
  const response = await request.get(base + "/admin/users", {
    maxRedirects: 0,
  });
  expect([302, 307, 308]).toContain(response.status());
  const hook = await request.post(base + "/api/webhooks/clerk", {
    data: { type: "user.updated" },
  });
  expect([400, 503]).toContain(hook.status());
});
