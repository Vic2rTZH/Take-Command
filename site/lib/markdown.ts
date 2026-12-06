import { Marked, type Tokens } from "marked";

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function safeUrl(href: string): string | null {
  const h = href.trim();
  if (/^(https?:|mailto:)/i.test(h) || h.startsWith("/") || h.startsWith("#")) return h;
  return null;
}

// Raw HTML in an article is shown as text, and only http(s), mailto and site-relative links are kept,
// so a pasted snippet can never run script on the site.
const marked = new Marked({
  gfm: true,
  breaks: false,
  renderer: {
    paragraph({ tokens }: Tokens.Paragraph) {
      const inner = this.parser.parseInline(tokens);
      // A paragraph holding only an image renders as a bare <figure>, which may not sit inside <p>.
      const onlyImages = tokens.every((t) => t.type === "image" || (t.type === "text" && !t.raw.trim()));
      return onlyImages ? `${inner}\n` : `<p>${inner}</p>\n`;
    },
    html({ text }: Tokens.HTML | Tokens.Tag) {
      return escapeHtml(text);
    },
    link({ href, title, tokens }: Tokens.Link) {
      const inner = this.parser.parseInline(tokens);
      const url = safeUrl(href);
      if (!url) return inner;
      const external = /^https?:/i.test(url);
      const t = title ? ` title="${escapeHtml(title)}"` : "";
      const rel = external ? ' target="_blank" rel="noopener noreferrer"' : "";
      return `<a href="${escapeHtml(url)}"${t}${rel}>${inner}</a>`;
    },
    image({ href, title, text }: Tokens.Image) {
      const url = safeUrl(href);
      if (!url) return escapeHtml(text);
      const cap = title ? `<figcaption>${escapeHtml(title)}</figcaption>` : "";
      return `<figure><img src="${escapeHtml(url)}" alt="${escapeHtml(text)}" loading="lazy" />${cap}</figure>`;
    },
  },
});

/** Article Markdown to safe HTML. Works on the server and in the browser (admin preview). */
export function renderMarkdown(md: string): string {
  return marked.parse(md || "", { async: false }) as string;
}

/** Minutes to read at about 220 words a minute. */
export function readingMinutes(md: string): number {
  const words = (md || "").replace(/[#*_>`\[\]()!-]/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}
