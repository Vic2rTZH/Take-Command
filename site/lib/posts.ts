import "server-only";
import { db, dbConfigured } from "./supabase";
import type { Post } from "./types";

const COLUMNS = "id, slug, title, excerpt, body, cover_url, og_image_url, pillar, status, publish_at, show_signup, allow_comments, created_at, updated_at";
const LIST_COLUMNS = "id, slug, title, excerpt, cover_url, og_image_url, pillar, status, publish_at, show_signup, allow_comments, created_at, updated_at";

/** Live articles (published and past their publish time), newest first. */
export async function listLivePosts(pillar?: string | null, limit?: number): Promise<Post[]> {
  if (!dbConfigured) return [];
  let q = db()
    .from("tc_posts")
    .select(LIST_COLUMNS)
    .eq("status", "published")
    .lte("publish_at", new Date().toISOString())
    .order("publish_at", { ascending: false });
  if (pillar) q = q.eq("pillar", pillar);
  if (limit) q = q.limit(limit);
  const { data, error } = await q;
  if (error) {
    console.error("listLivePosts failed", error.message);
    return [];
  }
  return (data ?? []).map((p) => ({ ...p, body: "" })) as Post[];
}

export async function getLivePost(slug: string): Promise<Post | null> {
  if (!dbConfigured) return null;
  const { data, error } = await db()
    .from("tc_posts")
    .select(COLUMNS)
    .eq("slug", slug)
    .eq("status", "published")
    .lte("publish_at", new Date().toISOString())
    .maybeSingle();
  if (error) {
    console.error("getLivePost failed", error.message);
    return null;
  }
  return (data as Post) ?? null;
}

export async function listAllPosts(): Promise<Post[]> {
  const { data, error } = await db().from("tc_posts").select(LIST_COLUMNS).order("publish_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((p) => ({ ...p, body: "" })) as Post[];
}

export async function getPostById(id: string): Promise<Post | null> {
  const { data, error } = await db().from("tc_posts").select(COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Post) ?? null;
}

/** Works for articles and podcast episodes. */
export function postState(p: Pick<Post, "status" | "publish_at">): "draft" | "scheduled" | "live" {
  if (p.status !== "published") return "draft";
  return new Date(p.publish_at).getTime() > Date.now() ? "scheduled" : "live";
}
