import { NextResponse } from "next/server";
import { db, dbConfigured } from "@/lib/supabase";
import { countableVisitor } from "@/lib/visitor";

export async function POST(request: Request) {
  if (!dbConfigured) return new NextResponse(null, { status: 204 });
  try {
    const body = await request.json();
    const path = String(body.path ?? "").slice(0, 200);
    if (!path.startsWith("/") || path.startsWith("/admin") || path.startsWith("/api") || path.startsWith("/unsubscribe")) return new NextResponse(null, { status: 204 });

    const visitor = await countableVisitor(request);
    if (!visitor) return new NextResponse(null, { status: 204 });

    let referrerHost: string | null = null;
    try {
      const ref = String(body.referrer ?? "");
      if (ref) {
        const host = new URL(ref).hostname.replace(/^www\./, "");
        const own = new URL(request.url).hostname.replace(/^www\./, "");
        if (host && host !== own) referrerHost = host.slice(0, 120);
      }
    } catch {
      referrerHost = null;
    }

    const slug = body.slug ? String(body.slug).slice(0, 120) : null;
    await db().from("tc_page_views").insert({ path, resource_slug: slug, referrer_host: referrerHost, visitor_hash: visitor });
  } catch (e) {
    console.warn("track failed", e);
  }
  return new NextResponse(null, { status: 204 });
}
