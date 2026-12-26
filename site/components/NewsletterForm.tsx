"use client";

import { useState, type FormEvent } from "react";

type Props = {
  endpoint?: "/api/newsletter" | "/api/dispatch";
  /** Set when the form sits in the museum card, so those readers can be invited on opening day. */
  from?: "museum";
  button?: string;
};

export default function NewsletterForm({ endpoint = "/api/newsletter", from, button = "Subscribe" }: Props) {
  const id = from ?? "nl"; // two forms can share a page
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError(null);
    setState("sending");
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: String(form.get("email") || ""), website: String(form.get("website") || ""), from }),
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
      <p className="nl-done" role="status">
        You&apos;re on the list.{from ? null : " Check your inbox for a short confirmation."}
      </p>
    );
  }

  return (
    <form className="nl-form" onSubmit={onSubmit}>
      <label className="nl-label" htmlFor={`${id}-email`}>
        Your email address
      </label>
      <div className="nl-row">
        <input className="nl-field" id={`${id}-email`} name="email" type="email" autoComplete="email" required maxLength={320} placeholder="you@example.com" />
        <button className="btn small" type="submit" disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : button}
        </button>
      </div>
      <div className="hp" aria-hidden="true">
        <label htmlFor={`${id}-website`}>Leave this field empty</label>
        <input id={`${id}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      {error ? (
        <p className="nl-err" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
