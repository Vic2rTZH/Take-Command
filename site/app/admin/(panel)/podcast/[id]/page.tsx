import Link from "next/link";
import { notFound } from "next/navigation";
import AudioField from "@/components/admin/AudioField";
import PendingButton from "@/components/admin/PendingButton";
import { getEpisodeById } from "@/lib/episodes";
import { formatDateTime, toLusakaInput } from "@/lib/format";
import { PILLARS } from "@/lib/pillars";
import { postState } from "@/lib/posts";
import { dbConfigured, publicFileUrl } from "@/lib/supabase";
import { deleteEpisode, publishEpisode, saveEpisode, unpublishEpisode } from "../actions";

export const metadata = { title: "Edit episode" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; saved?: string }> };

const SAVED: Record<string, string> = {
  save: "Saved.",
  publish: "Published.",
  unpublish: "Moved back to drafts. It is no longer on the site.",
};

export default async function EditEpisode({ params, searchParams }: Props) {
  const { id } = await params;
  const { error, saved } = await searchParams;
  if (!dbConfigured) notFound();
  const isNew = id === "new";
  const e = isNew ? null : await getEpisodeById(id);
  if (!isNew && !e) notFound();
  const state = e ? postState(e) : "draft";
  // A draft keeps a date set for later. A past date is cleared, so publishing the draft means "now".
  const keepDate = e && (state !== "draft" || postState({ ...e, status: "published" }) === "scheduled");

  return (
    <>
      <div className="adm-top">
        <div>
          <h1>{e ? e.title : "Add an episode"}</h1>
          <p className="adm-sub">
            <Link href="/admin/podcast" style={{ color: "#f4b556" }}>
              Back to TC-Podcast
            </Link>
            {state === "live" ? (
              <>
                {" · "}
                <Link href={`/podcast?episode=${e!.slug}`} target="_blank" style={{ color: "#f4b556" }}>
                  View on site
                </Link>
              </>
            ) : null}
          </p>
        </div>
        {e ? <span className={`pill${state === "live" ? " on" : ""}`}>{state === "live" ? "Live" : state === "scheduled" ? `Scheduled · ${formatDateTime(e.publish_at)}` : "Draft"}</span> : null}
      </div>
      {error ? (
        <p className="notice err" role="alert">
          {error}
        </p>
      ) : null}
      {saved && SAVED[saved] && !error ? (
        <p className="notice" role="status">
          {state === "scheduled" && saved !== "unpublish" ? `Scheduled. It goes live on ${formatDateTime(e!.publish_at)} (Lusaka time).` : SAVED[saved]}
        </p>
      ) : null}

      <form className="form panel" action={saveEpisode}>
        <input type="hidden" name="id" value={e?.id ?? ""} />
        <AudioField key={e?.audio_path ?? "new"} initialPath={e?.audio_path ?? null} initialUrl={e ? publicFileUrl(e.audio_path) : null} initialDuration={e?.duration_seconds ?? null} />
        <div>
          <label htmlFor="title">Title</label>
          <input id="title" name="title" type="text" required maxLength={200} defaultValue={e?.title ?? ""} />
        </div>
        <div>
          <label htmlFor="summary">One-line summary</label>
          <textarea id="summary" name="summary" maxLength={300} defaultValue={e?.summary ?? ""} style={{ minHeight: 80 }} />
          <p className="hint">Shown on the card and when the episode is shared.</p>
        </div>
        <div className="row">
          <div>
            <label htmlFor="pillar">Theme</label>
            <select id="pillar" name="pillar" required defaultValue={e?.pillar ?? ""}>
              <option value="">Choose a theme</option>
              {PILLARS.map((x) => (
                <option key={x.key} value={x.key}>
                  {x.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="publish_at">Publish date and time (Lusaka)</label>
            <input id="publish_at" name="publish_at" type="datetime-local" defaultValue={keepDate ? toLusakaInput(e!.publish_at) : ""} />
            <p className="hint">Leave empty to publish now. Pick a future time to schedule it.</p>
          </div>
        </div>
        <div className="actions">
          {state === "draft" ? (
            <>
              <PendingButton formAction={publishEpisode} pendingText="Publishing…">
                Publish
              </PendingButton>
              <PendingButton formAction={saveEpisode} pendingText="Saving…" className="adm-btn quiet">
                Save draft
              </PendingButton>
            </>
          ) : (
            <>
              <PendingButton formAction={saveEpisode} pendingText="Saving…">
                Save changes
              </PendingButton>
              <PendingButton formAction={unpublishEpisode} pendingText="Saving…" className="adm-btn quiet">
                Unpublish
              </PendingButton>
            </>
          )}
          <Link className="adm-btn quiet" href="/admin/podcast">
            Cancel
          </Link>
        </div>
      </form>

      {e ? (
        <details className="tv">
          <summary>Delete this episode</summary>
          <form className="form panel" action={deleteEpisode}>
            <input type="hidden" name="id" value={e.id} />
            <p style={{ margin: 0, lineHeight: 1.55 }}>This removes the episode, its audio file and its play count. This cannot be undone.</p>
            <div>
              <label htmlFor="confirm">Type DELETE to confirm</label>
              <input id="confirm" name="confirm" type="text" autoComplete="off" style={{ maxWidth: 220 }} />
            </div>
            <div className="actions">
              <button className="adm-btn danger" type="submit">
                Delete episode
              </button>
            </div>
          </form>
        </details>
      ) : null}
    </>
  );
}
