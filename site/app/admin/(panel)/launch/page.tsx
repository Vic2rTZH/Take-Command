import { db, dbConfigured } from "@/lib/supabase";
import PendingButton from "@/components/admin/PendingButton";
import { INTERESTS } from "@/lib/launch";
import { formatDate } from "@/lib/format";
import { removeFromLaunchList } from "./actions";

export const metadata = { title: "Launch list" };
type Row = { id: string; email: string; name: string | null; interests: string[]; created_at: string };

export default async function LaunchListPage() {
  const { data, error } = dbConfigured ? await db().from("tc_launch_list").select("id, email, name, interests, created_at").order("created_at", { ascending: false }).limit(1000) : { data: [], error: { message: "The database is not connected yet." } };
  const rows = (data ?? []) as Row[];
  return (
    <>
      <div className="adm-top">
        <div>
          <h1>Launch list</h1>
          <p className="adm-sub">
            {rows.length} {rows.length === 1 ? "person" : "people"} · {INTERESTS.map((i) => `${i.label.replace(/^The /, "")}: ${rows.filter((r) => r.interests.includes(i.code)).length}`).join(" · ")}
          </p>
        </div>
      </div>
      {error ? <p className="notice err">Could not load the list: {error.message}</p> : null}
      <div className="panel tbl-wrap">
        {rows.length === 0 ? (
          <p className="empty">Nobody has joined yet.</p>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Joined</th>
                <th>Email</th>
                <th>Name</th>
                <th>Interested in</th>
                <th>
                  <span className="sr">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td style={{ whiteSpace: "nowrap" }}>{formatDate(r.created_at)}</td>
                  <td>{r.email}</td>
                  <td>{r.name || "–"}</td>
                  <td>{INTERESTS.filter((i) => r.interests.includes(i.code)).map((i) => i.label.replace(/^The /, "")).join(", ") || "Not chosen"}</td>
                  <td className="del-cell">
                    <details className="del">
                      <summary aria-label={`Remove ${r.email}`}>Remove</summary>
                      <form className="del-pop" action={removeFromLaunchList}>
                        <input type="hidden" name="id" value={r.id} />
                        <p>
                          Remove <strong>{r.email}</strong> from the launch list? This cannot be undone.
                        </p>
                        <PendingButton formAction={removeFromLaunchList} pendingText="Removing…" className="adm-btn danger sm">
                          Remove
                        </PendingButton>
                      </form>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
