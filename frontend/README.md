# MoriFlix • Beyond the Screen

## Danh mục phim trực tuyến

Mặc định Next.js lấy dữ liệu từ [Nguồn C](https://phim.nguonc.com/api-document) và [VSMov](https://vsmov.com/api-document) qua /api/catalog. Cần kết nối Internet. Giá trị NEXT_PUBLIC_MOVIE_SOURCE=demo chuyển sang dữ liệu mẫu sau khi khởi động lại hoặc build lại. NEXT_PUBLIC_USE_MOCK điều khiển các dịch vụ tài khoản và thư viện riêng.

- Nguồn C hỗ trợ Trung Quốc, Hàn Quốc và Nhật Bản. VSMov giữ bộ lọc phim bộ Trung Quốc và Hàn Quốc. Phim có quốc gia ngoài phạm vi nguồn tương ứng bị loại.
- /hoathinh3d chỉ hiển thị hoạt hình Trung Quốc. /anime chỉ hiển thị hoạt hình Nhật Bản. Nhãn này có thể gồm cả 2D. Thử /hoathinh3d?page=2 hoặc /api/catalog?genre=hoat-hinh.
- Mỗi trang tối đa 30 phim. Danh sách có thể ngắn hơn sau khi kiểm tra quốc gia và loại trùng theo tên, năm, quốc gia chính và loại phim. Nếu một nguồn bị lỗi, ứng dụng vẫn hiển thị kết quả từ nguồn còn lại. Dữ liệu API được lưu đệm 15 phút.
- Đường dẫn phim Nguồn C có tiền tố nguonc-. Trình phát nhúng do nhà cung cấp quản lý. Lịch sử lưu tập đã mở. Các điều khiển và vị trí phát theo giây của trình phát demo không áp dụng cho iframe.

Frontend tiếng Việt chạy độc lập. Dự án dùng Next.js App Router, TypeScript strict, Tailwind CSS, các thành phần UI theo cấu trúc shadcn/ui với Radix, Lucide, GSAP, Swiper, Motion, Zustand, TanStack Query, React Hook Form, Zod, HLS.js, node-vibrant, Recharts và React Flow.

## Khởi động

Đã dùng Node.js 24 và pnpm 11. Từ thư mục gốc của repo chạy

```sh
cd frontend
pnpm install --frozen-lockfile
pnpm dev
```

Mở http://localhost:3000 hoặc vào thẳng /home. Không cần khóa API. Có thể nhập demo@example.com và mật khẩu mẫu 12345678. Chỉ kiểm tra định dạng, không tạo tài khoản thật. Không nhập mật khẩu thật. Nút Google cũng là bản mô phỏng.

## Kiểm tra

```sh
pnpm lint
pnpm exec tsc --noEmit
pnpm build
pnpm exec playwright test --workers=1
pnpm start
```

Kiểm thử dùng Chrome đã cài trên máy và tự chạy bản production tại 127.0.0.1 cổng 3421. Kết quả và ảnh chụp nằm ở test-results. Không cần mở dev server khi chạy test.

## Màn hình

| Nhóm | Đường dẫn |
|---|---|
| Bắt đầu | / · /login · /register · /forgot-password · /profiles |
| Khám phá | /home · /movies · /series · /anime · /genres · /countries · /trending · /search?q=chan+troi |
| Phim | /movie/[slug] · /actor/[slug] · /watch/[slug]?ep=1-1 |
| Cá nhân | /favorites · /history · /playlists · /profile · /profile/statistics · /settings · /notifications |
| Gợi ý | /ai-assistant · /mood |
| Cộng đồng | /watch-party · /watch-party/create · /watch-party/[roomId] · /universe |
| Quản trị | /admin · /admin/movies · /admin/users · /admin/comments · /admin/analytics |

Màn hình thứ 35 là tìm kiếm nhanh. Nhấn kính lúp hoặc Ctrl+K trong khu vực chính. Dùng mũi tên, Enter và Esc. Ví dụ có thể mở /movie/chan-troi-do, /actor/minh-anh, /watch/mua-thang-tu?ep=1-2 và /watch-party/MORI0.

Trong trình phát, dùng Space hoặc K để phát và dừng, trái/phải để tua, lên/xuống để chỉnh âm lượng, M để tắt tiếng, C để đổi phụ đề, F để toàn màn hình, T để đổi chế độ rạp. Bấm nút phát sau khi mở tập. Nguồn thử chung là hoạt cảnh Mandelbrot 36 giây tạo bằng FFmpeg với tiếng nền tổng hợp và phụ đề WebVTT mẫu. Thông tin chất lượng trong danh mục là dữ liệu phim giả lập, trình phát hiển thị độ phân giải thật. Có thể đổi URL nguồn MP4 hoặc HLS trong /admin/movies. Nguồn ngoài phải cho phép trình duyệt truy cập.

## Mã nguồn và cấu hình

- src/app chứa layout, metadata, route groups và các trạng thái lỗi.
- src/features chứa màn hình theo tính năng. src/components chứa header, thẻ phim, player, đồ thị, biểu đồ và UI dùng chung.
- src/types khai báo mô hình. src/mocks tạo dữ liệu. src/services/api-client.ts cung cấp get, put, read. src/hooks/data.ts cung cấp truy vấn generic, invalidation và cache màu.
- src/stores quản lý trạng thái trình phát, tài khoản, hồ sơ, cài đặt và giao diện. src/providers khởi tạo QueryClient, Motion và Sonner.
- public/images, public/videos và public/subtitles chứa tài nguyên cục bộ. Ảnh nền, poster Chân trời đỏ và ảnh hậu trường được xuất từ thiết kế MoriFlix trên Figma. Các phim khác sử dụng ảnh minh họa.

## Clerk và Supabase

1. Sao chép .env.example thành .env.local nếu chưa có. Dùng khóa từ cùng một ứng dụng Clerk cho NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY và CLERK_SECRET_KEY. Chỉ dùng khóa công khai của Supabase cho NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY và đặt NEXT_PUBLIC_SUPABASE_URL theo dự án.
2. Trong Clerk bật tích hợp Supabase để phiên có role authenticated. Trong Supabase → Authentication → Third-Party Auth thêm Clerk với đúng Clerk domain. Xem https://supabase.com/docs/guides/auth/third-party/clerk
3. Với database mới, chạy các file SQL trong supabase/migrations theo thứ tự thời gian. Kiểm thử bằng node --test tests/account.test.mjs tests/community.test.mjs.
4. Đặt cùng tên biến trong Vercel và build lại. Dùng khóa production cùng NEXT_PUBLIC_SITE_URL=https://moriflix.kyvydev.software cho production. Luôn giữ CLERK_SECRET_KEY phía máy chủ.
5. Thử /register, /login, chọn hồ sơ, lưu phim, đăng xuất trong /profile và đăng nhập lại trên thiết bị khác. Không có khóa Clerk thì ứng dụng chỉ hỗ trợ khách. Dữ liệu khách không được tự động chuyển sang tài khoản.

## Vận hành tài khoản và cộng đồng

- Sau khi deploy, thêm endpoint https://moriflix.kyvydev.software/api/webhooks/clerk trong Clerk cho user.created, user.updated và user.deleted. Đặt CLERK_WEBHOOK_SIGNING_SECRET từ endpoint đó và SUPABASE_SECRET_KEY của đúng dự án trong biến môi trường máy chủ Vercel, rồi redeploy. Không dùng tiền tố NEXT_PUBLIC_ cho hai khóa này. Gửi thử sự kiện user.updated và kiểm tra mã 204. Nếu chưa cấu hình, webhook trả 503, tài khoản được tạo khi đăng nhập nhưng chưa đồng bộ tên/email từ Clerk. Các tài khoản cũ cần phát lại user.updated để điền thông tin.
- Chỉ dùng SQL Editor với quyền chủ dự án để khởi tạo admin đầu tiên sau khi xác minh ID trong Clerk. Chạy UPDATE mori.users SET role='admin' WHERE id='CLERK_USER_ID' AND NOT disabled RETURNING id; rồi tải lại trang. Sau đó cấp quyền qua /admin/users. Moderator chỉ truy cập /admin/comments. Các trang quản trị phim và tổng quan vẫn là bản mẫu.
- Dữ liệu nằm trong schema mori riêng tư. Tài khoản truy cập qua các hàm mori_library và mori_social. Không đưa schema mori vào danh sách schema công khai của API. Bảng mori_data cũ giữ để đối chiếu. Khi chuyển đổi chỉ có dữ liệu hồ sơ. Cần chuyển riêng các nhóm khác nếu áp dụng trên dự án khác có dữ liệu.
- Thư viện, cài đặt và lịch sử tách theo hồ sơ đăng nhập. Mỗi nhóm tối đa 2 MiB. Làm mới khi quay lại cửa sổ hoặc mỗi 60 giây khi mở. Khi xung đột phiên bản, tải lại trước khi lưu lại. Hồ sơ đang chọn lưu riêng theo tab. Điểm và lượt thích tính theo tài khoản. Tên và avatar hồ sơ được hiển thị công khai khi bình luận.
- Lượt xem tính khi tài khoản đăng nhập mở trang xem 15 giây và tab đang hiển thị lúc ghi nhận. Mỗi phim tính tối đa một lần mỗi tài khoản trong từng khung 30 phút. Đây là thống kê mở trang, không xác minh video trong iframe đã phát. Xếp hạng theo ngày, tuần, tháng tại Asia/Ho_Chi_Minh. Trình phát HTML5 lưu giây xem, iframe ngoài chỉ hỗ trợ lịch sử theo tập.

## Giới hạn demo

- 64 mục gồm 16 nhóm phim, phần tiếp theo và ngoại truyện, dùng lại một số poster và chân dung. Một số số liệu, thứ hạng và quan hệ phim chỉ để minh họa.
- Dữ liệu khách lưu theo trình duyệt. Trợ lý lọc từ khóa cục bộ. Phòng và tin nhắn mô phỏng không kết nối nhiều người, không dùng camera hay mic. Cần tích hợp dịch vụ AI, Socket.IO và hạ tầng video sau này.
- Bố cục tham chiếu [Figma](https://www.figma.com/design/7t7LI1YWu69aixObGB9JDI). Chưa kiểm tra khớp từng lớp của 35 màn hình.
