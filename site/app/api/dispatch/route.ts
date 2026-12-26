import { NextResponse } from "next/server";
import { db, dbConfigured } from "@/lib/supabase";
import { sendDispatchWelcome } from "@/lib/email";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const fail = (message: string, status: number) => NextResponse.json({ ok: false, message }, { status });

/** Joins The Z Historian Dispatch. Its own list: this never adds anyone to The Take Command Brief. */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return fail("Invalid request.", 400);
  }
  if (typeof body.website === "string" && body.website.trim() !== "") return NextResponse.json({ ok: true });

  const email = String(body.email ?? "").trim().toLowerCase();
  const museum = body.from === "museum";
  if (!EMAIL_RE.test(email) || email.length > 320) return fail("Please enter a valid email address.", 400);
  if (!dbConfigured) return fail("Sign-up is not switched on yet. Please try again later.", 503);

  const supabase = db();
  const { data: existing, error: sErr } = await supabase.from("tc_dispatch_list").select("subscribed, museum").eq("email", email).maybeSingle();
  if (sErr) return fail("Something went wrong. Please try again.", 500);
  if (existing?.subscribed && (existing.museum || !museum)) return NextResponse.json({ ok: true });

  const { data, error } = await supabase
    .from("tc_dispatch_list")
    .upsert({ email, subscribed: true, ...(museum ? { museum: true } : {}), updated_at: new Date().toISOString() }, { onConflict: "email" })
    .select("unsub_token")
    .single();
  if (error || !data) return fail("Something went wrong. Please try again.", 500);

  // Already a reader: the museum interest is noted, with no second welcome email.
  if (existing?.subscribed) return NextResponse.json({ ok: true });

  const sent = await sendDispatchWelcome(email, data.unsub_token, museum);
  if (!sent.ok) console.error("Dispatch welcome email failed:", sent.error);
  return NextResponse.json({ ok: true });
}
