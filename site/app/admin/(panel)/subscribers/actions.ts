"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { removeContact } from "@/lib/email";
import { db } from "@/lib/supabase";

/** Permanently deletes a subscriber, their workbook requests and their newsletter send records, and removes them from Resend contacts. */
export async function deleteSubscriber(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const supabase = db();
  const { data: sub } = await supabase.from("tc_subscribers").select("email").eq("id", id).maybeSingle();
  if (!sub) redirect(`/admin/subscribers?done=${encodeURIComponent("Error: Subscriber not found.")}`);
  const { error } = await supabase.from("tc_subscribers").delete().eq("id", id);
  if (error) redirect(`/admin/subscribers?done=${encodeURIComponent(`Error: ${error.message}`)}`);
  await removeContact(sub!.email);
  redirect(`/admin/subscribers?done=${encodeURIComponent(`Deleted ${sub!.email}.`)}`);
}
