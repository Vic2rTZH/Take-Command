import { NextResponse } from "next/server";
import { db, dbConfigured, STORIES_BUCKET } from "@/lib/supabase";
import { notifyStory, type StoryFile } from "@/lib/stories";

const UUID = /^[0-9a-f-]{36}$/i;

/** Called once the uploads finish: keeps only the files that arrived, then sends the notification. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const id = String(body.id ?? "");
  const key = String(body.key ?? "");
  if (!dbConfigured || !UUID.test(id) || !UUID.test(key)) return NextResponse.json({ ok: false }, { status: 400 });
  const supabase = db();
  const { data: row } = await supabase.from("tc_stories").select("files, notified_at").eq("id", id).eq("send_key", key).maybeSingle();
  if (!row) return NextResponse.json({ ok: false }, { status: 404 });
  if (row.notified_at) return NextResponse.json({ ok: true });
  const { data: found, error } = await supabase.storage.from(STORIES_BUCKET).list(id);
  if (!error) {
    const names = new Set((found ?? []).map((f) => `${id}/${f.name}`));
    await supabase.from("tc_stories").update({ files: (row.files as StoryFile[]).filter((f) => names.has(f.path)) }).eq("id", id);
  }
  await notifyStory(id);
  return NextResponse.json({ ok: true });
}
