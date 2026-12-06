"use client";

import { useState } from "react";

const COLORS = ["#a03434", "#0d2821", "#ea9a23", "#3a5a8c", "#6b4c8a", "#2f6f5e", "#8a5a2b"];

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

/** Gravatar photo when the commenter has one, otherwise a coloured circle with their initials. */
export default function Avatar({ name, hash, src, size = 40 }: { name: string; hash?: string | null; src?: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  const url = src ?? (hash ? `https://gravatar.com/avatar/${hash}?s=${size * 2}&d=404` : null);
  const color = COLORS[[...name].reduce((n, ch) => n + ch.charCodeAt(0), 0) % COLORS.length];
  const style = { width: size, height: size, minWidth: size };
  if (url && !failed) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="av" src={url} alt="" width={size} height={size} style={style} onError={() => setFailed(true)} />;
  }
  return (
    <span className="av av-i" style={{ ...style, background: color, fontSize: Math.round(size * 0.38) }} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
