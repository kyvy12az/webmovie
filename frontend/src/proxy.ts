import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export default process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  ? clerkMiddleware(async (auth, req) => {
      const path = req.nextUrl.pathname;
      if (!/^\/admin(?:\/|$)/.test(path)) return NextResponse.next();
      const { userId, getToken } = await auth();
      if (!userId) return NextResponse.redirect(new URL("/login", req.url));
      const token = await getToken(),
        url = process.env.NEXT_PUBLIC_SUPABASE_URL,
        key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      if (token && url && key) {
        const result = await fetch(url + "/rest/v1/rpc/mori_social", {
          method: "POST",
          cache: "no-store",
          headers: {
            apikey: key,
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ op: "role" }),
        }).catch(() => null);
        const role = result?.ok ? await result.json() : null;
        if (
          role === "admin" ||
          (role === "moderator" && path === "/admin/comments")
        )
          return NextResponse.next();
      }
      return NextResponse.redirect(new URL("/home", req.url));
    })
  : (req: Request) =>
      new URL(req.url).pathname.startsWith("/admin")
        ? NextResponse.redirect(new URL("/home", req.url))
        : NextResponse.next();

export const config = {
  matcher: ["/admin/:path*", "/((?!_next|api/catalog|.*\\..*).*)"],
};
