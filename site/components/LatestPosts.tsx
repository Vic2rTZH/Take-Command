/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { listLivePosts } from "@/lib/posts";
import { pillarTitle } from "@/lib/pillars";
import { formatDate } from "@/lib/format";

/** Home page strip with the newest articles. Renders nothing until the first article is live. */
export default async function LatestPosts() {
  const posts = await listLivePosts(null, 3);
  if (posts.length === 0) return null;
  return (
    <section className="latest" aria-labelledby="latest-h">
      <div className="wrap section">
        <div className="latest-head">
          <div className="stack" style={{ gap: 10 }}>
            <p className="eyebrow">From the blog</p>
            <h2 id="latest-h" className="serif">
              Latest articles
            </h2>
          </div>
          <Link className="readmore" href="/blog">
            All articles <span aria-hidden="true">→</span>
          </Link>
        </div>
        {/* One article uses the wide card; two or three sit in equal columns, so the row stays symmetrical. */}
        <div className={`latest-grid n${posts.length}`}>
          {posts.map((p) => {
            const pt = pillarTitle(p.pillar);
            return (
              <article className={`post-card${posts.length === 1 ? " lead" : ""}`} key={p.id}>
                <Link href={`/blog/${p.slug}`} className="post-cover" tabIndex={-1} aria-hidden="true">
                  {p.cover_url ? (
                    <img src={p.cover_url} alt="" loading="lazy" />
                  ) : (
                    <div className="ph">
                      <small>Take Command</small>
                      <span>{pt ?? "Blog"}</span>
                    </div>
                  )}
                </Link>
                <div className="post-body">
                  <div className="post-meta">
                    {pt ? <span>{pt}</span> : null}
                    <time dateTime={p.publish_at}>{formatDate(p.publish_at)}</time>
                  </div>
                  <h3 className="serif">
                    <Link href={`/blog/${p.slug}`}>{p.title}</Link>
                  </h3>
                  {p.excerpt ? <p>{p.excerpt}</p> : null}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
