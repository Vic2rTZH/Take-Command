/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { OfferSection } from "@/components/Sections";
import Avatar from "@/components/Avatar";
import CommentBox from "@/components/CommentBox";
import ShareButtons from "@/components/ShareButtons";
import TrackView from "@/components/TrackView";
import { listApprovedComments } from "@/lib/comments";
import { getLivePost, listLivePosts } from "@/lib/posts";
import { getFeaturedResource } from "@/lib/resources";
import { pillarTitle } from "@/lib/pillars";
import { readingMinutes, renderMarkdown } from "@/lib/markdown";
import { formatDate } from "@/lib/format";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getLivePost(slug);
  if (!post) return { title: "Article not found" };
  // Prefer the small 1200 x 630 share copy; WhatsApp skips large images.
  const shareUrl = post.og_image_url || post.cover_url;
  const images = post.og_image_url
    ? [{ url: post.og_image_url, width: 1200, height: 630, type: "image/jpeg", alt: post.title }]
    : post.cover_url
      ? [{ url: post.cover_url, alt: post.title }]
      : undefined;
  return {
    title: post.title,
    description: post.excerpt || undefined,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { type: "article", title: post.title, description: post.excerpt || undefined, url: `/blog/${post.slug}`, siteName: SITE_NAME, publishedTime: post.publish_at, images },
    twitter: { card: "summary_large_image", title: post.title, description: post.excerpt || undefined, images: shareUrl ? [shareUrl] : undefined },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const post = await getLivePost(slug);
  if (!post) notFound();

  const [resource, more, comments] = await Promise.all([
    post.show_signup ? getFeaturedResource() : Promise.resolve(null),
    listLivePosts(post.pillar),
    post.allow_comments ? listApprovedComments(post.id) : Promise.resolve([]),
  ]);
  const url = `${SITE_URL}/blog/${post.slug}`;
  const count = comments.reduce((n, c) => n + 1 + c.replies.length, 0);
  const related = more.filter((p) => p.id !== post.id).slice(0, 2);
  const pt = pillarTitle(post.pillar);

  return (
    <div className="page">
      <TrackView />
      <SiteHeader current="blog" />
      <main>
        <article>
          <header className="wrap art-head stack">
            <Link className="backlink" href="/blog">
              <span aria-hidden="true">←</span> All articles
            </Link>
            {pt ? (
              <Link className="eyebrow art-pillar" href={`/blog?pillar=${post.pillar}`}>
                {pt}
              </Link>
            ) : null}
            <h1 className="serif">{post.title}</h1>
            {post.excerpt ? <p className="lede">{post.excerpt}</p> : null}
            <p className="art-meta">
              Victor Simz · <time dateTime={post.publish_at}>{formatDate(post.publish_at)}</time> · {readingMinutes(post.body)} min read
              {post.allow_comments && count > 0 ? (
                <>
                  {" · "}
                  <a href="#comments">
                    {count} {count === 1 ? "comment" : "comments"}
                  </a>
                </>
              ) : null}
            </p>
          </header>
          {post.cover_url ? (
            <div className="wrap art-cover">
              <img src={post.cover_url} alt="" />
            </div>
          ) : null}
          <div className="wrap">
            <div className="article" dangerouslySetInnerHTML={{ __html: renderMarkdown(post.body) }} />
            <div className="art-end">
              <p className="art-end-k">Found this useful? Pass it on.</p>
              <ShareButtons url={url} title={post.title} />
            </div>
          </div>
        </article>

        {post.allow_comments ? (
          <section id="comments" className="wrap comments" aria-labelledby="comments-h">
            <h2 id="comments-h" className="c-title">
              {count > 0 ? `${count} ${count === 1 ? "comment" : "comments"}` : "Comments"}
            </h2>
            {comments.length > 0 ? (
              <ol className="c-list">
                {comments.map((c) => (
                  <li key={c.id} className="c-item">
                    <Avatar name={c.name} hash={c.avatar} />
                    <div className="c-bubble">
                      <div className="c-head">
                        <strong>{c.name}</strong>
                        <time dateTime={c.created_at}>{formatDate(c.created_at)}</time>
                      </div>
                      <p className="c-body">{c.body}</p>
                      {c.replies.map((r) => (
                        <div key={r.id} className="c-reply">
                          <Avatar name={r.name} src={r.is_author ? "/brand/vs-logo.png" : undefined} hash={r.is_author ? null : r.avatar} size={32} />
                          <div className="c-bubble">
                            <div className="c-head">
                              <strong>{r.name}</strong>
                              {r.is_author ? <span className="c-badge">Author</span> : null}
                              <time dateTime={r.created_at}>{formatDate(r.created_at)}</time>
                            </div>
                            <p className="c-body">{r.body}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </li>
                ))}
              </ol>
            ) : null}
            <CommentBox slug={post.slug} approvedIds={comments.map((c) => c.id)} />
          </section>
        ) : null}

        {resource ? <OfferSection resource={resource} eyebrow="Free workbook" /> : null}

        {related.length > 0 ? (
          <section className="wrap section related">
            <p className="eyebrow">{pt ? `More from ${pt}` : "Keep reading"}</p>
            <div className="post-grid">
              {related.map((r) => (
                <article className="post-card" key={r.id}>
                  <div className="post-body">
                    <div className="post-meta">
                      <time dateTime={r.publish_at}>{formatDate(r.publish_at)}</time>
                    </div>
                    <h2 className="serif">
                      <Link href={`/blog/${r.slug}`}>{r.title}</Link>
                    </h2>
                    {r.excerpt ? <p>{r.excerpt}</p> : null}
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}
