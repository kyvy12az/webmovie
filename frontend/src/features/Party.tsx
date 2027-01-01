"use client";
import { useState, useRef, useEffect } from "react";
import {
  usePathname,
  useParams,
  useRouter,
  useSearchParams,
} from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import {
  MicOff,
  VideoOff,
  PanelRightClose,
  PanelRightOpen,
  UserPlus,
  LogOut,
  Users,
  Crown,
  MessageCircle,
  MessagesSquare,
  Clapperboard,
  Mic,
  Video,
  Smile,
  Send,
} from "lucide-react";
import { Stream } from "@/components/Stream";
import { Player } from "./Watch";
import { useWatchPartyStore } from "@/stores";
import { useData } from "@/hooks/data";
import { Art } from "@/components/common";
import type { ChatMessage } from "@/types";
import "./party.css";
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
  const feed = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = feed.current;
    if (el) el.scrollTop = members ? 0 : el.scrollHeight;
  }, [members, msgs, chat]);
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
        <div className="wp">
          <div className="wp-top">
            <div className="wp-title">
              <span>
                <Clapperboard />
              </span>
              <div>
                <small>PHÒNG XEM CHUNG · {room.id}</small>
                <h1>{room.name}</h1>
              </div>
            </div>
            <div className="wp-actions">
              <button
                className="wp-invite"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(location.href);
                    toast.success("Đã sao chép liên kết demo");
                  } catch {
                    toast.error("Không thể sao chép liên kết");
                  }
                }}
              >
                <UserPlus />
                Mời bạn
              </button>
              <button
                aria-label={chat ? "Ẩn chat" : "Mở chat"}
                title={chat ? "Ẩn chat" : "Mở chat"}
                onClick={() => useWatchPartyStore.setState({ chat: !chat })}
              >
                {chat ? <PanelRightClose /> : <PanelRightOpen />}
              </button>
              <Link
                href="/watch-party"
                aria-label="Rời phòng"
                title="Rời phòng"
              >
                <LogOut />
                <span>Rời phòng</span>
              </Link>
            </div>
          </div>
          <div className={chat ? "wp-grid" : "wp-wide"}>
            <div className="wp-stage">
              {m.servers ? (
                <Stream m={m} episode={room.episode} />
              ) : (
                <Player key={room.id} m={m} episode={room.episode} />
              )}
              <div className="wp-info">
                <div>
                  <h2>{m.title}</h2>
                  <p>
                    Tập {room.episode.split("-").pop()} · Điều khiển bởi{" "}
                    {room.control.toLowerCase()} · Đồng bộ mô phỏng
                  </p>
                </div>
                <div className="wp-actions">
                  <button
                    aria-label="Micro mô phỏng"
                    aria-pressed={mic}
                    onClick={() => setMic(!mic)}
                  >
                    {mic ? <Mic /> : <MicOff />}
                  </button>
                  <button
                    aria-label="Camera mô phỏng"
                    aria-pressed={cam}
                    onClick={() => setCam(!cam)}
                  >
                    {cam ? <Video /> : <VideoOff />}
                  </button>
                </div>
              </div>
            </div>
            {chat && (
              <aside className="wp-chat">
                <div className="wp-tabs">
                  <button
                    aria-pressed={!members}
                    onClick={() => showMembers(false)}
                  >
                    <MessageCircle />
                    Trò chuyện
                  </button>
                  <button
                    aria-pressed={members}
                    onClick={() => {
                      showMembers(true);
                      setEmoji(false);
                    }}
                  >
                    <Users />
                    Thành viên <small>{room.members.length}</small>
                  </button>
                </div>
                <div
                  className="wp-feed"
                  role={members ? "list" : "log"}
                  ref={feed}
                >
                  {members ? (
                    room.members.map((a, i) => (
                      <div role="listitem" className="wp-person" key={i}>
                        <span>{a.name.slice(0, 1)}</span>
                        {a.name}
                        {a.host && (
                          <small>
                            <Crown />
                            Chủ phòng
                          </small>
                        )}
                      </div>
                    ))
                  ) : (
                    <>
                      {!msgs.length && room.id !== "MORI0" && (
                        <div className="wp-empty">
                          <MessagesSquare />
                          <b>Chưa có tin nhắn</b>
                          <p>Gửi lời chào để bắt đầu trò chuyện.</p>
                        </div>
                      )}
                      {room.id === "MORI0" &&
                        [
                          "Mọi người nghe rõ không?",
                          "Rõ rồi nha!",
                          "Cảnh này đẹp quá.",
                        ].map((s, i) => (
                          <div className="wp-person" key={s}>
                            <span className="avatar">
                              <Art
                                src={"/images/" + [16, 17, 3][i] + ".webp"}
                              />
                            </span>
                            <div>
                              <b>{["Minh", "An", "Đạt"][i]}</b>
                              <p>{s}</p>
                            </div>
                          </div>
                        ))}
                      {msgs.map((a, i) => (
                        <p className="wp-own" key={i}>
                          {a.text}
                        </p>
                      ))}
                    </>
                  )}
                </div>
                {!members && (
                  <div className="wp-bottom">
                    {emoji && (
                      <div className="wp-reactions">
                        {["❤️", "👏", "😂", "😮", "🔥", "😍"].map((t) => (
                          <button
                            key={t}
                            onClick={() => {
                              send(t);
                              setEmoji(false);
                            }}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    )}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        send(text);
                        setEmoji(false);
                      }}
                    >
                      <button
                        type="button"
                        aria-label="Cảm xúc"
                        aria-expanded={emoji}
                        onClick={() => setEmoji(!emoji)}
                      >
                        <Smile />
                      </button>
                      <input
                        value={text}
                        onChange={(e) => input(e.target.value)}
                        aria-label="Tin nhắn"
                        placeholder="Nhắn tin…"
                      />
                      <button aria-label="Gửi" disabled={!text.trim()}>
                        <Send />
                      </button>
                    </form>
                  </div>
                )}
              </aside>
            )}
          </div>
        </div>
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
