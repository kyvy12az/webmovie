"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import {
  ArrowRight,
  ArrowUpRight,
  Clock3,
  Clapperboard,
  Compass,
  Search,
  X,
  LoaderCircle,
  SearchX,
} from "lucide-react";
import { useUIStore } from "@/stores";
import { useData } from "@/hooks/data";
import { useDiscovery, mergeMovies } from "@/hooks/movie-catalog";
import { normalize } from "@/services/api-client";
import { matches, options } from "@/services/search.service";
import { Art } from "./common";
import "./search-overlay.css";

export default function SearchOverlay() {
  const open = useUIStore((s) => s.search);
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(search) => useUIStore.setState({ search })}
    >
      {open && (
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          <SearchPanel />
        </Dialog.Portal>
      )}
    </Dialog.Root>
  );
}

function SearchPanel() {
  const input = useRef<HTMLInputElement>(null);
  const [q, set] = useState(""),
    [term, update] = useState(""),
    [selected, pick] = useState("");
  const [movies, , loading] = useData("movies"),
    [actors] = useData("actors"),
    [history, save] = useData("searches");
  const router = useRouter(),
    query = q.trim();
  useEffect(() => {
    const id = setTimeout(() => update(query), 320);
    return () => clearTimeout(id);
  }, [query]);
  const remote = useDiscovery(1, term, "", term.length >= 2 && term === query);
  const waiting = query.length >= 2 && (term !== query || remote.isFetching);
  const local = movies.filter((m) => matches(m, query));
  const films = query
    ? mergeMovies(local, term === query ? (remote.data?.movies ?? []) : [])
    : movies;
  const list = [
    ...films
      .slice(0, query ? 6 : 5)
      .map((m) => ({
        url: "/movie/" + m.slug,
        title: m.title,
        image: m.poster,
        meta: [m.country, m.year || null].filter(Boolean).join(" · "),
      })),
    ...(query
      ? actors
          .filter((a) => normalize(a.name).includes(normalize(query)))
          .slice(0, 2)
          .map((a) => ({
            url: "/actor/" + a.slug,
            title: a.name,
            image: a.image,
            meta: "Diễn viên",
          }))
      : []),
  ];
  function change(value: string) {
    set(value);
    pick("");
    input.current?.focus();
  }
  function go(url: string) {
    if (query)
      save(
        [
          query,
          ...history.filter((h) => normalize(h) !== normalize(query)),
        ].slice(0, 6),
        "",
      );
    useUIStore.setState({ search: false });
    router.push(url);
  }
  const results = "/search?q=" + encodeURIComponent(query);
  return (
    <Dialog.Content
      aria-describedby={undefined}
      className="film-search"
      onOpenAutoFocus={(e) => {
        e.preventDefault();
        input.current?.focus();
      }}
    >
      <Dialog.Title className="sr-only">Tìm kiếm</Dialog.Title>
      <div className="fs-top">
        <div className="fs-box">
          <Search size={22} />
          <input
            ref={input}
            maxLength={120}
            aria-label="Tên phim hoặc diễn viên"
            enterKeyHint="search"
            placeholder="Nhập tên phim hoặc diễn viên"
            autoComplete="off"
            value={q}
            onChange={(e) => change(e.target.value)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === "Enter") {
                e.preventDefault();
                go(list.find((x) => x.url === selected)?.url || results);
              }
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                const i = list.findIndex((x) => x.url === selected);
                const next =
                  e.key === "ArrowDown"
                    ? Math.min(i + 1, list.length - 1)
                    : i - 1;
                pick(list[next]?.url ?? "");
                document
                  .getElementById("fs-option-" + next)
                  ?.scrollIntoView({ block: "nearest", inline: "nearest" });
              }
            }}
          />
          {waiting && <LoaderCircle size={17} className="animate-spin" />}
          {q && (
            <button aria-label="Xóa từ khóa" onClick={() => change("")}>
              <X size={17} />
            </button>
          )}
        </div>
        <Dialog.Close aria-label="Đóng tìm kiếm">
          <X size={21} />
        </Dialog.Close>
      </div>
      <div className="fs-body">
        {!query && !!(history.length || movies.length) && (
          <>
            <div className="fs-heading">
              {history.length ? <Clock3 /> : <Compass />}
              <h3>
                {history.length ? "Tìm kiếm gần đây" : "Khám phá thể loại"}
              </h3>
              {!!history.length && (
                <button onClick={() => save([], "")}>Xóa tất cả</button>
              )}
            </div>
            <div className="fs-chips">
              {history.length
                ? history.map((h) => (
                    <span key={h}>
                      <button title={h} onClick={() => change(h)}>
                        {h}
                      </button>
                      <button
                        aria-label={"Xóa " + h}
                        onClick={() =>
                          save(
                            history.filter((v) => v !== h),
                            "",
                          )
                        }
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))
                : options(movies, "genre")
                    .slice(0, 5)
                    .map((g) => (
                      <button
                        key={g}
                        onClick={() =>
                          go("/genres?genre=" + encodeURIComponent(g))
                        }
                      >
                        {g}
                      </button>
                    ))}
            </div>
          </>
        )}
        <div className="fs-heading">
          <Clapperboard />
          <h3>{query ? "Kết quả gợi ý" : "Phim gợi ý"}</h3>
          {!query && (
            <button onClick={() => go("/trending")}>
              Thịnh hành <ArrowUpRight size={15} />
            </button>
          )}
        </div>
        <div className={query ? "fs-hits" : "fs-covers"}>
          {list.map(({ url, title, image, meta }, i) => (
            <button
              key={url}
              id={"fs-option-" + i}
              className={selected === url ? "fs-selected" : ""}
              onClick={() => go(url)}
              title={title}
            >
              <span className="fs-image">
                <Art src={image} />
              </span>
              <span className="fs-info">
                <b>{title}</b>
                <small>{meta}</small>
              </span>
            </button>
          ))}
        </div>
        {!list.length && (
          <div role="status" className="fs-empty">
            {waiting || loading ? (
              "Đang tìm phim…"
            ) : (
              <>
                <SearchX />
                {remote.isError
                  ? "Chưa tải được gợi ý. Hãy thử lại."
                  : query
                    ? "Không tìm thấy phim hoặc diễn viên. Thử tên khác nhé."
                    : "Chưa có phim gợi ý."}
              </>
            )}
          </div>
        )}
      </div>
      <div className="fs-bottom">
        <span>
          <kbd>↑</kbd>
          <kbd>↓</kbd> Chọn <kbd>Enter</kbd> Mở <kbd>Esc</kbd> Đóng
        </span>
        <button onClick={() => go(results)}>
          {query ? "Xem tất cả kết quả" : "Khám phá kho phim"}{" "}
          <ArrowRight size={17} />
        </button>
      </div>
    </Dialog.Content>
  );
}
