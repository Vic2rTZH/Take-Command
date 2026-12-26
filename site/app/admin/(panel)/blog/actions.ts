"use server";

import { redirect } from "next/navigation";
import { draftArticle } from "@/lib/ai";
import { requireAdmin } from "@/lib/auth";
import { fromLusakaInput } from "@/lib/format";
import { isArticleCategory, isPillar, pillarTitle } from "@/lib/pillars";
import { db } from "@/lib/supabase";

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

async function save(formData: FormData, intent: "save" | "publish" | "unpublish") {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const back = `/admin/blog/${id || "new"}`;
  const fail = (m: string): never => redirect(`${back}?error=${encodeURIComponent(m)}`);

  const title = String(formData.get("title") || "").trim();
  const slug = String(formData.get("slug") || "").trim().toLowerCase();
  const pillar = String(formData.get("pillar") || "") || null;
  const publishAtRaw = String(formData.get("publish_at") || "").trim();
  const body = String(formData.get("body") || "");

  if (!title) fail("Add a title.");
  if (!SLUG_RE.test(slug)) fail("The web address can use lowercase letters, numbers and hyphens only.");
  if (pillar && !isArticleCategory(pillar)) fail("Choose a pillar or Zambian History.");

  let status = String(formData.get("status") || "draft");
  if (intent === "publish") status = "published";
  if (intent === "unpublish") status = "draft";
  if (!["draft", "published"].includes(status)) fail("Choose a status.");
  if (status === "published" && body.trim().length < 50) fail("Write the article before publishing.");

  // Empty date means "now". A future date schedules the article.
  const publishAt = publishAtRaw ? fromLusakaInput(publishAtRaw) : new Date().toISOString();
  if (!publishAt) fail("The publish date is not valid.");

  const row = {
    title: title.slice(0, 200),
    slug,
    excerpt: String(formData.get("excerpt") || "").trim().slice(0, 400),
    body: body.slice(0, 200_000),
    cover_url: String(formData.get("cover_url") || "").trim() || null,
    og_image_url: String(formData.get("cover_url") || "").trim() ? String(formData.get("og_image_url") || "").trim() || null : null,
    pillar,
    status,
    publish_at: publishAt!,
    show_signup: formData.get("show_signup") === "on",
    allow_comments: formData.get("allow_comments") === "on",
    updated_at: new Date().toISOString(),
  };

  const supabase = db();
  let savedId = id;
  if (id) {
    const { error } = await supabase.from("tc_posts").update(row).eq("id", id);
    if (error) fail(error.code === "23505" ? "Another article already uses that web address." : error.message);
  } else {
    const { data, error } = await supabase.from("tc_posts").insert(row).select("id").single();
    if (error) fail(error.code === "23505" ? "Another article already uses that web address." : error.message);
    savedId = data!.id;
  }
  redirect(`/admin/blog/${savedId}?saved=${intent}`);
}

export async function savePost(formData: FormData) {
  await save(formData, "save");
}

export async function publishPost(formData: FormData) {
  await save(formData, "publish");
}

export async function unpublishPost(formData: FormData) {
  await save(formData, "unpublish");
}

export async function deletePost(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (String(formData.get("confirm") || "").trim().toUpperCase() !== "DELETE") {
    redirect(`/admin/blog/${id}?error=${encodeURIComponent("Type DELETE to confirm.")}`);
  }
  const { error } = await db().from("tc_posts").delete().eq("id", id);
  if (error) redirect(`/admin/blog/${id}?error=${encodeURIComponent(error.message)}`);
  redirect("/admin/blog?deleted=1");
}

const LENGTHS: Record<string, number> = { short: 600, medium: 900, long: 1500 };

/** Drafts the article with AI and saves it as a draft. Never publishes. */
export async function draftPostWithAI(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const back = `/admin/blog/${id || "new"}`;
  const fail = (m: string): never => redirect(`${back}?error=${encodeURIComponent(m)}`);

  const topic = String(formData.get("ai_topic") || "").trim().slice(0, 300);
  const points = String(formData.get("ai_points") || "").trim().slice(0, 6000);
  const source = String(formData.get("ai_source") || "").trim().slice(0, 60000);
  const words = LENGTHS[String(formData.get("ai_length") || "medium")] ?? 900;
  const pillar = String(formData.get("pillar") || "") || null;
  if (pillar && !isPillar(pillar)) fail("The writing assistant uses the Take Command voice. For Zambian History, write or paste the article yourself.");
  if (!topic && !points && !source) fail("For an AI draft, give a topic, your key points or some text to work from.");

  const supabase = db();
  if (id) {
    const { data: cur } = await supabase.from("tc_posts").select("status, body").eq("id", id).maybeSingle();
    if (!cur) fail("Article not found.");
    if (cur!.status !== "draft") fail("Unpublish the article before drafting it again with AI.");
    if (cur!.body.trim() && formData.get("ai_replace") !== "on") fail("This article already has text. Tick 'Replace the current title, excerpt and article' to draft over it.");
  }

  const result = await draftArticle({ topic, pillar: pillarTitle(pillar), points, source, words });
  if (!result.ok) fail(result.message);
  const d = (result as Extract<typeof result, { ok: true }>).draft;

  const fields = { title: d.title, excerpt: d.excerpt, body: d.body, pillar, updated_at: new Date().toISOString() };
  let savedId = id;
  for (let attempt = 0; attempt < 3; attempt++) {
    const slug = attempt === 0 ? d.slug : `${d.slug}-${Math.random().toString(36).slice(2, 6)}`;
    const q = id
      ? supabase.from("tc_posts").update({ ...fields, slug }).eq("id", id).select("id").single()
      : supabase.from("tc_posts").insert({ ...fields, slug, status: "draft", show_signup: true }).select("id").single();
    const { data, error } = await q;
    if (!error) {
      savedId = data!.id;
      break;
    }
    if (error.code !== "23505" || attempt === 2) fail(error.message);
  }
  redirect(`/admin/blog/${savedId}?saved=ai`);
}
