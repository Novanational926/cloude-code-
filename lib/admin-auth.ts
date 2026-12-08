import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAllowedAdminEmails, normalizeEmail } from "@/lib/auth";

export async function currentUser() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  return error ? null : user;
}

export async function isAuthorizedAdmin(email: string | null | undefined, workspaceId?: string) {
  if (!email) return false;
  const normalized = normalizeEmail(email);
  if (getAllowedAdminEmails().includes(normalized)) return true;
  const db = createAdminClient();
  let query = db.from("workspaces").select("id,authorized_emails");
  if (workspaceId) query = query.eq("id", workspaceId);
  const { data, error } = await query;
  if (error) return false;
  return (data || []).some(row => (row.authorized_emails || []).map(normalizeEmail).includes(normalized));
}

export async function requireAdmin(workspaceId?: string) {
  const user = await currentUser();
  if (!user || !(await isAuthorizedAdmin(user.email, workspaceId))) return null;
  return user;
}
