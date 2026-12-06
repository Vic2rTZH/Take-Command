"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { fromLusakaInput } from "@/lib/format";
import { isPillar } from "@/lib/pillars";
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
  if (pillar && !isPillar(pillar)) fail("Choose one of the six pillars.");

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
    pillar,
    status,
    publish_at: publishAt!,
    show_signup: formData.get("show_signup") === "on",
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
