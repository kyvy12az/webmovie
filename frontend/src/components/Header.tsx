"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, Menu, Heart, Bell, ChevronDown } from "lucide-react";
import { DropdownMenu as MenuRoot } from "radix-ui";
import { useData } from "@/hooks/data";
import { normalize } from "@/services/api-client";
import { matches, options } from "@/services/search.service";
import { useProfileStore, useUIStore, useAuthStore } from "@/stores";
import { Logo, Art } from "./common";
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
function SearchOverlay() {
  const open = useUIStore((s) => s.search),
    [q, set] = useState(""),
    [term, update] = useState(""),
    [index, pick] = useState(-1),
    [movies] = useData("movies"),
    [actors] = useData("actors"),
    [history, save] = useData("searches"),
    router = useRouter();
  useEffect(() => {
    const id = setTimeout(() => update(q), 300);
    return () => clearTimeout(id);
  }, [q]);
  const list = [
    ...movies
      .filter((m) => matches(m, term))
      .slice(0, term ? 4 : 3)
      .map((m) => ["/movie/" + m.slug, m.title, m.cover]),
    ...actors
      .filter((a) => normalize(a.name).includes(normalize(term)))
      .slice(0, term ? 2 : 0)
      .map((a) => ["/actor/" + a.slug, "Diễn viên • " + a.name, a.image]),
  ];
  function go(url: string) {
    if (q.trim()) save([q, ...history.filter((h) => h !== q)].slice(0, 6), "");
    useUIStore.setState({ search: false });
    router.push(url);
  }
  return (
    <Dialog
      title="Tìm kiếm"
      open={open}
      change={(search) => useUIStore.setState({ search })}
    >
      <input
        className="w-full"
        placeholder="Nhập tên phim hoặc diễn viên"
        value={q}
        onChange={(e) => {
          set(e.target.value);
          pick(-1);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter")
            go(list[index]?.[0] || "/search?q=" + encodeURIComponent(q));
          if (e.key === "ArrowDown") pick(Math.min(index + 1, list.length - 1));
          if (e.key === "ArrowUp") pick(Math.max(index - 1, -1));
        }}
      />
      <p>{history.length ? "Gần đây" : "Phổ biến"}</p>
      <div className="row">
        {(history.length
          ? history
          : movies.slice(0, 3).map((m) => m.title)
        ).map((h) => (
          <button key={h} onClick={() => set(h)}>
            {h}
          </button>
        ))}
      </div>
      <p>{term ? "Gợi ý" : "Đang được tìm kiếm"}</p>
      {list.map(([url, name, image], i) => (
        <button
          className={index === i ? "suggestion active" : "suggestion"}
          key={url}
          onClick={() => go(url)}
        >
          <span className="suggestion-image">
            <Art src={image} />
          </span>
          {name}
        </button>
      ))}
      <button
        className="btn"
        onClick={() => go("/search?q=" + encodeURIComponent(q))}
      >
        Xem kết quả
      </button>
    </Dialog>
  );
}
export default function Header() {
  const signedIn = useAuthStore((s) => s.signedIn);
  const p = usePathname(),
    [dark, set] = useState(false),
    [movies] = useData("movies"),
    [notes] = useData("notifications"),
    profile = useProfileStore((s) => s.profiles[s.index]),
    [drawer, toggle] = useState(false);
  useEffect(() => {
    function scroll() {
      set(window.scrollY > 35);
    }
    function shortcut(e: KeyboardEvent) {
      if (e.ctrlKey && e.key === "k") {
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
          <Drop
            label={
              <span className="avatar">
                <Art
                  alt={profile.name}
                  src={"/images/" + profile.avatar + ".webp"}
                />
              </span>
            }
            items={
              signedIn
                ? entries.slice(5)
                : [
                    ["/login", "Đăng nhập"],
                    ["/register", "Đăng ký"],
                    ...entries.slice(5),
                  ]
            }
          />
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
              {!signedIn && (
                <Link href="/login" onClick={() => toggle(false)}>
                  Đăng nhập
                </Link>
              )}
              {entries.map(([u, n]) => (
                <Link key={u} href={u} onClick={() => toggle(false)}>
                  {n}
                </Link>
              ))}
            </Dialog>
          </div>
        </>
      )}
    </header>
  );
}
