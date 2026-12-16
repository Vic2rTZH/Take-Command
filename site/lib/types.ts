export type Highlight = { title: string; text: string };

export type ResourceStatus = "draft" | "coming_soon" | "published";

export type Resource = {
  id: string;
  slug: string;
  title: string;
  kind: string;
  quote: string | null;
  description: string;
  highlights: Highlight[];
  pages: number | null;
  minutes: number | null;
  cover_url: string | null;
  file_path: string | null;
  status: ResourceStatus;
  sort: number;
};

export type Overview = {
  totals: Totals;
  previous: Totals;
  daily: ({ day: string } & Totals)[];
  by_resource: { slug: string; title: string; status: ResourceStatus; views: number; signups: number; downloads: number }[];
  referrers: { host: string; views: number }[];
  recent: { email: string; name: string | null; newsletter: boolean; resource: string; created_at: string; downloaded_at: string | null }[];
};

export type Totals = { views: number; visitors: number; signups: number; downloads: number };

export type PostStatus = "draft" | "published";

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  cover_url: string | null;
  og_image_url: string | null;
  pillar: string | null;
  status: PostStatus;
  publish_at: string;
  show_signup: boolean;
  allow_comments: boolean;
  created_at: string;
  updated_at: string;
};

export type BlogOverview = {
  counts: { live: number; scheduled: number; drafts: number; views: number };
  by_pillar: { pillar: string; live: number; recent: number; scheduled: number; drafts: number; views: number }[];
  top: { slug: string; title: string; pillar: string | null; publish_at: string; views: number }[];
};

export type Episode = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  audio_path: string;
  duration_seconds: number | null;
  pillar: string;
  status: PostStatus;
  publish_at: string;
  created_at: string;
  updated_at: string;
};

/** What the public podcast page needs; nothing internal. */
export type PublicEpisode = Pick<Episode, "slug" | "title" | "summary" | "duration_seconds" | "pillar" | "publish_at"> & { audio_url: string };

export type CommentStatus = "pending" | "approved" | "rejected";

export type Comment = {
  id: string;
  post_id: string;
  parent_id: string | null;
  name: string;
  body: string;
  status: CommentStatus;
  is_author: boolean;
  created_at: string;
};
