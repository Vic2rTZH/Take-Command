import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/auth";
import { db, STORIES_BUCKET } from "@/lib/supabase";

export const dynamic = "force-dynamic";

/** Downloads one private attachment for a signed-in admin. */
export async function GET(request: Request) {
  if (!(await currentAdmin())) return new NextResponse("Not signed in", { status: 401 });
  const q = new URL(request.url).searchParams;
  const { data: row } = await db().from("tc_stories").select("files").eq("id", q.get("id") ?? "").maybeSingle();
  const file = (row?.files as { name: string; path: string }[] | undefined)?.[Number(q.get("n"))];
  if (!file) return new NextResponse("File not found", { status: 404 });
  const { data } = await db().storage.from(STORIES_BUCKET).createSignedUrl(file.path, 60, { download: file.name });
  return data ? NextResponse.redirect(data.signedUrl) : new NextResponse("File not found", { status: 404 });
}
