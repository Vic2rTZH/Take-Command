"use client";

import { useState, type FormEvent } from "react";

export default function CommentForm({ slug }: { slug: string }) {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setError(null);
    setState("sending");
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, name: f.get("name"), email: f.get("email"), body: f.get("body"), website: f.get("website") }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setError(data.message || "Something went wrong. Please try again.");
        setState("idle");
        return;
      }
      form.reset();
      setState("done");
    } catch {
      setError("We could not reach the server. Check your connection and try again.");
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <div className="c-form c-done" role="status">
        <strong>Thank you.</strong> Your comment has been received and will appear once it has been approved.
        <button type="button" className="c-again" onClick={() => setState("idle")}>
          Write another
        </button>
      </div>
    );
  }

  return (
    <form className="c-form" onSubmit={onSubmit}>
      <h3 className="serif">Join the conversation</h3>
      <div className="c-row">
        <div>
          <label className="lbl" htmlFor="c-name">
            Name
          </label>
          <input className="nl-field" id="c-name" name="name" type="text" autoComplete="name" required maxLength={80} />
        </div>
        <div>
          <label className="lbl" htmlFor="c-email">
            Email <span className="opt">(never shown)</span>
          </label>
          <input className="nl-field" id="c-email" name="email" type="email" autoComplete="email" required maxLength={320} />
        </div>
      </div>
      <div>
        <label className="lbl" htmlFor="c-body">
          Comment
        </label>
        <textarea className="nl-field c-text" id="c-body" name="body" required maxLength={4000} rows={5} />
      </div>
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
        <button className="btn small" type="submit" disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : "Post comment"}
        </button>
        <span className="c-note">Comments are reviewed before they appear.</span>
      </div>
    </form>
  );
}
