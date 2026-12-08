import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { isAuthorizedAdmin } from "@/lib/admin-auth";
import Dashboard from "./dashboard-client";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !(await isAuthorizedAdmin(user.email))) redirect("/admin/login?denied=1");
  return <Dashboard />;
}
