"use client";

import { useState, type ChangeEvent } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { Placeholder } from "@tiptap/extensions";
import TurndownService from "turndown";
import { createClient } from "@supabase/supabase-js";
import { createUploadTarget } from "@/app/admin/actions";
import { readingMinutes, renderMarkdown } from "@/lib/markdown";

type Props = { name: string; initial: string };

// HTML from the editor to the Markdown the site stores. Images rendered as <figure> on the site come back as ![alt](src "caption").
const turndown = new TurndownService({ headingStyle: "atx", bulletListMarker: "-", codeBlockStyle: "fenced", hr: "---", emDelimiter: "*", strongDelimiter: "**" });
turndown.addRule("figure", {
  filter: "figure",
  replacement: (_c, node) => {
    const el = node as HTMLElement;
    const img = el.querySelector("img");
    if (!img) return "";
    const cap = el.querySelector("figcaption")?.textContent?.trim();
    return `\n\n![${img.getAttribute("alt") || ""}](${img.getAttribute("src") || ""}${cap ? ` "${cap.replace(/"/g, "'")}"` : ""})\n\n`;
  },
});

// Compact list items ("- item", "1. item"); the editor wraps each item in a paragraph, which would otherwise add blank lines.
turndown.addRule("listItem", {
  filter: "li",
  replacement: (content, node, options) => {
    const parent = node.parentNode as HTMLElement | null;
    let marker = `${options.bulletListMarker} `;
    if (parent?.nodeName === "OL") {
      const start = Number(parent.getAttribute("start") || 1);
      marker = `${start + Array.prototype.indexOf.call(parent.children, node)}. `;
    }
    const body = content.trim().replace(/\n{2,}/g, "\n").replace(/\n/g, "\n   ");
    return `${marker}${body}\n`;
  },
});

// The site shows image captions as <figure><figcaption>; the editor keeps the caption as the image title instead.
const forEditor = (html: string) =>
  html.replace(/<figure><img([^>]*?)\s*\/?><figcaption>([\s\S]*?)<\/figcaption><\/figure>/g, (_m, attrs: string, cap: string) => `<img${attrs} title="${cap}" />`).replace(/<figure>(<img[^>]*>)<\/figure>/g, "$1");

const toMarkdown = (html: string) => (html === "<p></p>" ? "" : turndown.turndown(html).trim());

/** Word-style article editor. Shows formatted text; saves Markdown in a hidden field named `name`. */
export default function VisualEditor({ name, initial }: Props) {
  const [markdown, setMarkdown] = useState(initial);
  const [upload, setUpload] = useState("");

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        underline: false,
        strike: false,
        link: { openOnClick: false, autolink: true, defaultProtocol: "https", HTMLAttributes: { rel: "noopener noreferrer", target: null } },
      }),
      Image.configure({ HTMLAttributes: { loading: "lazy" } }),
      Placeholder.configure({ placeholder: "Start writing, or paste from Word or Google Docs…" }),
    ],
    content: forEditor(renderMarkdown(initial)),
    editorProps: { attributes: { class: "article ve-doc", "aria-label": "Article text" } },
    onUpdate: ({ editor }) => setMarkdown(toMarkdown(editor.getHTML())),
  });

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            h2: e.isActive("heading", { level: 2 }),
            h3: e.isActive("heading", { level: 3 }),
            ul: e.isActive("bulletList"),
            ol: e.isActive("orderedList"),
            quote: e.isActive("blockquote"),
            link: e.isActive("link"),
          }
        : null,
  });

  function setLink(e: Editor) {
    const prev = e.getAttributes("link").href as string | undefined;
    const url = window.prompt("Link address (https://…). Leave empty to remove the link.", prev ?? "https://");
    if (url === null) return;
    if (!url.trim() || url.trim() === "https://") e.chain().focus().extendMarkRange("link").unsetLink().run();
    else e.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  }

  async function onImage(ev: ChangeEvent<HTMLInputElement>) {
    const file = ev.target.files?.[0];
    ev.target.value = "";
    if (!file || !editor) return;
    setUpload(`Uploading ${file.name}…`);
    try {
      const target = await createUploadTarget("article", file.name);
      if (!target.ok) throw new Error(target.message);
      const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
      const { error } = await sb.storage.from(target.bucket).uploadToSignedUrl(target.path, target.token, file, { contentType: file.type || undefined });
      if (error) throw new Error(error.message);
      const alt = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
      editor.chain().focus().setImage({ src: target.publicUrl!, alt }).createParagraphNear().run();
      setUpload("Image added.");
    } catch (err) {
      setUpload(err instanceof Error ? `Upload failed: ${err.message}` : "Upload failed.");
    }
  }

  const btn = (label: string, title: string, active: boolean | undefined, run: (e: Editor) => void) => (
    <button key={label} type="button" className={`mde-btn${active ? " on" : ""}`} title={title} aria-label={title} aria-pressed={active ?? false} disabled={!editor} onClick={() => editor && run(editor)}>
      {label}
    </button>
  );

  const words = markdown.split(/\s+/).filter(Boolean).length;

  return (
    <div className="mde">
      <div className="mde-bar" role="toolbar" aria-label="Formatting">
        {btn("B", "Bold (Ctrl+B)", state?.bold, (e) => e.chain().focus().toggleBold().run())}
        {btn("I", "Italic (Ctrl+I)", state?.italic, (e) => e.chain().focus().toggleItalic().run())}
        {btn("H2", "Section heading", state?.h2, (e) => e.chain().focus().toggleHeading({ level: 2 }).run())}
        {btn("H3", "Sub-heading", state?.h3, (e) => e.chain().focus().toggleHeading({ level: 3 }).run())}
        {btn("• List", "Bulleted list", state?.ul, (e) => e.chain().focus().toggleBulletList().run())}
        {btn("1. List", "Numbered list", state?.ol, (e) => e.chain().focus().toggleOrderedList().run())}
        {btn("❝ Quote", "Quote", state?.quote, (e) => e.chain().focus().toggleBlockquote().run())}
        {btn("Link", "Link", state?.link, setLink)}
        <label className="mde-btn" htmlFor={`${name}-image`} title="Upload an image" role="button" tabIndex={0} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), (e.currentTarget as HTMLLabelElement).click())}>
          Image
        </label>
        {btn("― Divider", "Divider line", false, (e) => e.chain().focus().setHorizontalRule().run())}
        {btn("↶", "Undo (Ctrl+Z)", false, (e) => e.chain().focus().undo().run())}
        {btn("↷", "Redo (Ctrl+Y)", false, (e) => e.chain().focus().redo().run())}
        <input id={`${name}-image`} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={onImage} />
      </div>
      <div className="ve-frame">
        <EditorContent editor={editor} />
      </div>
      <input type="hidden" name={name} value={markdown} />
      <p className="hint">
        {words.toLocaleString()} words · about {readingMinutes(markdown)} min read{upload ? ` · ${upload}` : ""}
      </p>
    </div>
  );
}
