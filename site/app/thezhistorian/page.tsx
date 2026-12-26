/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import NewsletterForm from "@/components/NewsletterForm";
import TrackView from "@/components/TrackView";
import VideoPlayer from "@/components/VideoPlayer";
import { formatDate } from "@/lib/format";
import { MUSEUM, countdown, daysUntil } from "@/lib/launch";
import { TZH_CATEGORY } from "@/lib/pillars";
import { listLivePosts } from "@/lib/posts";
import { CONTACT_EMAIL, Z_HISTORIAN_PATH, Z_HISTORIAN_URL } from "@/lib/site";
import { listVideos } from "@/lib/youtube";

export const dynamic = "force-dynamic";

const TITLE = "The Z Historian with Victor Simz";
const DESCRIPTION = "Documentaries, articles and stories from Zambia's past, researched and told by Victor Simz.";

export async function generateMetadata(): Promise<Metadata> {
  const [latest] = await listVideos(1);
  return {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    alternates: { canonical: Z_HISTORIAN_PATH },
    openGraph: { type: "website", siteName: "The Z Historian", title: TITLE, description: DESCRIPTION, url: Z_HISTORIAN_PATH, images: [{ url: `https://i.ytimg.com/vi/${latest.id}/hqdefault.jpg`, width: 480, height: 360 }] },
  };
}

export default async function ZHistorianPage() {
  const [videos, posts] = await Promise.all([listVideos(7), listLivePosts(TZH_CATEGORY.key, 3)]);
  const [latest, ...more] = videos;
  const museumDays = daysUntil(MUSEUM.day);
  // Full rows of three only, so the grid stays symmetrical.
  const grid = more.slice(0, more.length - (more.length % 3));

  return (
    <div className="page zh">
      <TrackView />
      <SiteHeader current="history" cta={{ href: `${Z_HISTORIAN_URL}?sub_confirmation=1`, label: "Subscribe" }} />
      <main>
        <section className="zh-hero">
          <div className="wrap">
            <img className="zh-logo" src="/brand/tzh-logo.png" alt="The Z Historian" width={272} height={272} />
            <h1 className="serif">
              <span>The Stories of the Past.</span> <i>The Question of the Future.</i>
            </h1>
            <p className="lede">Zambia&apos;s history is full of stories most of us were never told. I research them, film them and tell them here.</p>
          </div>
        </section>

        <section id="watch" className="wrap zh-latest" aria-labelledby="zh-latest-h">
          <VideoPlayer id={latest.id} title={latest.title} />
          <div className="zh-latest-text">
            <p className="eyebrow">Latest documentary</p>
            <h2 id="zh-latest-h" className="serif">
              {latest.title}
            </h2>
            {latest.summary ? <p>{latest.summary}</p> : null}
            <time dateTime={latest.published}>{formatDate(latest.published)}</time>
          </div>
        </section>

        {grid.length > 0 ? (
          <section className="zh-archive" aria-labelledby="zh-more-h">
            <div className="wrap section">
              <div className="latest-head">
                <h2 id="zh-more-h" className="serif">
                  From the archive
                </h2>
                <a className="readmore" href={`${Z_HISTORIAN_URL}/videos`}>
                  All videos on YouTube <span aria-hidden="true">→</span>
                </a>
              </div>
              <div className="zh-grid">
                {grid.map((v) => (
                  <a key={v.id} href={`https://www.youtube.com/watch?v=${v.id}`}>
                    <img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" loading="lazy" width={480} height={270} />
                    <h3>{v.title}</h3>
                    <time dateTime={v.published}>{formatDate(v.published)}</time>
                  </a>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {posts.length > 0 ? (
          <section className="wrap section" aria-labelledby="zh-read-h">
            <div className="latest-head">
              <h2 id="zh-read-h" className="serif">
                Read the history
              </h2>
              <Link className="readmore" href={`/blog?pillar=${TZH_CATEGORY.key}`}>
                All history articles <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div className={`latest-grid n${posts.length}`}>
              {posts.map((p) => (
                <article className={`post-card${posts.length === 1 ? " lead" : ""}`} key={p.id}>
                  <Link href={`/blog/${p.slug}`} className="post-cover" tabIndex={-1} aria-hidden="true">
                    {p.cover_url ? (
                      <img src={p.cover_url} alt="" loading="lazy" />
                    ) : (
                      <div className="ph">
                        <small>The Z Historian</small>
                        <span>{TZH_CATEGORY.title}</span>
                      </div>
                    )}
                  </Link>
                  <div className="post-body">
                    <div className="post-meta">
                      <time dateTime={p.publish_at}>{formatDate(p.publish_at)}</time>
                    </div>
                    <h3 className="serif">
                      <Link href={`/blog/${p.slug}`}>{p.title}</Link>
                    </h3>
                    {p.excerpt ? <p>{p.excerpt}</p> : null}
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        <section className="wrap section zh-museum" aria-labelledby="zh-museum-h">
          <figure>
            <img src="/brand/tzh-museum.webp" alt="Illustration of the museum entrance: visitors on the steps of a columned building" loading="lazy" width={960} height={543} />
            <figcaption>Artist&apos;s impression</figcaption>
          </figure>
          <div>
            <p className="eyebrow">{MUSEUM.showDate && museumDays >= 0 ? `Opening 13 June 2027 · ${countdown(museumDays)}` : "Opening in 2027"}</p>
            <h2 id="zh-museum-h" className="serif">
              The Virtual Zambian Military Museum
            </h2>
            <p>Walk through the story of Zambia&apos;s defence forces, room by room, on your phone or computer.</p>
            {MUSEUM.showDate ? <p>We plan to open the doors on {MUSEUM.dayLabel}.</p> : null}
            <div className="zh-join">
              <h3>Be first through the doors</h3>
              <p>Join The Z Historian Dispatch for museum updates, a story from Zambia&apos;s past and each new documentary. About once a month. Unsubscribe any time.</p>
              <NewsletterForm endpoint="/api/dispatch" from="museum" button="Keep me updated" />
            </div>
            <p className="zh-note">An independent educational project. It is not an official Defence Force site.</p>
          </div>
        </section>

        <section className="zh-story-band">
          <div className="wrap zh-story">
          <div>
            <p className="eyebrow">Your part</p>
            <h2 className="serif">Know a story worth telling?</h2>
            <p>A person, a place, a photograph, a family account. If it belongs in our history, I would like to hear about it.</p>
          </div>
          <a className="btn ghost" href={`mailto:${CONTACT_EMAIL}?subject=A%20story%20for%20The%20Z%20Historian`}>
            Send me the story
          </a>
          </div>
        </section>
      </main>
      <SiteFooter letter="dispatch" />
    </div>
  );
}
