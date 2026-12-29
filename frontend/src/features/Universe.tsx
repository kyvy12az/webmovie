"use client";
import dynamic from "next/dynamic";
const Graph = dynamic(() => import("@/components/Graph"), { ssr: false });
export default function Universe() {
  return (
    <section className="page universe">
      <h1>Vũ trụ Chân trời đỏ</h1>
      <Graph />
    </section>
  );
}
