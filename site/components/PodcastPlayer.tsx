"use client";

import { useRef, useState, type MouseEvent } from "react";
import { formatMinutes } from "@/lib/format";
import { PILLARS, pillarTitle } from "@/lib/pillars";
import type { PublicEpisode } from "@/lib/types";

type Item = PublicEpisode & { date: string };
type Props = { episodes: Item[]; initialTheme: string | null; initialSlug: string | null; siteUrl: string };

const SPEEDS = [1, 1.25, 1.5, 2];
const SKIP = 15;

function clock(s: number): string {
  const t = Math.max(0, Math.floor(s || 0));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}

// Where the listener stopped, kept in their own browser. Storage can be blocked, so failures are ignored.
const posKey = (slug: string) => `tc-podcast:${slug}`;
function readPos(slug: string): number {
  try {
    return Number(localStorage.getItem(posKey(slug))) || 0;
  } catch {
    return 0;
  }
}
function writePos(slug: string, s: number) {
  try {
    if (s > 0) localStorage.setItem(posKey(slug), String(Math.floor(s)));
    else localStorage.removeItem(posKey(slug));
  } catch {}
}

/** Title and skip buttons on the phone's lock screen, where supported. */
function showOnLockScreen(title: string, skip: (by: number) => void) {
  if (!("mediaSession" in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({ title, artist: "Victor Simz", album: "TC-Podcast", artwork: [{ src: "/brand/vs-logo.png" }] });
  navigator.mediaSession.setActionHandler("seekbackward", () => skip(-SKIP));
  navigator.mediaSession.setActionHandler("seekforward", () => skip(SKIP));
}

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
    <path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8A.8.8 0 0 0 8 5.2Z" />
  </svg>
);
const PauseIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
    <rect x="6" y="5" width="4.2" height="14" rx="1" />
    <rect x="13.8" y="5" width="4.2" height="14" rx="1" />
  </svg>
);

/** The episode list, its theme filter, and one player for the whole page. Audio is only downloaded when someone presses play. */
export default function PodcastPlayer({ episodes, initialTheme, initialSlug, siteUrl }: Props) {
  const audio = useRef<HTMLAudioElement>(null);
  const loaded = useRef<string | null>(null);
  const counted = useRef(new Set<string>());
  const lastSaved = useRef(0);

  const [theme, setTheme] = useState(initialTheme);
  const [slug, setSlug] = useState(initialSlug);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [failed, setFailed] = useState(false);
  const [shared, setShared] = useState<string | null>(null);

  const active = episodes.find((e) => e.slug === slug) ?? null;
  const shown = theme ? episodes.filter((e) => e.pillar === theme) : episodes;
  const total = length || active?.duration_seconds || 0;

  function pickTheme(e: MouseEvent, key: string | null) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    // Filter in place: following the link would reload the page and stop the audio.
    e.preventDefault();
    setTheme(key);
    window.history.replaceState(null, "", key ? `/podcast?theme=${key}` : "/podcast");
  }

  function toggle(ep: Item) {
    const el = audio.current;
    if (!el) return;
    if (loaded.current === ep.slug && !el.error) {
      if (el.paused) el.play().catch(() => {});
      else el.pause();
      return;
    }
    if (loaded.current && loaded.current !== ep.slug && !el.ended) writePos(loaded.current, el.currentTime);
    loaded.current = ep.slug;
    setSlug(ep.slug);
    setReady(false);
    setFailed(false);
    setTime(0);
    setLength(0);
    el.src = ep.audio_url;
    el.defaultPlaybackRate = speed;
    el.playbackRate = speed;
    el.play().catch(() => {});
    showOnLockScreen(ep.title, skip);
  }

  function onMeta() {
    const el = audio.current;
    if (!el || !loaded.current) return;
    if (Number.isFinite(el.duration)) setLength(el.duration);
    const saved = readPos(loaded.current);
    if (saved > 5 && saved < el.duration - 10) el.currentTime = saved;
    setReady(true);
  }

  function onPlaying() {
    const s = loaded.current;
    if (!s || counted.current.has(s)) return;
    counted.current.add(s);
    fetch("/api/play", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: s }), keepalive: true }).catch(() => {});
  }

  function onTime() {
    const el = audio.current;
    if (!el || !loaded.current) return;
    setTime(el.currentTime);
    if (Math.abs(el.currentTime - lastSaved.current) >= 5) {
      lastSaved.current = el.currentTime;
      writePos(loaded.current, el.currentTime);
    }
  }

  function seek(s: number) {
    const el = audio.current;
    if (!el || !Number.isFinite(el.duration)) return;
    el.currentTime = Math.min(Math.max(0, s), el.duration);
    setTime(el.currentTime);
  }

  function skip(by: number) {
    if (audio.current) seek(audio.current.currentTime + by);
  }

  function nextSpeed() {
    const s = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    setSpeed(s);
    if (audio.current) {
      audio.current.defaultPlaybackRate = s;
      audio.current.playbackRate = s;
    }
  }

  async function share(ep: Item) {
    const url = `${siteUrl}/podcast?episode=${ep.slug}`;
    if (typeof navigator.share === "function") {
      navigator.share({ title: ep.title, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setShared(ep.slug);
      setTimeout(() => setShared(null), 2000);
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  return (
    <>
      <nav className="wrap pillars" aria-label="Filter by theme">
        <a href="/podcast" aria-current={!theme ? "page" : undefined} onClick={(e) => pickTheme(e, null)}>
          All
        </a>
        {PILLARS.map((p) => (
          <a key={p.key} href={`/podcast?theme=${p.key}`} aria-current={theme === p.key ? "page" : undefined} onClick={(e) => pickTheme(e, p.key)}>
            {p.short}
          </a>
        ))}
      </nav>

      <section className="wrap ep-list" aria-label="Episodes">
        {shown.length === 0 ? (
          <p className="blog-empty">{theme && episodes.length ? "No episodes on this theme yet." : "The first episodes are on their way."}</p>
        ) : (
          <div className="ep-grid">
            {shown.map((ep) => {
              const on = ep.slug === slug && playing;
              const mins = formatMinutes(ep.duration_seconds);
              return (
                <article key={ep.slug} className={`ep${ep.slug === slug ? " on" : ""}`}>
                  <button type="button" className="ep-play" onClick={() => toggle(ep)} aria-label={`${on ? "Pause" : "Play"}: ${ep.title}`}>
                    {on ? <PauseIcon /> : <PlayIcon />}
                  </button>
                  <div className="ep-body">
                    <div className="post-meta">
                      <span>{pillarTitle(ep.pillar)}</span>
                    </div>
                    <h2 className="serif">{ep.title}</h2>
                    {ep.summary ? <p>{ep.summary}</p> : null}
                    <div className="ep-foot">
                      <span>
                        {mins ? `${mins} · ` : ""}
                        <time dateTime={ep.publish_at}>{ep.date}</time>
                      </span>
                      <button type="button" className="ep-share" onClick={() => share(ep)} aria-label={`Share: ${ep.title}`}>
                        {shared === ep.slug ? "Link copied" : "Share"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <audio
        ref={audio}
        preload="none"
        onLoadedMetadata={onMeta}
        onPlay={() => setPlaying(true)}
        onPlaying={onPlaying}
        onPause={() => {
          setPlaying(false);
          if (audio.current && loaded.current && !audio.current.ended) writePos(loaded.current, audio.current.currentTime);
        }}
        onEnded={() => {
          setPlaying(false);
          if (loaded.current) writePos(loaded.current, 0);
        }}
        onTimeUpdate={onTime}
        onError={() => {
          setPlaying(false);
          setFailed(true);
        }}
      />

      {active ? (
        <div className="pl-bar" role="region" aria-label="Podcast player">
          <div className="wrap pl-in">
            <div className="pl-title">
              <strong>{active.title}</strong>
              <span role={failed ? "alert" : undefined}>{failed ? "Could not load the audio. Check your connection and press play again." : pillarTitle(active.pillar)}</span>
            </div>
            <div className="pl-ctrl">
              <button type="button" className="pl-b" onClick={() => skip(-SKIP)} disabled={!ready} aria-label={`Back ${SKIP} seconds`}>
                −{SKIP}
              </button>
              <button type="button" className="ep-play" onClick={() => toggle(active)} aria-label={playing ? "Pause" : "Play"}>
                {playing ? <PauseIcon /> : <PlayIcon />}
              </button>
              <button type="button" className="pl-b" onClick={() => skip(SKIP)} disabled={!ready} aria-label={`Forward ${SKIP} seconds`}>
                +{SKIP}
              </button>
            </div>
            <div className="pl-time">
              <span>{clock(time)}</span>
              <input
                type="range"
                min={0}
                max={Math.max(1, Math.floor(total))}
                value={Math.min(Math.floor(time), Math.max(1, Math.floor(total)))}
                onChange={(e) => seek(Number(e.target.value))}
                disabled={!ready}
                aria-label="Position"
                aria-valuetext={`${clock(time)} of ${clock(total)}`}
              />
              <span>{clock(total)}</span>
              <button type="button" className="pl-b" onClick={nextSpeed} aria-label={`Speed ${speed} times. Change speed`}>
                {speed}×
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
