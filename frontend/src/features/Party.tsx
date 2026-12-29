"use client";
import { useState } from "react";
import {
  usePathname,
  useParams,
  useRouter,
  useSearchParams,
} from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Mic, Video, Smile, Send } from "lucide-react";
import { Stream } from "@/components/Stream";
import { Player } from "./Watch";
import { useWatchPartyStore } from "@/stores";
import { useData } from "@/hooks/data";
import { Art } from "@/components/common";
import type { ChatMessage } from "@/types";
import Loading from "@/app/loading";
export default function Party() {
  const router = useRouter(),
    { roomId } = useParams(),
    p = usePathname(),
    params = useSearchParams(),
    [catalog, , pending] = useData("movies"),
    movies = catalog.filter((m) => m.servers?.length !== 0),
    [rooms, save, loading] = useData("rooms"),
    [slug, set] = useState(params.get("movie") || ""),
    [text, input] = useState(""),
    [mic, setMic] = useState(false),
    [cam, setCam] = useState(false),
    [members, showMembers] = useState(false),
    [emoji, setEmoji] = useState(false),
    [msgs, post] = useState<ChatMessage[]>([]),
    chat = useWatchPartyStore((s) => s.chat);
  if (pending || loading) return <Loading />;
  if (!movies.length) return <p className="page">Chưa có phim phát được.</p>;
  const room = rooms.find(
      (a) => a.id === roomId && movies.some((m) => m.slug === a.slug),
    ),
    m = movies.find((a) => a.slug === (room?.slug || slug)) || movies[0];
  function send(t: string) {
    if (t.trim()) post([...msgs, { from: "Bạn", text: t }]);
    input("");
  }
  return (
    <section className="page party">
      {p.endsWith("/create") ? (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget),
              id = crypto.randomUUID().slice(0, 8);
            save([
              {
                id,
                name: String(d.get("name")),
                slug: m.slug,
                episode: String(d.get("ep")),
                private: d.has("private"),
                limit: Number(d.get("limit")),
                control: String(d.get("control")),
                members: [{ name: "Bạn", host: true }],
              },
              ...rooms,
            ]);
            router.push("/watch-party/" + id);
          }}
        >
          <h1>Tạo phòng</h1>
          <div className="tile">
            <Art src={m.cover} />
            <b>{m.title}</b>
          </div>
          <label htmlFor="room-title">Tên phòng</label>
          <input id="room-title" name="name" placeholder="Tên phòng" required />
          <label htmlFor="film">Phim sẽ xem</label>
          <select
            id="film"
            value={m.slug}
            onChange={(e) => set(e.target.value)}
          >
            {movies.map((a) => (
              <option key={a.slug} value={a.slug}>
                {a.title}
              </option>
            ))}
          </select>
          <select key={m.slug} name="ep">
            {m.seasons.flatMap((s) =>
              s.episodes.map((a) => (
                <option
                  key={s.number + "-" + a.number}
                  value={s.number + "-" + a.number}
                >
                  Phần {s.number} • Tập {a.number}
                </option>
              )),
            )}
          </select>
          <label>
            <input name="private" type="checkbox" /> Riêng tư
          </label>
          <label>
            Quyền điều khiển{" "}
            <select name="control">
              <option>Chủ phòng</option>
              <option>Mọi người</option>
            </select>
          </label>
          <label>
            Giới hạn{" "}
            <input
              type="number"
              required
              min="2"
              max="50"
              defaultValue="8"
              name="limit"
            />
          </label>
          <button className="btn">Tạo phòng</button>
        </form>
      ) : room ? (
        <>
          <div className={chat ? "room" : "solo-room"}>
            <div>
              {m.servers ? (
                <Stream m={m} episode={room.episode} />
              ) : (
                <Player key={room.id} m={m} episode={room.episode} />
              )}
              <h1>{room.name}</h1>
              <p>
                Chủ phòng • {room.members[0].name} · Đồng bộ mô phỏng · Điều
                khiển • {room.control}
              </p>

              <div className="row my-5">
                <button onClick={() => setMic(!mic)}>
                  <Mic /> {mic ? "Bật" : "Tắt"}
                </button>
                <button onClick={() => setCam(!cam)}>
                  <Video /> {cam ? "Bật" : "Tắt"}
                </button>
                <button
                  onClick={() =>
                    navigator.clipboard
                      .writeText(location.href)
                      .then(() => toast.success("Đã sao chép liên kết demo"))
                  }
                >
                  Mời • {room.id}
                </button>
                <button
                  onClick={() => useWatchPartyStore.setState({ chat: !chat })}
                >
                  {chat ? "Ẩn" : "Mở"} chat
                </button>
                <Link href="/watch-party">Rời phòng</Link>
              </div>
            </div>
            {chat && (
              <div className="panel party-chat">
                <div className="film-tabs row">
                  <button
                    className={!members ? "btn" : ""}
                    onClick={() => showMembers(false)}
                  >
                    Trò chuyện
                  </button>
                  <button
                    className={members ? "btn" : ""}
                    onClick={() => showMembers(true)}
                  >
                    Thành viên · {room.members.length}
                  </button>
                </div>
                <div className="messages">
                  {members ? (
                    room.members.map((a) => (
                      <p key={a.name}>
                        {a.name}
                        {a.host ? " · Chủ phòng" : ""}
                      </p>
                    ))
                  ) : (
                    <>
                      {room.id === "MORI0" &&
                        [
                          "Mọi người nghe rõ không?",
                          "Rõ rồi nha!",
                          "Cảnh này đẹp quá.",
                        ].map((s, i) => (
                          <div className="row" key={s}>
                            <span className="avatar">
                              <Art
                                src={"/images/" + [16, 17, 3][i] + ".webp"}
                              />
                            </span>
                            <p>
                              <b>{["Minh", "An", "Đạt"][i]}</b>
                              <br />
                              {s}
                            </p>
                          </div>
                        ))}
                      {msgs.map((a, i) => (
                        <p key={i}>
                          {a.from} • {a.text}
                        </p>
                      ))}
                    </>
                  )}
                </div>
                <form
                  className="row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    send(text);
                    showMembers(false);
                  }}
                >
                  <input
                    className="min-w-0 flex-1"
                    value={text}
                    onChange={(e) => input(e.target.value)}
                    placeholder="Nhắn tin"
                  />
                  <button aria-label="Gửi">
                    <Send />
                  </button>
                  <button
                    type="button"
                    aria-label="Cảm xúc"
                    onClick={() => setEmoji(!emoji)}
                  >
                    <Smile />
                  </button>
                </form>
                {emoji &&
                  ["❤️", "👏", "😂", "😮"].map((t) => (
                    <button key={t} onClick={() => send(t)}>
                      {t}
                    </button>
                  ))}
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          <strong>XEM CÙNG BẠN BÈ</strong>
          <h1>Phòng xem chung</h1>
          {roomId && <p>Không tìm thấy phòng trên thiết bị này.</p>}
          <div className="row my-6">
            <Link className="btn" href="/watch-party/create">
              Tạo phòng
            </Link>
            <input
              placeholder="Nhập mã mời"
              value={text}
              onChange={(e) => input(e.target.value)}
            />
            <button
              onClick={() =>
                rooms.some((a) => a.id === text.trim())
                  ? router.push("/watch-party/" + text.trim())
                  : toast.error("Mã không hợp lệ")
              }
            >
              Tham gia
            </button>
          </div>
          <h2>Phòng đang mở</h2>
          <div className="tiles">
            {rooms
              .filter((r) => movies.some((a) => a.slug === r.slug))
              .map((r) => (
                <Link key={r.id} href={"/watch-party/" + r.id}>
                  <div className="tile">
                    <Art
                      src={
                        movies.find((a) => a.slug === r.slug)?.cover || m.cover
                      }
                    />
                    <b>●　{r.members.length} đang xem</b>
                    <span className="avatar z-10 ml-3 top-3">
                      <Art src="/images/3.webp" alt={r.members[0].name} />
                    </span>
                  </div>
                  <p>
                    <b>{r.name}</b>
                    <br />
                    {r.private ? "Riêng tư" : "Công khai"} · {r.members.length}/
                    {r.limit} · Đang xem
                  </p>
                </Link>
              ))}
          </div>
        </>
      )}
    </section>
  );
}
