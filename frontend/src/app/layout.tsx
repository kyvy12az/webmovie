import local from "next/font/local";
import "@fontsource-variable/inter/index.css";
import "@fontsource/be-vietnam-pro/400.css";
import "swiper/css";
import "swiper/css/effect-fade";
import "./globals.css";
import "./screens.css";
import Providers from "@/providers";
const inter = local({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  weight: "100 900",
  fallback: ["Inter Variable", "Be Vietnam Pro"],
  adjustFontFallback: false,
  variable: "--inter",
});
export const metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ),
  title: { default: "MoriFlix • Beyond the Screen", template: "%s | MoriFlix" },
  description: "Khám phá phim mới và cùng bạn bè xem từ mọi nơi.",
  twitter: { card: "summary_large_image" },
  openGraph: { images: ["/images/0.webp"] },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={inter.variable}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
