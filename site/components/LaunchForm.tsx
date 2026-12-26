"use client";

import { useState, type FormEvent } from "react";
import { INTERESTS } from "@/lib/launch";

export default function LaunchForm() {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError(null);
    setState("sending");
    try {
      const res = await fetch("/api/launch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: String(form.get("email") || ""), name: String(form.get("name") || ""), interests: form.getAll("interest"), newsletter: form.get("newsletter") === "on", website: String(form.get("website") || "") }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setError(data.message || "Something went wrong. Please try again.");
        setState("idle");
        return;
      }
      setState("done");
    } catch {
      setError("We could not reach the server. Check your connection and try again.");
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <div className="signup" role="status">
        <h3 className="serif">You&apos;re on the list</h3>
        <p className="done">You will hear from Victor before places open to everyone else.</p>
      </div>
    );
  }

  return (
    <form className="signup" onSubmit={onSubmit}>
      <div>
        <h3 className="serif">Join the launch list</h3>
        <p className="meta">Free. Hear first, and get the first chance at a masterclass place.</p>
      </div>
      <div>
        <label className="lbl" htmlFor="ln-name">
          Your name
        </label>
        <input className="field" id="ln-name" name="name" type="text" autoComplete="name" maxLength={120} />
      </div>
      <div>
        <label className="lbl" htmlFor="ln-email">
          Your email address
        </label>
        <input className="field" id="ln-email" name="email" type="email" autoComplete="email" required maxLength={320} />
      </div>
      <fieldset className="picks">
        <legend>I&apos;m interested in</legend>
        {INTERESTS.map((i) => (
          <label key={i.code} className="consent">
            <input type="checkbox" name="interest" value={i.code} />
            <span>{i.label}</span>
          </label>
        ))}
      </fieldset>
      <div className="hp" aria-hidden="true">
        <label htmlFor="ln-website">Leave this field empty</label>
        <input id="ln-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <label className="consent">
        <input type="checkbox" name="newsletter" />
        <span>Also send me The Take Command Brief, a short newsletter once or twice a month. Unsubscribe any time.</span>
      </label>
      {error ? (
        <p className="note err" role="alert">
          {error}
        </p>
      ) : null}
      <button className="btn" type="submit" disabled={state === "sending"}>
        {state === "sending" ? "Joining…" : "Join the list"}
      </button>
      <p className="note">Your details are used only to tell you about the launch and what you tick here. Reply to any email to be removed.</p>
    </form>
  );
}
