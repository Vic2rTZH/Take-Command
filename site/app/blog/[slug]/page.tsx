/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { OfferSection } from "@/components/Sections";
import TrackView from "@/components/TrackView";
import { getLivePost, listLivePosts } from "@/lib/posts";
import { getFeaturedResource } from "@/lib/resources";
import { pillarTitle } from "@/lib/pillars";
import { readingMinutes, renderMarkdown } from "@/lib/markdown";
import { formatDate } from "@/lib/format";
import { SITE_NAME } from "@/lib/site";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getLivePost(slug);
  if (!post) return { title: "Article not found" };
  const images = post.cover_url ? [{ url: post.cover_url, alt: post.title }] : undefined;
  return {
    title: post.title,
    description: post.excerpt || undefined,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { type: "article", title: post.title, description: post.excerpt || undefined, url: `/blog/${post.slug}`, siteName: SITE_NAME, publishedTime: post.publish_at, images },
    twitter: { card: "summary_large_image", title: post.title, description: post.excerpt || undefined, images: post.cover_url ? [post.cover_url] : undefined },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const post = await getLivePost(slug);
  if (!post) notFound();

  const [resource, more] = await Promise.all([post.show_signup ? getFeaturedResource() : Promise.resolve(null), listLivePosts(post.pillar)]);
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
            </p>
          </header>
          {post.cover_url ? (
            <div className="wrap art-cover">
              <img src={post.cover_url} alt="" />
            </div>
          ) : null}
          <div className="wrap">
            <div className="article" dangerouslySetInnerHTML={{ __html: renderMarkdown(post.body) }} />
          </div>
        </article>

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
