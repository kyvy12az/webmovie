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
  if (title.startsWith("Thể loại")) {
    const total = data.reduce((sum, d) => sum + d.value, 0);
    return (
      <div className="panel genres-report">
        <h2>{title}</h2>
        {[...data]
          .sort((a, b) => b.value - a.value)
          .slice(0, 4)
          .map((d) => (
            <div key={d.name}>
              <div className="row justify-between">
                {d.name}
                <span>{Math.round((d.value * 100) / total)}%</span>
              </div>
              <progress aria-label={d.name} value={d.value} max={total} />
            </div>
          ))}
        {!total && <p>Chưa có phim yêu thích.</p>}
      </div>
    );
  }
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
