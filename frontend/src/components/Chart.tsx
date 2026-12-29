"use client";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
export default function Chart({
  data,
  title,
}: {
  data: { name: string; value: number }[];
  title: string;
}) {
  return (
    <div className="panel min-w-0 overflow-hidden">
      <h2>{title}</h2>
      <ResponsiveContainer width="100%" height={245}>
        <BarChart data={data}>
          <CartesianGrid vertical={false} stroke="#33333d" />
          <XAxis dataKey="name" fontSize={11} />
          <YAxis width={56} fontSize={11} />
          <Tooltip contentStyle={{ background: "var(--surface)" }} />
          <Bar
            name={title}
            dataKey="value"
            fill="var(--primary)"
            radius={[5, 5, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
