import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { createClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
export async function POST(request: NextRequest) {
  const secret = process.env.SUPABASE_SECRET_KEY,
    url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!secret || !url || !process.env.CLERK_WEBHOOK_SIGNING_SECRET)
    return new Response(null, { status: 503 });
  const event = await verifyWebhook(request).catch(() => null);
  if (!event) return new Response(null, { status: 400 });
  if (
    event.type !== "user.created" &&
    event.type !== "user.updated" &&
    event.type !== "user.deleted"
  )
    return new Response(null, { status: 204 });
  const user = event.type === "user.deleted" ? null : event.data;
  const { error } = await createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).rpc("mori_clerk", {
    uid: event.data.id,
    event_ms: event.timestamp,
    removed: !user,
    label: user
      ? [user.first_name, user.last_name].filter(Boolean).join(" ") ||
        user.username
      : null,
    address:
      user?.email_addresses.find((a) => a.id === user.primary_email_address_id)
        ?.email_address ?? null,
  });
  return new Response(null, { status: error ? 500 : 204 });
}
