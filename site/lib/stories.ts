import "server-only";
import { db, dbConfigured } from "./supabase";
import { sendStoryNotice } from "./email";

export type StoryFile = { name: string; path: string };
export type Story = { id: string; title: string; body: string; link: string | null; name: string; email: string; may_use: boolean; files: StoryFile[]; is_read: boolean; created_at: string };
export const STORY_COLUMNS = "id, title, body, link, name, email, may_use, files, is_read, created_at";

/** Emails the story to Victor once. It is already saved, so a failed email never loses it. */
export async function notifyStory(id: string): Promise<void> {
  const supabase = db();
  const { data } = await supabase.from("tc_stories").update({ notified_at: new Date().toISOString() }).eq("id", id).is("notified_at", null).select(STORY_COLUMNS).maybeSingle();
  if (!data) return;
  const sent = await sendStoryNotice(data as Story);
  if (!sent.ok) console.error("Story notice failed:", sent.error);
}

export async function unreadStoryCount(): Promise<number> {
  if (!dbConfigured) return 0;
  const { count } = await db().from("tc_stories").select("id", { count: "exact", head: true }).eq("is_read", false);
  return count ?? 0;
}
