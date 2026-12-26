"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/supabase";

export async function removeFromLaunchList(form: FormData): Promise<void> {
  await requireAdmin();
  const { error } = await db().from("tc_launch_list").delete().eq("id", String(form.get("id") ?? ""));
  if (error) throw new Error(error.message);
  revalidatePath("/admin/launch");
}
