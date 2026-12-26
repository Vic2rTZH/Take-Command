import { after, NextResponse } from "next/server";
import { db, dbConfigured, STORIES_BUCKET } from "@/lib/supabase";
import { extOf, FILE_TYPES, fileProblem } from "@/lib/story-files";
import { notifyStory } from "@/lib/stories";

/** Long enough for the fallback notice below. */
export const maxDuration = 180;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const fail = (message: string, status: number) => NextResponse.json({ ok: false, message }, { status });
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

/** Saves a story, then hands back one-time upload targets so files go straight to private storage. */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return fail("Invalid request.", 400);
  }
  if (typeof body.website === "string" && body.website.trim() !== "") return NextResponse.json({ ok: true, uploads: [] });

  const text = (k: string) => String(body[k] ?? "").trim();
  const title = text("title");
  const story = text("body");
  const name = text("name");
  const email = text("email").toLowerCase();
  let link = text("link");
  if (!title || title.length > 160) return fail("Please give your story a title.", 400);
  if (!story || story.length > 6000) return fail("Please tell me the story, in up to 6,000 characters.", 400);
  if (!name || name.length > 120) return fail("Please add your name.", 400);
  if (!EMAIL_RE.test(email) || email.length > 320) return fail("Please enter a valid email address.", 400);
  if (link) {
    if (!/^[a-z][a-z0-9+.-]*:/i.test(link)) link = `https://${link}`;
    if (!/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(link) || link.length > 500) return fail("Please check the link. It should look like https://example.com", 400);
  }
  if (body.mayUse !== true) return fail("Please tick the box to give permission for your story to be used.", 400);
  const files = (Array.isArray(body.files) ? body.files : []).map((f) => ({ name: String(f?.name ?? "").slice(-150), size: Number(f?.size) }));
  const problem = fileProblem(files);
  if (problem) return fail(problem, 400);
  if (!dbConfigured) return fail("This form is not switched on yet. Please try again later.", 503);

  const supabase = db();
  // Keeps a script from filling the inbox: a few a day from one address, and a ceiling for the whole form.
  const [mine, all] = await Promise.all([
    supabase.from("tc_stories").select("id", { count: "exact", head: true }).eq("email", email).gte("created_at", ago(864e5)),
    supabase.from("tc_stories").select("id", { count: "exact", head: true }).gte("created_at", ago(36e5)),
  ]);
  if (mine.error || all.error) return fail("Something went wrong. Please try again.", 500);
  if ((mine.count ?? 0) >= 5 || (all.count ?? 0) >= 40) return fail("That is a lot of stories at once. Please try again later.", 429);

  const id = crypto.randomUUID();
  const stored = files.map((f, i) => ({ name: f.name, path: `${id}/${i + 1}.${extOf(f.name)}`, type: FILE_TYPES[extOf(f.name)] }));
  const { data, error } = await supabase
    .from("tc_stories")
    .insert({ id, title, body: story, link: link || null, name, email, may_use: true, files: stored.map(({ name, path }) => ({ name, path })) })
    .select("send_key")
    .single();
  if (error || !data) return fail("Something went wrong. Please try again.", 500);

  if (stored.length === 0) {
    await notifyStory(id);
    return NextResponse.json({ ok: true, uploads: [] });
  }
  const uploads = await Promise.all(
    stored.map(async (f) => {
      const { data: t } = await supabase.storage.from(STORIES_BUCKET).createSignedUploadUrl(f.path);
      return t ? { path: t.path, token: t.token, type: f.type } : null;
    }),
  );
  // If the page is closed before the files finish, the notice still goes out. notifyStory only ever sends once.
  after(async () => {
    await new Promise((r) => setTimeout(r, 120_000));
    await notifyStory(id);
  });
  return NextResponse.json({ ok: true, id, key: data.send_key, bucket: STORIES_BUCKET, uploads });
}
