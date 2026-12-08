import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentUser } from "@/lib/admin-auth";
import { isPublishedWorkspace } from "@/lib/workspace";

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const body = await request.json();
  const workspaceId = String(body.workspace_id || "");
  const full_name = String(body.full_name || "").trim();
  const roll_number = String(body.roll_number || "").trim();
  const semester = String(body.semester || "").trim();
  if (!workspaceId || !full_name || !roll_number || !semester || !user.email) return NextResponse.json({ error: "All student profile fields are required" }, { status: 400 });
  if (!(await isPublishedWorkspace(workspaceId))) return NextResponse.json({ error: "This college chatbot is currently offline. Please contact your college administration." }, { status: 404 });
  const db = createAdminClient();
  const { data: existing } = await db.from("students").select("id,workspace_id,email").eq("auth_user_id", user.id).maybeSingle();
  if (existing && existing.workspace_id !== workspaceId) return NextResponse.json({ error: "This account is already bound to another college workspace" }, { status: 409 });
  const { data, error } = await db.from("students").upsert({ auth_user_id: user.id, workspace_id: workspaceId, full_name, roll_number, semester, email: user.email }, { onConflict: "workspace_id,auth_user_id" }).select("id,workspace_id,full_name,roll_number,semester,email").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ student: data });
}
