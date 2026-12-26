import { NextResponse } from "next/server";
import { db, dbConfigured } from "@/lib/supabase";
import { ENQUIRY_COLUMNS, type Enquiry } from "@/lib/enquiries";
import { ENQUIRY_KINDS } from "@/lib/enquiry-kinds";
import { sendEnquiryNotice } from "@/lib/email";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const fail = (message: string, status: number) => NextResponse.json({ ok: false, message }, { status });
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

/** Saves a speaking or training enquiry, then emails it to Victor. */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return fail("Invalid request.", 400);
  }
  if (typeof body.website === "string" && body.website.trim() !== "") return NextResponse.json({ ok: true });

  const text = (k: string) => String(body[k] ?? "").trim();
  const row = { kind: text("kind"), organisation: text("organisation"), event_date: text("event_date") || null, message: text("message"), name: text("name"), email: text("email").toLowerCase() };
  if (!(ENQUIRY_KINDS as readonly string[]).includes(row.kind)) return fail("Please choose what you are looking for.", 400);
  if (!row.organisation || row.organisation.length > 160) return fail("Please add your organisation.", 400);
  if (row.event_date && row.event_date.length > 80) return fail("Please shorten the date.", 400);
  if (!row.message || row.message.length > 4000) return fail("Please add a message, in up to 4,000 characters.", 400);
  if (!row.name || row.name.length > 120) return fail("Please add your name.", 400);
  if (!EMAIL_RE.test(row.email) || row.email.length > 320) return fail("Please enter a valid email address.", 400);
  if (!dbConfigured) return fail("This form is not switched on yet. Please try again later.", 503);

  const supabase = db();
  const [mine, all] = await Promise.all([
    supabase.from("tc_enquiries").select("id", { count: "exact", head: true }).eq("email", row.email).gte("created_at", ago(864e5)),
    supabase.from("tc_enquiries").select("id", { count: "exact", head: true }).gte("created_at", ago(36e5)),
  ]);
  if (mine.error || all.error) return fail("Something went wrong. Please try again.", 500);
  if ((mine.count ?? 0) >= 5 || (all.count ?? 0) >= 40) return fail("That is a lot of messages at once. Please try again later.", 429);

  const { data, error } = await supabase.from("tc_enquiries").insert(row).select(ENQUIRY_COLUMNS).single();
  if (error || !data) return fail("Something went wrong. Please try again.", 500);
  const sent = await sendEnquiryNotice(data as Enquiry);
  if (!sent.ok) console.error("Enquiry notice failed:", sent.error);
  return NextResponse.json({ ok: true });
}
