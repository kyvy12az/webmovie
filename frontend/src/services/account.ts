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
  const { data, error } = await db
    .from("mori_data")
    .select("category,payload,revision")
    .eq("owner_id", owner);
  if (error) throw error;
  const rows = new Map(data.map((row) => [String(row.category), row]));
  const writes = new Map<string, Promise<void>>();
  function save(category: string, payload: unknown) {
    const pending = writes.get(category) ?? Promise.resolve();
    const next = pending
      .catch(() => {})
      .then(async () => {
        const old = rows.get(category);
        const revision = (old?.revision ?? 0) + 1;
        const table = db.from("mori_data");
        const request = old
          ? table
              .update({ payload, revision })
              .eq("owner_id", owner)
              .eq("category", category)
              .eq("revision", old.revision)
          : table.insert({ owner_id: owner, category, payload });
        const result = await request.select("revision").single();
        if (result.error) throw result.error;
        rows.set(category, { category, payload, revision });
      });
    writes.set(category, next);
    return next;
  }
  return { read: (name: string) => rows.get(name)?.payload, save };
}
export type Account = Awaited<ReturnType<typeof loadAccount>>;
