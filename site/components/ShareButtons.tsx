"use client";

import { useState, useSyncExternalStore } from "react";

type Props = { url: string; title: string };

const subscribe = () => () => {};

/** Share links for an article. On phones that support it, "Share" opens the phone's own share sheet. */
export default function ShareButtons({ url, title }: Props) {
  const [copied, setCopied] = useState(false);
  const canNativeShare = useSyncExternalStore(subscribe, () => typeof navigator !== "undefined" && typeof navigator.share === "function", () => false);
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const links = [
    { label: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}` },
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { label: "X", href: `https://x.com/intent/post?url=${u}&text=${t}` },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
  ];

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  return (
    <div className="share" aria-label="Share this article">
      <span className="share-k">Share</span>
      {canNativeShare ? (
        <button type="button" className="share-b" onClick={() => navigator.share({ title, url }).catch(() => {})}>
          Share…
        </button>
      ) : null}
      {links.map((l) => (
        <a key={l.label} className="share-b" href={l.href} target="_blank" rel="noopener noreferrer" aria-label={`Share on ${l.label}`}>
          {l.label}
        </a>
      ))}
      <button type="button" className="share-b" onClick={copy} aria-live="polite">
        {copied ? "Link copied" : "Copy link"}
      </button>
    </div>
  );
}
