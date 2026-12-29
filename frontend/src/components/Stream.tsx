"use client";
import { read } from "@/services/api-client";
import { useEffect, useState, useEffectEvent } from "react";
import type { MovieDetail } from "@/types";
import { embedPattern } from "@/services/countries";
import { useData } from "@/hooks/data";
export function Stream({ m, episode }: { m: MovieDetail; episode: string }) {
  const [index, set] = useState(0),
    [, save] = useData("history");
  const first = m.servers?.[0]?.episodes[Number(episode.split("-")[1]) - 1];
  const choices = (m.servers || []).flatMap((s) => {
    const ep = s.episodes.find((e) => e.label === first?.label);
    return ep && embedPattern.test(ep.url) ? [{ ...ep, name: s.name }] : [];
  });
  const current = choices[index] || choices[0];
  const slug = m.slug,
    src = current?.url;
  const record = useEffectEvent(() =>
    save(
      [
        {
          slug,
          episode,
          time: 0,
          duration: 0,
          ...read("history").find(
            (h) => h.slug === slug && h.episode === episode,
          ),
          date: Date.now(),
        },
        ...read("history").filter(
          (h) => h.slug !== slug || h.episode !== episode,
        ),
      ],
      "",
    ),
  );
  useEffect(() => {
    if (!src) return;
    const id = setTimeout(() => record(), 500);
    return () => clearTimeout(id);
  }, [slug, episode, src]);
  if (!current) return <p>VSMov chưa cung cấp nguồn phát cho tập này.</p>;
  return (
    <>
      <iframe
        key={current.url}
        className="w-full aspect-video bg-black"
        src={current.url}
        title={m.title}
        sandbox="allow-scripts allow-same-origin allow-presentation"
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
      />
      <div className="row my-4">
        {choices.map((c, i) => (
          <button
            key={i}
            className={c === current ? "btn" : ""}
            onClick={() => set(i)}
          >
            {c.name}
          </button>
        ))}
      </div>
    </>
  );
}
