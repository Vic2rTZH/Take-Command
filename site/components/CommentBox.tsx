"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Avatar from "./Avatar";

type Profile = { name: string; email: string; hash: string };
type Mine = { id: string; name: string; hash: string; body: string; at: string };

const PROFILE_KEY = "tc-commenter";
const mineKey = (slug: string) => `tc-my-comments:${slug}`;

function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable (private mode); the comment still posts.
  }
}

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text.trim().toLowerCase()));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const fmt = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));

/**
 * Compact comment bubble. Name and email are asked once and remembered on this device.
 * A posted comment shows to its writer straight away; others see it once it is approved.
 */
export default function CommentBox({ slug, approvedIds }: { slug: string; approvedIds: string[] }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [mine, setMine] = useState<Mine[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    // Read this device's saved profile and pending comments after mount (storage is browser-only).
    const p = load<Profile | null>(PROFILE_KEY, null);
    const pending = load<Mine[]>(mineKey(slug), []).filter((m) => !approvedIds.includes(m.id));
    save(mineKey(slug), pending);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProfile(p);
    setMine(pending);
  }, [slug, approvedIds]);

  useEffect(() => {
    if (open) textRef.current?.focus();
  }, [open]);

  const needDetails = !profile || editing;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") ?? profile?.name ?? "").trim();
    const email = String(f.get("email") ?? profile?.email ?? "").trim().toLowerCase();
    const body = String(f.get("body") ?? "").trim();
    if (!body) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, name, email, body, website: f.get("website") }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setError(data.message || "Something went wrong. Please try again.");
        return;
      }
      const p = { name, email, hash: await sha256(email) };
      save(PROFILE_KEY, p);
      setProfile(p);
      setEditing(false);
      if (data.id) {
        const next = [...mine, { id: data.id as string, name, hash: p.hash, body, at: new Date().toISOString() }];
        setMine(next);
        save(mineKey(slug), next);
      }
      setOpen(false);
      if (textRef.current) textRef.current.value = "";
    } catch {
      setError("We could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {mine.length > 0 ? (
        <ol className="c-list">
          {mine.map((m) => (
            <li key={m.id} className="c-item">
              <Avatar name={m.name} hash={m.hash} />
              <div className="c-bubble">
                <div className="c-head">
                  <strong>{m.name}</strong>
                  <time dateTime={m.at}>{fmt(m.at)}</time>
                </div>
                <p className="c-body">{m.body}</p>
              </div>
            </li>
          ))}
        </ol>
      ) : null}

      <form className={`c-box${open ? " open" : ""}`} onSubmit={onSubmit}>
        <Avatar name={profile?.name || "You"} hash={profile?.hash} />
        <div className="c-main">
          {!open ? (
            <button type="button" className="c-prompt" onClick={() => setOpen(true)}>
              Write a comment…
            </button>
          ) : (
            <>
              {needDetails ? (
                <div className="c-row">
                  <input className="c-in" name="name" type="text" autoComplete="name" required maxLength={80} placeholder="Your name" aria-label="Your name" defaultValue={profile?.name ?? ""} />
                  <input className="c-in" name="email" type="email" autoComplete="email" required maxLength={320} placeholder="Email (not shown)" aria-label="Email, not shown" defaultValue={profile?.email ?? ""} />
                </div>
              ) : (
                <p className="c-as">
                  Commenting as <strong>{profile!.name}</strong> ·{" "}
                  <button type="button" className="c-link" onClick={() => setEditing(true)}>
                    change
                  </button>
                </p>
              )}
              <textarea ref={textRef} className="c-in c-text" name="body" required maxLength={4000} rows={3} placeholder="Write a comment…" aria-label="Your comment" />
              <div className="hp" aria-hidden="true">
                <label htmlFor="c-website">Leave this field empty</label>
                <input id="c-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
              </div>
              {error ? (
                <p className="nl-err" role="alert">
                  {error}
                </p>
              ) : null}
              <div className="c-actions">
                <button type="button" className="c-link" onClick={() => (setOpen(false), setEditing(false), setError(null))}>
                  Cancel
                </button>
                <button className="btn small" type="submit" disabled={busy}>
                  {busy ? "Posting…" : "Post"}
                </button>
              </div>
            </>
          )}
        </div>
      </form>
    </>
  );
}
