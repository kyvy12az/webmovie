import { test, expect } from "@playwright/test";
test.use({ channel: "chrome" });
test("guest cannot sign in by entering an email in storage", async ({
  page,
}) => {
  test.skip(!!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
  await page.addInitScript(() =>
    localStorage.setItem("email", "fake@example.com"),
  );
  await page.goto("http://localhost:3421/login");
  if (await page.locator('script[src*="clerk.browser"]').count()) test.skip();
  await expect(page.getByText("Đăng nhập chưa được cấu hình.")).toBeVisible();
  await expect(page.locator("input[type=password]")).toHaveCount(0);
  await page.goto("http://localhost:3421/profile");
  await expect(
    page.locator("main").getByText("Hồ sơ khách", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("fake@example.com")).toHaveCount(0);
});
