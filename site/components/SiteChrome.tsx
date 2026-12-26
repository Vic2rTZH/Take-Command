/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import NewsletterForm from "./NewsletterForm";
import { hasLiveEpisodes } from "@/lib/episodes";

export async function SiteHeader({ current, cta }: { current?: "home" | "resources" | "blog" | "podcast" | "takecommand" | "history"; cta?: { href: string; label: string } }) {
  // The podcast joins the menu once its first episode is live.
  const showPodcast = current === "podcast" || (await hasLiveEpisodes());
  return (
    <header className="site-band">
      <div className="wrap site-header">
      <Link href="/" className="brand" aria-label="Victor Simz: home">
        <img className="logo" src="/brand/vs-logo.png" alt="" width={68} height={68} />
        <img className="sig" src="/brand/signature.png" alt="Victor Simz" width={170} height={84} />
      </Link>
      <nav className="site-nav" aria-label="Main">
        <Link className="navlink" href="/" aria-current={current === "home" ? "page" : undefined}>
          Home
        </Link>
        <Link className="navlink" href="/takecommand" aria-current={current === "takecommand" ? "page" : undefined}>
          Take Command
        </Link>
        <Link className="navlink" href="/thezhistorian" aria-current={current === "history" ? "page" : undefined}>
          The Z Historian
        </Link>
        <Link className="navlink" href="/resources" aria-current={current === "resources" ? "page" : undefined}>
          Resources
        </Link>
        <Link className="navlink" href="/blog" aria-current={current === "blog" ? "page" : undefined}>
          Blog
        </Link>
        {showPodcast ? (
          <Link className="navlink" href="/podcast" aria-current={current === "podcast" ? "page" : undefined}>
            TC-Podcast
          </Link>
        ) : null}
        {cta ? (
          <a className="btn small" href={cta.href}>
            {cta.label}
          </a>
        ) : null}
      </nav>
      </div>
    </header>
  );
}

const LETTERS = {
  brief: { title: "The Take Command Brief", text: "One page with a few action points, once or twice a month. Unsubscribe any time.", endpoint: "/api/newsletter" },
  dispatch: { title: "The Z Historian Dispatch", text: "One story from Zambia's past and the new documentary, about once a month. Unsubscribe any time.", endpoint: "/api/dispatch" },
} as const;

/** Each part of the site offers its own newsletter. The two lists are never mixed. */
export function SiteFooter({ letter = "brief" }: { letter?: keyof typeof LETTERS }) {
  const l = LETTERS[letter];
  return (
    <footer className="site-footer">
      <div className="wrap nl">
        <div className="nl-text">
          <p className="eyebrow">Newsletter</p>
          <h2 className="serif">{l.title}</h2>
          <p>{l.text}</p>
        </div>
        <NewsletterForm endpoint={l.endpoint} />
      </div>
      <div className="wrap foot-base">
        <span className="mark">
          <img src="/brand/vs-logo.png" alt="" width={36} height={36} />© {new Date().getFullYear()} Victor Simz. All rights reserved.
        </span>
        <span>Facebook · Instagram · X: @vsimz1</span>
      </div>
    </footer>
  );
}
