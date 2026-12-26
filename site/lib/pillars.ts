// The six editorial pillars from the Take Command Editorial & Intellectual Framework (v1.1).
// Keys must match the check constraint on tc_posts.pillar.
export const PILLARS = [
  { key: "self-command", title: "The Art of Self-Command", short: "Self-Command" },
  { key: "history", title: "Lessons from History", short: "History" },
  { key: "human-mind", title: "Understanding the Human Mind", short: "The Human Mind" },
  { key: "philosophy", title: "The Philosophy of Living", short: "Philosophy" },
  { key: "strategy-leadership", title: "Strategy and Leadership", short: "Strategy & Leadership" },
  { key: "designing-life", title: "Designing Your Life", short: "Designing Your Life" },
] as const;

/** Articles for The Z Historian page. Not a Take Command pillar, so it stays out of the pillar menus and the podcast. */
export const TZH_CATEGORY = { key: "zambian-history", title: "Zambian History", short: "Zambian History" } as const;

export type PillarKey = (typeof PILLARS)[number]["key"];

export function pillarTitle(key: string | null | undefined): string | null {
  if (key === TZH_CATEGORY.key) return TZH_CATEGORY.title;
  return PILLARS.find((p) => p.key === key)?.title ?? null;
}

export function isPillar(key: string | null | undefined): key is PillarKey {
  return PILLARS.some((p) => p.key === key);
}

/** Anything an article can be filed under: a pillar, or Zambian History. */
export function isArticleCategory(key: string | null | undefined): key is PillarKey | typeof TZH_CATEGORY.key {
  return key === TZH_CATEGORY.key || isPillar(key);
}
