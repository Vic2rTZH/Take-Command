import "server-only";

export const aiConfigured = Boolean(process.env.ANTHROPIC_API_KEY);
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";

export type BriefDraft = { subject: string; bluf: string; ideas: string[]; questions: string[]; action: string };

const SYSTEM = `You draft The Take Command Brief, a short newsletter by Victor Simz.
Take Command helps people think clearer, lead better and take greater control of the life they are building, drawing on military strategy, leadership, systems thinking and practical experience.
Voice: clear, direct, practical and calm. Short sentences. No hype, no clichés, no exclamation marks, no emoji, no hashtags. Write for capable adults. British spelling.
Always write "Take Command" with capital T and C.
Never invent statistics, studies, quotes or personal stories. Use only facts the author gives you; otherwise keep ideas general and practical.
Format, exactly:
- subject: an email subject line, under 60 characters.
- bluf: the bottom line up front, one or two sentences.
- ideas: exactly 3 short insights, 1 to 3 sentences each.
- questions: exactly 2 reflective questions the reader asks themselves this week.
- action: exactly 1 concrete action to take before the next issue, one or two sentences.
Always answer by calling the write_brief tool. If you cannot use the tool, reply with only a JSON object with the keys subject, bluf, ideas, questions and action.`;

const TOOL = {
  name: "write_brief",
  description: "Return the newsletter issue in the fixed format.",
  input_schema: {
    type: "object",
    properties: {
      subject: { type: "string" },
      bluf: { type: "string" },
      ideas: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 3 },
      questions: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 2 },
      action: { type: "string" },
    },
    required: ["subject", "bluf", "ideas", "questions", "action"],
  },
};

export async function draftBrief(notes: string, current?: BriefDraft, article?: { title: string; body: string }): Promise<{ ok: true; draft: BriefDraft } | { ok: false; message: string }> {
  // Trim: a key pasted with a trailing space or line break makes the request fail before it is sent.
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) return { ok: false, message: "AI drafting is not set up. Add ANTHROPIC_API_KEY in Vercel." };
  if (/\s/.test(key) || !/^sk-ant-[A-Za-z0-9_-]+$/.test(key)) {
    return {
      ok: false,
      message: "The ANTHROPIC_API_KEY value in Vercel is not just a key. It must contain only the key itself, starting with sk-ant-api03-, with no other text.",
    };
  }

  const hasCurrent = current && [current.subject, current.bluf, current.action, ...current.ideas, ...current.questions].some((x) => x.trim());
  const source = article
    ? `\n\nThis issue condenses the author's blog article "${article.title}". The email links to the full article, so distil its argument rather than summarising every section. Use only the article's ideas, examples and facts; add nothing new. The action must be something the reader can do this week.\n<<<ARTICLE\n${article.body.slice(0, 40000)}\nARTICLE>>>`
    : "";
  const prompt = hasCurrent
    ? `Here is the current draft as JSON:\n${JSON.stringify(current)}\n\nRevise it following these instructions from the author:\n${notes || "Rewrite it so it condenses the article below."}${source}`
    : article
      ? `Write this issue from the article below.${notes ? `\nThe author's notes: ${notes}` : ""}${source}`
      : `Write this issue from the author's topic and notes:\n${notes}`;

  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      signal: AbortSignal.timeout(55000),
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1500,
        system: SYSTEM,
        tools: [TOOL],
        // Some models reject a forced tool choice, so the instruction asks for the tool and the text is parsed as a fallback.
        tool_choice: { type: "auto" },
        messages: [{ role: "user", content: prompt }],
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = String(data?.error?.message || `status ${res.status}`).replace(/sk-ant-[A-Za-z0-9_-]+/g, "sk-ant-…");
      return { ok: false, message: `The AI request failed: ${msg}` };
    }
    const content: { type: string; input?: unknown; text?: string }[] = data?.content ?? [];
    let d = content.find((c) => c.type === "tool_use")?.input as BriefDraft | undefined;
    if (!d) {
      const text = content.filter((c) => c.type === "text").map((c) => c.text || "").join("\n");
      const start = text.indexOf("{");
      const end = text.lastIndexOf("}");
      if (start !== -1 && end > start) {
        try {
          d = JSON.parse(text.slice(start, end + 1)) as BriefDraft;
        } catch {
          d = undefined;
        }
      }
    }
    if (!d || !Array.isArray(d.ideas) || !Array.isArray(d.questions)) return { ok: false, message: "The AI returned an incomplete draft. Try again." };
    return {
      ok: true,
      draft: {
        subject: String(d.subject || ""),
        bluf: String(d.bluf || ""),
        ideas: [0, 1, 2].map((i) => String(d.ideas[i] || "")),
        questions: [0, 1].map((i) => String(d.questions[i] || "")),
        action: String(d.action || ""),
      },
    };
  } catch (e) {
    const detail = e instanceof Error ? (e.cause instanceof Error ? e.cause.message : e.message) : String(e);
    // Never show any part of a key on screen.
    const safe = detail.replace(/sk-ant-[A-Za-z0-9_-]+/g, "sk-ant-…");
    console.error("AI request failed:", safe);
    return { ok: false, message: `Could not reach the AI service (${safe.slice(0, 160)}). Try again.` };
  }
}

// ---------- Blog article drafting ----------

export type ArticleDraft = { title: string; slug: string; excerpt: string; body: string };
export type ArticleRequest = { topic: string; pillar: string | null; points: string; source: string; words: number };

// Voice and standards from the Take Command Editorial & Intellectual Framework v1.1 (sections 3.3, 8, 9 and 10).
const ARTICLE_SYSTEM = `You draft blog articles for Victor Simz | Take Command. The author edits every draft before it is published.
Governing idea: the art and science of leading yourself and living deliberately. Think deeply. Examine critically. Live deliberately. Lead responsibly.
Take Command explores personal agency, self-governance, judgement and leadership, drawing on philosophy, history, psychology, leadership and practical experience. It is not about doing more or productivity for its own sake.

Voice (sits between the book's commanding style and a purely reflective academic register):
- An intelligent, prepared person thinking carefully with the reader. Conversational, reflective, precise, substantive, grounded, memorable.
- State clear conclusions where the reasoning supports them; say plainly where a question is open. Principles and closing propositions may be short and declarative; arguments are developed conversationally.
- Confident without arrogance. Practical without reducing ideas to tips and hacks. Principled without moralising. Historically curious without romanticising.
- The author is a guide and fellow learner, not a guru. Address the reader directly, but not as if every line is a command.

Military thinking is one lens among several, never the governing metaphor. Use it only where it genuinely clarifies. Keep military planning terms but translate each one in plain language the first time it appears (for example "course of action: the specific route you choose to reach your goal"). Spell out acronyms. Never glorify conflict or imply life is a war against other people.

Avoid: generic openings such as "In today's fast-paced world"; motivational clichés ("unlock your potential", "the best version of yourself"); unsupported universal claims; artificially dramatic narration; too many rhetorical questions; lists of lessons that could be attached to any story; treating every setback as a gift.

A strong piece often moves organically through: observation, question, concept, evidence or story, examination, insight, application, reflection.

Integrity: never invent statistics, studies, quotes, dates or personal stories. Use only facts the author provides or well-established general knowledge; where a specific fact would need checking, write [check: ...] so the author can verify it. Do not put words in the author's mouth about his own experiences unless he supplied them.

Style: British spelling. Always write "Take Command" with capital T and C. No emoji, no hashtags, no exclamation marks.

Format:
- title: specific and thoughtful, under 70 characters, no clickbait.
- slug: lowercase words joined by hyphens, 3 to 7 words.
- excerpt: one or two sentences, under 300 characters, for the blog card and shared links.
- body: Markdown only. Open with a strong first paragraph (no heading at the top, do not repeat the title). Use "## " section headings (3 to 5), and "### " only if needed. Short paragraphs. Use a "> " quote only for a line the author supplied or a well-known attributed quotation. End with a short reflection or one or two questions for the reader, and one concrete action. No HTML.
Always answer by calling the write_article tool. If you cannot use the tool, reply with only a JSON object with the keys title, slug, excerpt and body.`;

const ARTICLE_TOOL = {
  name: "write_article",
  description: "Return the article draft.",
  input_schema: {
    type: "object",
    properties: { title: { type: "string" }, slug: { type: "string" }, excerpt: { type: "string" }, body: { type: "string" } },
    required: ["title", "slug", "excerpt", "body"],
  },
};

export async function draftArticle(req: ArticleRequest): Promise<{ ok: true; draft: ArticleDraft } | { ok: false; message: string }> {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) return { ok: false, message: "AI drafting is not set up. Add ANTHROPIC_API_KEY in Vercel." };
  if (/\s/.test(key) || !/^sk-ant-[A-Za-z0-9_-]+$/.test(key)) {
    return { ok: false, message: "The ANTHROPIC_API_KEY value in Vercel must contain only the key itself, starting with sk-ant-." };
  }

  const parts = [
    `Write a blog article of about ${req.words} words.`,
    req.pillar ? `Editorial pillar: ${req.pillar}. Keep the piece within this pillar's territory.` : "Choose the angle that best fits Take Command.",
    req.topic ? `Topic or working title: ${req.topic}` : "",
    req.points ? `The author's key points (cover all of them, in a sensible order):\n${req.points}` : "",
    req.source
      ? `Source text from the author (for example a video transcript, notes or an earlier piece). Turn it into a well-structured article in the Take Command voice. Keep his ideas, examples and any facts he states; cut repetition and filler; do not add new facts:\n<<<\n${req.source}\n>>>`
      : "",
  ].filter(Boolean);

  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      signal: AbortSignal.timeout(110000),
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 6000,
        system: ARTICLE_SYSTEM,
        tools: [ARTICLE_TOOL],
        tool_choice: { type: "auto" },
        messages: [{ role: "user", content: parts.join("\n\n") }],
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = String(data?.error?.message || `status ${res.status}`).replace(/sk-ant-[A-Za-z0-9_-]+/g, "sk-ant-…");
      return { ok: false, message: `The AI request failed: ${msg}` };
    }
    const content: { type: string; input?: unknown; text?: string }[] = data?.content ?? [];
    let d = content.find((c) => c.type === "tool_use")?.input as ArticleDraft | undefined;
    if (!d) {
      const text = content.filter((c) => c.type === "text").map((c) => c.text || "").join("\n");
      const start = text.indexOf("{");
      const end = text.lastIndexOf("}");
      if (start !== -1 && end > start) {
        try {
          d = JSON.parse(text.slice(start, end + 1)) as ArticleDraft;
        } catch {
          d = undefined;
        }
      }
    }
    if (!d || !d.body || !d.title) return { ok: false, message: "The AI returned an incomplete draft. Try again." };
    const slug = String(d.slug || d.title)
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80)
      .replace(/-+$/, "");
    return { ok: true, draft: { title: String(d.title).slice(0, 200), slug: slug || "draft", excerpt: String(d.excerpt || "").slice(0, 400), body: String(d.body) } };
  } catch (e) {
    const detail = e instanceof Error ? (e.cause instanceof Error ? e.cause.message : e.message) : String(e);
    const safe = detail.replace(/sk-ant-[A-Za-z0-9_-]+/g, "sk-ant-…");
    console.error("AI article request failed:", safe);
    return { ok: false, message: `Could not reach the AI service (${safe.slice(0, 160)}). Try again.` };
  }
}
