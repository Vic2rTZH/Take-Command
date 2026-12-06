import "server-only";
import { createHash } from "node:crypto";
import { db, dbConfigured } from "./supabase";
import type { Comment, CommentStatus } from "./types";

const COLUMNS = "id, post_id, parent_id, name, body, status, is_author, created_at";

export type PublicComment = Comment & { avatar: string | null };
export type Thread = PublicComment & { replies: PublicComment[] };

/** Approved comments for an article, oldest first, with the author's replies under each one. */
export async function listApprovedComments(postId: string): Promise<Thread[]> {
  if (!dbConfigured) return [];
  const { data, error } = await db().from("tc_comments").select(`${COLUMNS}, email`).eq("post_id", postId).eq("status", "approved").order("created_at");
  if (error) {
    console.error("listApprovedComments failed", error.message);
    return [];
  }
  // Only a Gravatar hash leaves the server; the email itself is never sent to the page.
  const all: PublicComment[] = ((data ?? []) as (Comment & { email: string | null })[]).map(({ email, ...c }) => ({
    ...c,
    avatar: email ? createHash("sha256").update(email.trim().toLowerCase()).digest("hex") : null,
  }));
  const top = all.filter((c) => !c.parent_id).map((c) => ({ ...c, replies: [] as PublicComment[] }));
  const byId = new Map(top.map((t) => [t.id, t]));
  for (const c of all) if (c.parent_id) byId.get(c.parent_id)?.replies.push(c);
  return top;
}

export type AdminComment = Comment & { email: string | null; post: { slug: string; title: string } | null; replies: Comment[] };

/** Reader comments with a given status, newest first, with the article and any author replies. */
export async function listCommentsForAdmin(status: CommentStatus): Promise<AdminComment[]> {
  const { data, error } = await db()
    .from("tc_comments")
    .select(`${COLUMNS}, email, post:tc_posts(slug, title)`)
    .eq("status", status)
    .eq("is_author", false)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as AdminComment[];
  if (rows.length === 0) return [];
  const { data: replies } = await db()
    .from("tc_comments")
    .select(COLUMNS)
    .in("parent_id", rows.map((r) => r.id))
    .order("created_at");
  return rows.map((r) => ({ ...r, replies: ((replies ?? []) as Comment[]).filter((x) => x.parent_id === r.id) }));
}

export async function pendingCommentCount(): Promise<number> {
  if (!dbConfigured) return 0;
  const { count } = await db().from("tc_comments").select("id", { count: "exact", head: true }).eq("status", "pending");
  return count ?? 0;
}
