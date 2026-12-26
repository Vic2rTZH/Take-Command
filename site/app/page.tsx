/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { AboutSection, OfferSection } from "@/components/Sections";
import LatestPosts from "@/components/LatestPosts";
import LaunchBand from "@/components/LaunchBand";
import WorkSection from "@/components/WorkSection";
import TrackView from "@/components/TrackView";
import { getFeaturedResource } from "@/lib/resources";

export const dynamic = "force-dynamic";

export default async function Home() {
  const featured = await getFeaturedResource();
  return (
    <div className="page">
      <TrackView slug={featured?.slug} />
      <SiteHeader current="home" cta={featured ? { href: "#get", label: "Get it free" } : undefined} />
      <main>
        <section className="wrap hero">
          <div className="hero-text stack">
            <p className="eyebrow">Author · Historian · Strategist</p>
            <h1 className="serif">
              Lead yourself first. <i>The rest follows.</i>
            </h1>
            <p className="lede">
              I&apos;m Victor Simz. I study how people think, decide and lead, in history and in ordinary life, and turn what I find into tools you can use.
            </p>
            <div className="hero-cta">
              <Link className="btn" href="/takecommand">
                Explore Take Command
              </Link>
              {featured ? (
                <a className="btn ghost" href="#get">
                  Free Life Audit
                </a>
              ) : null}
            </div>
          </div>
          <div className="hero-photo">
            <img src="/brand/speaker.jpg" alt="Victor Simz speaking to a room, one hand raised" width={800} height={800} />
          </div>
        </section>
        <WorkSection />
        <LaunchBand />
        <LatestPosts />
        {featured ? <OfferSection resource={featured} /> : null}
        <AboutSection />
        <section className="wrap closing">
          <h2 className="serif">
            Think clearly. Live deliberately.
            <br />
            <i>Lead responsibly.</i>
          </h2>
          {featured ? (
            <a className="btn" href="#get">
              Get {featured.title.replace(/^The /, "the ")}
            </a>
          ) : null}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
