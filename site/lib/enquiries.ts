import "server-only";
import { db, dbConfigured } from "./supabase";

export type Enquiry = { id: string; kind: string; organisation: string; event_date: string | null; message: string; name: string; email: string; is_read: boolean; created_at: string };
export const ENQUIRY_COLUMNS = "id, kind, organisation, event_date, message, name, email, is_read, created_at";

export async function unreadEnquiryCount(): Promise<number> {
  if (!dbConfigured) return 0;
  const { count } = await db().from("tc_enquiries").select("id", { count: "exact", head: true }).eq("is_read", false);
  return count ?? 0;
}
