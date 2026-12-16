import type { Resource } from "./types";

export function resourceMeta(r: Pick<Resource, "kind" | "pages" | "minutes">): string {
  const parts = [r.kind];
  if (r.pages) parts.push(`${r.pages} ${r.pages === 1 ? "page" : "pages"}`);
  if (r.minutes) parts.push(`about ${r.minutes} minutes`);
  return parts.join(" · ");
}

const TZ = "Africa/Lusaka";

/** "6 December 2026", in Lusaka time. */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: TZ }).format(new Date(iso));
}

/** "6 Dec 2026, 08:00", in Lusaka time. */
export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(new Date(iso));
}

/** "8 min", for cards and tables. */
export function formatMinutes(seconds: number | null): string | null {
  return seconds ? `${Math.max(1, Math.round(seconds / 60))} min` : null;
}

// Lusaka is UTC+2 all year (no daylight saving), so a fixed offset is exact.
/** ISO time to the value a <input type="datetime-local"> expects, in Lusaka time. */
export function toLusakaInput(iso: string): string {
  return new Date(new Date(iso).getTime() + 2 * 3600_000).toISOString().slice(0, 16);
}

/** A datetime-local value typed in Lusaka time, to ISO. Returns null if it is not a valid time. */
export function fromLusakaInput(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const d = new Date(`${value}:00+02:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
