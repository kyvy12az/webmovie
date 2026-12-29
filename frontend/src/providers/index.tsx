"use client";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useState, useEffect, Suspense } from "react";
import { MotionConfig, motion } from "motion/react";
import { Toaster } from "sonner";
import { usePathname } from "next/navigation";
import { useAuthStore, useSettingsStore, useProfileStore } from "@/stores";
import Header from "@/components/Header";
import Loading from "@/app/loading";
export default function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
      () =>
        new QueryClient({
          defaultOptions: { queries: { staleTime: 60000, retry: 1 } },
        }),
    ),
    p = usePathname();
  useEffect(() => {
    useSettingsStore.persist.rehydrate();
    useProfileStore.persist.rehydrate();
    useAuthStore.setState({
      email: localStorage.email || sessionStorage.email || "",
    });
  }, []);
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
