import "server-only";
import { listPublicResources } from "./resources";
import { db, dbConfigured, publicFileUrl } from "./supabase";
import type { Episode, PublicEpisode, Resource } from "./types";

const COLUMNS = "id, slug, title, summary, audio_path, duration_seconds, pillar, status, publish_at, created_at, updated_at";

/** Live episodes (published and past their publish time), newest first. */
export async function listLiveEpisodes(): Promise<PublicEpisode[]> {
  if (!dbConfigured) return [];
  const { data, error } = await db()
    .from("tc_episodes")
    .select("slug, title, summary, audio_path, duration_seconds, pillar, publish_at")
    .eq("status", "published")
    .lte("publish_at", new Date().toISOString())
    .order("publish_at", { ascending: false });
  if (error) {
    console.error("listLiveEpisodes failed", error.message);
    return [];
  }
  return (data ?? []).map(({ audio_path, ...e }) => ({ ...e, audio_url: publicFileUrl(audio_path) })) as PublicEpisode[];
}

/** True once there is something to listen to. The menu link stays hidden until then. */
export async function hasLiveEpisodes(): Promise<boolean> {
  if (!dbConfigured) return false;
  const { data, error } = await db().from("tc_episodes").select("id").eq("status", "published").lte("publish_at", new Date().toISOString()).limit(1);
  if (error) {
    console.error("hasLiveEpisodes failed", error.message);
    return false;
  }
  return (data ?? []).length > 0;
}

export async function listAllEpisodes(): Promise<(Episode & { plays: number })[]> {
  const [episodes, counts] = await Promise.all([
    db().from("tc_episodes").select(COLUMNS).order("publish_at", { ascending: false }),
    db().rpc("tc_episode_play_counts"),
  ]);
  if (episodes.error) throw new Error(episodes.error.message);
  if (counts.error) console.error("tc_episode_play_counts failed", counts.error.message);
  const plays = new Map(((counts.data ?? []) as { episode_id: string; plays: number }[]).map((c) => [c.episode_id, Number(c.plays)]));
  return ((episodes.data ?? []) as Episode[]).map((e) => ({ ...e, plays: plays.get(e.id) ?? 0 }));
}

export async function getEpisodeById(id: string): Promise<Episode | null> {
  const { data, error } = await db().from("tc_episodes").select(COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Episode) ?? null;
}

const SIGNUP_KEY = "podcast_signup";

/** What the podcast page offers below the episodes: "auto" (first published resource), "none", or a resource's slug. */
export async function getPodcastSignup(): Promise<string> {
  if (!dbConfigured) return "auto";
  const { data, error } = await db().from("tc_settings").select("value").eq("key", SIGNUP_KEY).maybeSingle();
  if (error) console.error("getPodcastSignup failed", error.message);
  return data?.value ?? "auto";
}

export async function setPodcastSignup(value: string): Promise<string | null> {
  const { error } = await db().from("tc_settings").upsert({ key: SIGNUP_KEY, value, updated_at: new Date().toISOString() }, { onConflict: "key" });
  return error?.message ?? null;
}

export async function getPodcastResource(): Promise<Resource | null> {
  const choice = await getPodcastSignup();
  if (choice === "none") return null;
  const published = (await listPublicResources()).filter((r) => r.status === "published");
  return (choice === "auto" ? published[0] : published.find((r) => r.slug === choice)) ?? null;
}
