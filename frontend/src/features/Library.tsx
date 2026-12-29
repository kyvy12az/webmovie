"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { format, subDays, subMonths } from "date-fns";
import { useProfileStore, useSettingsStore, useAuthStore } from "@/stores";
import {
  useMovies,
  useFavorites,
  usePlaylists,
  useWatchHistory,
  useNotifications,
} from "@/hooks/catalog";
import { useData } from "@/hooks/data";
import { Grid, Continue, PlaylistButton } from "@/components/Movies";
import { SignOutButton, UserButton } from "@clerk/nextjs";
import { links } from "@/components/Header";
import { Art, Empty } from "@/components/common";
import { Confirm, Dialog } from "@/components/ui/dialog";
import { Edit } from "./Auth";
export const Chart = dynamic(() => import("@/components/Chart"), {
  ssr: false,
});
export default function Library() {
  const signedIn = useAuthStore((s) => s.signedIn);
  const page = usePathname().slice(1),
    [movies] = useMovies(),
    [fav] = useFavorites(),
    [lists, save] = usePlaylists(),
    [history, clear] = useWatchHistory(),
    [notes, mark] = useNotifications(),
    [ratings] = useData("ratings"),
    [period, set] = useState(7),
    [rename, change] = useState(""),
    settings = useSettingsStore(),
    { index, profiles } = useProfileStore(),
    email = useAuthStore((s) => s.email),
    profile = profiles[index],
    avatar = "/images/" + profile.avatar + ".webp",
    [kind, selectKind] = useState(""),
    [unread, onlyUnread] = useState(false);
  const favorites = movies.filter((m) => fav.includes(m.slug));
  const total = history.reduce((n, h) => n + h.time, 0);
  const metrics = (
    <div className="tiles metrics">
      {[
        new Set(history.map((h) => h.slug)).size,
        Math.round(total) + " giây",
        fav.length,
        ratings.length,
      ].map((v, i) => (
        <div key={i} className="panel">
          {["Đã xem", "Thời lượng", "Yêu thích", "Đánh giá"][i]}
          <h2>{v}</h2>
        </div>
      ))}
    </div>
  );
  const days = [...new Set(history.map((h) => format(h.date, "dd/MM/yyyy")))];
  const nav = (
    <div className="row my-6 library-links">
      {Object.keys(links)
        .slice(6, 13)
        .map((p) => (
          <Link key={p} className={page === p ? "active" : ""} href={"/" + p}>
            {links[p]}
          </Link>
        ))}
    </div>
  );
  return (
    <section
      className={"page library " + (page === "settings" ? "preferences" : "")}
    >
      {page !== "profile" && (
        <>
          <strong>
            {page === "settings"
              ? "TÀI KHOẢN"
              : page === "notifications"
                ? "HỘP THƯ"
                : "THƯ VIỆN CÁ NHÂN"}
          </strong>
          <h1>
            {page === "favorites"
              ? "Phim yêu thích"
              : page === "history"
                ? "Lịch sử xem"
                : page === "profile/statistics"
                  ? "Thống kê cá nhân"
                  : links[page]}
          </h1>
        </>
      )}
      {page === "settings" && nav}
      {page === "profile" && (
        <>
          <div className="profile-cover row">
            <div className="portrait">
              <Art src={avatar} />
            </div>
            <div>
              <h2>{profile.name}</h2>
              <p>{email || "Khách"}</p>
              <Edit key={profile.name + profile.avatar} index={index} />{" "}
              {signedIn ? (
                <>
                  <UserButton />
                  <SignOutButton>
                    <button>Đăng xuất</button>
                  </SignOutButton>
                </>
              ) : (
                <Link href="/login">Đăng nhập</Link>
              )}
            </div>
          </div>
          {metrics}
          <h2>Xem gần đây</h2>
          <div className="tiles">
            {history.slice(0, 4).map((h) => {
              const m = movies.find((a) => a.slug === h.slug);
              return m ? (
                <Continue key={h.slug + h.episode} h={h} m={m} />
              ) : null;
            })}
          </div>
          <h2>Phim yêu thích</h2>
          <Grid items={favorites} />
        </>
      )}
      {page === "favorites" && (
        <>
          <div className="row film-tabs my-6">
            {["", "series", "anime"].map((v, i) => (
              <button
                key={v}
                onClick={() => selectKind(v)}
                className={kind === v ? "btn" : ""}
              >
                {["Tất cả · " + favorites.length, "Phim bộ", "Anime"][i]}
              </button>
            ))}
          </div>
          <Grid
            key={kind}
            items={favorites.filter((m) => !kind || kind === m.type)}
          />
        </>
      )}
      {page === "history" &&
        (history.length ? (
          <>
            <Confirm label="Xóa lịch sử" action={() => clear([])} />
            {days.map((day) => (
              <section key={day}>
                <h2>
                  {day === format(new Date(), "dd/MM/yyyy")
                    ? "Hôm nay"
                    : day === format(subDays(new Date(), 1), "dd/MM/yyyy")
                      ? "Hôm qua"
                      : day}
                </h2>
                <div className="tiles my-6">
                  {history
                    .filter((h) => format(h.date, "dd/MM/yyyy") === day)
                    .map((h) => {
                      const m = movies.find((a) => a.slug === h.slug);
                      return m ? (
                        <Continue key={h.slug + h.episode} h={h} m={m} />
                      ) : null;
                    })}
                </div>
              </section>
            ))}
          </>
        ) : (
          <Empty />
        ))}
      {page === "playlists" && (
        <>
          <PlaylistButton />
          <div className="album-grid">
            {lists.map((a, i) => (
              <section key={a.name}>
                <details>
                  <summary>
                    <span className="album-art">
                      {a.movies
                        .flatMap((slug) =>
                          movies.filter((m) => m.slug === slug),
                        )
                        .slice(0, 3)
                        .map((m) => (
                          <span key={m.slug}>
                            <Art src={m.poster} />
                          </span>
                        ))}
                    </span>
                    <h2>{a.name}</h2>
                    <small>{a.movies.length} phim　•　Riêng tư</small>
                  </summary>
                  <div className="row">
                    <Dialog
                      title="Đổi tên"
                      trigger={
                        <button onClick={() => change(a.name)}>Sửa</button>
                      }
                    >
                      <input
                        value={rename}
                        onChange={(e) => change(e.target.value)}
                      />
                      <button
                        disabled={
                          !rename.trim() || lists.some((l) => l.name === rename)
                        }
                        onClick={() =>
                          save(
                            lists.map((b) =>
                              b === a ? { ...a, name: rename } : b,
                            ),
                          )
                        }
                      >
                        Lưu
                      </button>
                    </Dialog>
                    <Confirm
                      action={() => save(lists.filter((_, j) => j !== i))}
                    />
                  </div>
                  <Grid
                    items={movies.filter((m) => a.movies.includes(m.slug))}
                  />
                </details>
              </section>
            ))}
          </div>
        </>
      )}
      {page === "notifications" && (
        <>
          <div className="row film-tabs">
            <button
              className={!unread ? "btn" : ""}
              onClick={() => onlyUnread(false)}
            >
              Tất cả
            </button>
            <button
              className={unread ? "btn" : ""}
              onClick={() => onlyUnread(true)}
            >
              Chưa đọc · {notes.filter((n) => !n.read).length}
            </button>
            <button
              onClick={() => mark(notes.map((n) => ({ ...n, read: true })))}
            >
              Đọc tất cả
            </button>
          </div>
          {unread && notes.every((n) => n.read) && <p>Đã đọc hết thông báo.</p>}
          {notes.map((n, i) =>
            unread && n.read ? null : (
              <div key={n.text} className="notice row">
                <span className="portrait">
                  <Art src={"/images/" + [0, 1, 4, 3, 16][i % 5] + ".webp"} />
                </span>
                <div>
                  <b>{n.text}</b>
                  <p>{n.read ? "Đã đọc" : "Mới"}</p>
                </div>
                <button
                  disabled={n.read}
                  onClick={() =>
                    mark(notes.map((a) => (a === n ? { ...n, read: true } : a)))
                  }
                >
                  {n.read ? "Đã đọc" : "Đánh dấu đã đọc"}
                </button>
              </div>
            ),
          )}
        </>
      )}
      {page === "settings" && (
        <div className="stack panel">
          <h2>Phát video</h2>
          {(["auto", "ambient", "cc"] as const).map((k, i) => (
            <label className="panel row justify-between" key={k}>
              {["Tự chuyển tập", "Ánh sáng nền", "Phụ đề tiếng Việt"][i]}
              <input
                type="checkbox"
                checked={settings[k]}
                onChange={() =>
                  useSettingsStore.setState({ [k]: !settings[k] })
                }
              />
            </label>
          ))}
          <label>
            Tốc độ phát{" "}
            <select
              value={settings.speed}
              onChange={(e) =>
                useSettingsStore.setState({ speed: +e.target.value })
              }
            >
              {[0.5, 1, 1.5, 2].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        </div>
      )}
      {page === "profile/statistics" && (
        <>
          <div className="row film-tabs">
            {[7, 30, 12].map((v, i) => (
              <button
                key={v}
                className={period === v ? "btn" : ""}
                onClick={() => set(v)}
              >
                {["7 ngày", "30 ngày", "12 tháng"][i]}
              </button>
            ))}
          </div>
          {metrics}
          <div className="tiles charts">
            <Chart
              title="Hoạt động (giây)"
              data={Array.from({ length: period }, (_, i) => {
                const pattern = period === 12 ? "MM/yyyy" : "dd/MM/yyyy",
                  date = format(
                    (period === 12 ? subMonths : subDays)(
                      new Date(),
                      period - 1 - i,
                    ),
                    pattern,
                  );
                return {
                  name: date.slice(0, 5),
                  value: Math.round(
                    history
                      .filter((h) => format(h.date, pattern) === date)
                      .reduce((n, h) => n + h.time, 0),
                  ),
                };
              })}
            />
            <Chart
              title="Thể loại yêu thích"
              data={[...new Set(favorites.map((m) => m.genre))].map((name) => ({
                name,
                value: favorites.filter((m) => m.genre === name).length,
              }))}
            />
          </div>
        </>
      )}
      {page !== "settings" && nav}
    </section>
  );
}
