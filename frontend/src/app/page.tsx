import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { initialMovies } from "@/services/nguonc";
export const dynamic = "force-dynamic";
import { Art } from "@/components/common";
import { Button } from "@/components/ui/button";
export default async function Landing() {
  const movies = await initialMovies();
  return (
    <>
      <section className="landing hero">
        <Art src={movies[0]?.cover || "/images/0.webp"} hero />
        <div className="copy">
          <strong>ĐIỆN ẢNH TRỰC TUYẾN</strong>
          <h1>
            Cả rạp phim
            <br />
            trong tầm tay.
          </h1>
          <p>Khám phá phim mới và cùng bạn bè xem từ mọi nơi.</p>
          <Button asChild>
            <Link href="/home">
              Khám phá ngay <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
      <section className="pad">
        <h2>Đang được yêu thích</h2>
        <div className="tiles">
          {movies.slice(1, 5).map((m) => (
            <Link className="tile" href={"/movie/" + m.slug} key={m.slug}>
              <Art src={m.cover} />
              <b>{m.title}</b>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
