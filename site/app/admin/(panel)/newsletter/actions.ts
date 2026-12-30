"use server";

import { redirect } from "next/navigation";
import { Resend } from "resend";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/supabase";
import { draftBrief, type BriefDraft } from "@/lib/ai";
import { BRIEF_COLUMNS, briefProblems, oneClickUrl, renderBrief, unsubscribeUrl, type Brief, type BriefArticle } from "@/lib/brief";
import { SITE_URL } from "@/lib/site";
import { logoAttachment } from "@/lib/logo-inline";
import { signatureAttachment } from "@/lib/signature-inline";

function fields(formData: FormData) {
  const get = (k: string) => String(formData.get(k) || "").trim();
  return {
    subject: get("subject").slice(0, 150),
    bluf: get("bluf").slice(0, 600),
    ideas: [get("idea1"), get("idea2"), get("idea3")].map((x) => x.slice(0, 800)),
    questions: [get("q1"), get("q2")].map((x) => x.slice(0, 400)),
    action: get("action").slice(0, 600),
  };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const postIdOf = (formData: FormData) => {
  const v = String(formData.get("post_id") || "");
  return UUID_RE.test(v) ? v : null;
};

/** The live article an issue links to, for the email's "Read the full article" button. */
async function articleFor(postId: string | null): Promise<(BriefArticle & { body: string; live: boolean }) | null> {
  if (!postId) return null;
  const { data } = await db().from("tc_posts").select("slug, title, body, status, publish_at").eq("id", postId).maybeSingle();
  if (!data) return null;
  const live = data.status === "published" && new Date(data.publish_at).getTime() <= Date.now();
  return { title: data.title, url: `${SITE_URL}/blog/${data.slug}`, body: data.body, live };
}

export async function createIssue() {
  await requireAdmin();
  const supabase = db();
  const { data: last } = await supabase.from("tc_newsletters").select("issue_no").order("issue_no", { ascending: false, nullsFirst: false }).limit(1).maybeSingle();
  const issue_no = (last?.issue_no ?? 0) + 1;
  const { data, error } = await supabase.from("tc_newsletters").insert({ issue_no, ideas: ["", "", ""], questions: ["", ""] }).select("id").single();
  if (error || !data) redirect(`/admin/newsletter?error=${encodeURIComponent(error?.message || "Could not create the issue.")}`);
  redirect(`/admin/newsletter/${data.id}`);
}

async function loadDraft(id: string): Promise<Brief> {
  const { data } = await db().from("tc_newsletters").select(BRIEF_COLUMNS).eq("id", id).maybeSingle();
  if (!data) redirect("/admin/newsletter");
  const b = data as Brief;
  if (b.status !== "draft") redirect(`/admin/newsletter/${id}`);
  return b;
}

export async function saveIssue(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  await loadDraft(id);
  const { error } = await db().from("tc_newsletters").update({ ...fields(formData), post_id: postIdOf(formData), updated_at: new Date().toISOString() }).eq("id", id).eq("status", "draft");
  if (error) redirect(`/admin/newsletter/${id}?error=${encodeURIComponent(error.message)}`);
  redirect(`/admin/newsletter/${id}?saved=1`);
}

export async function aiDraft(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  await loadDraft(id);
  const notes = String(formData.get("notes") || "").trim().slice(0, 4000);
  const postId = postIdOf(formData);
  const article = await articleFor(postId);
  if (!notes && !article) redirect(`/admin/newsletter/${id}?error=${encodeURIComponent("Choose an article to draft from, or write a topic or some notes for the AI.")}`);
  const current: BriefDraft = fields(formData);
  // Keep any unsaved edits (and the linked article) before drafting.
  await db().from("tc_newsletters").update({ ...current, post_id: postId, updated_at: new Date().toISOString() }).eq("id", id).eq("status", "draft");
  // With an article and no instructions, write fresh from the article rather than revising older text.
  const fresh = article && !notes;
  const result = await draftBrief(notes, fresh ? undefined : current, article ? { title: article.title, body: article.body } : undefined);
  if (!result.ok) redirect(`/admin/newsletter/${id}?error=${encodeURIComponent(result.message)}`);
  await db().from("tc_newsletters").update({ ...result.draft, updated_at: new Date().toISOString() }).eq("id", id).eq("status", "draft");
  redirect(`/admin/newsletter/${id}?drafted=1`);
}

export async function sendTest(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") || "");
  await loadDraft(id);
  const f = fields(formData);
  await db().from("tc_newsletters").update({ ...f, post_id: postIdOf(formData), updated_at: new Date().toISOString() }).eq("id", id).eq("status", "draft");
  const b = await loadDraft(id);
  const art = await articleFor(b.post_id);
  const { html, text } = renderBrief(b, `${SITE_URL}/unsubscribe`, undefined, art);
  const from = process.env.EMAIL_FROM;
  if (!process.env.RESEND_API_KEY || !from) redirect(`/admin/newsletter/${id}?error=${encodeURIComponent("Email is not configured.")}`);
  const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({ from: from!, to: admin, subject: `[Test] ${b.subject || "The Take Command Brief"}`, html, text, replyTo: process.env.EMAIL_REPLY_TO || undefined, attachments: [logoAttachment, signatureAttachment] });
  if (error) redirect(`/admin/newsletter/${id}?error=${encodeURIComponent(`Test email failed: ${error.message}`)}`);
  redirect(`/admin/newsletter/${id}?tested=1`);
}

type Recipient = { id: string; email: string; unsub_token: string };

/** Sends the issue to each recipient (about two a second, within Resend's limit) and records who received it. */
async function sendIssueTo(b: Brief, list: Recipient[], key: string, from: string): Promise<{ sent: number; failures: string[] }> {
  const art = await articleFor(b.post_id);
  const article = art?.live ? { title: art.title, url: art.url } : null;
  const resend = new Resend(key);
  const supabase = db();
  let sent = 0;
  const failures: string[] = [];
  for (const sub of list) {
    const url = unsubscribeUrl(sub.unsub_token);
    const { html, text } = renderBrief(b, url, undefined, article);
    const { error } = await resend.emails.send({
      from,
      to: sub.email,
      subject: b.subject,
      html,
      text,
      replyTo: process.env.EMAIL_REPLY_TO || undefined,
      attachments: [logoAttachment, signatureAttachment],
      headers: { "List-Unsubscribe": `<${oneClickUrl(sub.unsub_token)}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    });
    if (error) failures.push(error.message);
    else {
      sent += 1;
      await supabase.from("tc_newsletter_sends").upsert({ newsletter_id: b.id, subscriber_id: sub.id }, { onConflict: "newsletter_id,subscriber_id", ignoreDuplicates: true });
    }
    await new Promise((r) => setTimeout(r, 550));
  }
  return { sent, failures };
}

export async function broadcastIssue(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const expected = Number(formData.get("expected") || 0);
  const back = (m: string): never => redirect(`/admin/newsletter/${id}?error=${encodeURIComponent(m)}`);
  if (formData.get("confirm") !== "on") back("Tick the box to confirm the send.");

  const b = await loadDraft(id);
  const problems = briefProblems(b);
  if (problems.length) back(`Save a complete issue first. ${problems.join(" ")}`);
  const linked = await articleFor(b.post_id);
  if (b.post_id && !linked?.live) back("The linked article is not live yet. Publish it first (or remove the link), so the button does not lead to a missing page.");

  const from = process.env.EMAIL_FROM;
  const key = process.env.RESEND_API_KEY;
  if (!key || !from) back("Email is not configured.");

  const supabase = db();
  const { data: subs, error: sErr } = await supabase.from("tc_subscribers").select("id, email, unsub_token").eq("newsletter", true);
  if (sErr) back(sErr.message);
  const list = subs ?? [];
  if (list.length === 0) back("There are no newsletter subscribers yet.");
  if (list.length !== expected) back(`The subscriber count changed to ${list.length}. Check and confirm again.`);

  // Lock the issue so a double click cannot send it twice.
  const { data: locked } = await supabase.from("tc_newsletters").update({ status: "sending" }).eq("id", id).eq("status", "draft").select("id");
  if (!locked || locked.length === 0) redirect(`/admin/newsletter/${id}`);

  // Sent one at a time: batch sending does not support the embedded logo.
  const { sent, failures } = await sendIssueTo(b, list as Recipient[], key!, from!);

  if (sent === 0) {
    await supabase.from("tc_newsletters").update({ status: "draft" }).eq("id", id);
    back(`Nothing was sent: ${failures[0] || "unknown error"}`);
  }
  await supabase.from("tc_newsletters").update({ status: "sent", recipients: sent, sent_at: new Date().toISOString() }).eq("id", id);
  redirect(`/admin/newsletter/${id}?sent=${sent}${failures.length ? `&failed=${list.length - sent}` : ""}`);
}

export async function deleteIssue(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  await db().from("tc_newsletters").delete().eq("id", id).eq("status", "draft");
  redirect("/admin/newsletter");
}

/** Sends an already-sent issue to newsletter subscribers who have not received it (for example, people who joined later). */
export async function sendToNewSubscribers(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const expected = Number(formData.get("expected") || 0);
  const back = (m: string): never => redirect(`/admin/newsletter/${id}?error=${encodeURIComponent(m)}`);
  if (formData.get("confirm") !== "on") back("Tick the box to confirm the send.");

  const supabase = db();
  const { data } = await supabase.from("tc_newsletters").select(BRIEF_COLUMNS).eq("id", id).maybeSingle();
  if (!data) redirect("/admin/newsletter");
  const b = data as Brief;
  if (b.status !== "sent") back("Only a sent issue can go to new subscribers.");

  const from = process.env.EMAIL_FROM;
  const key = process.env.RESEND_API_KEY;
  if (!key || !from) back("Email is not configured.");

  const [{ data: subs, error: sErr }, { data: done }] = await Promise.all([
    supabase.from("tc_subscribers").select("id, email, unsub_token").eq("newsletter", true),
    supabase.from("tc_newsletter_sends").select("subscriber_id").eq("newsletter_id", id),
  ]);
  if (sErr) back(sErr.message);
  const received = new Set((done ?? []).map((d) => d.subscriber_id));
  const list = ((subs ?? []) as Recipient[]).filter((s) => !received.has(s.id));
  if (list.length === 0) back("Everyone subscribed has already received this issue.");
  if (list.length !== expected) back(`The number of new subscribers changed to ${list.length}. Check and confirm again.`);

  // Lock while sending so a double click cannot send twice.
  const { data: locked } = await supabase.from("tc_newsletters").update({ status: "sending" }).eq("id", id).eq("status", "sent").select("id");
  if (!locked || locked.length === 0) redirect(`/admin/newsletter/${id}`);
  const { sent, failures } = await sendIssueTo(b, list, key!, from!);
  await supabase.from("tc_newsletters").update({ status: "sent", recipients: (b.recipients ?? 0) + sent }).eq("id", id);
  if (sent === 0) back(`Nothing was sent: ${failures[0] || "unknown error"}`);
  redirect(`/admin/newsletter/${id}?sent=${sent}${failures.length ? `&failed=${list.length - sent}` : ""}&extra=1`);
}
