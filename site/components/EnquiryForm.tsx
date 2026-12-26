"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { ENQUIRY_KINDS } from "@/lib/enquiry-kinds";

/** The "Send an enquiry" link and its pop-up form. */
export default function EnquiryForm() {
  const box = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  function open() {
    if (state === "done") setState("idle");
    setError(null);
    box.current?.showModal();
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setError(null);
    setState("sending");
    try {
      const res = await fetch("/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const r = await res.json().catch(() => ({}));
      if (!res.ok || !r.ok) {
        setError(r.message || "Something went wrong. Please try again.");
        setState("idle");
        return;
      }
      setState("done");
    } catch {
      setError("We could not reach the server. Check your connection and try again.");
      setState("idle");
    }
  }

  const close = () => box.current?.close();
  return (
    <>
      <button className="readmore link-btn" type="button" onClick={open}>
        Send an enquiry <span aria-hidden="true">→</span>
      </button>
      <dialog className="story-box" ref={box} aria-labelledby={heading}>
        <div className="story-top">
          <h2 className="serif" id={heading}>
            {state === "done" ? "Thank you" : "Send an enquiry"}
          </h2>
          <button className="story-x" type="button" onClick={close} aria-label="Close">
            <span aria-hidden="true">×</span>
          </button>
        </div>
        {state === "done" ? (
          <div role="status">
            <p>Your enquiry has reached me. I will reply by email.</p>
            <button className="btn" type="button" onClick={close}>
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit}>
            <div className="story-two">
              <label>
                <span>Your name</span>
                <input name="name" required maxLength={120} autoComplete="name" />
              </label>
              <label>
                <span>Your email</span>
                <input name="email" type="email" required maxLength={320} autoComplete="email" />
              </label>
            </div>
            <label>
              <span>Organisation</span>
              <input name="organisation" required maxLength={160} autoComplete="organization" />
            </label>
            <div className="story-two">
              <label>
                <span>What are you looking for?</span>
                <select name="kind" required defaultValue="">
                  <option value="" disabled>
                    Choose one
                  </option>
                  {ENQUIRY_KINDS.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>
                  When? <i>optional</i>
                </span>
                <input name="event_date" maxLength={80} placeholder="A date, or a rough month" />
              </label>
            </div>
            <label>
              <span>Message</span>
              <textarea name="message" required maxLength={4000} rows={5} placeholder="The topic, the audience, how many people and where" />
            </label>
            <div className="hp" aria-hidden="true">
              <label>
                Leave this field empty
                <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>
            {error ? (
              <p className="nl-err" role="alert">
                {error}
              </p>
            ) : null}
            <button className="btn" type="submit" disabled={state === "sending"}>
              {state === "sending" ? "Sending…" : "Send"}
            </button>
          </form>
        )}
      </dialog>
    </>
  );
}
