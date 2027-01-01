"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Search, Menu, Heart, Bell, ChevronDown } from "lucide-react";
import { DropdownMenu as MenuRoot } from "radix-ui";
import { useData } from "@/hooks/data";
import SearchOverlay from "./SearchOverlay";
import { options } from "@/services/search.service";
import { useUIStore, useAuthStore } from "@/stores";
import UserMenu from "./UserMenu";
import { Logo } from "./common";
import { Dialog } from "./ui/dialog";
export const links: Record<string, string> = {
  home: "Trang chủ",
  series: "Phim bộ",
  anime: "Anime",
  genres: "Thể loại",
  countries: "Quốc gia",
  trending: "Thịnh hành",
  favorites: "Yêu thích",
  history: "Lịch sử",
  playlists: "Danh sách phát",
  profile: "Hồ sơ",
  "profile/statistics": "Thống kê",
  settings: "Cài đặt",
  notifications: "Thông báo",
  "ai-assistant": "Trợ lý AI",
  mood: "Tâm trạng",
  "watch-party": "Xem chung",
  universe: "Vũ trụ phim",
  profiles: "Đổi hồ sơ",
  admin: "Quản trị",
  hoathinh3d: "Hoạt hình 3D",
};
function Drop({ label, items }: { label: React.ReactNode; items: string[][] }) {
  return (
    <MenuRoot.Root>
      <MenuRoot.Trigger>{label}</MenuRoot.Trigger>
      <MenuRoot.Portal>
        <MenuRoot.Content className="drop" sideOffset={10}>
          {items.map(([url, name]) => (
            <MenuRoot.Item key={name} asChild>
              <Link href={url}>{name}</Link>
            </MenuRoot.Item>
          ))}
        </MenuRoot.Content>
      </MenuRoot.Portal>
    </MenuRoot.Root>
  );
}
export default function Header() {
  const signedIn = useAuthStore((s) => s.signedIn);
  const p = usePathname(),
    [dark, set] = useState(false),
    [movies] = useData("movies"),
    [notes] = useData("notifications"),
    [drawer, toggle] = useState(false);
  useEffect(() => {
    function scroll() {
      set(window.scrollY > 35);
    }
    function shortcut(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        useUIStore.setState({ search: true });
      }
    }
    scroll();
    window.addEventListener("scroll", scroll);
    window.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("keydown", shortcut);
    };
  }, []);
  const entries = Object.entries(links).map(([a, b]) => ["/" + a, b]);
  return (
    <header className={dark ? "scrolled" : ""}>
      <Logo />
      {["/", "/login", "/register", "/forgot-password", "/profiles"].includes(
        p,
      ) ? (
        p !== "/" ? null : (
          <Link
            className="btn secondary ml-auto"
            href={signedIn ? "/profile" : "/login"}
          >
            {signedIn ? "Hồ sơ" : "Đăng nhập"}
          </Link>
        )
      ) : (
        <>
          <nav>
            {[...entries.slice(0, 3), ["/hoathinh3d", links.hoathinh3d]].map(
              ([u, n]) => (
                <Link className={u === p ? "active" : ""} href={u} key={u}>
                  {n}
                </Link>
              ),
            )}
            {(["genre", "country"] as const).map((k, i) => {
              const [u, n] = entries[3 + i];
              return (
                <Drop
                  key={k}
                  label={
                    <>
                      {n}
                      <ChevronDown size={14} />
                    </>
                  }
                  items={[
                    [u, "Tất cả"],
                    ...options(movies, k).map((s) => [
                      u + "?" + k + "=" + encodeURIComponent(s),
                      s,
                    ]),
                  ]}
                />
              );
            })}
          </nav>
          <button
            aria-label="Tìm kiếm"
            className="ml-auto"
            onClick={() => useUIStore.setState({ search: true })}
          >
            <Search size={19} />
            <span className="wide">Tìm kiếm</span>
          </button>
          <SearchOverlay />
          <div className="wide row">
            <Drop
              label={
                <Bell
                  aria-label="Thông báo"
                  className={notes.some((n) => !n.read) ? "active" : ""}
                />
              }
              items={[
                ["/notifications", "Tất cả thông báo"],
                ...notes
                  .filter((n) => !n.read)
                  .map((n) => ["/notifications", n.text]),
              ]}
            />
            <Link aria-label="Yêu thích" href="/favorites">
              <Heart />
            </Link>
          </div>
          <UserMenu />
          <div className="mobile">
            <Dialog
              title="MoriFlix"
              open={drawer}
              change={toggle}
              drawer
              trigger={
                <button aria-label="Menu">
                  <Menu />
                </button>
              }
            >
              <UserMenu closeDrawer={() => toggle(false)} />
            </Dialog>
          </div>
        </>
      )}
    </header>
  );
}
