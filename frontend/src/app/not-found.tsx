import Link from "next/link";
export default function Missing() {
  return (
    <section className="page">
      <h1>404 • Không tìm thấy</h1>
      <Link href="/home">Về trang chủ</Link>
    </section>
  );
}
