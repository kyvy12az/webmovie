"use client";
import Loading from "@/app/loading";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { useState } from "react";
import { useData } from "@/hooks/data";
import { recommend } from "@/services/ai.service";
import { Art } from "@/components/common";
import { Grid } from "@/components/Movies";
import { Copy, Send } from "lucide-react";
import { toast } from "sonner";
import { Confirm } from "@/components/ui/dialog";
export default function Assistant() {
  const [chats, save, pending] = useData("chats"),
    [movies, , loading] = useData("movies"),
    [i, pick] = useState(0),
    [text, set] = useState(""),
    [busy, wait] = useState(false);
  const path = usePathname();
  if (loading || pending) return <Loading />;
  if (path === "/mood")
    return (
      <section className="page">
        <strong>PHIM THEO TÂM TRẠNG</strong>
        <h1>Hôm nay bạn thấy thế nào?</h1>
        <div className="moods my-8">
          {["Vui vẻ", "Buồn", "Lãng mạn", "Hồi hộp", "Thư giãn", "Tò mò"].map(
            (n, j) => (
              <button
                key={n}
                aria-pressed={j === i}
                className="tile"
                onClick={() => pick(j)}
              >
                <Art src={"/images/" + [8, 1, 10, 6, 9, 0][j] + ".webp"} />
                <b>{n}</b>
              </button>
            ),
          )}
        </div>
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Grid
            items={movies.filter(
              (m) =>
                m.genre ===
                [
                  "Hài hước",
                  "Hoạt hình",
                  "Tình cảm",
                  "Kinh dị",
                  "Tài liệu",
                  "Viễn tưởng",
                ][i],
            )}
          />
        </motion.div>
      </section>
    );
  const msgs = chats[i] || [];
  async function send(q: string) {
    if (!q.trim() || busy) return;
    const list = [...chats];
    list[i] = [...msgs, { from: "Bạn", text: q }];
    save([...list], "");
    set("");
    wait(true);
    const reply = await recommend(q, movies);
    list[i] = [...list[i], reply];
    save([...list], "");
    wait(false);
  }
  return (
    <section className="page split">
      <aside>
        <button
          className="btn"
          disabled={busy}
          onClick={() => {
            save([[], ...chats], "");
            pick(0);
          }}
        >
          Cuộc trò chuyện mới
        </button>
        {chats.map((c, j) => (
          <button
            key={j}
            disabled={busy}
            className={i === j ? "active" : ""}
            onClick={() => pick(j)}
          >
            {c[0]?.text || "Trò chuyện " + (j + 1)}
          </button>
        ))}
      </aside>
      <div>
        <h1>Trợ lý Mori • Demo</h1>
        {!msgs.length &&
          [
            "Phim tình cảm Nhật Bản dưới 2 tiếng",
            "Hôm nay tôi buồn",
            "Phim viễn tưởng về không gian",
            "Anime có kết thúc hạnh phúc",
          ].map((t) => (
            <button key={t} onClick={() => send(t)}>
              {t}
            </button>
          ))}
        {msgs.map((a, j) => (
          <div
            key={j}
            className={"panel " + (a.from === "Bạn" ? "ml-auto w-fit" : "")}
          >
            <b>{a.from}</b>
            <p>{a.text}</p>
            <button
              aria-label="Sao chép"
              onClick={() =>
                navigator.clipboard
                  .writeText(a.text)
                  .then(() => toast.success("Đã sao chép"))
              }
            >
              <Copy size={15} />
            </button>
            {a.movies?.length ? (
              <Grid items={movies.filter((m) => a.movies?.includes(m.slug))} />
            ) : null}
          </div>
        ))}
        {busy && <p>Đang trả lời…</p>}
        <form
          className="row mt-5"
          onSubmit={(e) => {
            e.preventDefault();
            void send(text);
          }}
        >
          <input
            value={text}
            className="flex-1 min-w-0"
            onChange={(e) => set(e.target.value)}
            placeholder="Hỏi Mori về phim…"
          />
          <button aria-label="Gửi" disabled={busy}>
            <Send />
          </button>
        </form>
        {!busy && (
          <Confirm
            label="Xóa trò chuyện"
            action={() => {
              save(chats.length === 1 ? [[]] : chats.filter((_, j) => j !== i));
              pick(0);
            }}
          />
        )}
      </div>
    </section>
  );
}
