"use client";
import { useRef, useState, useEffect } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { FreeMode, Mousewheel, Navigation } from "swiper/modules";
import { Heart, Play, Plus, Info, Star, X } from "lucide-react";
import { motion } from "motion/react";
import { PAGE_SIZE } from "@/services/countries";
import Link from "next/link";
import type { MovieDetail as Film, WatchHistory } from "@/types";
import { useData, useDominantColor } from "@/hooks/data";
import { Dialog } from "./ui/dialog";
import { Art, Empty } from "./common";
export function Like({ m }: { m: Film }) {
  const [ids, save] = useData("favorites"),
    liked = ids.includes(m.slug);
  return (
    <motion.button
      whileTap={{ scale: 0.8 }}
      aria-label="Yêu thích"
      aria-pressed={liked}
      onClick={() =>
        save(liked ? ids.filter((s) => s !== m.slug) : [...ids, m.slug])
      }
    >
      <Heart fill={liked ? "var(--primary)" : "none"} />
    </motion.button>
  );
}
export function PlaylistButton({
  m,
  pin,
}: {
  m?: Film;
  pin?: (a: boolean) => void;
}) {
  const [lists, save] = useData("playlists"),
    [name, set] = useState(""),
    [open, update] = useState(false);
  function show(a: boolean) {
    pin?.(a);
    update(a);
  }
  return (
    <Dialog
      title="Danh sách phát"
      open={open}
      change={show}
      trigger={
        <button aria-label="Thêm vào danh sách">
          <Plus />
          {!m && "Tạo danh sách"}
        </button>
      }
    >
      {m &&
        lists.map((l, i) => (
          <button
            key={l.name}
            onClick={() => {
              save(
                lists.map((a, j) =>
                  i !== j
                    ? a
                    : {
                        ...a,
                        movies: a.movies.includes(m.slug)
                          ? a.movies.filter((s) => s !== m.slug)
                          : [...a.movies, m.slug],
                      },
                ),
              );
              show(false);
            }}
          >
            {l.movies.includes(m.slug) ? "Bỏ khỏi " : "Thêm vào "}
            {l.name}
          </button>
        ))}
      <input
        placeholder="Tên danh sách"
        value={name}
        onChange={(e) => set(e.target.value)}
      />
      <button
        className="btn"
        disabled={!name.trim() || lists.some((l) => l.name === name.trim())}
        onClick={() => {
          save([...lists, { name: name.trim(), movies: m ? [m.slug] : [] }]);
          show(false);
          set("");
        }}
      >
        Tạo mới
      </button>
    </Dialog>
  );
}
export function Meta({ m }: { m: Film }) {
  return (
    <div className="row meta">
      <span>
        <Star size={16} fill="currentColor" />
        {m.rating || "—"}
      </span>
      <span>{m.year}</span>
      <span>{m.duration ? m.duration + " phút" : "Đang cập nhật"}</span>{" "}
      {!m.servers && <small>T16</small>}
      <small>{m.source.quality}</small>
      {m.genre}
    </div>
  );
}
export function Actions({ m }: { m: Film }) {
  return (
    <div className="row">
      {m.servers?.length === 0 ? (
        <small>Chưa có nguồn phát</small>
      ) : (
        <Link className="btn" href={"/watch/" + m.slug}>
          <Play fill="currentColor" />
          Xem ngay
        </Link>
      )}
      <Link className="btn secondary" href={"/movie/" + m.slug}>
        <Info />
        Thông tin phim
      </Link>
      <Like m={m} />
    </div>
  );
}
function Preview({
  m,
  active,
  pin,
}: {
  m: Film;
  active: boolean;
  pin: (a: boolean) => void;
}) {
  const color = useDominantColor(active ? m.poster : "");
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="preview"
      hidden={!active}
      style={{
        background: "linear-gradient(transparent," + color + " 58%,#09090d)",
      }}
    >
      {active && m.source.url && (
        <video
          className="absolute inset-0 object-cover w-full h-full opacity-25 pointer-events-none -z-10"
          muted
          autoPlay
          playsInline
          src={m.source.url}
        />
      )}
      <b>{m.title}</b>
      <small>
        {m.year} · {m.genre}
      </small>
      <div className="row">
        <Link
          aria-label="Phát"
          href={(m.servers?.length === 0 ? "/movie/" : "/watch/") + m.slug}
        >
          <Play />
        </Link>
        <Like m={m} />
        <PlaylistButton m={m} pin={pin} />
      </div>
    </motion.div>
  );
}
export function MovieCard({ m }: { m: Film }) {
  const [pinned, pin] = useState(false),
    [over, set] = useState(false),
    [open, show] = useState(false),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <article>
      <div
        className="poster"
        onMouseEnter={() => {
          if (matchMedia("(hover:hover)").matches)
            timer.current = setTimeout(() => set(true), 400);
        }}
        onMouseLeave={() => {
          clearTimeout(timer.current);
          set(false);
        }}
      >
        <Link className="absolute inset-0" href={"/movie/" + m.slug}>
          <Art src={m.poster} alt={m.title} />
          <span className="rating">
            <Star size={13} fill="currentColor" />
            {m.rating || "—"}
          </span>
        </Link>
        {(over || pinned) && <Preview m={m} active={over} pin={pin} />}
      </div>
      <div className="row justify-between flex-nowrap!">
        <Link className="truncate" href={"/movie/" + m.slug}>
          {m.title}
        </Link>
      </div>
      <span className="sr-only">{m.original}</span>
      <small>
        {m.year} • {m.genre}
      </small>
      <Dialog
        open={open}
        change={show}
        title={m.title}
        trigger={
          <button className="quick" aria-label={"Xem nhanh " + m.title}>
            <Plus size={16} />
          </button>
        }
      >
        <div className="tile">
          <Art src={m.cover} />
        </div>
        <Meta m={m} />
        <p>{m.description}</p>
        <Actions m={m} />
        <PlaylistButton m={m} />
      </Dialog>
    </article>
  );
}
export function Grid({ items }: { items: Film[] }) {
  const [index, setIndex] = useState(0);
  const count = Math.ceil(items.length / PAGE_SIZE);
  const page = Math.min(index, Math.max(0, count - 1));
  return items.length ? (
    <>
      <div className="gridMovies">
        {items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((m) => (
          <MovieCard key={m.slug} m={m} />
        ))}
      </div>
      {count > 1 && (
        <div className="pagination">
          <button disabled={!page} onClick={() => setIndex(page - 1)}>
            Trước
          </button>
          <span>
            Trang {page + 1} / {count}
          </span>
          <button
            disabled={page + 1 >= count}
            onClick={() => setIndex(page + 1)}
          >
            Sau
          </button>
        </div>
      )}
    </>
  ) : (
    <Empty />
  );
}
export function Continue({ h, m }: { h: WatchHistory; m: Film }) {
  const [history, save] = useData("history");
  return (
    <div className="relative">
      <Link className="tile" href={"/watch/" + m.slug + "?ep=" + h.episode}>
        <Art src={m.cover} />
        <b>
          {m.title}
          <br />
          <small>
            Tập {h.episode.split("-")[1]}{" "}
            {h.duration > 0
              ? "· Còn " + Math.ceil(h.duration - h.time) + " giây"
              : ""}
          </small>
        </b>
        {h.duration > 0 && <progress max={h.duration} value={h.time} />}
      </Link>
      <button
        aria-label="Xóa lịch sử"
        className="quick"
        onClick={() => save(history.filter((a) => a !== h))}
      >
        <X size={15} />
      </button>
    </div>
  );
}
export function Rail({
  title,
  items,
  rank = false,
  history,
  children,
}: {
  title: string;
  items: Film[];
  rank?: boolean;
  history?: WatchHistory[];
  children?: React.ReactNode;
}) {
  if (!items.length)
    return rank ? (
      <section className="rail">
        <div className="row justify-between">
          <h2>{title}</h2>
          {children}
        </div>
        <p>Chưa có lượt xem trong khoảng thời gian này.</p>
      </section>
    ) : null;
  return (
    <section className="rail">
      <div className="row justify-between">
        <h2>{title}</h2>
        {children}
      </div>
      <Swiper
        modules={[FreeMode, Mousewheel, Navigation]}
        navigation
        freeMode
        mousewheel={{ forceToAxis: true }}
        spaceBetween={20}
        slidesPerView="auto"
        className={history ? "horizontal" : rank ? "ranking" : ""}
      >
        {items.map((m, i) => (
          <SwiperSlide key={m.slug + i}>
            {history ? (
              <Continue m={m} h={history[i]} />
            ) : rank ? (
              <Link href={"/movie/" + m.slug}>
                <em>{i + 1}</em>
                <div className="poster">
                  <Art src={m.poster} alt={m.title} />
                </div>
              </Link>
            ) : (
              <MovieCard m={m} />
            )}
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
