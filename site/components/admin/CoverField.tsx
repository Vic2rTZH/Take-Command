"use client";
/* eslint-disable @next/next/no-img-element */

import { useState, type ChangeEvent } from "react";
import { createClient } from "@supabase/supabase-js";
import { createUploadTarget } from "@/app/admin/actions";

type Props = { initialCover: string | null; initialShare: string | null };

async function loadImage(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ("createImageBitmap" in window) {
    try {
      return await createImageBitmap(file);
    } catch {
      // Fall through to <img> decoding.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Draws the image into w x h, cropping to fill (centre crop), and encodes it as JPEG. */
function toJpeg(src: ImageBitmap | HTMLImageElement, w: number, h: number, quality: number): Promise<Blob> {
  const sw = src.width;
  const sh = src.height;
  const scale = Math.max(w / sw, h / sh);
  const cw = w / scale;
  const ch = h / scale;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#0b1320"; // transparent PNG areas become navy, not black
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, w, h);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not process the image."))), "image/jpeg", quality));
}

/**
 * Article cover upload. The browser makes two JPEGs before uploading:
 * a web cover (up to 1600 px wide, original shape) and a 1200 x 630 share image for link previews.
 */
export default function CoverField({ initialCover, initialShare }: Props) {
  const [cover, setCover] = useState(initialCover ?? "");
  const [share, setShare] = useState(initialShare ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function upload(blob: Blob, filename: string): Promise<string> {
    const target = await createUploadTarget("cover", filename);
    if (!target.ok) throw new Error(target.message);
    const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
    const { error } = await sb.storage.from(target.bucket).uploadToSignedUrl(target.path, target.token, blob, { contentType: "image/jpeg" });
    if (error) throw new Error(error.message);
    return target.publicUrl!;
  }

  async function onChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setError(false);
    setMessage("Preparing the image…");
    try {
      const img = await loadImage(file);
      const w = Math.min(1600, img.width);
      const h = Math.round((img.height * w) / img.width);
      const [coverJpg, shareJpg] = await Promise.all([toJpeg(img, w, h, 0.82), toJpeg(img, 1200, 630, 0.8)]);
      const base = file.name.replace(/\.[^.]+$/, "");
      setMessage("Uploading…");
      const [coverUrl, shareUrl] = await Promise.all([upload(coverJpg, `${base}.jpg`), upload(shareJpg, `${base}-share.jpg`)]);
      setCover(coverUrl);
      setShare(shareUrl);
      const kb = (b: Blob) => Math.round(b.size / 1024);
      setMessage(`Done. Cover ${kb(coverJpg)} KB, share preview ${kb(shareJpg)} KB (from ${Math.round(file.size / 1024).toLocaleString()} KB). Save the article to keep it.`);
    } catch (err) {
      setError(true);
      setMessage(err instanceof Error ? `Upload failed: ${err.message}` : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  function remove() {
    setCover("");
    setShare("");
    setMessage("Cover removed. Save the article to keep the change.");
  }

  return (
    <div>
      <label htmlFor="cover-file">Cover image</label>
      <div className="upl">
        <input type="hidden" name="cover_url" value={cover} />
        <input type="hidden" name="og_image_url" value={share} />
        {cover ? <img src={cover} alt="Current cover" /> : null}
        <div className="cur">
          {cover ? (share ? "Cover and share preview set." : "Cover set. Upload it again to create a small share-preview copy.") : "Nothing uploaded yet."}
        </div>
        <input id="cover-file" type="file" accept="image/png,image/jpeg,image/webp" onChange={onChange} disabled={busy} />
        {cover ? (
          <button type="button" className="adm-btn quiet sm" onClick={remove} disabled={busy}>
            Remove cover
          </button>
        ) : null}
        {message ? (
          <div className="cur" role={error ? "alert" : "status"} style={error ? { color: "#f0a3a3" } : undefined}>
            {message}
          </div>
        ) : null}
      </div>
      <p className="hint">Any size or format. It is resized automatically: a web cover and a 1200 × 630 copy for WhatsApp, LinkedIn and X previews. Landscape works best.</p>
    </div>
  );
}
