import "server-only";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { currentAdmin } from "./auth";

const BOT_RE = /bot|crawl|spider|slurp|preview|monitor|headless|lighthouse|facebookexternalhit|whatsapp/i;

/** An anonymous id for this visitor today, or null if the visit should not be counted (the signed-in owner, or a bot). */
export async function countableVisitor(request: Request): Promise<string | null> {
  // Skip visits from a browser that is signed in to the admin panel, so the owner's own visits are not counted.
  const store = await cookies();
  const hasSession = store.getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));
  if (hasSession && (await currentAdmin())) return null;

  const ua = request.headers.get("user-agent") || "";
  if (!ua || BOT_RE.test(ua)) return null;

  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  const day = new Date().toISOString().slice(0, 10);
  // Salted and rotated daily: counts unique visitors per day without storing IP addresses or cookies.
  return createHash("sha256")
    .update(`${day}|${ip}|${ua}|${process.env.ANALYTICS_SALT || "take-command"}`)
    .digest("hex")
    .slice(0, 32);
}
