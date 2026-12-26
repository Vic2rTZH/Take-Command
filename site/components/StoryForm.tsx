"use client";

import { useRef, useState, type FormEvent } from "react";
import { createClient } from "@supabase/supabase-js";
import { ACCEPT, fileProblem, MAX_FILES, MAX_MB } from "@/lib/story-files";

type Target = { path: string; token: string; type: string } | null;

/** The "Send me the story" button and its pop-up form. */
export default function StoryForm() {
  const box = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [missed, setMissed] = useState(0);

  function open() {
    if (state === "done") setState("idle");
    setError(null);
    box.current?.showModal();
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const files = form.getAll("files").filter((f): f is File => f instanceof File && f.name !== "");
    const problem = fileProblem(files);
    if (problem) return setError(problem);
    setError(null);
    setState("sending");
    const post = (url: string, data: unknown) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    try {
      const get = (k: string) => String(form.get(k) || "");
      const res = await post("/api/story", {
        title: get("title"),
        body: get("body"),
        link: get("link"),
        name: get("name"),
        email: get("email"),
        website: get("website"),
        mayUse: form.get("mayUse") === "on",
        files: files.map((f) => ({ name: f.name, size: f.size })),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setError(data.message || "Something went wrong. Please try again.");
        setState("idle");
        return;
      }
      let failed = 0;
      if (data.uploads.length > 0) {
        const store = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } }).storage.from(data.bucket);
        const sent = await Promise.all(
          (data.uploads as Target[]).map(async (t, i) => {
            if (!t) return false;
            // Phones sometimes give a file no type, so the server names it.
            const r = await store.uploadToSignedUrl(t.path, t.token, new Blob([files[i]], { type: t.type }), { contentType: t.type }).catch(() => ({ error: true }));
            return !r.error;
          }),
        );
        failed = sent.filter((ok) => !ok).length;
        await post("/api/story/sent", { id: data.id, key: data.key }).catch(() => null);
      }
      setMissed(failed);
      setState("done");
    } catch {
      setError("We could not reach the server. Check your connection and try again.");
      setState("idle");
    }
  }

  const close = () => box.current?.close();
  return (
    <>
      <button className="btn ghost" type="button" onClick={open}>
        Send me the story
      </button>
      <dialog className="story-box" ref={box} aria-labelledby="story-h">
        <div className="story-top">
          <h2 className="serif" id="story-h">
            {state === "done" ? "Thank you" : "Send me the story"}
          </h2>
          <button className="story-x" type="button" onClick={close} aria-label="Close">
            <span aria-hidden="true">×</span>
          </button>
        </div>
        {state === "done" ? (
          <div role="status">
            <p>Your story has reached me. If I need to know more, I will write to you by email.</p>
            {missed > 0 ? <p>{missed === 1 ? "One file" : `${missed} files`} did not come through. Your words did. You can send the file again in a new message.</p> : null}
            <button className="btn" type="button" onClick={close}>
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit}>
            <label>
              <span>Title</span>
              <input name="title" required maxLength={160} placeholder="What is the story about?" />
            </label>
            <label>
              <span>The story</span>
              <textarea name="body" required maxLength={6000} rows={5} placeholder="Who, where, when, and how you know about it" />
            </label>
            <label>
              <span>
                Photos or files <i>optional</i>
              </span>
              <input name="files" type="file" multiple accept={ACCEPT} />
              <small>
                Up to {MAX_FILES}, {MAX_MB} MB each: photos, PDF, Word, text or audio.
              </small>
            </label>
            <label>
              <span>
                Link <i>optional</i>
              </span>
              <input name="link" inputMode="url" maxLength={500} placeholder="https://" />
            </label>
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
            <label className="mu-check">
              <input type="checkbox" name="mayUse" required />
              <span>I give permission for this story, and anything I attach, to be used in The Z Historian&apos;s documentaries, articles, posts and virtual museum.</span>
            </label>
            <div className="hp" aria-hidden="true">
              <label>
                Leave this field empty
                <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>
            <small>Please send only what is yours to share, and nothing classified or restricted.</small>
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
