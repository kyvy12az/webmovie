"use client";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { social } from "@/services/community";
import { toast } from "sonner";
import { useAuthStore } from "@/stores";
type Report = {
  id: string;
  slug: string;
  body: string;
  hidden: boolean;
  reasons: string[];
};
type Member = {
  id: string;
  display_name: string | null;
  email: string | null;
  role: string;
};
export default function Moderation({ users = false }: { users?: boolean }) {
  const role = useAuthStore((s) => s.role);
  const q = useQuery<(Member | Report)[]>({
    queryKey: ["staff", users],
    queryFn: () =>
      users ? social<Member[]>("users") : social<Report[]>("moderation"),
  });
  const update = useMutation({
    mutationFn: ({ film, args }: { film?: string; args: object }) =>
      social(users ? "set_role" : "moderate", film, args),
    onSuccess: () => void q.refetch(),
    onError: () => toast.error("Không thể cập nhật. Hãy kiểm tra quyền."),
  });
  return (
    <section className="page">
      <div className="row">
        <Link href="/home">← MoriFlix</Link>
        {role === "admin" && (
          <>
            <Link href="/admin">Quản trị</Link>
            <Link href="/admin/users">Tài khoản</Link>
            <Link href="/admin/comments">Báo cáo</Link>
          </>
        )}
      </div>
      <h1>{users ? "Tài khoản" : "Bình luận bị báo cáo"}</h1>
      {q.isLoading
        ? "Đang tải…"
        : q.isError
          ? "Không có quyền truy cập"
          : !q.data?.length
            ? "Chưa có dữ liệu"
            : q.data.map((r) => (
                <div className="panel my-3" key={r.id}>
                  {"role" in r ? (
                    <div className="row">
                      <b>{r.display_name || r.id}</b>
                      {r.email}
                      <select
                        disabled={update.isPending}
                        aria-label="Vai trò"
                        value={r.role}
                        onChange={(e) => {
                          if (window.confirm("Thay đổi quyền tài khoản này?"))
                            update.mutate({
                              args: { id: r.id, role: e.target.value },
                            });
                        }}
                      >
                        <option value="user">Người dùng</option>
                        <option value="moderator">Kiểm duyệt viên</option>
                        <option value="admin">Quản trị viên</option>
                      </select>
                    </div>
                  ) : (
                    <>
                      <Link href={"/movie/" + r.slug}>{r.slug}</Link>
                      <p>{r.body}</p>
                      <small>{r.reasons.join(" • ")}</small>
                      <button
                        disabled={update.isPending}
                        onClick={() =>
                          update.mutate({
                            film: r.slug,
                            args: { comment: r.id, hidden: !r.hidden },
                          })
                        }
                      >
                        {r.hidden ? "Hiện lại" : "Ẩn bình luận"}
                      </button>
                    </>
                  )}
                </div>
              ))}
    </section>
  );
}
