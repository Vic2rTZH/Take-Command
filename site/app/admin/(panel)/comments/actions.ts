"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/supabase";

const back = (tab: string, msg: string) => redirect(`/admin/comments?tab=${tab}&done=${encodeURIComponent(msg)}`);

async function setStatus(formData: FormData, status: "approved" | "rejected", msg: string) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const tab = String(formData.get("tab") || "pending");
  const { error } = await db().from("tc_comments").update({ status }).eq("id", id).eq("is_author", false);
  if (error) back(tab, `Error: ${error.message}`);
  back(tab, msg);
}

export async function approveComment(formData: FormData) {
  await setStatus(formData, "approved", "Approved. It is now on the article.");
}

export async function hideComment(formData: FormData) {
  await setStatus(formData, "rejected", "Hidden. It is not shown on the site.");
}

export async function deleteComment(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const tab = String(formData.get("tab") || "pending");
  const { error } = await db().from("tc_comments").delete().eq("id", id);
  if (error) back(tab, `Error: ${error.message}`);
  back(tab, "Deleted.");
}

/** Replies as the author. Approves the reader's comment too, since a reply only shows under an approved comment. */
export async function replyToComment(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const tab = String(formData.get("tab") || "pending");
  const body = String(formData.get("reply") || "").replace(/\r\n/g, "\n").trim().slice(0, 4000);
  if (!body) back(tab, "Error: Write a reply first.");
  const supabase = db();
  const { data: parent } = await supabase.from("tc_comments").select("id, post_id").eq("id", id).maybeSingle();
  if (!parent) back(tab, "Error: Comment not found.");
  const { error } = await supabase.from("tc_comments").insert({ post_id: parent!.post_id, parent_id: id, name: "Victor Simz", body, status: "approved", is_author: true });
  if (error) back(tab, `Error: ${error.message}`);
  await supabase.from("tc_comments").update({ status: "approved" }).eq("id", id);
  back(tab === "pending" ? "approved" : tab, "Reply posted. The comment and your reply are now on the article.");
}

export async function deleteReply(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const tab = String(formData.get("tab") || "approved");
  const { error } = await db().from("tc_comments").delete().eq("id", id).eq("is_author", true);
  if (error) back(tab, `Error: ${error.message}`);
  back(tab, "Reply deleted.");
}
