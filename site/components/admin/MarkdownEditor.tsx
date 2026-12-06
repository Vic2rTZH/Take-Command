"use client";

import { useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import { createClient } from "@supabase/supabase-js";
import { createUploadTarget } from "@/app/admin/actions";
import { readingMinutes, renderMarkdown } from "@/lib/markdown";

type Props = { name: string; initial: string };

type ActionKey = "bold" | "italic" | "h2" | "h3" | "ul" | "ol" | "quote" | "link" | "image" | "hr";

const ACTIONS: { key: ActionKey; label: string; title: string }[] = [
  { key: "bold", label: "B", title: "Bold (Ctrl+B)" },
  { key: "italic", label: "I", title: "Italic (Ctrl+I)" },
  { key: "h2", label: "H2", title: "Section heading" },
  { key: "h3", label: "H3", title: "Sub-heading" },
  { key: "ul", label: "• List", title: "Bulleted list" },
  { key: "ol", label: "1. List", title: "Numbered list" },
  { key: "quote", label: "❝ Quote", title: "Quote" },
  { key: "link", label: "Link", title: "Link (Ctrl+K)" },
  { key: "image", label: "Image", title: "Upload an image" },
  { key: "hr", label: "― Divider", title: "Divider line" },
];

/** Article editor: a Markdown text area with a formatting toolbar, image upload and a preview. */
export default function MarkdownEditor({ name, initial }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(initial);
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [upload, setUpload] = useState<string>("");

  function edit(fn: (v: string, s: number, e: number) => { text: string; start: number; end: number }) {
    const ta = ref.current;
    if (!ta) return;
    const { text, start, end } = fn(ta.value, ta.selectionStart, ta.selectionEnd);
    setValue(text);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start, end);
    });
  }

  // Wrap the selection, e.g. **bold**. With nothing selected, inserts a placeholder and selects it.
  const wrap = (before: string, after: string, placeholder: string) =>
    edit((v, s, e) => {
      const sel = v.slice(s, e) || placeholder;
      const text = v.slice(0, s) + before + sel + after + v.slice(e);
      return { text, start: s + before.length, end: s + before.length + sel.length };
    });

  // Prefix every selected line, e.g. "## " or "- ".
  const prefix = (fn: (i: number) => string, placeholder: string) =>
    edit((v, s, e) => {
      const ls = v.lastIndexOf("\n", s - 1) + 1;
      let le = v.indexOf("\n", e);
      if (le === -1) le = v.length;
      const block = v.slice(ls, le) || placeholder;
      const out = block
        .split("\n")
        .map((l, i) => fn(i) + l.replace(/^(#{1,6} |> |- |\d+\. )/, ""))
        .join("\n");
      const text = v.slice(0, ls) + out + v.slice(le);
      return { text, start: ls, end: ls + out.length };
    });

  const insert = (snippet: string) =>
    edit((v, s, e) => {
      const lead = s > 0 && v[s - 1] !== "\n" ? "\n\n" : "";
      const text = v.slice(0, s) + lead + snippet + v.slice(e);
      const pos = s + lead.length + snippet.length;
      return { text, start: pos, end: pos };
    });

  function addLink() {
    const url = window.prompt("Link address (https://…)");
    if (!url) return;
    wrap("[", `](${url.trim()})`, "link text");
  }

  async function onImage(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUpload(`Uploading ${file.name}…`);
    try {
      const target = await createUploadTarget("article", file.name);
      if (!target.ok) throw new Error(target.message);
      const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
      const { error } = await sb.storage.from(target.bucket).uploadToSignedUrl(target.path, target.token, file, { contentType: file.type || undefined });
      if (error) throw new Error(error.message);
      const alt = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
      insert(`![${alt}](${target.publicUrl})\n\n`);
      setUpload("Image added. Edit the words in [ ] to describe it for screen readers.");
    } catch (err) {
      setUpload(err instanceof Error ? `Upload failed: ${err.message}` : "Upload failed.");
    }
  }

  function run(key: ActionKey) {
    switch (key) {
      case "bold": return wrap("**", "**", "bold text");
      case "italic": return wrap("*", "*", "italic text");
      case "h2": return prefix(() => "## ", "Heading");
      case "h3": return prefix(() => "### ", "Sub-heading");
      case "ul": return prefix(() => "- ", "List item");
      case "ol": return prefix((i) => `${i + 1}. `, "List item");
      case "quote": return prefix(() => "> ", "Quote");
      case "link": return addLink();
      case "image": return fileRef.current?.click();
      case "hr": return insert("---\n\n");
    }
  }

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (!(e.ctrlKey || e.metaKey)) return;
    const key = ({ b: "bold", i: "italic", k: "link" } as const)[e.key.toLowerCase() as "b" | "i" | "k"];
    if (!key) return;
    e.preventDefault();
    run(key);
  }

  const words = value.split(/\s+/).filter(Boolean).length;

  return (
    <div className="mde">
      <div className="mde-bar" role="toolbar" aria-label="Formatting">
        <div className="seg" role="tablist" aria-label="Editor mode">
          <a href="#write" role="tab" aria-current={mode === "write"} onClick={(e) => (e.preventDefault(), setMode("write"))}>
            Write
          </a>
          <a href="#preview" role="tab" aria-current={mode === "preview"} onClick={(e) => (e.preventDefault(), setMode("preview"))}>
            Preview
          </a>
        </div>
        {mode === "write"
          ? ACTIONS.map((a) => (
              <button key={a.key} type="button" className="mde-btn" title={a.title} aria-label={a.title} onClick={() => run(a.key)}>
                {a.label}
              </button>
            ))
          : null}
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={onImage} />
      </div>
      <textarea
        ref={ref}
        id={name}
        name={name}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKey}
        className="mde-text"
        hidden={mode !== "write"}
        placeholder={"Start writing…\n\nUse the toolbar, or type Markdown: ## for a heading, **bold**, *italic*, - for a list, > for a quote."}
      />
      {mode === "preview" ? (
        <div className="mde-preview article" dangerouslySetInnerHTML={{ __html: renderMarkdown(value) || "<p><em>Nothing to preview yet.</em></p>" }} />
      ) : null}
      <p className="hint">
        {words.toLocaleString()} words · about {readingMinutes(value)} min read{upload ? ` · ${upload}` : ""}
      </p>
    </div>
  );
}
