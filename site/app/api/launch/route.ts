import { NextResponse } from "next/server";
import { db, dbConfigured } from "@/lib/supabase";
import { sendLaunchWelcome, syncContact } from "@/lib/email";
import { INTEREST_CODES } from "@/lib/launch";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const fail = (message: string, status: number) => NextResponse.json({ ok: false, message }, { status });

/** Joins the launch list. The newsletter is a separate, explicit choice. */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return fail("Invalid request.", 400);
  }
  if (typeof body.website === "string" && body.website.trim() !== "") return NextResponse.json({ ok: true });

  const email = String(body.email ?? "").trim().toLowerCase();
  const name = String(body.name ?? "").trim().slice(0, 120) || null;
  const interests = Array.isArray(body.interests) ? INTEREST_CODES.filter((c) => (body.interests as unknown[]).includes(c)) : [];
  const newsletter = body.newsletter === true;
  if (!EMAIL_RE.test(email) || email.length > 320) return fail("Please enter a valid email address.", 400);
  if (!dbConfigured) return fail("Sign-up is not switched on yet. Please try again later.", 503);

  const supabase = db();
  const { data: existing, error: sErr } = await supabase.from("tc_launch_list").select("id, name, interests").eq("email", email).maybeSingle();
  if (sErr) return fail("Something went wrong. Please try again.", 500);
  const row = { email, name: existing?.name ?? name, interests: Array.from(new Set([...(existing?.interests ?? []), ...interests])), updated_at: new Date().toISOString() };
  const { error } = await supabase.from("tc_launch_list").upsert(row, { onConflict: "email" });
  if (error) return fail("Something went wrong. Please try again.", 500);

  if (newsletter) {
    const { data: sub } = await supabase.from("tc_subscribers").select("id, newsletter").eq("email", email).maybeSingle();
    const r = sub ? (sub.newsletter ? null : await supabase.from("tc_subscribers").update({ newsletter: true }).eq("id", sub.id)) : await supabase.from("tc_subscribers").insert({ email, name, newsletter: true });
    if (r?.error) console.error("Launch list: newsletter opt-in failed:", r.error.message);
    else await syncContact(email, name, true);
  }
  // Confirm by email only the first time someone joins.
  if (!existing) {
    const sent = await sendLaunchWelcome(email, name, newsletter);
    if (!sent.ok) console.error("Launch list confirmation failed:", sent.error);
  }
  return NextResponse.json({ ok: true });
}
