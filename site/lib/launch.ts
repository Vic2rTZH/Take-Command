/** The March 2027 digital launch. Change dates and wording here; the home band and /launch both read from this file. */
export const LAUNCH_DAY = "2027-03-20";
export const APP_NAME = "Take Command App";

export const LAUNCH_STEPS = [
  { when: "18 January", title: "Take Command in Practice", text: "The first video: how to turn a vague ambition into something you can plan for. A new one every month." },
  { when: "20 March", title: "The live masterclass", text: "Ninety minutes online. Bring one real goal and leave with an end state and a 90-day priority." },
  { when: "From 29 March", title: "The Playbook", text: "The Take Command method in short lessons. Each one ends with something you have made, not just read." },
  { when: "Later", title: `The ${APP_NAME}`, text: "One place for your goals, daily check-in and weekly review. It is being planned now, and this list will help shape it." },
] as const;

export const INTERESTS = [
  { code: "masterclass", label: "The live masterclass" },
  { code: "playbook", label: "The Playbook lessons" },
  { code: "app", label: `The ${APP_NAME}` },
] as const;
export const INTEREST_CODES: string[] = INTERESTS.map((i) => i.code);

/** Whole days until a date in Lusaka time (UTC+2 all year). Negative once it has passed. */
export const daysToLaunch = (now = new Date()) => daysUntil(LAUNCH_DAY, now);
export function daysUntil(day: string, now = new Date()): number {
  const today = new Date(now.getTime() + 2 * 3600_000).toISOString().slice(0, 10);
  return Math.round((Date.parse(day) - Date.parse(today)) / 864e5);
}
export function countdown(days: number): string {
  return days > 1 ? `${days} days to go` : days === 1 ? "Tomorrow" : "Today";
}

/** The Virtual Zambian Military Museum. While showDate is false the page says "Opening in 2027" with no date or countdown. */
export const MUSEUM = { day: "2027-06-13", dayLabel: "Defence Force Day, 13 June 2027", showDate: true };
