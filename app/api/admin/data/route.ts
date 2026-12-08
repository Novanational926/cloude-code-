import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentUser, isAuthorizedAdmin } from "@/lib/admin-auth";

export async function GET(request: Request) {
  const user = await currentUser();
  const workspaceId = new URL(request.url).searchParams.get("workspace_id");
  if (!user || !workspaceId || !(await isAuthorizedAdmin(user.email, workspaceId))) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const db = createAdminClient();
  const [students, audits, documents] = await Promise.all([
    db.from("students").select("id,full_name,roll_number,semester,email,created_at,last_active_at").eq("workspace_id", workspaceId).order("created_at", { ascending: false }),
    db.from("audit_logs").select("id,student_id,query_text,retrieved_sources,response_text,created_at,students(full_name,roll_number,semester)").eq("workspace_id", workspaceId).order("created_at", { ascending: false }).limit(2000),
    db.from("documents").select("id,workspace_id,filename,subject,semester,exam_year,language,storage_path,chunk_count,created_at").eq("workspace_id", workspaceId).order("created_at", { ascending: false })
  ]);
  const error = students.error || audits.error || documents.error;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ students: students.data, audits: audits.data, documents: documents.data });
}
