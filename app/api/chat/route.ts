import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentUser } from "@/lib/admin-auth";
import { getGemini, embedText } from "@/lib/gemini";

export const maxDuration = 60;
const SYSTEM = `You are the official Academic & PYQ Assistant for this college. Answer ONLY using the retrieved Knowledge Base chunks provided in the context. Never use outside knowledge, never guess missing years, and never invent questions or formulas. If the requested subject, chapter, year, or topic is not in the Knowledge Base, reply politely that it is not yet uploaded in the college database. When retrieving Assamese content for an English query, present the Original Assamese text verbatim first, followed immediately by an accurate English translation, citing the Subject, Unit/Year, and Page number. If the student asks in Assamese, reply purely in Assamese. Cite only source details included in context.`;

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Please sign in to continue" }, { status: 401 });
  const { workspace_id, query_text } = await request.json();
  const query = typeof query_text === "string" ? query_text.trim() : "";
  if (!query || query.length > 4000 || typeof workspace_id !== "string") return NextResponse.json({ error: "A valid question is required" }, { status: 400 });
  const db = createAdminClient();
  const [{ data: student }, { data: workspace }] = await Promise.all([
    db.from("students").select("id,workspace_id,full_name,semester").eq("auth_user_id", user.id).eq("workspace_id", workspace_id).maybeSingle(),
    db.from("workspaces").select("id,is_published,response_mode").eq("id", workspace_id).maybeSingle()
  ]);
  if (!student || !workspace?.is_published) return NextResponse.json({ error: "Student profile or published workspace not found" }, { status: 403 });
  try {
    const gemini = getGemini();
    const expansionModel = gemini.getGenerativeModel({ model: "gemini-2.5-flash", generationConfig: { temperature: 0 } });
    const expansionResult = await expansionModel.generateContent(`Extract academic search keywords and short phrase equivalents in BOTH English and Assamese from the student question. Return only one combined search string, no explanation. Preserve named subjects, topics, years, formulas, and chapter terms.\nQuestion: ${query}`);
    const expandedQuery = expansionResult.response.text().trim().slice(0, 2000) || query;
    const embedding = await embedText(expandedQuery);
    const { data: matches, error: matchError } = await db.rpc("match_college_chunks", { query_embedding: embedding, match_workspace_id: workspace_id, match_threshold: 0.45, match_count: 6 });
    if (matchError) throw matchError;
    const context = (matches || []).map((r: any, i: number) => `[${i + 1}] Subject: ${r.subject || "Unknown"}; Semester: ${r.semester || "Unknown"}; Unit/Year: ${r.exam_year || "Not specified"}; Page: ${r.page_number || "Not specified"}; Source: ${r.filename || "Unknown document"}; Chunk ID: ${r.source_id || r.chunk_index}\n${r.content}`).join("\n\n---\n\n");
    const sources = (matches || []).map((r: any) => ({ document: r.filename, subject: r.subject, semester: r.semester, exam_year: r.exam_year, page_number: r.page_number, chunk_index: r.chunk_index, source_id: r.source_id, similarity: r.similarity }));
    const answerModel = gemini.getGenerativeModel({ model: "gemini-2.5-flash", systemInstruction: SYSTEM, generationConfig: { temperature: 0 } });
    const response = await answerModel.generateContent(`Student question: ${query}\n\nRetrieved Knowledge Base context:\n${context || "No relevant chunks were retrieved."}`);
    const answer = response.response.text();
    const { error: auditError } = await db.from("audit_logs").insert({ workspace_id, student_id: student.id, query_text: query, retrieved_sources: sources, response_text: answer });
    if (auditError) throw new Error(`Audit logging failed: ${auditError.message}`);
    const { error: activityError } = await db.from("students").update({ last_active_at: new Date().toISOString() }).eq("id", student.id);
    if (activityError) throw new Error(`Student activity update failed: ${activityError.message}`);
    return NextResponse.json({ answer, sources, response_mode: workspace.response_mode });
  } catch (error) {
    console.error("RAG request failed", error);
    return NextResponse.json({ error: "We couldn't process this question right now. Please try again." }, { status: 500 });
  }
}
