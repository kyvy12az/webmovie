"use client";
import dynamic from "next/dynamic";
import {
  useParams,
  useSearchParams,
  useRouter,
  notFound,
} from "next/navigation";
import { useData } from "@/hooks/data";
import { Rail, Meta } from "@/components/Movies";
import { Reviews, Episodes } from "./Detail";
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
    m = movies.find((a) => a.slug === slug),
    [server, set] = useState("1");
  if (loading) return <Loading />;
  if (!m) return notFound();
  const eps = m.seasons.flatMap((s) =>
      s.episodes.map((e) => s.number + "-" + e.number),
    ),
    ep = eps.find((v) => v === q.get("ep")) || eps[0],
    next = eps[eps.indexOf(ep) + 1];
  return (
    <section className="page">
      <Player
        key={ep + server}
        m={m}
        episode={ep}
        next={next ? () => router.push("?ep=" + next) : undefined}
      />
      <h2>
        {m.title} · Tập {ep}
      </h2>
      <Meta m={m} />
      <select aria-label="Máy chủ" onChange={(e) => set(e.target.value)}>
        <option>Server 1 • Demo</option>
        <option>Server 2 • Demo</option>
      </select>
      <Episodes m={m} />
      <Reviews m={m} />
      <Rail
        title="Có thể bạn cũng thích"
        items={movies.filter((a) => a.genre === m.genre && m !== a)}
      />
    </section>
  );
}
