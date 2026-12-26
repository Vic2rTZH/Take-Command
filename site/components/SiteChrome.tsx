/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import NewsletterForm from "./NewsletterForm";
import { hasLiveEpisodes } from "@/lib/episodes";
import { daysToLaunch } from "@/lib/launch";

export async function SiteHeader({ current, cta }: { current?: "home" | "resources" | "blog" | "podcast" | "launch"; cta?: { href: string; label: string } }) {
  // The podcast joins the menu once its first episode is live.
  const showPodcast = current === "podcast" || (await hasLiveEpisodes());
  return (
    <header className="wrap site-header">
      <Link href="/" className="brand" aria-label="Victor Simz, Take Command: home">
        <img className="logo" src="/brand/tc-mark-3d.png" alt="" width={60} height={60} />
        <img className="sig" src="/brand/signature.png" alt="Victor Simz" width={170} height={84} />
      </Link>
      <nav className="site-nav" aria-label="Main">
        <Link className="navlink" href="/" aria-current={current === "home" ? "page" : undefined}>
          Home
        </Link>
        <Link className="navlink" href="/resources" aria-current={current === "resources" ? "page" : undefined}>
          Free resources
        </Link>
        <Link className="navlink" href="/blog" aria-current={current === "blog" ? "page" : undefined}>
          Blog
        </Link>
        {showPodcast ? (
          <Link className="navlink" href="/podcast" aria-current={current === "podcast" ? "page" : undefined}>
            TC-Podcast
          </Link>
        ) : null}
        {daysToLaunch() >= 0 ? (
          <Link className="navlink" href="/launch" aria-current={current === "launch" ? "page" : undefined}>
            The launch
          </Link>
        ) : null}
        {cta ? (
          <a className="btn small" href={cta.href}>
            {cta.label}
          </a>
        ) : null}
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap nl">
        <div className="nl-text">
          <p className="eyebrow">Newsletter</p>
          <h2 className="serif">The Take Command Brief</h2>
          <p>One page with a few action points, once or twice a month. Unsubscribe any time.</p>
        </div>
        <NewsletterForm />
      </div>
      <div className="wrap foot-base">
        <span className="mark">
          <img src="/brand/tc-mark-3d.png" alt="" width={36} height={36} />© {new Date().getFullYear()} Victor Simz. All rights reserved.
        </span>
        <span>Facebook · Instagram · X: @vsimz1</span>
      </div>
    </footer>
  );
}
