import { createAdminClient } from "@/lib/supabase/admin";

export async function isPublishedWorkspace(id: string) {
  const db = createAdminClient();
  const { data, error } = await db.from("workspaces").select("id,is_published").eq("id", id).maybeSingle();
  return !error && Boolean(data?.is_published);
}
