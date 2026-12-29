import { test, expect } from "@playwright/test";
const base = process.env.MORI_TEST_URL || "http://localhost:3421";
test.use({ channel: "chrome" });
test("compact account menu and guest restrictions", async ({
  page,
  request,
}) => {
  test.setTimeout(75000);
  await page.goto(base + "/home", { waitUntil: "domcontentloaded" });
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 800 });
    const mobile = width === 390;
    if (mobile) await expect(page.locator("header .um-trigger")).toBeHidden();
    await page
      .getByRole("button", {
        name: mobile ? "Menu" : "Menu tài khoản",
        exact: true,
      })
      .click({ timeout: 20000 });
    const menu = page.locator(mobile ? ".drawer" : ".um-panel").first();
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
    if (mobile) {
      await expect(menu.locator(".um-head .avatar")).toBeVisible();
      await menu.locator('a[href="/history"]').click();
      await expect(menu).toBeHidden();
      await expect(page).toHaveURL(/\/history$/);
    } else await page.keyboard.press("Escape");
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
