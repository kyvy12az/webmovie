"use client";
import { Stream } from "@/components/Stream";
import { useRemoteFilm } from "@/hooks/movie-catalog";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  useParams,
  useSearchParams,
  useRouter,
  notFound,
} from "next/navigation";
import { useData } from "@/hooks/data";
import { Rail, Meta } from "@/components/Movies";
import { Reviews } from "@/components/Reviews";
import { useCountView } from "@/hooks/community";
import { Episodes } from "./Detail";
import Loading from "@/app/loading";
import { useState } from "react";
export const Player = dynamic(() => import("@/components/Player"), {
  ssr: false,
});
export default function Watch() {
  const { slug } = useParams(),
    q = useSearchParams(),
    router = useRouter(),
    [movies, , loading] = useData("movies"),
    [m, pending] = useRemoteFilm(String(slug), movies, loading),
    [server, set] = useState("1");
  useCountView(m?.slug);
  if (pending) return <Loading />;
  if (!m) return notFound();
  const eps = m.seasons.flatMap((s) =>
      s.episodes.map((e) => s.number + "-" + e.number),
    ),
    ep = eps.find((v) => v === q.get("ep")) || eps[0] || "1-1",
    next = eps[eps.indexOf(ep) + 1];
  return (
    <section className="page screening">
      <Link className="back-film" href={"/movie/" + slug}>
        ←　{m.title}
      </Link>
      {m.servers ? (
        <Stream key={ep} m={m} episode={ep} />
      ) : (
        <Player
          key={ep + server}
          m={m}
          episode={ep}
          next={next ? () => router.push("?ep=" + next) : undefined}
        />
      )}
      <div className="row justify-between">
        <h2>
          {m.title} · Tập{" "}
          {m.servers?.[0]?.episodes[+ep.split("-")[1] - 1]?.label || ep}
        </h2>
        <Link className="btn" href={"/watch-party/create?movie=" + m.slug}>
          Xem cùng bạn bè
        </Link>
      </div>
      <Meta m={m} />
      {!m.servers && (
        <select aria-label="Máy chủ" onChange={(e) => set(e.target.value)}>
          <option>Server 1 • Demo</option>
          <option>Server 2 • Demo</option>
        </select>
      )}
      <Episodes m={m} />
      <Reviews key={m.slug} m={m} />
      <Rail
        title="Có thể bạn cũng thích"
        items={movies.filter((a) => a.genre === m.genre && m !== a)}
      />
    </section>
  );
}
