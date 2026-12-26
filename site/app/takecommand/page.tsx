/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import LaunchForm from "@/components/LaunchForm";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import TrackView from "@/components/TrackView";
import { countdown, daysToLaunch, LAUNCH_STEPS } from "@/lib/launch";
import { PRODUCT_NAME, PRODUCT_PATH } from "@/lib/site";

export const dynamic = "force-dynamic";

const TITLE = "Take Command by Victor Simz";
const DESCRIPTION = "Take Command is becoming a practical way to lead your own life: monthly demonstrations, a live masterclass and a Playbook. Join the launch list.";
const IMAGE = { url: "/brand/launch-share.jpg", width: 1200, height: 630, alt: "Take Command emblem" };
export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: PRODUCT_PATH },
  openGraph: { type: "website", siteName: PRODUCT_NAME, title: TITLE, description: DESCRIPTION, url: PRODUCT_PATH, images: [IMAGE] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [IMAGE.url] },
};

export default function LaunchPage() {
  const days = daysToLaunch();
  return (
    <div className="page">
      <TrackView />
      <SiteHeader current="takecommand" cta={{ href: "#join", label: "Join the list" }} />
      <main>
        <section className="ln-hero">
          <div className="wrap stack">
            <img src="/brand/tc-emblem-3d.webp" alt="Take Command emblem: a gold TC monogram with laurels and three stars" width={900} height={900} />
            <p className="ln-by">by Victor Simz</p>
            <p className="eyebrow">20 March 2027{days >= 0 ? ` · ${countdown(days)}` : ""}</p>
            <h1 className="serif">
              Decide what must be true. <i>Then decide what to do.</i>
            </h1>
            <p className="lede">
              Take Command is becoming a practical way to lead your own life. You bring a real problem. We work it through with a clear method, and with AI as a
              thinking partner. You make the decisions.
            </p>
            <a className="btn" href="#join">
              Join the launch list
            </a>
          </div>
        </section>
        <section className="wrap section">
          <div className="series-head stack">
            <p className="eyebrow">What&apos;s coming</p>
            <h2 className="serif">One step at a time.</h2>
          </div>
          <div className="series">
            {LAUNCH_STEPS.map((s) => (
              <div key={s.title}>
                <div className="ln-when">{s.when}</div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </section>
        <section id="join" className="offer">
          <div className="wrap section">
            <div className="offer-text stack">
              <p className="eyebrow">Before everyone else</p>
              <h2 className="serif">Be first through the door.</h2>
              <p className="lede">The people on this list hear first, get the first chance at a masterclass place, and help decide what gets built next.</p>
              <p className="quote">AI gives options. You give orders.</p>
              <figure className="pb-cover">
                <img src="/brand/tc-playbook-cover.webp" alt="Cover of Take Command, The Playbook: Leading Self and Others in the Age of AI, 2027 edition, by Victor Simz" width={720} height={1080} loading="lazy" />
                <figcaption>
                  <strong>The Playbook, 2027 edition</strong>
                  <span>Released online, one short lesson at a time, from 31 March. Tick Playbook access to be told when it opens.</span>
                </figcaption>
              </figure>
            </div>
            <LaunchForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
