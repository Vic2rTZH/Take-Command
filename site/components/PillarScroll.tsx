"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Pillar filter row. On phones it scrolls sideways; this keeps the selected pill in view. */
export default function PillarScroll({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = ref.current;
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !active || nav.scrollWidth <= nav.clientWidth) return;
    // Scroll the row only (not the page) so the selected pill sits near the middle.
    nav.scrollLeft = active.offsetLeft - nav.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  }, []);
  return (
    <nav ref={ref} className="wrap pillars" aria-label="Filter by pillar">
      {children}
    </nav>
  );
}
