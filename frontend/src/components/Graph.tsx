"use client";
import { live } from "@/services/countries";
import { ReactFlow, Controls, MiniMap, Background } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import Link from "next/link";
import { useState } from "react";
import { useData } from "@/hooks/data";
import { Art } from "./common";
export default function Graph() {
  const [movies] = useData("movies"),
    [mode, set] = useState(0),
    [id, pick] = useState("chan-troi-do"),
    m = movies.find((a) => a.slug === id) || movies[0];
  const items = live
    ? movies.slice(0, 6)
    : [
        "chan-troi-do",
        "chan-troi-do-ii",
        "chan-troi-do-iii",
        "chan-troi-do-ngoai-truyen",
        "quy-dao",
        "ho-den",
      ].flatMap((slug) => movies.filter((a) => a.slug === slug));
  if (!items.length) return null;
  if (mode === 0) items.sort((a, b) => a.year - b.year);
  const nodes = items.map((a, i) => ({
    id: a.slug,
    className: a.slug === id ? "current-movie" : "",
    position: {
      x: (mode === 0 ? i : mode === 1 ? [0, 1, 2, 1, 3, 4][i] : i % 3) * 300,
      y:
        mode === 0
          ? 0
          : mode === 1
            ? i === 3
              ? 365
              : 0
            : Math.floor(i / 3) * 365,
    },
    data: {
      label: (
        <>
          <div className="poster">
            <Art src={a.poster} />
          </div>
          {a.title} · {a.year}
        </>
      ),
    },
  }));
  const edges =
    mode === 0
      ? nodes
          .slice(1)
          .map((n, i) => ({ id: String(i), source: nodes[i].id, target: n.id }))
      : [
          [0, 1],
          [1, 2],
          [0, 3],
          [2, 4],
          [4, 5],
        ].flatMap(([a, b], i) =>
          nodes[b]
            ? [
                {
                  id: String(i),
                  source: nodes[a].id,
                  target: nodes[b].id,
                  label:
                    mode === 2
                      ? "Phi hành đoàn"
                      : [
                          "Phần sau",
                          "Phần sau",
                          "Ngoại truyện",
                          "Cùng vũ trụ",
                          "Tiền truyện",
                        ][i],
                  animated: true,
                },
              ]
            : [],
        );
  return (
    <>
      <div className="film-tabs row">
        {(live
          ? ["Thứ tự phát hành"]
          : ["Thứ tự phát hành", "Cốt truyện", "Nhân vật"]
        ).map((label, i) => (
          <button
            className={mode === i ? "btn" : ""}
            key={label}
            onClick={() => set(i)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="h-[58vh]">
        <ReactFlow
          key={mode}
          className="dark"
          fitView
          nodes={nodes}
          edges={edges}
          nodesDraggable={false}
          onNodeClick={(_, n) => pick(n.id)}
        >
          <Controls />
          {mode !== 0 && <MiniMap />}
          {mode !== 0 && <Background />}
        </ReactFlow>
      </div>
      {m && (
        <>
          <h2>{m.title}</h2>
          <p>{m.description}</p>
          <Link className="btn" href={"/movie/" + m.slug}>
            Thông tin phim
          </Link>
        </>
      )}
    </>
  );
}
