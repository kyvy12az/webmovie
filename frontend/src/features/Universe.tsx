"use client";
import dynamic from "next/dynamic";
const Graph = dynamic(() => import("@/components/Graph"), { ssr: false });
export default function Universe() {
  return (
    <section className="page">
      <h1>Vũ trụ điện ảnh</h1>
      <Graph />
    </section>
  );
}
