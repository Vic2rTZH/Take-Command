import Link from "next/link";
import PendingButton from "@/components/admin/PendingButton";
import { getPodcastSignup, listAllEpisodes } from "@/lib/episodes";
import { formatDateTime, formatMinutes } from "@/lib/format";
import { pillarTitle } from "@/lib/pillars";
import { postState } from "@/lib/posts";
import { listAllResources } from "@/lib/resources";
import { dbConfigured } from "@/lib/supabase";
import { saveSignup } from "./actions";

export const metadata = { title: "TC-Podcast" };

const STATE = { draft: "Draft", scheduled: "Scheduled", live: "Live" } as const;

export default async function PodcastAdmin({ searchParams }: { searchParams: Promise<{ deleted?: string; signup?: string; error?: string }> }) {
  const sp = await searchParams;
  if (!dbConfigured) {
    return (
      <>
        <h1>TC-Podcast</h1>
        <p className="notice" style={{ marginTop: 18 }}>
          The database is not connected yet.
        </p>
      </>
    );
  }
  const [episodes, signup, resources] = await Promise.all([listAllEpisodes(), getPodcastSignup(), listAllResources()]);
  const published = resources.filter((r) => r.status === "published");
  // If the chosen resource was unpublished, the page shows no sign-up, so show that here too.
  const current = signup === "auto" || published.some((r) => r.slug === signup) ? signup : "none";

  return (
    <>
      <div className="adm-top">
        <div>
          <h1>TC-Podcast</h1>
          <p className="adm-sub">Live episodes appear on /podcast, newest first. The menu link shows once the first one is live.</p>
        </div>
        <Link className="adm-btn" href="/admin/podcast/new">
          Add an episode
        </Link>
      </div>
      {sp.error ? (
        <p className="notice err" role="alert">
          {sp.error}
        </p>
      ) : null}
      {sp.deleted ? <p className="notice">Episode deleted.</p> : null}
      {sp.signup ? <p className="notice">Sign-up choice saved.</p> : null}

      <div className="panel tbl-wrap">
        {episodes.length === 0 ? (
          <p className="empty">No episodes yet. Add your first one.</p>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Title</th>
                <th>Theme</th>
                <th>Length</th>
                <th>Status</th>
                <th className="num">Plays</th>
                <th>Publish date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {episodes.map((e) => {
                const state = postState(e);
                return (
                  <tr key={e.id}>
                    <td>
                      <strong>{e.title}</strong>
                    </td>
                    <td>{pillarTitle(e.pillar)}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{formatMinutes(e.duration_seconds) ?? "—"}</td>
                    <td>
                      <span className={`pill${state === "live" ? " on" : ""}`}>{STATE[state]}</span>
                    </td>
                    <td className="num">{e.plays}</td>
                    <td>{state === "draft" ? "—" : formatDateTime(e.publish_at)}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <Link href={`/admin/podcast/${e.id}`}>Edit</Link>
                      {state === "live" ? (
                        <>
                          {" · "}
                          <Link href={`/podcast?episode=${e.slug}`} target="_blank">
                            View
                          </Link>
                        </>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <form className="form panel" action={saveSignup} style={{ marginTop: 18 }}>
        <div>
          <label htmlFor="signup">Sign-up shown on the podcast page</label>
          <select id="signup" name="signup" defaultValue={current} key={current}>
            <option value="none">No sign-up</option>
            <option value="auto">Same as the home page</option>
            {published.map((r) => (
              <option key={r.id} value={r.slug}>
                {r.title}
              </option>
            ))}
          </select>
          <p className="hint">Any published resource can be offered here. Change it whenever you like.</p>
        </div>
        <div className="actions">
          <PendingButton formAction={saveSignup} pendingText="Saving…" className="adm-btn quiet">
            Save choice
          </PendingButton>
        </div>
      </form>
    </>
  );
}
