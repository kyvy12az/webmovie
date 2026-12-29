import { test, expect } from "@playwright/test";
import { live } from "../src/services/countries";
const base = "http://127.0.0.1:3421";
test.use({ channel: "chrome", viewport: { width: 1440, height: 900 } });
test.setTimeout(240000);
test("routes and widths", async ({ page }) => {
  const errors: string[] = [];
  const first = live
    ? (await (await page.request.get(base + "/api/catalog")).json()).movies[0]
    : null;
  const slug = first?.slug || "chan-troi-do",
    actor = first?.cast[0] || "minh-anh";
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error")
      errors.push(msg.location().url + " " + msg.text().slice(0, 140));
  });
  for (const path of [
    "/",
    "/login",
    "/register",
    "/forgot-password",
    "/profiles",
    "/home",
    "/movies",
    "/series",
    "/anime",
    "/hoathinh3d",
    "/genres",
    "/countries",
    "/trending",
    "/search",
    "/movie/" + slug,
    "/actor/" + actor,
    "/favorites",
    "/history",
    "/playlists",
    "/profile",
    "/profile/statistics",
    "/settings",
    "/notifications",
    "/ai-assistant",
    "/mood",
    "/universe",
    "/watch/" + slug,
    "/watch-party",
    "/watch-party/create",
    "/watch-party/MORI0",
    "/admin",
    "/admin/movies",
    "/admin/users",
    "/admin/comments",
    "/admin/analytics",
  ]) {
    const r = await page.goto(base + path, { waitUntil: "domcontentloaded" });
    expect(r?.status(), path).toBe(200);
    await page.locator("main").waitFor();
    await page.waitForTimeout(500);
    const text = await page.locator("main").innerText();
    console.log(path, text.slice(0, 23));
    expect(text).not.toMatch(/Không thể tải dữ liệu|404 •/);
    if (path === "/" || path === "/home")
      await page.screenshot({
        path: "test-results/" + (path === "/" ? "landing" : "home") + ".jpg",
      });
    for (const width of [1920, 1440, 1366, 1280, 1024, 768, 430, 390, 375]) {
      await page.setViewportSize({ width, height: 850 });
      if (width === 390 && path === "/home")
        await page.screenshot({ path: "test-results/mobile.jpg" });
      const excess = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      if (excess > 1) errors.push(path + " " + width + " +" + excess);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  expect([...new Set(errors)]).toEqual([]);
});
test("library, search, auth, player, admin", async ({ page }) => {
  test.skip(live, "CRUD và trình phát cục bộ cần dữ liệu demo cố định");
  page.on("pageerror", (e) => console.error(e.message));
  await page.goto(base + "/login");
  await page
    .locator("form")
    .getByText("Đăng nhập", { exact: true })
    .last()
    .click();
  await expect(page.getByText("Email không hợp lệ")).toBeVisible();
  await page.getByPlaceholder("Email").fill("demo@example.com");
  await page.getByPlaceholder("Mật khẩu").fill("12345678");
  await page.locator("form button.btn").click();
  await page.waitForURL("**/profiles");
  await page.locator(".portrait").first().click();
  await page.waitForURL("**/home");
  await page.locator('header button[aria-label="Tìm kiếm"]').click();
  await page
    .getByPlaceholder("Nhập tên phim hoặc diễn viên")
    .fill("chan troi do");
  await page.keyboard.press("Enter");
  await page.waitForURL("**/search?q=*");
  await page.locator("article a").first().click();
  await page.waitForURL("**/movie/chan-troi-do");
  await page.locator('main button[aria-label="Yêu thích"]').first().click();
  await page
    .locator('main button[aria-label="Thêm vào danh sách"]')
    .first()
    .click();
  await page.getByPlaceholder("Tên danh sách").fill("Test");
  await page.getByText("Tạo mới").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.reload();
  await expect(
    page.locator('main button[aria-label="Yêu thích"]').first(),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByText("Xem ngay").first().click();
  await page.locator(".middle.btn").click();
  await page.waitForTimeout(1200);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("k");
  expect(
    await page
      .locator("video")
      .evaluate((v) => (v as HTMLVideoElement).currentTime),
  ).toBeGreaterThan(10);
  await page.reload();
  await expect
    .poll(() =>
      page
        .locator("video")
        .evaluate((v) => (v as HTMLVideoElement).currentTime),
    )
    .toBeGreaterThan(10);
  await page.goto(base + "/playlists");
  await expect(page.getByRole("heading", { name: "Test" })).toBeVisible();
  await page.goto(base + "/admin/movies");
  await page.getByText("Thêm phim").click();
  await page.getByPlaceholder("Tên phim").fill("Phim thử");
  await page.getByRole("button", { name: "Lưu" }).click();
  await expect(page.getByText("Phim thử")).toBeVisible();
  await page.getByText("Sửa", { exact: true }).first().click();
  await page.getByPlaceholder("Tên phim").fill("Phim sửa");
  await page.getByRole("button", { name: "Lưu" }).click();
  await expect(page.getByText("Phim sửa")).toBeVisible();
  await page.getByText("Xóa", { exact: true }).first().click();
  await page.getByText("Xác nhận").click();
  await expect(page.getByText("Phim sửa")).toHaveCount(0);
});
test("mobile navigation, filters, chat and room", async ({ page }) => {
  test.skip(live, "Dữ liệu kịch bản demo");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + "/home");
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("dialog").getByText("Phim bộ", { exact: true }).click();
  await page
    .locator('select[aria-label="Thể loại"]')
    .selectOption({ label: "Viễn tưởng" });
  await expect(page).toHaveURL(/genre=/);
  await expect(page.locator("article").first()).toBeVisible();
  await page.goto(base + "/ai-assistant");
  await page.getByPlaceholder("Hỏi Mori về phim…").fill("Phim viễn tưởng");
  await page.getByRole("button", { name: "Gửi", exact: true }).click();
  await expect(page.locator("article").first()).toBeVisible();
  await page.goto(base + "/watch-party/create");
  await page.getByPlaceholder("Tên phòng").fill("Tối thứ bảy");
  await page.getByRole("button", { name: "Tạo phòng" }).click();
  await expect(
    page.getByRole("heading", { name: "Tối thứ bảy" }),
  ).toBeVisible();
  await page.getByPlaceholder("Nhắn tin").fill("Xin chào");
  await page.getByPlaceholder("Nhắn tin").press("Enter");
  await expect(page.getByText("Bạn • Xin chào")).toBeVisible();
});

test("series pagination and country filters", async ({ page }) => {
  test.skip(live, "Kiểm tra số lượng cố định bằng danh mục demo");
  await page.goto(base + "/movies");
  await expect(page).toHaveURL(/\/series$/);
  await expect(page.getByText("Phim lẻ", { exact: true })).toHaveCount(0);
  const cards = page.locator(".gridMovies article");
  await expect(cards).toHaveCount(30);
  const first = await cards.first().locator("a").first().getAttribute("href");
  await page.getByRole("link", { name: "Trang sau" }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(cards).toHaveCount(30);
  await expect(cards.first().locator("a").first()).not.toHaveAttribute(
    "href",
    first!,
  );
  await page.getByRole("link", { name: "Trang 3", exact: true }).click();
  await expect(cards).toHaveCount(4);
  await expect(page.getByRole("button", { name: "Trang sau" })).toBeDisabled();
  const country = page.getByRole("combobox", { name: "Quốc gia" });
  await expect(country.locator("option")).toHaveText([
    "Quốc gia",
    "Trung Quốc",
    "Hàn Quốc",
  ]);
  await country.selectOption({ label: "Hàn Quốc" });
  await expect(page).not.toHaveURL(/page=/);
  await expect(cards).toHaveCount(30);
  await page.getByRole("link", { name: "Trang sau" }).click();
  await expect(cards).toHaveCount(2);
  expect(new URL(page.url()).searchParams.get("country")).toBe("Hàn Quốc");
  await page.reload();
  await expect(cards).toHaveCount(2);
  await page.getByRole("link", { name: "Trang trước" }).click();
  await expect(cards).toHaveCount(30);
});
