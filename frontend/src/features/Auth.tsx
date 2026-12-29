"use client";
import { signIn } from "@/services/auth.service";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { Art } from "@/components/common";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAuthStore, useProfileStore } from "@/stores";
export function Edit({ index }: { index?: number }) {
  const { profiles } = useProfileStore(),
    [open, show] = useState(false),
    [name, set] = useState(index === undefined ? "" : profiles[index].name),
    [avatar, pick] = useState(index === undefined ? 1 : profiles[index].avatar);
  return (
    <Dialog
      open={open}
      change={show}
      title="Hồ sơ"
      trigger={
        <button className={index === undefined ? "add-profile" : ""}>
          {index === undefined ? (
            <>
              <span aria-hidden>＋</span>Thêm hồ sơ
            </>
          ) : (
            "Chỉnh sửa"
          )}
        </button>
      }
    >
      <input
        aria-label="Tên"
        value={name}
        onChange={(e) => set(e.target.value)}
      />
      <div className="row">
        {[16, 17, 1, 2, 3, 4, 7, 10, 12, 14].map((a) => (
          <button
            key={a}
            className={"avatar " + (avatar === a ? "selected" : "")}
            onClick={() => pick(a)}
          >
            <Art alt={"Ảnh " + a} src={"/images/" + a + ".webp"} />
          </button>
        ))}
      </div>
      <button
        className="btn"
        disabled={!name.trim()}
        onClick={() => {
          const list = [...profiles];
          list[index ?? profiles.length] = { name, avatar };
          useProfileStore.setState({ profiles: list });
          show(false);
          toast.success("Đã lưu hồ sơ");
        }}
      >
        Lưu
      </button>
    </Dialog>
  );
}
export default function Auth() {
  const path = usePathname(),
    router = useRouter(),
    registering = path === "/register",
    forgot = path === "/forgot-password",
    title = forgot
      ? "Quên mật khẩu"
      : registering
        ? "Tạo tài khoản"
        : "Đăng nhập",
    [manage, setManage] = useState(false),
    [visible, toggle] = useState(false),
    profiles = useProfileStore((s) => s.profiles);
  const schema = z
    .object({
      displayName: registering
        ? z.string().trim().min(1, "Nhập họ và tên")
        : z.string().optional(),
      email: z.string().email("Email không hợp lệ"),
      password: forgot
        ? z.string().optional()
        : z.string().min(8, "Cần ít nhất 8 ký tự"),
      confirm: z.string().optional(),
      remember: z.boolean().optional(),
    })
    .refine((v) => !registering || v.confirm === v.password, {
      path: ["confirm"],
      message: "Mật khẩu không khớp",
    });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });
  async function login(email: string, remember = false) {
    if (forgot) {
      toast.info("Demo • Không gửi email thật");
      return;
    }
    await signIn(email, remember);
    useAuthStore.setState({ email });
    router.push("/profiles");
  }
  if (path === "/profiles")
    return (
      <section className="page profiles text-center mt-20">
        <h1>Ai đang xem?</h1>
        <div className="row justify-center my-10">
          {profiles.map((a, i) => (
            <div key={i + a.name}>
              <button
                className="portrait"
                onClick={() => {
                  useProfileStore.setState({ index: i });
                  router.push("/home");
                }}
              >
                <Art src={"/images/" + a.avatar + ".webp"} alt={a.name} />
              </button>
              <p>{a.name}</p>
              {manage && <Edit index={i} />}
            </div>
          ))}
          <Edit />
        </div>
        <button onClick={() => setManage(!manage)}>
          {manage ? "Xong" : "Quản lý hồ sơ"}
        </button>
      </section>
    );
  return (
    <section className="auth">
      <div className="relative">
        <Art
          hero
          src={"/images/" + (forgot ? "waves" : registering ? 5 : 0) + ".webp"}
        />
        <div className="auth-caption">
          <strong>MORIFLIX ORIGINAL</strong>
          <h2>Chân trời đỏ</h2>Viễn tưởng　 •　 2026　 •　 4K
        </div>
      </div>
      <form
        className="stack"
        onSubmit={handleSubmit(async (v) => {
          await login(v.email, v.remember);
          if (registering && v.displayName)
            useProfileStore.setState((s) => ({
              profiles: [...s.profiles, { name: v.displayName!, avatar: 16 }],
              index: s.profiles.length,
            }));
        })}
        noValidate
      >
        <h1>{title}</h1>
        <p>
          {forgot
            ? "Nhập email để thử khôi phục mật khẩu."
            : registering
              ? "Tạo hồ sơ để lưu lại phim yêu thích."
              : "Chào mừng bạn trở lại MoriFlix."}{" "}
          <small className="block">Chế độ demo • Dùng thông tin mẫu</small>
        </p>
        {registering && (
          <>
            <label htmlFor="fullname">Họ và tên</label>
            <input
              id="fullname"
              autoComplete="name"
              placeholder="Tên hiển thị"
              {...register("displayName")}
            />
            <strong>{errors.displayName?.message}</strong>
          </>
        )}
        <label htmlFor="email">Email</label>
        <input id="email" placeholder="Email" {...register("email")} />
        <strong>{errors.email?.message}</strong>
        {!forgot && (
          <>
            <label htmlFor="password">Mật khẩu</label>
            <div className="flex">
              <input
                id="password"
                className="flex-1 min-w-0"
                placeholder="Mật khẩu"
                type={visible ? "text" : "password"}
                {...register("password")}
              />
              <button
                aria-label="Hiện mật khẩu"
                type="button"
                onClick={() => toggle(!visible)}
              >
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </div>
            <strong>{errors.password?.message}</strong>
            {registering ? (
              <>
                <label htmlFor="confirmation">Xác nhận mật khẩu</label>
                <input
                  id="confirmation"
                  placeholder="Xác nhận mật khẩu"
                  type={visible ? "text" : "password"}
                  {...register("confirm")}
                />
                <strong>{errors.confirm?.message}</strong>
              </>
            ) : (
              <div className="row justify-between">
                <label>
                  <input type="checkbox" {...register("remember")} /> Ghi nhớ
                </label>
                <Link href="/forgot-password">Quên mật khẩu?</Link>
              </div>
            )}
          </>
        )}
        <Button disabled={isSubmitting}>
          {isSubmitting ? "Đang xử lý…" : forgot ? "Gửi liên kết" : title}
        </Button>
        {!forgot && (
          <button type="button" onClick={() => login("demo@example.com")}>
            Google • Demo
          </button>
        )}
        <Link href={registering || forgot ? "/login" : "/register"}>
          {registering || forgot ? "Đăng nhập" : "Tạo tài khoản"}
        </Link>
      </form>
    </section>
  );
}
