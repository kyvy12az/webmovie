"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="page">
      <h1>Không thể tải dữ liệu</h1>
      <button onClick={reset}>Thử lại</button>
    </section>
  );
}
