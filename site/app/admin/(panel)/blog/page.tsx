import Link from "next/link";
import { dbConfigured } from "@/lib/supabase";
import { listAllPosts, postState } from "@/lib/posts";
import { pillarTitle } from "@/lib/pillars";
import { formatDateTime } from "@/lib/format";

export const metadata = { title: "Blog" };

const STATE = { draft: "Draft", scheduled: "Scheduled", live: "Live" } as const;

export default async function BlogAdmin({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const sp = await searchParams;
  if (!dbConfigured) {
    return (
      <>
        <h1>Blog</h1>
        <p className="notice" style={{ marginTop: 18 }}>
          The database is not connected yet.
        </p>
      </>
    );
  }
  const posts = await listAllPosts();
  return (
    <>
      <div className="adm-top">
        <div>
          <h1>Blog</h1>
          <p className="adm-sub">Live articles appear on /blog, newest first. Scheduled ones go live on their date by themselves.</p>
        </div>
        <Link className="adm-btn" href="/admin/blog/new">
          Write an article
        </Link>
      </div>
      {sp.deleted ? <p className="notice">Article deleted.</p> : null}
      <div className="panel tbl-wrap">
        {posts.length === 0 ? (
          <p className="empty">No articles yet. Write your first one.</p>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Title</th>
                <th>Pillar</th>
                <th>Status</th>
                <th>Publish date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {posts.map((p) => {
                const state = postState(p);
                return (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.title}</strong>
                      <br />
                      <span style={{ color: "#b4bdca", fontSize: 13 }}>/blog/{p.slug}</span>
                    </td>
                    <td>{pillarTitle(p.pillar) ?? "—"}</td>
                    <td>
                      <span className={`pill${state === "live" ? " on" : ""}`}>{STATE[state]}</span>
                    </td>
                    <td>{state === "draft" ? "—" : formatDateTime(p.publish_at)}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <Link href={`/admin/blog/${p.id}`}>Edit</Link>
                      {state === "live" ? (
                        <>
                          {" · "}
                          <Link href={`/blog/${p.slug}`} target="_blank">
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
    </>
  );
}
