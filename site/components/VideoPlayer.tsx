"use client";
/* eslint-disable @next/next/no-img-element */

import { useState } from "react";

/** Shows the thumbnail first; the YouTube player loads only when someone presses play. */
export default function VideoPlayer({ id, title }: { id: string; title: string }) {
  const [playing, setPlaying] = useState(false);
  const [thumb, setThumb] = useState("maxresdefault");
  return (
    <div className="zh-player">
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} aria-label={`Play: ${title}`}>
          <img src={`https://i.ytimg.com/vi/${id}/${thumb}.jpg`} alt="" onError={() => setThumb("hqdefault")} />
          <span className="zh-play" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}
