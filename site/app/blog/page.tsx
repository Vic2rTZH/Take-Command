/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import TrackView from "@/components/TrackView";
import { listLivePosts } from "@/lib/posts";
import { PILLARS, isArticleCategory, pillarTitle } from "@/lib/pillars";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ pillar?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { pillar } = await searchParams;
  const t = isArticleCategory(pillar) ? pillarTitle(pillar) : null;
  return {
    title: t ? `${t} · Blog` : "Blog",
    description: "Articles from Take Command on self-command, history, the human mind, philosophy, strategy and leadership, and designing your life.",
    alternates: { canonical: t ? `/blog?pillar=${pillar}` : "/blog" },
  };
}

export default async function BlogPage({ searchParams }: Props) {
  const { pillar: raw } = await searchParams;
  const pillar = isArticleCategory(raw) ? raw : null;
  const posts = await listLivePosts(pillar);
  const [lead, ...rest] = posts;

  return (
    <div className="page">
      <TrackView />
      <SiteHeader current="blog" />
      <main>
        <section className="wrap hub-head stack">
          <p className="eyebrow">The Take Command blog</p>
          <h1 className="serif">
            Ideas worth thinking about. <i>Actions worth taking.</i>
          </h1>
        </section>

        <nav className="wrap pillars" aria-label="Filter by pillar">
          <Link href="/blog" aria-current={!pillar ? "page" : undefined}>
            All
          </Link>
          {PILLARS.map((p) => (
            <Link key={p.key} href={`/blog?pillar=${p.key}`} aria-current={pillar === p.key ? "page" : undefined}>
              {p.short}
            </Link>
          ))}
        </nav>

        <section className="wrap blog-list">
          {posts.length === 0 ? (
            <p className="blog-empty">{pillar ? "No articles in this pillar yet." : "The first articles are on their way."}</p>
          ) : (
            <>
              <PostCard post={lead} lead />
              {/* Keep rows symmetrical: one older article uses the wide card; 2 or 4 sit in two columns; otherwise three. */}
              {rest.length === 1 ? (
                <PostCard post={rest[0]} lead />
              ) : rest.length > 1 ? (
                <div className={`post-grid ${rest.length === 2 || rest.length === 4 ? "c2" : "c3"}`}>
                  {rest.map((p) => (
                    <PostCard key={p.id} post={p} />
                  ))}
                </div>
              ) : null}
            </>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function PostCard({ post, lead = false }: { post: Awaited<ReturnType<typeof listLivePosts>>[number]; lead?: boolean }) {
  const pt = pillarTitle(post.pillar);
  return (
    <article className={`post-card${lead ? " lead" : ""}`}>
      <Link href={`/blog/${post.slug}`} className="post-cover" tabIndex={-1} aria-hidden="true">
        {post.cover_url ? (
          <img src={post.cover_url} alt="" loading={lead ? "eager" : "lazy"} />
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
          <time dateTime={post.publish_at}>{formatDate(post.publish_at)}</time>
        </div>
        <h2 className="serif">
          <Link href={`/blog/${post.slug}`}>{post.title}</Link>
        </h2>
        {post.excerpt ? <p>{post.excerpt}</p> : null}
        <Link className="readmore" href={`/blog/${post.slug}`} aria-label={`Read: ${post.title}`}>
          Read the article <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}
