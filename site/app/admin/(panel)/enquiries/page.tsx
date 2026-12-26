import { db, dbConfigured } from "@/lib/supabase";
import { ENQUIRY_COLUMNS, type Enquiry } from "@/lib/enquiries";
import PendingButton from "@/components/admin/PendingButton";
import { formatDate } from "@/lib/format";
import { deleteEnquiry, setEnquiryRead } from "./actions";

export const metadata = { title: "Enquiries" };

export default async function EnquiriesPage() {
  const { data, error } = dbConfigured ? await db().from("tc_enquiries").select(ENQUIRY_COLUMNS).order("created_at", { ascending: false }).limit(300) : { data: [], error: { message: "The database is not connected yet." } };
  const rows = (data ?? []) as Enquiry[];
  return (
    <>
      <div className="adm-top">
        <div>
          <h1>Enquiries</h1>
          <p className="adm-sub">
            Talks, training and advisory. {rows.length} in all, {rows.filter((r) => !r.is_read).length} new.
          </p>
        </div>
      </div>
      {error ? <p className="notice err">Could not load the enquiries: {error.message}</p> : null}
      {rows.length === 0 && !error ? (
        <div className="panel">
          <p className="empty">No enquiries yet. They will appear here and in your inbox.</p>
        </div>
      ) : null}
      {rows.map((q) => (
        <article className="panel story-item" id={`q-${q.id}`} key={q.id}>
          <h2>{q.organisation}</h2>
          <p className="cap">
            {formatDate(q.created_at)} · {q.name} · <a href={`mailto:${q.email}`}>{q.email}</a>
          </p>
          <p>
            {q.is_read ? null : <span className="pill on">New</span>} <span className="pill">{q.kind}</span> {q.event_date ? <span className="pill">{q.event_date}</span> : null}
          </p>
          <p className="story-body">{q.message}</p>
          <div className="story-acts">
            <form action={setEnquiryRead}>
              <input type="hidden" name="id" value={q.id} />
              <input type="hidden" name="read" value={q.is_read ? "0" : "1"} />
              <button className="adm-btn quiet sm" type="submit">
                {q.is_read ? "Mark as new" : "Mark as read"}
              </button>
            </form>
            <details className="del">
              <summary aria-label={`Delete the enquiry from ${q.organisation}`}>Delete</summary>
              <form className="del-pop" action={deleteEnquiry}>
                <input type="hidden" name="id" value={q.id} />
                <p>Delete this enquiry? This cannot be undone.</p>
                <PendingButton formAction={deleteEnquiry} pendingText="Deleting…" className="adm-btn danger sm">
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
