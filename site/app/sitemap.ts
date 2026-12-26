import type { MetadataRoute } from "next";
import { listLivePosts } from "@/lib/posts";
import { hasLiveEpisodes } from "@/lib/episodes";
import { listPublicResources } from "@/lib/resources";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, resources, podcast] = await Promise.all([listLivePosts(), listPublicResources(), hasLiveEpisodes()]);
  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/blog`, changeFrequency: "weekly", priority: 0.8 },
    ...(podcast ? [{ url: `${SITE_URL}/podcast`, changeFrequency: "weekly" as const, priority: 0.8 }] : []),
    { url: `${SITE_URL}/takecommand`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/thezhistorian`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/resources`, changeFrequency: "monthly", priority: 0.7 },
    ...resources.filter((r) => r.status === "published").map((r) => ({ url: `${SITE_URL}/resources/${r.slug}`, changeFrequency: "monthly" as const, priority: 0.7 })),
    ...posts.map((p) => ({ url: `${SITE_URL}/blog/${p.slug}`, lastModified: new Date(p.updated_at), changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
