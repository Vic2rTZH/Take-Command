"use client";

import { useState, type ChangeEvent } from "react";
import { createClient } from "@supabase/supabase-js";
import { createUploadTarget } from "@/app/admin/actions";

const MAX_MB = 50;

/** Length of an audio file in whole seconds, read in the browser. */
function readDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const el = new Audio();
    const finish = (v: number | null) => {
      URL.revokeObjectURL(url);
      resolve(v);
    };
    el.preload = "metadata";
    el.onloadedmetadata = () => finish(Number.isFinite(el.duration) && el.duration > 0 ? Math.max(1, Math.round(el.duration)) : null);
    el.onerror = () => finish(null);
    el.src = url;
  });
}

type Props = { initialPath: string | null; initialUrl: string | null; initialDuration: number | null };

/** Uploads the episode straight from the browser to storage and fills in its length. */
export default function AudioField({ initialPath, initialUrl, initialDuration }: Props) {
  const [path, setPath] = useState(initialPath ?? "");
  const [url, setUrl] = useState(initialUrl);
  const [duration, setDuration] = useState(initialDuration);
  const [error, setError] = useState(false);
  const [message, setMessage] = useState("");

  async function onChange(e: ChangeEvent<HTMLInputElement>) {
    const el = e.currentTarget;
    const file = el.files?.[0];
    if (!file) return;
    setError(false);
    const fail = (m: string) => {
      el.value = "";
      el.setCustomValidity("");
      setError(true);
      setMessage(m);
    };
    if (file.size > MAX_MB * 1024 * 1024) return fail(`That file is ${Math.round(file.size / 1024 / 1024)} MB. The limit is ${MAX_MB} MB. Export it as mono at 64 to 96 kbps.`);
    // Stops the form being saved halfway through an upload.
    el.setCustomValidity("Please wait for the upload to finish.");
    setMessage(`Uploading ${file.name}…`);
    try {
      const seconds = await readDuration(file);
      if (!seconds) return fail("That file could not be read as audio. Please choose an MP3.");
      const target = await createUploadTarget("audio", file.name);
      if (!target.ok) throw new Error(target.message);
      const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
      const { error: upErr } = await sb.storage.from(target.bucket).uploadToSignedUrl(target.path, target.token, file, { contentType: file.type || "audio/mpeg" });
      if (upErr) throw new Error(upErr.message);
      setPath(target.path);
      setUrl(target.publicUrl);
      setDuration(seconds);
      el.setCustomValidity("");
      setMessage(`Uploaded ${file.name}. Save or publish to keep it.`);
    } catch (err) {
      fail(err instanceof Error ? `Upload failed: ${err.message}` : "Upload failed.");
    }
  }

  return (
    <div>
      <label htmlFor="audio-file">Audio (MP3)</label>
      <div className="upl">
        <input type="hidden" name="audio_path" value={path} />
        <input type="hidden" name="duration_seconds" value={duration ?? ""} />
        {url ? <audio controls preload="none" src={url} style={{ width: "100%" }} /> : null}
        {duration ? <div className="cur">Length: {`${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, "0")}`}</div> : null}
        <input id="audio-file" type="file" accept=".mp3,.m4a,audio/mpeg,audio/mp4" required={!path} onChange={onChange} />
        {message ? (
          <div className="cur" role={error ? "alert" : "status"} style={error ? { color: "#f0a3a3" } : undefined}>
            {message}
          </div>
        ) : null}
      </div>
      <p className="hint">Up to {MAX_MB} MB. Mono at 64 to 96 kbps keeps it light on listeners&apos; data.</p>
    </div>
  );
}
