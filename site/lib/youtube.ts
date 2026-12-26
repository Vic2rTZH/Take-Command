import "server-only";

/** The Z Historian channel (@TheZHistorian). The public feed lists its 15 newest uploads and needs no key. */
const CHANNEL_ID = "UCEWN5UgcM3YQS_8jploDC6Q";
const FEED = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;

export type Video = { id: string; title: string; summary: string; published: string };

/** Shown only if YouTube cannot be reached, so the page is never empty. Taken from the feed on 26 Dec 2026. */
const FALLBACK: Video[] = [
  { id: "RPC3bB8JqDk", title: "The Mysterious Prison Break of Roy Mudenda", summary: "In 1973, one of Zambia's most notorious criminals, Roy Mudenda, pulled off a daring escape from Mukobeko Maximum Security Prison.", published: "2026-11-28T08:09:22+00:00" },
  { id: "qA5cfiNVJfM", title: "Why Nkoloso Matters in 2026", summary: "", published: "2026-09-01T16:21:34+00:00" },
  { id: "NG6hvzdE8x8", title: "The Untold Story of Lusaka's Transformation", summary: "", published: "2026-08-01T13:41:32+00:00" },
  { id: "iBOJ8tkr8nM", title: "Zambia's Biggest Forest Scandal", summary: "", published: "2026-07-12T09:45:28+00:00" },
  { id: "YAYqxYR0hVI", title: "A Matter of Life and Debt", summary: "", published: "2026-06-02T10:00:10+00:00" },
  { id: "6LqHkjqx3Xk", title: "The Coup That ALMOST Toppled Zambia in 1980", summary: "", published: "2026-03-30T10:00:05+00:00" },
  { id: "wt96XOHH3p8", title: "The Secret Crisis That Nearly Ignited Southern Africa | Part 1", summary: "", published: "2026-02-14T10:01:19+00:00" },
];

const decode = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, "&");

const tag = (xml: string, name: string) => decode(xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1] ?? "").trim();

/** The opening of a video description: everything before the links, hashtags and source list. */
function opening(description: string): string {
  const text = description.split(/\n\s*-{2,}|💻|https?:\/\//)[0].replace(/#[\p{L}\p{N}_]+/gu, "").replace(/\s+/g, " ").trim();
  if (text.length <= 420) return text;
  const cut = text.slice(0, 420);
  return cut.slice(0, Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? ")) + 1) || `${cut.trimEnd()}…`;
}

/** Newest full-length videos, newest first. Shorts are left out. Refreshed at most every 30 minutes. */
export async function listVideos(limit = 7): Promise<Video[]> {
  try {
    const res = await fetch(FEED, { next: { revalidate: 1800 }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(`feed ${res.status}`);
    const videos = (await res.text())
      .split("<entry>")
      .slice(1)
      .filter((e) => !e.includes("youtube.com/shorts/"))
      .map((e) => ({ id: tag(e, "yt:videoId"), title: tag(e, "title"), summary: opening(tag(e, "media:description")), published: tag(e, "published") }))
      .filter((v) => /^[\w-]{11}$/.test(v.id) && v.title);
    if (videos.length === 0) throw new Error("feed had no videos");
    return videos.slice(0, limit);
  } catch (e) {
    console.error("listVideos failed", e instanceof Error ? e.message : e);
    return FALLBACK.slice(0, limit);
  }
}
