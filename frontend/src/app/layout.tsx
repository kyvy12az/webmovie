import { ClerkProvider } from "@clerk/nextjs";
import { viVN } from "@clerk/localizations";
import local from "next/font/local";
import "@fontsource-variable/inter/index.css";
import "@fontsource/be-vietnam-pro/400.css";
import "swiper/css";
import "swiper/css/effect-fade";
import "./globals.css";
import "./screens.css";
import "./community.css";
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
      <head>
        <link rel="preconnect" href="https://img.nguonc.com" />
        <link rel="preconnect" href="https://vsmov.com" />
      </head>
      <body>
        {process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ? (
          <ClerkProvider
            localization={viVN}
            signInUrl="/login"
            signUpUrl="/register"
            signInFallbackRedirectUrl="/profiles"
            signUpFallbackRedirectUrl="/profiles"
            afterSignOutUrl="/home"
          >
            <Providers>{children}</Providers>
          </ClerkProvider>
        ) : (
          <Providers>{children}</Providers>
        )}
      </body>
    </html>
  );
}
