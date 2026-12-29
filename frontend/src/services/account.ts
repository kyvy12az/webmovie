import { createClient } from "@supabase/supabase-js";

export const clerkEnabled = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Only mounted by the client session boundary. Never persist signed-in data on disk.
export async function loadAccount(
  owner: string,
  accessToken: () => Promise<string | null>,
) {
  if (!url || !key) throw Error("Missing Supabase configuration");
  const db = createClient(url, key, {
    accessToken: async () => {
      const token = await accessToken();
      if (!token) throw Error("Session expired");
      return token;
    },
  });

  const storageKey = "mori:active:" + owner;
  const active = sessionStorage.getItem(storageKey);
  async function rpc(op: string, pid: string | null, args: object = {}) {
    const { data, error } = await db.rpc("mori_library", { op, pid, args });
    if (error) throw error;
    return data;
  }
  const snapshot = await rpc("open", active).catch((e) => {
    if (active && e.message === "Invalid profile") return rpc("open", null);
    throw e;
  });
  const pid: string = snapshot.active;
  sessionStorage.setItem(storageKey, pid);
  const rows = snapshot.items,
    versions = snapshot.revisions;
  rows.profiles = {
    profiles: snapshot.profiles,
    index: snapshot.profiles.findIndex((p: { id: string }) => p.id === pid),
  };
  const writes = new Map<string, Promise<void>>();
  function save(category: string, payload: unknown) {
    const pending = writes.get(category) ?? Promise.resolve();
    const next = pending
      .catch(() => {})
      .then(async () => {
        versions[category] = await rpc("save", pid, {
          category,
          payload,
          revision: versions[category] ?? 0,
        });
        rows[category] = payload;
      });
    writes.set(category, next);
    return next;
  }
  async function refresh() {
    await Promise.allSettled(writes.values());
    const before = { ...versions },
      fresh = await rpc("open", pid);
    const changed: string[] = [];
    for (const [key, v] of Object.entries(fresh.revisions)) {
      if (v !== versions[key] && versions[key] === before[key]) {
        rows[key] = fresh.items[key] ?? [];
        versions[key] = v;
        changed.push(key);
      }
    }
    rows.ratings = fresh.items.ratings ?? [];
    rows.profiles.profiles = fresh.profiles;
    return [...changed, "ratings"];
  }
  return {
    db,
    pid,
    role: String(snapshot.role),
    refresh,
    read: (key: string) => rows[key],
    save,
    edit: (args: object) => rpc("profile", pid, args),
    async switchProfile(id: string) {
      await Promise.allSettled(writes.values());
      sessionStorage.setItem(storageKey, id);
      // Restart the session boundary and discard the previous profile’s query cache.
      location.reload();
    },
  };
}
export type Account = Awaited<ReturnType<typeof loadAccount>>;
export function publicDatabase() {
  if (!url || !key) throw Error("Supabase chưa được cấu hình");
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
