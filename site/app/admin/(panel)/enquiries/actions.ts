"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/supabase";

export async function setEnquiryRead(form: FormData): Promise<void> {
  await requireAdmin();
  const { error } = await db().from("tc_enquiries").update({ is_read: form.get("read") === "1" }).eq("id", String(form.get("id") ?? ""));
  if (error) throw new Error(error.message);
  revalidatePath("/admin", "layout");
}

export async function deleteEnquiry(form: FormData): Promise<void> {
  await requireAdmin();
  const { error } = await db().from("tc_enquiries").delete().eq("id", String(form.get("id") ?? ""));
  if (error) throw new Error(error.message);
  revalidatePath("/admin", "layout");
}
