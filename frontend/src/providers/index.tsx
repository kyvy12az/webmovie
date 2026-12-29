"use client";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useState, Suspense, useEffect } from "react";
import { MotionConfig, motion } from "motion/react";
import { Toaster } from "sonner";
import { usePathname } from "next/navigation";
import { currentAccount } from "@/services/api-client";
import { useProfileStore, useSettingsStore } from "@/stores";
import Session from "./Session";
import Header from "@/components/Header";
import Loading from "@/app/loading";
export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <Session>
      <App>{children}</App>
    </Session>
  );
}
function App({ children }: { children: React.ReactNode }) {
  const [client] = useState(
      () =>
        new QueryClient({
          defaultOptions: { queries: { staleTime: 60000, retry: 1 } },
        }),
    ),
    p = usePathname();
  useEffect(() => {
    const account = currentAccount();
    if (!account) return;
    let active = true,
      running = false;
    async function refresh() {
      if (!account || running || document.hidden) return;
      running = true;
      try {
        const keys = await account.refresh();
        if (!active) return;
        const next = account.read("profiles");
        if (JSON.stringify(next) !== JSON.stringify(useProfileStore.getState()))
          useProfileStore.setState(next);
        for (const k of keys) {
          if (k === "settings") useSettingsStore.setState(account.read(k));
          else client.setQueryData([k], account.read(k));
        }
        if (keys.some((k) => ["favorites", "playlists", "history"].includes(k)))
          void client.invalidateQueries({ queryKey: ["movies"] });
      } catch {
        /* Retry on next focus without replacing in-memory data. */
      } finally {
        running = false;
      }
    }
    window.addEventListener("focus", refresh);
    const timer = setInterval(refresh, 60000);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [client]);

  return (
    <QueryClientProvider client={client}>
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<Loading />}>
          {!p.startsWith("/admin") &&
            !p.startsWith("/watch/") &&
            !/^\/watch-party\/(?!create$).+/.test(p) && <Header />}
          <motion.main
            key={p}
            initial={{ opacity: 0.96 }}
            transition={{ duration: 0.32 }}
            animate={{ opacity: 1 }}
          >
            {children}
          </motion.main>
        </Suspense>
        <Toaster theme="dark" />
      </MotionConfig>
    </QueryClientProvider>
  );
}
