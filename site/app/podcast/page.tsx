import type { Metadata } from "next";
import PodcastPlayer from "@/components/PodcastPlayer";
import { OfferSection } from "@/components/Sections";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import TrackView from "@/components/TrackView";
import { getPodcastResource, listLiveEpisodes } from "@/lib/episodes";
import { formatDate } from "@/lib/format";
import { isPillar } from "@/lib/pillars";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

// ?theme= filters the list. ?episode= is the share link: same page, with that episode ready to play.
type Props = { searchParams: Promise<{ theme?: string; episode?: string }> };

const DESCRIPTION = "Short audio talks from Victor Simz on self-command, history, the human mind, philosophy, strategy and leadership, and designing your life.";
const IMAGE = { url: "/opengraph-image.jpg", width: 1200, height: 630 };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { episode } = await searchParams;
  const shared = episode ? (await listLiveEpisodes()).find((e) => e.slug === episode) : undefined;
  const title = shared ? `${shared.title} · TC-Podcast` : "TC-Podcast";
  const description = shared?.summary || DESCRIPTION;
  return {
    title,
    description,
    alternates: { canonical: "/podcast" },
    openGraph: { type: "website", siteName: SITE_NAME, title, description, url: shared ? `/podcast?episode=${shared.slug}` : "/podcast", images: [IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [IMAGE.url] },
  };
}

export default async function PodcastPage({ searchParams }: Props) {
  const { theme, episode } = await searchParams;
  const [episodes, resource] = await Promise.all([listLiveEpisodes(), getPodcastResource()]);

  return (
    <div className="page">
      <TrackView />
      <SiteHeader current="podcast" />
      <main>
        <section className="wrap hub-head stack">
          <p className="eyebrow">TC-Podcast</p>
          <h1 className="serif">
            Short talks. <i>Clear thinking.</i>
          </h1>
        </section>
        <PodcastPlayer
          episodes={episodes.map((e) => ({ ...e, date: formatDate(e.publish_at) }))}
          initialTheme={isPillar(theme) ? theme : null}
          initialSlug={episodes.some((e) => e.slug === episode) ? episode! : null}
          siteUrl={SITE_URL}
        />
        {resource ? <OfferSection resource={resource} eyebrow="Free resource" /> : null}
      </main>
      <SiteFooter />
    </div>
  );
}
