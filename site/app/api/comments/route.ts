import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { db, dbConfigured } from "@/lib/supabase";
import { emailConfigured, sendCommentNotice } from "@/lib/email";
import { CONTACT_EMAIL, SITE_URL } from "@/lib/site";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function fail(message: string, status: number) {
  return NextResponse.json({ ok: false, message }, { status });
}

/** A reader submits a comment. It is stored as pending and the owner is emailed; nothing is public until approved. */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return fail("Invalid request.", 400);
  }

  // Honeypot: real people never fill this hidden field. Pretend success so bots learn nothing.
  if (typeof body.website === "string" && body.website.trim() !== "") return NextResponse.json({ ok: true });

  const slug = String(body.slug ?? "").trim();
  const name = String(body.name ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  const email = String(body.email ?? "").trim().toLowerCase();
  const text = String(body.body ?? "").replace(/\r\n/g, "\n").trim();

  if (!name) return fail("Please add your name.", 400);
  if (!EMAIL_RE.test(email) || email.length > 320) return fail("Please enter a valid email address. It is never shown.", 400);
  if (text.length < 2) return fail("Please write a comment.", 400);
  if (text.length > 4000) return fail("Please keep your comment under 4,000 characters.", 400);
  if ((text.match(/https?:\/\/|www\./gi) || []).length > 2) return fail("Please include no more than two links.", 400);
  if (!dbConfigured) return fail("Comments are not switched on yet.", 503);

  const supabase = db();
  const { data: post } = await supabase
    .from("tc_posts")
    .select("id, title, slug, status, publish_at, allow_comments")
    .eq("slug", slug)
    .maybeSingle();
  if (!post || post.status !== "published" || new Date(post.publish_at).getTime() > Date.now()) return fail("This article is not available.", 404);
  if (!post.allow_comments) return fail("Comments are closed on this article.", 403);

  // Rate limit by an anonymous daily visitor hash (no IP address is stored).
  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  const ua = request.headers.get("user-agent") || "";
  const day = new Date().toISOString().slice(0, 10);
  const visitor = createHash("sha256").update(`${day}|${ip}|${ua}|${process.env.ANALYTICS_SALT || "take-command"}|comments`).digest("hex").slice(0, 32);
  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  const { count: recent } = await supabase.from("tc_comments").select("id", { count: "exact", head: true }).eq("visitor_hash", visitor).gte("created_at", since);
  if ((recent ?? 0) >= 3) return fail("You have sent several comments in a short time. Please wait a few minutes.", 429);

  const { data: created, error } = await supabase.from("tc_comments").insert({ post_id: post.id, name, email, body: text, visitor_hash: visitor }).select("id").single();
  if (error) return fail("Something went wrong. Please try again.", 500);

  if (emailConfigured) {
    const to = (process.env.ADMIN_EMAILS || "").split(",").map((e) => e.trim()).filter(Boolean)[0] || CONTACT_EMAIL;
    const sent = await sendCommentNotice({
      to,
      postTitle: post.title,
      postUrl: `${SITE_URL}/blog/${post.slug}`,
      name,
      body: text,
      adminUrl: `${SITE_URL}/admin/comments`,
    });
    if (!sent.ok) console.error("Comment notice failed:", sent.error);
  }
  return NextResponse.json({ ok: true, id: created?.id });
}
