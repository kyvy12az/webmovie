"use client";
import { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  PictureInPicture,
  Monitor,
  Rewind,
  FastForward,
  Settings,
  SkipForward,
} from "lucide-react";
import { useSettingsStore, usePlayerStore } from "@/stores";
import { useData, useDominantColor } from "@/hooks/data";
import { read, put } from "@/services/api-client";
import { useQueryClient } from "@tanstack/react-query";
import type { MovieDetail } from "@/types";
import type Hls from "hls.js";
import { toast } from "sonner";
const clock = (v: number) =>
  Math.floor(v / 60) + ":" + String(Math.floor(v % 60)).padStart(2, "0");
export default function Player({
  m,
  episode,
  next,
}: {
  m: MovieDetail;
  episode: string;
  next?: () => void;
}) {
  const [height, setHeight] = useState(0);
  const video = useRef<HTMLVideoElement>(null),
    root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    hls = useRef<Hls | null>(null),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [playing, play] = useState(false),
    [time, tick] = useState(0),
    [duration, length] = useState(0),
    [volume, level] = useState(1),
    [muted, mute] = useState(false),
    [controls, show] = useState(true),
    [panel, settings] = useState(false),
    [loading, load] = useState(true),
    [error, fail] = useState(false),
    [qualities, options] = useState<string[]>([]),
    [hover, preview] = useState(-1);
  const { auto, cc, speed, ambient } = useSettingsStore(),
    theater = usePlayerStore((s) => s.theater),
    color = useDominantColor(m.cover),
    client = useQueryClient(),
    url = m.source.url,
    slug = m.slug;
  const [s, e] = episode.split("-").map(Number),
    intro = m.seasons[s - 1]?.episodes[e - 1]?.intro || 0;
  useData("history");
  useEffect(() => {
    const v = video.current!;
    let active = true;
    if (
      /\.m3u8/i.test(url) &&
      !v.canPlayType("application/vnd.apple.mpegurl")
    ) {
      import("hls.js").then(({ default: H }) => {
        if (!active) return;
        if (!H.isSupported()) {
          fail(true);
          return;
        }
        const a = (hls.current = new H());
        a.loadSource(url);
        a.attachMedia(v);
        a.on(H.Events.MANIFEST_PARSED, () =>
          options(a.levels.map((l) => l.height + "p")),
        );
        a.on(H.Events.ERROR, (_, d) => {
          if (d.fatal) fail(true);
        });
      });
    } else v.src = url;
    function persist() {
      if (!v.currentTime || !Number.isFinite(v.duration)) return;
      const data = [
        {
          slug,
          episode,
          time: v.currentTime,
          duration: v.duration,
          date: Date.now(),
        },
        ...read("history").filter(
          (a) => a.slug !== slug || a.episode !== episode,
        ),
      ];
      void put("history", data)
        .then(() => client.setQueryData(["history"], data))
        .catch(() => toast.error("Không thể lưu lịch sử"));
    }
    const id = setInterval(() => {
      if (!v.paused) persist();
    }, 4000);
    v.addEventListener("pause", persist);
    window.addEventListener("pagehide", persist);
    return () => {
      persist();
      active = false;
      clearInterval(id);
      clearTimeout(timer.current);
      v.removeEventListener("pause", persist);
      window.removeEventListener("pagehide", persist);
      hls.current?.destroy();
    };
  }, [client, episode, slug, url]);
  useEffect(() => {
    const v = video.current!;
    v.playbackRate = speed;
    if (v.textTracks[0]) v.textTracks[0].mode = cc ? "showing" : "disabled";
  }, [speed, cc, duration]);
  useEffect(() => {
    if (!ambient) return;
    const ctx = canvas.current?.getContext("2d", { willReadFrequently: true }),
      v = video.current!;
    const id = setInterval(() => {
      if (v.readyState < 2 || !ctx) return;
      try {
        ctx.drawImage(v, 0, 0, 8, 4);
        ctx.getImageData(0, 0, 1, 1);
      } catch {
        clearInterval(id);
        if (canvas.current) canvas.current.style.opacity = "0";
      }
    }, 250);
    return () => clearInterval(id);
  }, [ambient]);
  function wake() {
    show(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => show(false), 3000);
  }
  function toggle() {
    const v = video.current!;
    if (v.paused)
      void v.play().catch(() => toast.error("Không thể phát video"));
    else v.pause();
  }
  function full() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void root.current?.requestFullscreen?.();
  }
  function theaterToggle() {
    usePlayerStore.setState((a) => ({ theater: !a.theater }));
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        (e.target as Element)?.closest(
          "input,select,textarea,[contenteditable=true],[role=dialog]",
        ) ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      )
        return;
      const v = video.current!,
        actions: Record<string, () => void> = {
          " ": toggle,
          k: toggle,
          f: full,
          t: theaterToggle,
          m: () => (v.muted = !v.muted),
          c: () => useSettingsStore.setState((a) => ({ cc: !a.cc })),
          arrowleft: () => (v.currentTime -= 10),
          arrowright: () => (v.currentTime += 10),
          arrowup: () => (v.volume = Math.min(1, v.volume + 0.1)),
          arrowdown: () => (v.volume = Math.max(0, v.volume - 0.1)),
          escape: () => {
            if (document.fullscreenElement) full();
          },
        };
      const fn = actions[e.key.toLowerCase()];
      if (fn) {
        e.preventDefault();
        wake();
        fn();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <div
      ref={root}
      className={"player " + (theater ? "theater" : "")}
      style={{ boxShadow: ambient ? "0 0 90px " + color : "none" }}
      onMouseMove={wake}
      onTouchStart={wake}
      onFocus={wake}
    >
      {ambient && <canvas width="8" height="4" ref={canvas} />}
      <video
        ref={video}
        playsInline
        poster={m.slug === "chan-troi-do" ? "/images/5.webp" : m.cover}
        onClick={toggle}
        onPlay={() => {
          play(true);
          wake();
        }}
        onPause={() => play(false)}
        onTimeUpdate={(e) => tick(e.currentTarget.currentTime)}
        onVolumeChange={(e) => {
          level(e.currentTarget.volume);
          mute(e.currentTarget.muted);
        }}
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          setHeight(v.videoHeight);
          length(v.duration);
          v.playbackRate = speed;
          const h = read("history").find(
            (a) => a.slug === slug && a.episode === episode,
          );
          if (h && h.time < v.duration - 1) v.currentTime = h.time;
        }}
        onWaiting={() => load(true)}
        onCanPlay={() => load(false)}
        onPlaying={() => load(false)}
        onError={() => fail(true)}
        onEnded={() => {
          if (auto && next) next();
        }}
      >
        <track
          kind="subtitles"
          srcLang="vi"
          label="Tiếng Việt"
          src={m.subtitles[0].url}
          default
        />
      </video>
      {error ? (
        <button className="middle" onClick={() => location.reload()}>
          Lỗi video • Thử lại
        </button>
      ) : loading ? (
        <span className="middle">Đang tải…</span>
      ) : (
        !playing && (
          <button aria-label="Phát" className="middle btn" onClick={toggle}>
            <Play />
          </button>
        )
      )}
      {intro > time && playing && (
        <button
          className="absolute right-3 top-3"
          onClick={() => (video.current!.currentTime = intro)}
        >
          Bỏ qua mở đầu
        </button>
      )}
      {(controls || !playing || panel) && (
        <div className="controls">
          {panel && (
            <div className="row panel">
              <select
                aria-label="Chất lượng"
                onChange={(e) => {
                  if (hls.current) hls.current.currentLevel = +e.target.value;
                }}
              >
                <option value="-1">
                  {qualities.length ? "Tự động" : height + "p"}
                </option>
                {qualities.map((n, i) => (
                  <option key={i} value={i}>
                    {n}
                  </option>
                ))}
              </select>
              <select
                aria-label="Tốc độ"
                value={speed}
                onChange={(e) =>
                  useSettingsStore.setState({ speed: +e.target.value })
                }
              >
                {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((x) => (
                  <option value={x} key={x}>
                    {x}x
                  </option>
                ))}
              </select>
              <button onClick={() => useSettingsStore.setState({ cc: !cc })}>
                Phụ đề {cc ? "Việt" : "tắt"}
              </button>
              <button
                onClick={() => useSettingsStore.setState({ ambient: !ambient })}
              >
                Ánh sáng {ambient ? "bật" : "tắt"}
              </button>
              <button
                onClick={() => useSettingsStore.setState({ auto: !auto })}
              >
                Tự chuyển {auto ? "bật" : "tắt"}
              </button>
            </div>
          )}
          {hover >= 0 && (
            <small
              style={{
                position: "absolute",
                left: hover * 88 + "%",
                transform: "translateY(-16px)",
              }}
            >
              {clock(duration * hover)}
            </small>
          )}
          <input
            className="w-full"
            aria-label="Tua"
            type="range"
            value={time}
            min="0"
            max={duration}
            step=".05"
            onMouseMove={(e) =>
              preview(e.nativeEvent.offsetX / e.currentTarget.clientWidth)
            }
            onMouseLeave={() => preview(-1)}
            onChange={(e) => (video.current!.currentTime = +e.target.value)}
          />
          <div className="row">
            <button aria-label="Phát hoặc dừng" onClick={toggle}>
              {playing ? <Pause /> : <Play />}
            </button>
            <button
              aria-label="Lùi 10 giây"
              onClick={() => (video.current!.currentTime -= 10)}
            >
              <Rewind />
            </button>
            <button
              aria-label="Tiến 10 giây"
              onClick={() => (video.current!.currentTime += 10)}
            >
              <FastForward />
            </button>
            <button
              aria-label="Âm thanh"
              onClick={() => (video.current!.muted = !muted)}
            >
              {muted ? <VolumeX /> : <Volume2 />}
            </button>
            <input
              aria-label="Âm lượng"
              type="range"
              max="1"
              step=".05"
              value={muted ? 0 : volume}
              onChange={(e) => {
                video.current!.muted = false;
                video.current!.volume = +e.target.value;
              }}
            />
            {clock(time)} / {clock(duration)}
            {next && (
              <button aria-label="Tập sau" onClick={next}>
                <SkipForward />
              </button>
            )}
            <button
              className="ml-auto"
              aria-label="Cài đặt"
              onClick={() => settings(!panel)}
            >
              <Settings />
            </button>
            <button aria-label="Rạp phim" onClick={theaterToggle}>
              <Monitor />
            </button>
            <button
              aria-label="Cửa sổ nổi"
              onClick={() => {
                if (!document.pictureInPictureEnabled)
                  return toast.info("Trình duyệt chưa hỗ trợ");
                if (document.pictureInPictureElement)
                  void document.exitPictureInPicture();
                else
                  void video
                    .current!.requestPictureInPicture()
                    .catch(() => toast.error("Chưa thể mở"));
              }}
            >
              <PictureInPicture />
            </button>
            <button aria-label="Toàn màn hình" onClick={full}>
              <Maximize />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
