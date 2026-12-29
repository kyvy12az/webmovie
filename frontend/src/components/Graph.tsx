"use client";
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
    m = movies.find((a) => a.slug === id);
  const items = [
    "chan-troi-do",
    "chan-troi-do-ii",
    "chan-troi-do-iii",
    "chan-troi-do-ngoai-truyen",
    "quy-dao",
    "ho-den",
  ].flatMap((slug) => movies.filter((a) => a.slug === slug));
  if (!items.length) return null;
  const nodes = items.map((a, i) => ({
    id: a.slug,
    position: {
      x:
        (mode === 0
          ? 2026 - a.year
          : mode === 1
            ? [0, 1, 2, 1, 3, 4][i]
            : i % 3) * 240,
      y:
        mode === 0
          ? i * 170
          : mode === 1
            ? i === 3
              ? 235
              : 0
            : Math.floor(i / 3) * 310,
    },
    data: {
      label: (
        <>
          <div className="tile">
            <Art src={a.cover} />
          </div>
          {a.title} · {a.year}
        </>
      ),
    },
  }));
  const edges = [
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
      <select className="my-4" onChange={(e) => set(e.target.selectedIndex)}>
        <option>Thứ tự phát hành</option>
        <option>Cốt truyện</option>
        <option>Nhân vật</option>
      </select>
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
          <MiniMap />
          <Background />
        </ReactFlow>
      </div>
      {m && (
        <>
          <h2>{m.title}</h2>
          <p>{m.description}</p>
          <Link className="btn" href={"/movie/" + id}>
            Thông tin phim
          </Link>
        </>
      )}
    </>
  );
}
