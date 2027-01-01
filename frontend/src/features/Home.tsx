"use client";
import { useRanking } from "@/hooks/community";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as Slider } from "swiper";
import { Autoplay, EffectFade } from "swiper/modules";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Volume2, VolumeX, Pause, Play } from "lucide-react";
import { Empty, Art, HeroArt, Logo } from "@/components/common";
import { Actions, Meta, Rail } from "@/components/Movies";
import { useData, useDominantColor } from "@/hooks/data";
import type { MovieDetail } from "@/types";
import Loading from "@/app/loading";
import { links } from "@/components/Header";
import { isSeries, isAnimationFrom } from "@/services/countries";
import { options } from "@/services/search.service";
export function Hero({ items }: { items: MovieDetail[] }) {
  const [index, set] = useState(0),
    [paused, pause] = useState(false),
    [trailer, play] = useState(false),
    slider = useRef<Slider | null>(null),
    el = useRef<HTMLDivElement>(null),
    m = items[index] ?? items[0],
    color = useDominantColor(m.cover);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      slider.current?.autoplay.stop();
      return;
    }
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".copy>*",
        { y: 15, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, stagger: 0.065 },
      );
      gsap.to(".swiper", {
        y: 55,
        scrollTrigger: {
          trigger: el.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
    }, el);
    return () => ctx.revert();
  }, [index]);
  function stop(v: boolean) {
    pause(v);
    if (v) slider.current?.autoplay.stop();
    else slider.current?.autoplay.start();
  }
  return (
    <div ref={el} className="hero" style={{ backgroundColor: color }}>
      <Swiper
        modules={[Autoplay, EffectFade]}
        effect="fade"
        fadeEffect={{ crossFade: true }}
        speed={950}
        rewind
        autoplay={{
          delay: 8000,
          disableOnInteraction: false,
          pauseOnMouseEnter: true,
        }}
        onSwiper={(s) => {
          slider.current = s;
        }}
        onSlideChange={(s) => {
          set(s.activeIndex);
          play(false);
        }}
        onAutoplayTimeLeft={(_, ms, p) =>
          el.current?.style.setProperty("--progress", String(1 - p))
        }
      >
        {items.map((a, i) => (
          <SwiperSlide key={a.slug}>
            <HeroArt active={i === index} src={a.cover} />
          </SwiperSlide>
        ))}
      </Swiper>
      {trailer && m.source.url && (
        <video autoPlay playsInline loop src={m.source.url} />
      )}
      <div className="copy">
        <strong>MORIFLIX　/　PHIM NỔI BẬT</strong>
        <h1>{m.title.toUpperCase()}</h1>
        <Meta m={m} />
        <p className="line-clamp-3">{m.description}</p>
        <Actions m={m} />
      </div>
      <div className="thumbs">
        <button
          hidden={!m.source.url}
          style={{ display: m.source.url ? undefined : "none" }}
          aria-label="Trailer demo có âm thanh"
          onClick={() => {
            play(!trailer);
            stop(!trailer);
          }}
        >
          {trailer ? <Volume2 /> : <VolumeX />}
        </button>
        <button
          aria-label={paused ? "Tiếp tục trình chiếu" : "Tạm dừng trình chiếu"}
          onClick={() => {
            stop(!paused);
            play(false);
          }}
        >
          {paused ? <Play /> : <Pause />}
        </button>
        {items.map((a, i) => (
          <button
            className={i === index ? "selected" : ""}
            key={a.slug}
            aria-label={a.title}
            onClick={() => slider.current?.slideTo(i)}
          >
            <Art src={a.cover} />
          </button>
        ))}
      </div>
    </div>
  );
}
export default function Home() {
  const [movies, , loading, failed, retry] = useData("movies"),
    [history] = useData("history"),
    [period, set] = useState(0),
    [fav] = useData("favorites");
  const { data: top = [] } = useRanking(period, movies);
  if (loading) return <Loading />;
  if (!movies.length)
    return (
      <section className="page">
        {failed ? (
          <>
            <h1>Chưa tải được danh sách phim</h1>
            <button className="btn" onClick={() => void retry()}>
              Thử lại
            </button>
          </>
        ) : (
          <Empty />
        )}
      </section>
    );
  const watched = history
    .filter((h) => movies.some((m) => m.slug === h.slug))
    .filter((h, i, l) => l.findIndex((a) => a.slug === h.slug) === i);
  const sections: Record<string, MovieDetail[]> = {
    "Dành riêng cho bạn": movies.filter(
      (m) =>
        movies.some((a) => fav.includes(a.slug) && a.genre === m.genre) ||
        m.rating > 8.7,
    ),
    "Phim bộ Hàn Quốc": movies.filter(
      (m) =>
        isSeries(m) && (m.countryNames ?? [m.country]).includes("Hàn Quốc"),
    ),
    "Hoạt hình 3D": movies.filter((m) => isAnimationFrom(m, "Trung Quốc")),
    Anime: movies.filter((m) => isAnimationFrom(m, "Nhật Bản")),
    "Phim Trung Quốc": movies.filter((m) =>
      (m.countryNames ?? [m.country]).includes("Trung Quốc"),
    ),
    "Phim được đánh giá cao": movies.filter((m) => m.rating >= 8.5),
    "Phim sắp ra mắt": movies.filter((m) => m.status === "Sắp chiếu"),
  };
  return (
    <>
      <Hero items={movies.slice(0, 4)} />
      <div className="pad home-content">
        <Rail
          title="Tiếp tục xem"
          history={watched}
          items={watched.map((h) => movies.find((m) => m.slug === h.slug)!)}
        />
        <Rail
          title={
            ["Top 10 hôm nay", "Top 10 tuần này", "Top 10 tháng này"][period]
          }
          rank
          items={top}
        >
          <select
            aria-label="Thời gian"
            onChange={(e) => set(e.target.selectedIndex)}
          >
            <option>Hôm nay</option>
            <option>Tuần này</option>
            <option>Tháng này</option>
          </select>
        </Rail>
        <Rail title="Phim mới cập nhật" items={movies.slice(0, 12)}>
          <Link className="all-series" href="/series">
            Xem tất cả →
          </Link>
        </Rail>
        <h2>Khám phá theo thể loại</h2>
        <div className="tiles genre-row">
          {options(movies, "genre")
            .slice(0, 6)
            .map((g) => (
              <Link
                className="tile"
                key={g}
                href={"/genres?genre=" + encodeURIComponent(g)}
              >
                <Art src={movies.find((m) => m.genre === g)!.cover} />
                <b>{g}</b>
              </Link>
            ))}
        </div>
        <div className="collections">
          {Object.entries(sections).map(([title, list]) => (
            <Rail key={title} title={title} items={list.slice(0, 12)}>
              {(title === "Hoạt hình 3D" || title === "Anime") && (
                <Link
                  className="all-series"
                  href={title === "Anime" ? "/anime" : "/hoathinh3d"}
                >
                  Xem tất cả →
                </Link>
              )}
            </Rail>
          ))}
        </div>
        <footer>
          <Logo />
          <p>Beyond the Screen</p>
          <div className="row">
            {Object.entries(links).map(([url, n]) => (
              <Link key={url} href={"/" + url}>
                {n}
              </Link>
            ))}
          </div>
        </footer>
      </div>
    </>
  );
}
