import { NextResponse } from "next/server";
import { db, dbConfigured } from "@/lib/supabase";
import { countableVisitor } from "@/lib/visitor";

/** Counts one play of a live episode. The player calls this once per episode per page load. */
export async function POST(request: Request) {
  if (!dbConfigured) return new NextResponse(null, { status: 204 });
  try {
    const body = await request.json();
    const slug = String(body.slug ?? "").slice(0, 120);
    const visitor = slug ? await countableVisitor(request) : null;
    if (visitor) {
      const { data } = await db().from("tc_episodes").select("id").eq("slug", slug).eq("status", "published").lte("publish_at", new Date().toISOString()).maybeSingle();
      if (data) await db().from("tc_episode_plays").insert({ episode_id: data.id, visitor_hash: visitor });
    }
  } catch (e) {
    console.warn("play count failed", e);
  }
  return new NextResponse(null, { status: 204 });
}
