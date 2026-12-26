"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { db, STORIES_BUCKET } from "@/lib/supabase";

export async function setStoryRead(form: FormData): Promise<void> {
  await requireAdmin();
  const { error } = await db().from("tc_stories").update({ is_read: form.get("read") === "1" }).eq("id", String(form.get("id") ?? ""));
  if (error) throw new Error(error.message);
  revalidatePath("/admin", "layout");
}

export async function deleteStory(form: FormData): Promise<void> {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  const { data } = await db().from("tc_stories").select("files").eq("id", id).maybeSingle();
  const paths = ((data?.files ?? []) as { path: string }[]).map((f) => f.path);
  if (paths.length > 0) {
    const { error } = await db().storage.from(STORIES_BUCKET).remove(paths);
    if (error) throw new Error(error.message);
  }
  const { error } = await db().from("tc_stories").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin", "layout");
}
