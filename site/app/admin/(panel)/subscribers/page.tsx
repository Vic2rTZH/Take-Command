import { db, dbConfigured } from "@/lib/supabase";
import PendingButton from "@/components/admin/PendingButton";
import { deleteSubscriber } from "./actions";

export const metadata = { title: "Subscribers" };

const PAGE = 200;

type Row = { id: string; email: string; name: string | null; newsletter: boolean; created_at: string; tc_requests: { created_at: string; downloaded_at: string | null; tc_resources: { title: string } | null }[] };

export default async function SubscribersPage({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  const { done } = await searchParams;
  if (!dbConfigured) {
    return (
      <>
        <h1>Subscribers</h1>
        <p className="notice" style={{ marginTop: 18 }}>
          The database is not connected yet.
        </p>
      </>
    );
  }
  const supabase = db();
  const [{ count: total }, { count: newsletter }, { data, error }, { data: dispatchData, count: dispatchCount }] = await Promise.all([
    supabase.from("tc_subscribers").select("id", { count: "exact", head: true }),
    supabase.from("tc_subscribers").select("id", { count: "exact", head: true }).eq("newsletter", true),
    supabase
      .from("tc_subscribers")
      .select("id, email, name, newsletter, created_at, tc_requests(created_at, downloaded_at, tc_resources(title))")
      .order("created_at", { ascending: false })
      .limit(PAGE),
    supabase.from("tc_dispatch_list").select("id, email, created_at, museum", { count: "exact" }).eq("subscribed", true).order("created_at", { ascending: false }).limit(PAGE),
  ]);
  const dispatch = dispatchData ?? [];
  const rows = (data ?? []) as unknown as Row[];

  return (
    <>
      <div className="adm-top">
        <div>
          <h1>Subscribers</h1>
          <p className="adm-sub">
            {(total ?? 0).toLocaleString("en-GB")} people, {(newsletter ?? 0).toLocaleString("en-GB")} opted in to The Take Command Brief.
          </p>
        </div>
        <a className="adm-btn quiet" href="/admin/subscribers/export">
          Download CSV
        </a>
      </div>
      {error ? <p className="notice err">Could not load subscribers: {error.message}</p> : null}
      {done ? (
        <p className={`notice${done.startsWith("Error:") ? " err" : ""}`} role={done.startsWith("Error:") ? "alert" : "status"}>
          {done.replace(/^Error:\s*/, "")}
        </p>
      ) : null}
      <div className="panel tbl-wrap">
        {rows.length === 0 ? (
          <p className="empty">No subscribers yet.</p>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Joined</th>
                <th>Email</th>
                <th>Name</th>
                <th>Resources requested</th>
                <th>Downloaded</th>
                <th>Newsletter</th>
                <th>
                  <span className="sr">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => {
                const titles = Array.from(new Set(s.tc_requests.map((q) => q.tc_resources?.title).filter(Boolean)));
                const downloaded = s.tc_requests.some((q) => q.downloaded_at);
                return (
                  <tr key={s.id}>
                    <td style={{ whiteSpace: "nowrap" }}>{new Date(s.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</td>
                    <td>{s.email}</td>
                    <td>{s.name || "–"}</td>
                    <td>{titles.join(", ") || "Newsletter only"}</td>
                    <td>{titles.length === 0 ? "–" : downloaded ? "Yes" : "Not yet"}</td>
                    <td>{s.newsletter ? "Yes" : "No"}</td>
                    <td className="del-cell">
                      <details className="del">
                        <summary aria-label={`Delete ${s.email}`}>Delete</summary>
                        <form className="del-pop" action={deleteSubscriber}>
                          <input type="hidden" name="id" value={s.id} />
                          <p>
                            Delete <strong>{s.email}</strong> permanently? Their workbook requests and newsletter history go too. This cannot be undone.
                          </p>
                          <PendingButton formAction={deleteSubscriber} pendingText="Deleting…" className="adm-btn danger sm">
                            Delete permanently
                          </PendingButton>
                        </form>
                      </details>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      {(total ?? 0) > PAGE ? <p className="adm-sub">Showing the latest {PAGE}. Download the CSV for the full list.</p> : null}
      <section className="panel tbl-wrap" style={{ marginTop: 24 }}>
        <h2>The Z Historian Dispatch</h2>
        <p className="adm-sub">{(dispatchCount ?? 0).toLocaleString("en-GB")} on this separate list. They do not receive The Take Command Brief unless they joined it too.</p>
        {dispatch.length > 0 ? (
          <table className="tbl">
            <thead>
              <tr>
                <th>Joined</th>
                <th>Email</th>
                <th>Came for the museum</th>
              </tr>
            </thead>
            <tbody>
              {dispatch.map((d) => (
                <tr key={d.id}>
                  <td style={{ whiteSpace: "nowrap" }}>{new Date(d.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</td>
                  <td>{d.email}</td>
                  <td>{d.museum ? "Yes" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </section>
    </>
  );
}
