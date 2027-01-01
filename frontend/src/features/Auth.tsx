"use client";
import { SignIn, SignUp } from "@clerk/nextjs";
import { clerkEnabled } from "@/services/account";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { currentAccount } from "@/services/api-client";
import { toast } from "sonner";
import { Art } from "@/components/common";
import { Dialog } from "@/components/ui/dialog";
import { useAuthStore, useProfileStore } from "@/stores";
export function Edit({
  index,
  label,
}: {
  index?: number;
  label?: React.ReactNode;
}) {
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
            (label ?? "Chỉnh sửa")
          )}
        </button>
      }
    >
      <input
        aria-label="Tên"
        maxLength={100}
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
        onClick={async () => {
          const list = [...profiles];
          const account = currentAccount();
          const id = index === undefined ? undefined : profiles[index].id;
          try {
            const savedId = await account?.edit({ name, avatar, id });
            list[index ?? profiles.length] = {
              name: name.trim(),
              avatar,
              id: savedId,
            };
          } catch {
            toast.error("Không thể lưu hồ sơ. Tối đa 12 hồ sơ.");
            return;
          }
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
    signedIn = useAuthStore((s) => s.signedIn),
    [manage, setManage] = useState(false),
    profiles = useProfileStore((s) => s.profiles);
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
                  if (a.id && currentAccount()) {
                    window.history.replaceState(null, "", "/home");
                    void currentAccount()?.switchProfile(a.id);
                    return;
                  }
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
    <section className="page grid min-h-screen place-items-center">
      {!clerkEnabled ? (
        <div>
          <h1>Tài khoản MoriFlix</h1>
          <p>Đăng nhập chưa được cấu hình.</p>
          <Link className="btn" href="/home">
            Tiếp tục xem với tư cách khách
          </Link>
        </div>
      ) : signedIn ? (
        <Link className="btn" href="/profiles">
          Chọn hồ sơ
        </Link>
      ) : path === "/register" ? (
        <SignUp routing="hash" signInUrl="/login" />
      ) : (
        <SignIn routing="hash" signUpUrl="/register" />
      )}
    </section>
  );
}
