"use client";
import { useState } from "react";
import Link from "next/link";
import { SignOutButton, useClerk } from "@clerk/nextjs";
import {
  Pencil,
  UsersRound,
  Settings,
  UserRound,
  LogOut,
  LogIn,
  History,
  Heart,
  ListVideo,
  Star,
  ChartNoAxesColumn,
  ArrowUpRight,
  ChevronRight,
  Play,
  ShieldCheck,
} from "lucide-react";
import { useAuthStore, useProfileStore } from "@/stores";
import { useData } from "@/hooks/data";
import { Art } from "@/components/common";
import { Continue, MovieCard, Rail } from "@/components/Movies";
import { Edit } from "./Auth";
import "./profile.css";

function AccountButtons() {
  const { openUserProfile } = useClerk();
  return (
    <>
      <button onClick={() => openUserProfile()}>
        <UserRound />
        Tài khoản
      </button>
      <SignOutButton>
        <button className="pf-logout">
          <LogOut />
          Đăng xuất
        </button>
      </SignOutButton>
    </>
  );
}
const tabs = [
  {
    label: "Xem gần đây",
    href: "/history",
    icon: History,
    empty: "Bạn chưa xem phim nào",
    action: "Khám phá phim",
    to: "/home",
  },
  {
    label: "Yêu thích",
    href: "/favorites",
    icon: Heart,
    empty: "Chưa có phim yêu thích",
    action: "Tìm phim để lưu",
    to: "/search",
  },
  {
    label: "Danh sách phát",
    href: "/playlists",
    icon: ListVideo,
    empty: "Bạn chưa tạo danh sách phát",
    action: "Tạo danh sách",
    to: "/playlists",
  },
];
export default function Profile() {
  const { signedIn, email, role } = useAuthStore(),
    { profiles, index } = useProfileStore(),
    profile = profiles[index];
  const [movies, , loading, failed, retry] = useData("movies"),
    [favorites] = useData("favorites"),
    [lists] = useData("playlists"),
    [history] = useData("history"),
    [ratings] = useData("ratings");
  const [section, setSection] = useState(0);
  const bySlug = new Map(movies.map((m) => [m.slug, m]));
  const recent = [...new Set(history.map((h) => h.slug))].flatMap((slug) => {
    const movie = bySlug.get(slug),
      entry = history.find((h) => h.slug === slug);
    return movie && entry ? [{ movie, entry }] : [];
  });
  const saved = favorites.flatMap((s) => bySlug.get(s) ?? []);
  const stats = [
    {
      label: "Phim đã xem",
      value: new Set(history.map((h) => h.slug)).size,
      icon: Play,
      href: "/history",
    },
    {
      label: "Yêu thích",
      value: favorites.length,
      icon: Heart,
      href: "/favorites",
    },
    {
      label: "Danh sách phát",
      value: lists.length,
      icon: ListVideo,
      href: "/playlists",
    },
    {
      label: "Đánh giá",
      value: ratings.length,
      icon: Star,
      href: "/profile/statistics",
    },
  ];
  const tab = tabs[section],
    count = [recent.length, saved.length, lists.length][section];
  const missing =
    section !== 2 && !count && !![history, favorites][section].length;
  return (
    <section className="pf-page">
      <div className="pf-hero">
        <div className="pf-identity">
          <div className="pf-photo">
            <Art
              src={"/images/" + profile.avatar + ".webp"}
              alt={profile.name}
              hero
            />
          </div>
          <div className="pf-bio">
            <div className="pf-status">
              {role !== "user" && <ShieldCheck />}
              {role === "admin"
                ? "Quản trị viên"
                : role === "moderator"
                  ? "Kiểm duyệt viên"
                  : signedIn
                    ? "Thành viên"
                    : "Hồ sơ khách"}
            </div>
            <h1>{profile.name}</h1>
            {email && <p title={email}>{email}</p>}
          </div>
          <div className="pf-primary">
            <Edit
              key={profile.name + profile.avatar}
              index={index}
              label={
                <>
                  <Pencil />
                  Chỉnh sửa hồ sơ
                </>
              }
            />
            <Link href="/profiles">
              <UsersRound />
              Đổi hồ sơ
            </Link>
          </div>
        </div>
        <div className="pf-tools">
          <Link href="/settings">
            <Settings />
            Cài đặt
          </Link>
          {signedIn ? (
            <AccountButtons />
          ) : (
            <Link href="/login">
              <LogIn />
              Đăng nhập
            </Link>
          )}
        </div>
      </div>
      <div className="pf-body">
        <div className="pf-stats">
          {stats.map(({ label, value, icon: Icon, href }) => (
            <Link key={label} href={href}>
              <span>
                <Icon />
              </span>
              <div>
                <b>{value}</b>
                <small>{label}</small>
              </div>
              <ArrowUpRight className="pf-arrow" />
            </Link>
          ))}
        </div>
        <div className="pf-heading">
          <h2>Thư viện của tôi</h2>
          <Link href="/profile/statistics">
            <ChartNoAxesColumn />
            Thống kê
            <ChevronRight />
          </Link>
        </div>
        <div className="pf-tabs">
          {tabs.map(({ label, icon: Icon }, i) => (
            <button
              key={label}
              aria-pressed={i === section}
              onClick={() => setSection(i)}
            >
              <Icon />
              {label}
            </button>
          ))}
        </div>
        {count ? (
          <>
            {section === 0 ? (
              <div className="pf-recent">
                {recent.slice(0, 4).map(({ movie, entry }) => (
                  <Continue key={movie.slug} m={movie} h={entry} />
                ))}
              </div>
            ) : section === 1 ? (
              <div className="gridMovies">
                {saved.slice(0, 6).map((m) => (
                  <MovieCard key={m.slug} m={m} />
                ))}
              </div>
            ) : (
              <div className="pf-recent">
                {lists.slice(0, 4).map((list, i) => {
                  const cover = list.movies
                    .map((s) => bySlug.get(s))
                    .find(Boolean);
                  return (
                    <Link
                      className="pf-list"
                      key={list.name}
                      href={"/playlists#playlist-" + i}
                    >
                      <Art src={cover?.cover || "/images/waves.webp"} />
                      <span>
                        <ListVideo />
                        <b>{list.name}</b>
                        <small>{list.movies.length} phim</small>
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
            <Link className="pf-all" href={tab.href}>
              Xem tất cả <ChevronRight />
            </Link>
          </>
        ) : (
          <div className="pf-empty" role="status">
            <span>
              <tab.icon />
            </span>
            <div>
              <b>
                {missing
                  ? loading
                    ? "Đang tải phim…"
                    : "Chưa tải được phim đã lưu"
                  : tab.empty}
              </b>
              <p>
                {missing
                  ? "Bạn có thể tải lại danh mục phim."
                  : section === 0
                    ? "Phim bạn xem sẽ xuất hiện ở đây để bạn dễ dàng xem tiếp."
                    : section === 1
                      ? "Nhấn biểu tượng trái tim trên phim để lưu vào thư viện."
                      : "Gom những bộ phim bạn thích vào từng danh sách riêng."}
              </p>
            </div>
            {missing ? (
              <button disabled={loading} onClick={() => void retry()}>
                Thử lại
              </button>
            ) : (
              <Link href={tab.to}>
                {tab.action}
                <ChevronRight />
              </Link>
            )}
          </div>
        )}
        {failed && !missing && (
          <button onClick={() => void retry()}>Tải lại gợi ý phim</button>
        )}
        <Rail
          title="Khám phá thêm"
          items={movies
            .filter(
              (m) =>
                !favorites.includes(m.slug) &&
                !history.some((h) => h.slug === m.slug),
            )
            .slice(0, 12)}
        />
      </div>
    </section>
  );
}
