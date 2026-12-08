import { NextResponse } from "next/server";
import mammoth from "mammoth";
import pdfParse from "pdf-parse";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentUser, isAuthorizedAdmin } from "@/lib/admin-auth";
import { chunkText } from "@/lib/chunk";
import { embedText } from "@/lib/gemini";

export const runtime = "nodejs";
export const maxDuration = 300;

async function extract(file: File) {
  const bytes = Buffer.from(await file.arrayBuffer());
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".pdf")) return (await pdfParse(bytes)).text;
  if (lower.endsWith(".docx")) return (await mammoth.extractRawText({ buffer: bytes })).value;
  if (lower.endsWith(".txt")) return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  throw new Error("Only .pdf, .docx, and .txt files are supported");
}

export async function POST(request: Request) {
  const user = await currentUser();
  const form = await request.formData();
  const workspaceId = String(form.get("workspace_id") || "");
  if (!user || !workspaceId || !(await isAuthorizedAdmin(user.email, workspaceId))) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Document file is required" }, { status: 400 });
  const replaceId = String(form.get("replace_document_id") || "");
  const db = createAdminClient();
  const maxBytes = 20 * 1024 * 1024;
  if (file.size > maxBytes) return NextResponse.json({ error: "Maximum upload size is 20 MB" }, { status: 413 });
  let docId: string | null = null;
  let oldPath: string | null = null;
  if (replaceId) {
    const { data: old } = await db.from("documents").select("id,storage_path").eq("id", replaceId).eq("workspace_id", workspaceId).single();
    if (!old) return NextResponse.json({ error: "Document not found" }, { status: 404 });
    docId = old.id; oldPath = old.storage_path;
  }
  try {
    const text = await extract(file);
    const chunks = chunkText(text);
    if (!chunks.length) return NextResponse.json({ error: "No readable text found in document" }, { status: 422 });
    if (chunks.length > 1000) return NextResponse.json({ error: "Document produces too many chunks" }, { status: 413 });
    const path = `${workspaceId}/${crypto.randomUUID()}-${file.name.replace(/[^\p{L}\p{N}._-]/gu, "_")}`;
    const upload = await db.storage.from("knowledge-documents").upload(path, file, { upsert: false, contentType: file.type || "application/octet-stream" });
    if (upload.error) throw upload.error;
    const meta = { subject: String(form.get("subject") || "Uncategorized"), semester: String(form.get("semester") || ""), exam_year: String(form.get("exam_year") || "") || null, language: String(form.get("language") || "Bilingual") };
    if (docId) {
      await db.from("document_chunks").delete().eq("document_id", docId);
      const { error } = await db.from("documents").update({ filename: file.name, ...meta, storage_path: path, chunk_count: 0 }).eq("id", docId);
      if (error) throw error;
    } else {
      const { data, error } = await db.from("documents").insert({ workspace_id: workspaceId, filename: file.name, ...meta, storage_path: path, chunk_count: 0, uploaded_by: user.id }).select("id").single();
      if (error) throw error;
      docId = data.id;
    }
    const rows = [];
    for (let i = 0; i < chunks.length; i++) {
      const embedding = await embedText(chunks[i].text);
      rows.push({ workspace_id: workspaceId, document_id: docId, chunk_index: i, content: chunks[i].text, source_id: chunks[i].source_id, metadata: meta, embedding });
    }
    const { error: insertError } = await db.from("document_chunks").insert(rows);
    if (insertError) throw insertError;
    await db.from("documents").update({ chunk_count: rows.length }).eq("id", docId);
    if (oldPath && oldPath !== path) await db.storage.from("knowledge-documents").remove([oldPath]);
    return NextResponse.json({ success: true, document_id: docId, chunk_count: rows.length });
  } catch (error) {
    if (docId) {
      await db.from("document_chunks").delete().eq("document_id", docId);
      if (!replaceId) await db.from("documents").delete().eq("id", docId);
    }
    return NextResponse.json({ error: error instanceof Error ? error.message : "Ingestion failed" }, { status: 500 });
  }
}
