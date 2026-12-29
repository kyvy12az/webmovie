"use client";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Heart, Flag, Reply, Star } from "lucide-react";
import { toast } from "sonner";
import { useReviews, type Entry } from "@/hooks/community";
import { social } from "@/services/community";
import { useAuthStore } from "@/stores";
import type { MovieDetail, Rating } from "@/types";
import { Art } from "./common";

export function Reviews({ m }: { m: MovieDetail }) {
  const { data, isError, refetch } = useReviews(m.slug),
    client = useQueryClient(),
    signed = useAuthStore((s) => s.signedIn);
  const [body, set] = useState(""),
    [reply, to] = useState<Entry | null>(null),
    [report, flag] = useState(""),
    [reason, why] = useState("Spam");
  const action = useMutation({
    mutationFn: ({ op, args }: { op: string; args: Record<string, unknown> }) =>
      social(op, m.slug, args),
    onSuccess: async (_, { op, args }) => {
      if (op === "post") {
        set("");
        to(null);
      }
      if (op === "report") {
        flag("");
        toast.success("Đã gửi báo cáo");
      }
      if (op === "rate")
        client.setQueryData<Rating[]>(["ratings"], (old = []) => [
          ...old.filter((x) => x.slug !== m.slug),
          { slug: m.slug, score: Number(args.score) },
        ]);
      await refetch();
    },
    onError: (e) =>
      toast.error(
        e.message === "Slow down"
          ? "Vui lòng chờ 2 giây trước khi gửi tiếp."
          : "Không thể cập nhật. Vui lòng thử lại.",
      ),
  });
  if (isError)
    return <button onClick={() => void refetch()}>Tải lại bình luận</button>;
  if (!data) return <p>Đang tải bình luận…</p>;
  const threads = new Map<string | null, Entry[]>();
  for (const c of data.comments)
    threads.set(c.parent_id, [...(threads.get(c.parent_id) ?? []), c]);
  function thread(c: Entry, depth: number): React.ReactNode {
    return (
      <div
        className="mori-message"
        key={c.id}
        style={{ marginLeft: depth && depth < 4 ? "clamp(12px,3vw,36px)" : 0 }}
      >
        {c.hidden ? (
          <small>Bình luận đã được ẩn</small>
        ) : (
          <>
            <div className="row">
              <span className="avatar">
                <Art src={"/images/" + c.avatar + ".webp"} />
              </span>
              <b>{c.name}</b>
              <small>{new Date(c.created_at).toLocaleString("vi-VN")}</small>
            </div>
            <p>{c.body}</p>
            <div className="row">
              <button
                disabled={!signed || action.isPending}
                aria-pressed={c.liked}
                onClick={() =>
                  action.mutate({
                    op: "like",
                    args: { comment: c.id, liked: !c.liked },
                  })
                }
              >
                <Heart size={16} fill={c.liked ? "currentColor" : "none"} />{" "}
                {c.likes} Thích
              </button>
              {signed && (
                <>
                  <button
                    onClick={() => {
                      to(c);
                      document.getElementById("compose")?.focus();
                    }}
                  >
                    <Reply size={16} />
                    Trả lời
                  </button>
                  <button
                    disabled={c.reported}
                    onClick={() => flag(report === c.id ? "" : c.id)}
                  >
                    <Flag size={15} />
                    {c.reported ? "Đã báo cáo" : "Báo cáo"}
                  </button>
                </>
              )}
            </div>
            {report === c.id && (
              <div className="row">
                <select
                  aria-label="Lý do"
                  value={reason}
                  onChange={(e) => why(e.target.value)}
                >
                  {[
                    "Spam",
                    "Quấy rối",
                    "Tiết lộ nội dung",
                    "Nội dung không phù hợp",
                  ].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <button
                  disabled={action.isPending}
                  onClick={() =>
                    action.mutate({
                      op: "report",
                      args: { comment: c.id, reason },
                    })
                  }
                >
                  Gửi báo cáo
                </button>
              </div>
            )}
          </>
        )}
        {threads.get(c.id)?.map((child) => thread(child, depth + 1))}
      </div>
    );
  }
  return (
    <section className="mori-reviews">
      <div className="row">
        <h2>Bình luận ({data.comments.length})</h2>
        <Star size={18} color="#ffca66" />
        <b>{data.average ?? "—"}/10</b>
        <small>
          {data.votes} đánh giá · {data.views} lượt xem
        </small>
        {signed && (
          <select
            aria-label="Chấm điểm"
            disabled={action.isPending}
            value={data.mine ?? 0}
            onChange={(e) =>
              action.mutate({
                op: "rate",
                args: { score: Number(e.target.value) },
              })
            }
          >
            <option value={0} disabled>
              Chấm điểm
            </option>
            {Array.from({ length: 10 }, (_, i) => (
              <option value={i + 1} key={i}>
                {i + 1}/10
              </option>
            ))}
          </select>
        )}
      </div>
      {signed ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (body.trim())
              action.mutate({
                op: "post",
                args: { body: body.trim(), comment: reply?.id },
              });
          }}
        >
          {reply && (
            <button type="button" onClick={() => to(null)}>
              Trả lời {reply.name} ×
            </button>
          )}
          <div className="row">
            <input
              id="compose"
              placeholder="Viết bình luận"
              maxLength={1500}
              value={body}
              onChange={(e) => set(e.target.value)}
            />
            <button className="btn" disabled={action.isPending || !body.trim()}>
              Gửi
            </button>
          </div>
        </form>
      ) : (
        <Link href="/login">Đăng nhập để đánh giá và bình luận</Link>
      )}
      {threads
        .get(null)
        ?.slice()
        .reverse()
        .map((c) => thread(c, 0))}
    </section>
  );
}
