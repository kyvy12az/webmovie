"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { format, subDays, subMonths } from "date-fns";
import { useProfileStore, useSettingsStore, useAuthStore } from "@/stores";
import {
  useMovies,
  useFavorites,
  usePlaylists,
  useWatchHistory,
  useNotifications,
} from "@/hooks/catalog";
import { useData, useDominantColor } from "@/hooks/data";
import { Grid, Continue, PlaylistButton } from "@/components/Movies";
import { links, logout } from "@/components/Header";
import { Art, Empty } from "@/components/common";
import { Confirm, Dialog } from "@/components/ui/dialog";
import { Edit } from "./Auth";
export const Chart = dynamic(() => import("@/components/Chart"), {
  ssr: false,
});
export default function Library() {
  const router = useRouter();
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
    color = useDominantColor(avatar);
  const favorites = movies.filter((m) => fav.includes(m.slug));
  const total = history.reduce((n, h) => n + h.time, 0);
  return (
    <section className="page library">
      <strong>THƯ VIỆN CÁ NHÂN</strong>
      <h1>{links[page]}</h1>
      <div className="row my-6">
        {Object.keys(links)
          .slice(7, 14)
          .map((p) => (
            <Link className={page === p ? "active" : ""} href={"/" + p} key={p}>
              {links[p]}
            </Link>
          ))}
      </div>
      {page === "profile" && (
        <>
          <div
            className="panel row"
            style={{
              background:
                "linear-gradient(110deg," + color + ",var(--surface))",
            }}
          >
            <div className="portrait">
              <Art src={avatar} />
            </div>
            <div>
              <h2>{profile.name}</h2>
              <p>{email || "Khách"}</p>
              <Edit key={profile.name + profile.avatar} index={index} />{" "}
              <button
                onClick={() => {
                  logout();
                  router.push("/");
                }}
              >
                Đăng xuất
              </button>
            </div>
          </div>
          <h2>Phim yêu thích</h2>
          <Grid items={favorites} />
        </>
      )}
      {page === "favorites" && <Grid items={favorites} />}
      {page === "history" &&
        (history.length ? (
          <>
            <Confirm label="Xóa lịch sử" action={() => clear([])} />
            <div className="tiles my-6">
              {history.map((h) => {
                const m = movies.find((a) => a.slug === h.slug);
                return m ? (
                  <Continue key={h.slug + h.episode} h={h} m={m} />
                ) : null;
              })}
            </div>
          </>
        ) : (
          <Empty />
        ))}
      {page === "playlists" && (
        <>
          <PlaylistButton />
          {lists.map((a, i) => (
            <section key={a.name}>
              <div className="row">
                <h2>{a.name}</h2>
                <Dialog
                  title="Đổi tên"
                  trigger={<button onClick={() => change(a.name)}>Sửa</button>}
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
                <Confirm action={() => save(lists.filter((_, j) => j !== i))} />
              </div>
              <Grid items={movies.filter((m) => a.movies.includes(m.slug))} />
            </section>
          ))}
        </>
      )}
      {page === "notifications" && (
        <>
          <button
            onClick={() => mark(notes.map((n) => ({ ...n, read: true })))}
          >
            Đọc tất cả
          </button>
          {notes.map((n) => (
            <div key={n.text} className="panel row justify-between">
              {n.text}
              <button
                disabled={n.read}
                onClick={() =>
                  mark(notes.map((a) => (a === n ? { ...n, read: true } : a)))
                }
              >
                {n.read ? "Đã đọc" : "Đánh dấu đã đọc"}
              </button>
            </div>
          ))}
        </>
      )}
      {page === "settings" && (
        <div className="stack">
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
            Tốc độ{" "}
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
          <div className="tiles">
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
          <select onChange={(e) => set(+e.target.value)}>
            <option value="7">Tuần</option>
            <option value="30">Tháng</option>
            <option value="12">Năm</option>
          </select>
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
        </>
      )}
    </section>
  );
}
