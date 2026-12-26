import { db, dbConfigured } from "@/lib/supabase";
import { STORY_COLUMNS, type Story } from "@/lib/stories";
import PendingButton from "@/components/admin/PendingButton";
import { formatDate } from "@/lib/format";
import { deleteStory, setStoryRead } from "./actions";

export const metadata = { title: "Stories" };

export default async function StoriesPage() {
  const { data, error } = dbConfigured ? await db().from("tc_stories").select(STORY_COLUMNS).order("created_at", { ascending: false }).limit(300) : { data: [], error: { message: "The database is not connected yet." } };
  const rows = (data ?? []) as Story[];
  const unread = rows.filter((r) => !r.is_read).length;
  return (
    <>
      <div className="adm-top">
        <div>
          <h1>Stories</h1>
          <p className="adm-sub">
            Sent to The Z Historian. {rows.length} in all, {unread} new.
          </p>
        </div>
      </div>
      {error ? <p className="notice err">Could not load the stories: {error.message}</p> : null}
      {rows.length === 0 && !error ? (
        <div className="panel">
          <p className="empty">No stories yet. They will appear here and in your inbox.</p>
        </div>
      ) : null}
      {rows.map((s) => (
        <article className="panel story-item" id={`s-${s.id}`} key={s.id}>
          <h2>{s.title}</h2>
          <p className="cap">
            {formatDate(s.created_at)} · {s.name} · <a href={`mailto:${s.email}`}>{s.email}</a>
          </p>
          <p>
            {s.is_read ? null : <span className="pill on">New</span>} <span className="pill">{s.may_use ? "May be used" : "Ask before using"}</span>
          </p>
          <p className="story-body">{s.body}</p>
          {s.link ? (
            <p>
              Link:{" "}
              <a href={s.link} target="_blank" rel="noopener noreferrer nofollow">
                {s.link}
              </a>
            </p>
          ) : null}
          {s.files.length > 0 ? (
            <ul>
              {s.files.map((f, i) => (
                <li key={f.path}>
                  <a href={`/admin/story-file?id=${s.id}&n=${i}`}>Download {f.name}</a>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="story-acts">
            <form action={setStoryRead}>
              <input type="hidden" name="id" value={s.id} />
              <input type="hidden" name="read" value={s.is_read ? "0" : "1"} />
              <button className="adm-btn quiet sm" type="submit">
                {s.is_read ? "Mark as new" : "Mark as read"}
              </button>
            </form>
            <details className="del">
              <summary aria-label={`Delete ${s.title}`}>Delete</summary>
              <form className="del-pop" action={deleteStory}>
                <input type="hidden" name="id" value={s.id} />
                <p>Delete this story and its files? This cannot be undone.</p>
                <PendingButton formAction={deleteStory} pendingText="Deleting…" className="adm-btn danger sm">
                  Delete
                </PendingButton>
              </form>
            </details>
          </div>
        </article>
      ))}
    </>
  );
}
