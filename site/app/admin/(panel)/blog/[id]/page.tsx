import Link from "next/link";
import { notFound } from "next/navigation";
import CoverField from "@/components/admin/CoverField";
import VisualEditor from "@/components/admin/VisualEditor";
import PendingButton from "@/components/admin/PendingButton";
import { deletePost, draftPostWithAI, publishPost, savePost, unpublishPost } from "../actions";
import { PendingNotice } from "@/components/admin/PendingButton";
import { dbConfigured } from "@/lib/supabase";
import { getPostById, postState } from "@/lib/posts";
import { PILLARS, TZH_CATEGORY } from "@/lib/pillars";
import { formatDateTime, toLusakaInput } from "@/lib/format";

export const metadata = { title: "Edit article" };
// AI drafting can take up to a couple of minutes for a long piece.
export const maxDuration = 120;

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; saved?: string }> };

const SAVED: Record<string, string> = {
  save: "Saved.",
  publish: "Published.",
  unpublish: "Moved back to drafts. It is no longer on the site.",
  ai: "AI draft ready. Read it through, check anything marked [check: …], make it yours, then publish.",
};

export default async function EditPost({ params, searchParams }: Props) {
  const { id } = await params;
  const { error, saved } = await searchParams;
  if (!dbConfigured) notFound();
  const isNew = id === "new";
  const p = isNew ? null : await getPostById(id);
  if (!isNew && !p) notFound();
  const state = p ? postState(p) : "draft";

  return (
    <>
      <div className="adm-top">
        <div>
          <h1>{isNew ? "Write an article" : p!.title}</h1>
          <p className="adm-sub">
            <Link href="/admin/blog" style={{ color: "#f4b556" }}>
              Back to blog
            </Link>
            {state === "live" ? (
              <>
                {" · "}
                <Link href={`/blog/${p!.slug}`} target="_blank" style={{ color: "#f4b556" }}>
                  View on site
                </Link>
              </>
            ) : null}
          </p>
        </div>
        {p ? <span className={`pill${state === "live" ? " on" : ""}`}>{state === "live" ? "Live" : state === "scheduled" ? `Scheduled · ${formatDateTime(p.publish_at)}` : "Draft"}</span> : null}
      </div>
      {error ? (
        <p className="notice err" role="alert">
          {error}
        </p>
      ) : null}
      {saved && SAVED[saved] && !error ? (
        <p className="notice" role="status">
          {state === "scheduled" && saved !== "unpublish" ? `Scheduled. It goes live on ${formatDateTime(p!.publish_at)} (Lusaka time).` : SAVED[saved]}
        </p>
      ) : null}

      <form className="form panel form-wide" action={savePost}>
        <input type="hidden" name="id" value={p?.id ?? ""} />
        <input type="hidden" name="status" value={p?.status ?? "draft"} />
        {state === "draft" ? (
          <details className="ai-box" open={isNew}>
            <summary>✦ Draft with AI</summary>
            <div className="ai-body">
              <p className="hint" style={{ marginTop: 0 }}>
                Writes a draft in the Take Command voice, within the pillar you choose below. Give a topic and key points, or paste text to work from (a video transcript, notes, an earlier piece). It never publishes: you edit, then publish.
              </p>
              <div className="row">
                <div>
                  <label htmlFor="ai_topic">Topic or working title</label>
                  <input id="ai_topic" name="ai_topic" type="text" maxLength={300} placeholder="e.g. Who commands your attention?" />
                </div>
                <div>
                  <label htmlFor="ai_length">Length</label>
                  <select id="ai_length" name="ai_length" defaultValue="medium">
                    <option value="short">Short, about 600 words</option>
                    <option value="medium">Medium, about 900 words</option>
                    <option value="long">Long, about 1,500 words</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="ai_points">Your key points</label>
                <textarea id="ai_points" name="ai_points" maxLength={6000} placeholder={"One per line, e.g.\n- Attention is the first territory you command\n- Phones are designed to win it\n- Set your attention plan the night before"} />
              </div>
              <div>
                <label htmlFor="ai_source">Or paste text to work from (optional)</label>
                <textarea id="ai_source" name="ai_source" maxLength={60000} placeholder="A YouTube transcript, notes or an earlier piece. Your ideas and facts are kept; repetition is cut." />
              </div>
              {p?.body?.trim() ? (
                <label className="check">
                  <input type="checkbox" name="ai_replace" />
                  <span>Replace the current title, excerpt and article</span>
                </label>
              ) : null}
              <div className="actions">
                <PendingButton formAction={draftPostWithAI} pendingText="Drafting… (up to a minute)" formNoValidate>
                  ✦ Draft with AI
                </PendingButton>
              </div>
              <PendingNotice text="Working. Please keep this page open." />
            </div>
          </details>
        ) : null}
        <div>
          <label htmlFor="title">Title</label>
          <input id="title" name="title" type="text" required maxLength={200} defaultValue={p?.title ?? ""} />
        </div>
        <div className="row">
          <div>
            <label htmlFor="slug">Web address</label>
            <input id="slug" name="slug" type="text" required pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={p?.slug ?? ""} />
            <p className="hint">Becomes /blog/your-words. Lowercase words joined by hyphens. Avoid changing it once shared.</p>
          </div>
          <div>
            <label htmlFor="pillar">Pillar</label>
            <select id="pillar" name="pillar" defaultValue={p?.pillar ?? ""}>
              <option value="">Choose a pillar</option>
              {PILLARS.map((x) => (
                <option key={x.key} value={x.key}>
                  {x.title}
                </option>
              ))}
              <option value={TZH_CATEGORY.key}>{TZH_CATEGORY.title} (The Z Historian page)</option>
            </select>
            <p className="hint">Readers can filter the blog by pillar. Zambian History articles also appear on the Z Historian page.</p>
          </div>
        </div>
        <div>
          <label htmlFor="excerpt">Excerpt</label>
          <textarea id="excerpt" name="excerpt" maxLength={400} defaultValue={p?.excerpt ?? ""} style={{ minHeight: 80 }} />
          <p className="hint">One or two sentences. Shown on the blog page and when the link is shared on WhatsApp, LinkedIn or X.</p>
        </div>
        <div>
          <label htmlFor="body">Article</label>
          <VisualEditor name="body" initial={p?.body ?? ""} />
        </div>
        <div className="row">
          <CoverField initialCover={p?.cover_url ?? null} initialShare={p?.og_image_url ?? null} />
          <div className="stack" style={{ gap: 18 }}>
            <div>
              <label htmlFor="publish_at">Publish date and time (Lusaka)</label>
              <input id="publish_at" name="publish_at" type="datetime-local" defaultValue={p ? toLusakaInput(p.publish_at) : ""} />
              <p className="hint">Leave empty to publish now. Pick a future time to schedule it.</p>
            </div>
            <label className="check">
              <input type="checkbox" name="show_signup" defaultChecked={p?.show_signup ?? true} />
              <span>Show the free Life Audit sign-up at the end of the article</span>
            </label>
            <label className="check">
              <input type="checkbox" name="allow_comments" defaultChecked={p?.allow_comments ?? true} />
              <span>Allow comments (you approve each one before it appears)</span>
            </label>
          </div>
        </div>
        <div className="actions">
          {state === "draft" ? (
            <>
              <PendingButton formAction={publishPost} pendingText="Publishing…">
                Publish
              </PendingButton>
              <PendingButton formAction={savePost} pendingText="Saving…" className="adm-btn quiet">
                Save draft
              </PendingButton>
            </>
          ) : (
            <>
              <PendingButton formAction={savePost} pendingText="Saving…">
                Save changes
              </PendingButton>
              <PendingButton formAction={unpublishPost} pendingText="Saving…" className="adm-btn quiet" formNoValidate>
                Unpublish
              </PendingButton>
            </>
          )}
          <Link className="adm-btn quiet" href="/admin/blog">
            Cancel
          </Link>
        </div>
      </form>

      {!isNew ? (
        <details className="tv">
          <summary>Delete this article</summary>
          <form className="form panel" action={deletePost}>
            <input type="hidden" name="id" value={p!.id} />
            <p style={{ margin: 0, lineHeight: 1.55 }}>This removes the article from the site and the admin panel. Uploaded images stay in storage. This cannot be undone.</p>
            <div>
              <label htmlFor="confirm">Type DELETE to confirm</label>
              <input id="confirm" name="confirm" type="text" autoComplete="off" style={{ maxWidth: 220 }} />
            </div>
            <div className="actions">
              <button className="adm-btn danger" type="submit">
                Delete article
              </button>
            </div>
          </form>
        </details>
      ) : null}
    </>
  );
}
