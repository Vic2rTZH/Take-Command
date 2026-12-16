"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getEpisodeById, setPodcastSignup } from "@/lib/episodes";
import { fromLusakaInput } from "@/lib/format";
import { isPillar } from "@/lib/pillars";
import { getPublishedResource } from "@/lib/resources";
import { db, PUBLIC_BUCKET } from "@/lib/supabase";

function slugify(title: string): string {
  const s = title
    .normalize("NFKD")
    .replace(/[̀-ͯ'’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 70)
    .replace(/^-+|-+$/g, "");
  return s || "episode";
}

async function removeAudio(path: string) {
  const { error } = await db().storage.from(PUBLIC_BUCKET).remove([path]);
  if (error) console.error("removing episode audio failed", error.message);
}

async function save(formData: FormData, intent: "save" | "publish" | "unpublish") {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const fail = (m: string): never => redirect(`/admin/podcast/${id || "new"}?error=${encodeURIComponent(m)}`);

  const title = String(formData.get("title") || "").trim().slice(0, 200);
  const pillar = String(formData.get("pillar") || "");
  const audioPath = String(formData.get("audio_path") || "").trim();
  const seconds = parseInt(String(formData.get("duration_seconds") || ""), 10);
  const publishAtRaw = String(formData.get("publish_at") || "").trim();

  if (!title) fail("Add a title.");
  if (!isPillar(pillar)) fail("Choose a theme.");
  if (!/^podcast\/[a-z0-9.-]+$/.test(audioPath)) fail("Upload the audio first.");

  const current = id ? await getEpisodeById(id) : null;
  if (id && !current) fail("Episode not found.");

  // Empty date means "now". A future date schedules the episode.
  const publishAt = publishAtRaw ? fromLusakaInput(publishAtRaw) : new Date().toISOString();
  if (!publishAt) fail("The publish date is not valid.");

  const row = {
    title,
    summary: String(formData.get("summary") || "").trim().slice(0, 300),
    audio_path: audioPath,
    duration_seconds: Number.isFinite(seconds) && seconds > 0 ? seconds : null,
    pillar,
    status: intent === "publish" ? "published" : intent === "unpublish" ? "draft" : (current?.status ?? "draft"),
    publish_at: publishAt!,
    updated_at: new Date().toISOString(),
  };

  const supabase = db();
  let savedId = id;
  if (current) {
    const { error } = await supabase.from("tc_episodes").update(row).eq("id", id);
    if (error) fail(error.message);
    if (current.audio_path !== audioPath) await removeAudio(current.audio_path);
  } else {
    // The share link comes from the title and then stays fixed, so shared links keep working if the title changes.
    const base = slugify(title);
    for (let attempt = 0; attempt < 3; attempt++) {
      const slug = attempt === 0 ? base : `${base}-${Math.random().toString(36).slice(2, 6)}`;
      const { data, error } = await supabase.from("tc_episodes").insert({ ...row, slug }).select("id").single();
      if (!error) {
        savedId = data!.id;
        break;
      }
      if (error.code !== "23505" || attempt === 2) fail(error.message);
    }
  }
  redirect(`/admin/podcast/${savedId}?saved=${intent}`);
}

export async function saveEpisode(formData: FormData) {
  await save(formData, "save");
}

export async function publishEpisode(formData: FormData) {
  await save(formData, "publish");
}

export async function unpublishEpisode(formData: FormData) {
  await save(formData, "unpublish");
}

export async function deleteEpisode(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const fail = (m: string): never => redirect(`/admin/podcast/${id}?error=${encodeURIComponent(m)}`);
  if (String(formData.get("confirm") || "").trim().toUpperCase() !== "DELETE") fail("Type DELETE to confirm.");
  const current = await getEpisodeById(id);
  if (current) {
    const { error } = await db().from("tc_episodes").delete().eq("id", id);
    if (error) fail(error.message);
    await removeAudio(current.audio_path);
  }
  redirect("/admin/podcast?deleted=1");
}

export async function saveSignup(formData: FormData) {
  await requireAdmin();
  const value = String(formData.get("signup") || "");
  const fail = (m: string): never => redirect(`/admin/podcast?error=${encodeURIComponent(m)}`);
  if (value !== "auto" && value !== "none" && !(await getPublishedResource(value))) fail("Choose a published resource.");
  const error = await setPodcastSignup(value);
  if (error) fail(error);
  redirect("/admin/podcast?signup=1");
}
