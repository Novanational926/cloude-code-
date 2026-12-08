import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentUser, isAuthorizedAdmin } from "@/lib/admin-auth";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  const db = createAdminClient();
  const { data: doc } = await db.from("documents").select("*").eq("id", id).single();
  if (!doc || !user || !(await isAuthorizedAdmin(user.email, doc.workspace_id))) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const { data: chunks, error } = await db.from("document_chunks").select("id,chunk_index,content,source_id,metadata").eq("document_id", id).order("chunk_index");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ document: doc, chunks });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  const db = createAdminClient();
  const { data: doc } = await db.from("documents").select("*").eq("id", id).single();
  if (!doc || !user || !(await isAuthorizedAdmin(user.email, doc.workspace_id))) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  await db.storage.from("knowledge-documents").remove([doc.storage_path]);
  const { error } = await db.from("documents").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
