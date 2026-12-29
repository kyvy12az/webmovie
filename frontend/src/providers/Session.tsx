"use client";
import { useSession } from "@clerk/nextjs";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { clerkEnabled, loadAccount, type Account } from "@/services/account";
import { bindAccount } from "@/services/api-client";
import { useSettingsStore, useProfileStore, useAuthStore } from "@/stores";
import Loading from "@/app/loading";

function guestState(name: string) {
  try {
    return JSON.parse(localStorage.getItem(name) || "null")?.state;
  } catch {
    return undefined;
  }
}
function attach(account?: Account, name?: string, email?: string) {
  bindAccount(account);
  useAuthStore.setState({
    signedIn: !!account,
    role: account?.role || "user",
    email: email || "",
  });
  const profiles = account
    ? account.read("profiles")
    : guestState("mori-profile");
  const settings = account
    ? account.read("settings")
    : guestState("mori-settings");
  useProfileStore.setState(
    profiles?.profiles?.[profiles.index]
      ? profiles
      : account
        ? { index: 0, profiles: [{ name: name || "Tôi", avatar: 16 }] }
        : useProfileStore.getInitialState(),
    true,
  );
  useSettingsStore.setState(
    { ...useSettingsStore.getInitialState(), ...settings },
    true,
  );
  function save(key: string, local: string, state: unknown) {
    if (account)
      void account
        .save(key, state)
        .catch(() => toast.error("Không thể đồng bộ. Hãy tải lại trang."));
    else localStorage.setItem(local, JSON.stringify({ state, version: 0 }));
  }
  const profilesOff = useProfileStore.subscribe(
    (state) => !account && save("profiles", "mori-profile", state),
  );
  const settingsOff = useSettingsStore.subscribe(
    (state) =>
      (!account ||
        JSON.stringify(account.read("settings")) !== JSON.stringify(state)) &&
      save("settings", "mori-settings", state),
  );
  return () => {
    profilesOff();
    settingsOff();
    bindAccount();
  };
}

type Props = { children: ReactNode };
function Boundary({
  session,
  children,
}: Props & { session?: ReturnType<typeof useSession>["session"] }) {
  const [state, set] = useState("loading");
  useEffect(() => {
    let active = true,
      cleanup: (() => void) | undefined;
    async function start() {
      const account = session
        ? await loadAccount(session.user.id, () => session.getToken())
        : undefined;
      if (!active) return;
      cleanup = attach(
        account,
        session?.user.fullName || session?.user.username || undefined,
        session?.user.primaryEmailAddress?.emailAddress,
      );
      set("ready");
    }
    start().catch(() => {
      if (active) set("error");
    });
    return () => {
      active = false;
      cleanup?.();
    };
  }, [session]);
  if (state === "error")
    return (
      <section className="page">
        <h1>Không thể tải thư viện</h1>
        <p>Kiểm tra kết nối Supabase rồi thử lại.</p>
        <button className="btn" onClick={() => location.reload()}>
          Thử lại
        </button>{" "}
        <Exit />
      </section>
    );
  return state === "ready" ? children : <Loading />;
}
import { SignOutButton } from "@clerk/nextjs";
function Exit() {
  return (
    <SignOutButton>
      <button>Đăng xuất</button>
    </SignOutButton>
  );
}
function SignedSession({ children }: Props) {
  const { session, isLoaded } = useSession();
  if (!isLoaded) return <Loading />;
  return (
    <Boundary key={session?.id || "guest"} session={session}>
      {children}
    </Boundary>
  );
}
export default function Session({ children }: Props) {
  return clerkEnabled ? (
    <SignedSession>{children}</SignedSession>
  ) : (
    <Boundary>{children}</Boundary>
  );
}
