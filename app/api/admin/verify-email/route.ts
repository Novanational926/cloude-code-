import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentUser, isAuthorizedAdmin } from "@/lib/admin-auth";
import { normalizeEmail } from "@/lib/auth";

export async function POST(request: Request) {
  const user = await currentUser();
  const email = normalizeEmail(user?.email || "");
  if (!user || !email || !(await isAuthorizedAdmin(email))) {
    return NextResponse.json({ authorized: false, message: "Access Denied: Restricted to Authorized College Authorities Only." }, { status: 403 });
  }
  const body = await request.json().catch(() => ({}));
  const workspaceId = typeof body.workspace_id === "string" ? body.workspace_id : null;
  const db = createAdminClient();
  if (workspaceId && !(await isAuthorizedAdmin(email, workspaceId))) {
    return NextResponse.json({ authorized: false, message: "Access Denied: Restricted to Authorized College Authorities Only." }, { status: 403 });
  }
  return NextResponse.json({ authorized: true, email });
}
