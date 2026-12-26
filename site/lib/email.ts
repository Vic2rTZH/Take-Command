import "server-only";
import { Resend } from "resend";
import { CONTACT_EMAIL, SITE_NAME, SITE_URL, TAGLINE } from "./site";
import type { Story } from "./stories";
import type { Enquiry } from "./enquiries";
import { emailHeader, logoAttachment } from "./logo-inline";

const apiKey = process.env.RESEND_API_KEY;
const from = process.env.EMAIL_FROM;

export const emailConfigured = Boolean(apiKey && from);

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

type Delivery = { to: string; name: string | null; title: string; kind: string; downloadUrl: string; newsletter: boolean };

export async function sendResourceEmail(d: Delivery): Promise<{ ok: boolean; error?: string }> {
  if (!apiKey || !from) return { ok: false, error: "Email is not configured" };
  const resend = new Resend(apiKey);
  const first = d.name?.trim().split(/\s+/)[0];
  const greeting = first ? `Hello ${escapeHtml(first)},` : "Hello,";
  const title = escapeHtml(d.title);
  const html = `<!doctype html><html><body style="margin:0;background:#f3f5f8;font-family:Arial,Helvetica,sans-serif;color:#0b1320">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f8;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:8px;overflow:hidden">
${emailHeader("TAKE COMMAND")}
<tr><td style="padding:28px">
<p style="margin:0 0 14px;font-size:16px;line-height:1.6">${greeting}</p>
<p style="margin:0 0 20px;font-size:16px;line-height:1.6">Here is your copy of <strong>${title}</strong>.</p>
<p style="margin:0 0 24px"><a href="${d.downloadUrl}" style="display:inline-block;background:#ea9a23;color:#0b1320;font-weight:bold;font-size:15px;text-decoration:none;padding:14px 26px;border-radius:6px">Download the ${escapeHtml(d.kind.toLowerCase())}</a></p>
<p style="margin:0 0 14px;font-size:16px;line-height:1.6">Take Command is about thinking clearly, leading well and living with intention. Print the ${escapeHtml(d.kind.toLowerCase())}, set aside quiet time and answer honestly.</p>
<p style="margin:0 0 14px;font-size:16px;line-height:1.6">If it raises a question, reply to this email. I read every reply.</p>
<p style="margin:0;font-size:16px;line-height:1.6">Victor Simz</p>
</td></tr>
<tr><td style="padding:18px 28px;border-top:1px solid #e1e5eb;font-size:12px;line-height:1.5;color:#4a5362">${escapeHtml(TAGLINE)}<br>You received this because you asked for this resource at <a href="${SITE_URL}" style="color:#4a5362">${SITE_URL.replace(/^https?:\/\//, "")}</a>.${d.newsletter ? " You also asked for The Take Command Brief; every issue has an unsubscribe link." : ""}</td></tr>
</table></td></tr></table></body></html>`;
  const text = `${first ? `Hello ${first},` : "Hello,"}\n\nHere is your copy of ${d.title}:\n${d.downloadUrl}\n\nIf it raises a question, reply to this email.\n\nVictor Simz\n${TAGLINE}`;

  const { error } = await resend.emails.send({
    from,
    to: d.to,
    subject: `Your copy of ${d.title}`,
    html,
    text,
    replyTo: process.env.EMAIL_REPLY_TO || undefined,
    attachments: [logoAttachment],
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/** Confirms a newsletter-only sign-up. */
export async function sendNewsletterWelcome(to: string): Promise<{ ok: boolean; error?: string }> {
  if (!apiKey || !from) return { ok: false, error: "Email is not configured" };
  const resend = new Resend(apiKey);
  const site = SITE_URL.replace(/^https?:\/\//, "");
  const html = `<!doctype html><html><body style="margin:0;background:#f3f5f8;font-family:Arial,Helvetica,sans-serif;color:#0b1320">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f8;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:8px;overflow:hidden">
${emailHeader("TAKE COMMAND")}
<tr><td style="padding:28px">
<p style="margin:0 0 14px;font-size:16px;line-height:1.6">Hello,</p>
<p style="margin:0 0 14px;font-size:16px;line-height:1.6">You're on the list for <strong>The Take Command Brief</strong>: one page with a few action points, once or twice a month.</p>
<p style="margin:0 0 20px;font-size:16px;line-height:1.6">While you wait for the next issue, start with the free Commander's Life Audit.</p>
<p style="margin:0 0 24px"><a href="${SITE_URL}/resources" style="display:inline-block;background:#ea9a23;color:#0b1320;font-weight:bold;font-size:15px;text-decoration:none;padding:14px 26px;border-radius:6px">See the free resources</a></p>
<p style="margin:0;font-size:16px;line-height:1.6">Victor Simz</p>
</td></tr>
<tr><td style="padding:18px 28px;border-top:1px solid #e1e5eb;font-size:12px;line-height:1.5;color:#4a5362">${escapeHtml(TAGLINE)}<br>You received this because you subscribed at <a href="${SITE_URL}" style="color:#4a5362">${site}</a>. If that wasn't you, reply to this email and you will be removed. Every issue has an unsubscribe link.</td></tr>
</table></td></tr></table></body></html>`;
  const text = `Hello,\n\nYou're on the list for The Take Command Brief: one page with a few action points, once or twice a month.\n\nWhile you wait, start with the free Commander's Life Audit: ${SITE_URL}/resources\n\nVictor Simz\n${TAGLINE}\n\nIf you did not subscribe, reply to this email and you will be removed.`;
  const { error } = await resend.emails.send({
    from,
    to,
    subject: "You're on the list for The Take Command Brief",
    html,
    text,
    replyTo: process.env.EMAIL_REPLY_TO || undefined,
    attachments: [logoAttachment],
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/** Confirms a sign-up to The Z Historian Dispatch, which is separate from The Take Command Brief. */
export async function sendDispatchWelcome(to: string, unsubToken: string, museum = false): Promise<{ ok: boolean; error?: string }> {
  if (!apiKey || !from) return { ok: false, error: "Email is not configured" };
  const page = `${SITE_URL}/thezhistorian`;
  const unsub = `${SITE_URL}/unsubscribe?list=dispatch&t=${unsubToken}`;
  const museumLine = museum ? " You will also get news of the Virtual Zambian Military Museum, and an invitation when it opens." : "";
  const html = `<!doctype html><html><body style="margin:0;background:#f3f5f8;font-family:Arial,Helvetica,sans-serif;color:#0b1320">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f8;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:8px;overflow:hidden">
${emailHeader("THE Z HISTORIAN")}
<tr><td style="padding:28px">
<p style="margin:0 0 14px;font-size:16px;line-height:1.6">Hello,</p>
<p style="margin:0 0 14px;font-size:16px;line-height:1.6">You're on the list for <strong>The Z Historian Dispatch</strong>: one story from Zambia's past, and the new documentary when it comes out.${museumLine}</p>
<p style="margin:0 0 20px;font-size:16px;line-height:1.6">While you wait for the first one, there are films to watch.</p>
<p style="margin:0 0 24px"><a href="${page}" style="display:inline-block;background:#0d2821;color:#ffffff;font-weight:bold;font-size:15px;text-decoration:none;padding:14px 26px;border-radius:6px">Watch the documentaries</a></p>
<p style="margin:0;font-size:16px;line-height:1.6">Victor Simz</p>
</td></tr>
<tr><td style="padding:18px 28px;border-top:1px solid #e1e5eb;font-size:12px;line-height:1.5;color:#4a5362">The Stories of the Past. The Question of the Future.<br>You received this because you signed up on The Z Historian page. <a href="${unsub}" style="color:#4a5362">Unsubscribe</a>.</td></tr>
</table></td></tr></table></body></html>`;
  const text = `Hello,\n\nYou're on the list for The Z Historian Dispatch: one story from Zambia's past, and the new documentary when it comes out.${museumLine}\n\nWhile you wait for the first one, there are films to watch: ${page}\n\nVictor Simz\n\nUnsubscribe: ${unsub}`;
  const { error } = await new Resend(apiKey).emails.send({
    from,
    to,
    subject: "You're on the list for The Z Historian Dispatch",
    html,
    text,
    replyTo: process.env.EMAIL_REPLY_TO || undefined,
    attachments: [logoAttachment],
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

/** Confirms a place on the launch list. */
export async function sendLaunchWelcome(to: string, name: string | null, newsletter: boolean): Promise<{ ok: boolean; error?: string }> {
  if (!apiKey || !from) return { ok: false, error: "Email is not configured" };
  const resend = new Resend(apiKey);
  const first = name?.trim().split(/\s+/)[0];
  const hello = first ? `Hello ${first},` : "Hello,";
  const site = SITE_URL.replace(/^https?:\/\//, "");
  const html = `<!doctype html><html><body style="margin:0;background:#f3f5f8;font-family:Arial,Helvetica,sans-serif;color:#0b1320">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f8;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:8px;overflow:hidden">
${emailHeader("TAKE COMMAND")}
<tr><td style="padding:28px">
<p style="margin:0 0 14px;font-size:16px;line-height:1.6">${escapeHtml(hello)}</p>
<p style="margin:0 0 14px;font-size:16px;line-height:1.6">You're on the Take Command launch list. You will hear from me before places open to everyone else.</p>
<p style="margin:0 0 20px;font-size:16px;line-height:1.6">One question while you wait: what are you trying to change this year? Reply and tell me. It will help me choose the examples.</p>
<p style="margin:0 0 24px"><a href="${SITE_URL}/resources" style="display:inline-block;background:#ea9a23;color:#0b1320;font-weight:bold;font-size:15px;text-decoration:none;padding:14px 26px;border-radius:6px">Start with the free Life Audit</a></p>
<p style="margin:0;font-size:16px;line-height:1.6">Victor Simz</p>
</td></tr>
<tr><td style="padding:18px 28px;border-top:1px solid #e1e5eb;font-size:12px;line-height:1.5;color:#4a5362">${escapeHtml(TAGLINE)}<br>You received this because you joined the launch list at <a href="${SITE_URL}/takecommand" style="color:#4a5362">${site}</a>. Reply to this email to be removed.${newsletter ? " You also asked for The Take Command Brief; every issue has an unsubscribe link." : ""}</td></tr>
</table></td></tr></table></body></html>`;
  const text = `${hello}\n\nYou're on the Take Command launch list. You will hear from me before places open to everyone else.\n\nOne question while you wait: what are you trying to change this year? Reply and tell me.\n\nStart with the free Life Audit: ${SITE_URL}/resources\n\nVictor Simz\n${TAGLINE}\n\nReply to this email to be removed.`;
  const { error } = await resend.emails.send({ from, to, subject: "You're on the Take Command launch list", html, text, replyTo: process.env.EMAIL_REPLY_TO || undefined, attachments: [logoAttachment] });
  return error ? { ok: false, error: error.message } : { ok: true };
}

/** Adds the person to Resend contacts so newsletters can be sent as Broadcasts. Failures are non-fatal. */
export async function syncContact(email: string, name: string | null, newsletter: boolean): Promise<void> {
  if (!apiKey) return;
  try {
    const resend = new Resend(apiKey);
    const [firstName, ...rest] = (name || "").trim().split(/\s+/);
    const { error } = await resend.contacts.create({
      email,
      firstName: firstName || undefined,
      lastName: rest.join(" ") || undefined,
      unsubscribed: !newsletter,
    });
    if (error) console.warn("Resend contact not created:", error.message);
  } catch (e) {
    console.warn("Resend contact sync failed", e);
  }
}

/** Removes a person from the Resend contact list (used when a subscriber is deleted in the admin panel). */
export async function removeContact(email: string): Promise<void> {
  if (!apiKey) return;
  try {
    const { error } = await new Resend(apiKey).contacts.remove({ email });
    if (error) console.warn("Resend contact not removed:", error.message);
  } catch (e) {
    console.warn("Resend contact removal failed", e);
  }
}

export { SITE_NAME };

/** Tells the site owner a new comment is waiting for approval. */
export async function sendCommentNotice(d: { to: string; postTitle: string; postUrl: string; name: string; body: string; adminUrl: string }): Promise<{ ok: boolean; error?: string }> {
  if (!apiKey || !from) return { ok: false, error: "Email is not configured" };
  const resend = new Resend(apiKey);
  const quote = escapeHtml(d.body).replace(/\n/g, "<br>");
  const html = `<!doctype html><html><body style="margin:0;background:#f3f5f8;font-family:Arial,Helvetica,sans-serif;color:#0b1320">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f8;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:8px;overflow:hidden">
${emailHeader("TAKE COMMAND")}
<tr><td style="padding:28px">
<p style="margin:0 0 14px;font-size:16px;line-height:1.6"><strong>${escapeHtml(d.name)}</strong> commented on <a href="${d.postUrl}" style="color:#a03434">${escapeHtml(d.postTitle)}</a>:</p>
<div style="margin:0 0 22px;padding:14px 16px;border-left:4px solid #ea9a23;background:#f7f8fa;font-size:15px;line-height:1.6">${quote}</div>
<p style="margin:0 0 8px;font-size:15px;line-height:1.6">It will not appear on the site until you approve it.</p>
<p style="margin:0"><a href="${d.adminUrl}" style="display:inline-block;background:#ea9a23;color:#0b1320;font-weight:bold;font-size:15px;text-decoration:none;padding:12px 22px;border-radius:6px">Review comments</a></p>
</td></tr></table></td></tr></table></body></html>`;
  const text = `${d.name} commented on "${d.postTitle}" (${d.postUrl}):\n\n${d.body}\n\nIt will not appear until you approve it: ${d.adminUrl}`;
  const { error } = await resend.emails.send({ from, to: d.to, subject: `New comment on "${d.postTitle}"`, html, text, attachments: [logoAttachment] });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/** Tells Victor a story has arrived. Replying goes straight to the person who sent it. */
export async function sendStoryNotice(s: Story): Promise<{ ok: boolean; error?: string }> {
  if (!apiKey || !from) return { ok: false, error: "Email is not configured" };
  const admin = `${SITE_URL}/admin/stories#s-${s.id}`;
  const use = s.may_use ? "Yes, they are happy for it to be used." : "Not given. Ask before using it.";
  const files = s.files.length ? `${s.files.length} attached: ${s.files.map((f) => f.name).join(", ")}` : "None";
  const row = (k: string, v: string) => `<p style="margin:0 0 8px;font-size:14px;line-height:1.5"><strong>${k}:</strong> ${escapeHtml(v)}</p>`;
  const html = `<!doctype html><html><body style="margin:0;background:#f3f5f8;font-family:Arial,Helvetica,sans-serif;color:#0b1320">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f8;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:8px;overflow:hidden">
${emailHeader("A STORY HAS ARRIVED")}
<tr><td style="padding:28px">
<p style="margin:0 0 14px;font-family:Georgia,serif;font-size:22px;font-weight:bold;line-height:1.3">${escapeHtml(s.title)}</p>
<p style="margin:0 0 20px;font-size:16px;line-height:1.6;white-space:pre-wrap">${escapeHtml(s.body)}</p>
${row("From", `${s.name}, ${s.email}`)}${s.link ? row("Link", s.link) : ""}${row("Files", files)}${row("Permission to use", use)}
<p style="margin:20px 0 0"><a href="${admin}" style="display:inline-block;background:#0d2821;color:#ffffff;font-weight:bold;font-size:15px;text-decoration:none;padding:14px 26px;border-radius:6px">Open it in your admin</a></p>
</td></tr>
<tr><td style="padding:18px 28px;border-top:1px solid #e1e5eb;font-size:12px;line-height:1.5;color:#4a5362">Reply to this email to write back to the sender. Only open links and files you were expecting or trust.</td></tr>
</table></td></tr></table></body></html>`;
  const text = `${s.title}\n\n${s.body}\n\nFrom: ${s.name}, ${s.email}\n${s.link ? `Link: ${s.link}\n` : ""}Files: ${files}\nPermission to use: ${use}\n\nOpen it: ${admin}\n\nReply to this email to write back to the sender.`;
  const { error } = await new Resend(apiKey).emails.send({
    from,
    to: CONTACT_EMAIL,
    subject: `Story: ${s.title.replace(/\s+/g, " ")}`,
    html,
    text,
    replyTo: s.email,
    attachments: [logoAttachment],
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

/** Tells Victor a speaking or training enquiry has arrived. Replying goes straight to the person who sent it. */
export async function sendEnquiryNotice(q: Enquiry): Promise<{ ok: boolean; error?: string }> {
  if (!apiKey || !from) return { ok: false, error: "Email is not configured" };
  const admin = `${SITE_URL}/admin/enquiries#q-${q.id}`;
  const facts: [string, string][] = [["From", `${q.name}, ${q.email}`], ["Organisation", q.organisation], ["Looking for", q.kind], ["When", q.event_date ?? "Not given"]];
  const html = `<!doctype html><html><body style="margin:0;background:#f3f5f8;font-family:Arial,Helvetica,sans-serif;color:#0b1320">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f8;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:8px;overflow:hidden">
${emailHeader("NEW ENQUIRY")}
<tr><td style="padding:28px">
${facts.map(([k, v]) => `<p style="margin:0 0 8px;font-size:15px;line-height:1.5"><strong>${k}:</strong> ${escapeHtml(v)}</p>`).join("")}
<p style="margin:18px 0 20px;font-size:16px;line-height:1.6;white-space:pre-wrap">${escapeHtml(q.message)}</p>
<p style="margin:0"><a href="${admin}" style="display:inline-block;background:#ea9a23;color:#0b1320;font-weight:bold;font-size:15px;text-decoration:none;padding:14px 26px;border-radius:6px">Open it in your admin</a></p>
</td></tr>
<tr><td style="padding:18px 28px;border-top:1px solid #e1e5eb;font-size:12px;line-height:1.5;color:#4a5362">Reply to this email to write back to the sender.</td></tr>
</table></td></tr></table></body></html>`;
  const text = `${facts.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${q.message}\n\nOpen it: ${admin}\n\nReply to this email to write back to the sender.`;
  const { error } = await new Resend(apiKey).emails.send({
    from,
    to: CONTACT_EMAIL,
    subject: `Enquiry: ${q.kind}, ${q.organisation}`.replace(/\s+/g, " "),
    html,
    text,
    replyTo: q.email,
    attachments: [logoAttachment],
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}
