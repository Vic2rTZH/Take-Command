import Link from "next/link";
import PendingButton from "@/components/admin/PendingButton";
import { approveComment, deleteComment, deleteReply, hideComment, replyToComment } from "./actions";
import { dbConfigured } from "@/lib/supabase";
import { listCommentsForAdmin } from "@/lib/comments";
import { formatDateTime } from "@/lib/format";
import type { CommentStatus } from "@/lib/types";

export const metadata = { title: "Comments" };

const TABS: { key: CommentStatus; label: string }[] = [
  { key: "pending", label: "Waiting" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Hidden" },
];

export default async function CommentsAdmin({ searchParams }: { searchParams: Promise<{ tab?: string; done?: string }> }) {
  const sp = await searchParams;
  const tab = (TABS.find((t) => t.key === sp.tab)?.key ?? "pending") as CommentStatus;
  if (!dbConfigured) return <h1>Comments</h1>;
  const comments = await listCommentsForAdmin(tab);
  const isErr = sp.done?.startsWith("Error:");

  return (
    <>
      <div className="adm-top">
        <div>
          <h1>Comments</h1>
          <p className="adm-sub">Readers&apos; comments appear on the article only after you approve them. Email addresses are never shown publicly.</p>
        </div>
        <nav className="seg" aria-label="Filter">
          {TABS.map((t) => (
            <Link key={t.key} href={`/admin/comments?tab=${t.key}`} aria-current={t.key === tab ? "true" : undefined}>
              {t.label}
            </Link>
          ))}
        </nav>
      </div>
      {sp.done ? (
        <p className={`notice${isErr ? " err" : ""}`} role={isErr ? "alert" : "status"}>
          {sp.done.replace(/^Error:\s*/, "")}
        </p>
      ) : null}
      {comments.length === 0 ? (
        <div className="panel">
          <p className="empty">{tab === "pending" ? "Nothing waiting. New comments will show here, and you will get an email." : "None here."}</p>
        </div>
      ) : (
        <div className="cm-list">
          {comments.map((c) => (
            <article key={c.id} className="panel cm">
              <div className="cm-head">
                <div>
                  <strong>{c.name}</strong> <span className="cm-mail">{c.email}</span>
                  <div className="cm-meta">
                    {formatDateTime(c.created_at)} · on{" "}
                    {c.post ? (
                      <Link href={`/blog/${c.post.slug}#comments`} target="_blank">
                        {c.post.title}
                      </Link>
                    ) : (
                      "a deleted article"
                    )}
                  </div>
                </div>
              </div>
              <p className="cm-body">{c.body}</p>
              {c.replies.map((r) => (
                <div key={r.id} className="cm-reply">
                  <div className="cm-meta">
                    <strong style={{ color: "#fff" }}>Your reply</strong> · {formatDateTime(r.created_at)}
                  </div>
                  <p className="cm-body">{r.body}</p>
                  <form action={deleteReply}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="tab" value={tab} />
                    <button className="adm-btn quiet sm" type="submit">
                      Delete reply
                    </button>
                  </form>
                </div>
              ))}
              <form className="cm-actions">
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="tab" value={tab} />
                {tab !== "approved" ? (
                  <PendingButton formAction={approveComment} pendingText="Approving…">
                    Approve
                  </PendingButton>
                ) : null}
                {tab !== "rejected" ? (
                  <PendingButton formAction={hideComment} pendingText="Hiding…" className="adm-btn quiet">
                    Hide
                  </PendingButton>
                ) : null}
                <PendingButton formAction={deleteComment} pendingText="Deleting…" className="adm-btn quiet">
                  Delete
                </PendingButton>
              </form>
              {tab !== "rejected" ? (
                <details className="cm-replybox">
                  <summary>Reply as Victor Simz</summary>
                  <form className="form" action={replyToComment} style={{ maxWidth: "none", marginTop: 10 }}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="tab" value={tab} />
                    <textarea name="reply" required maxLength={4000} aria-label={`Reply to ${c.name}`} />
                    <div className="actions">
                      <PendingButton formAction={replyToComment} pendingText="Posting…">
                        {tab === "pending" ? "Approve and reply" : "Post reply"}
                      </PendingButton>
                    </div>
                  </form>
                </details>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
