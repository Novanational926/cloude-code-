import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentUser, isAuthorizedAdmin } from "@/lib/admin-auth";
import { normalizeEmail } from "@/lib/auth";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user || !(await isAuthorizedAdmin(user.email, id))) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const allowed: Record<string, unknown> = {};
  for (const key of ["college_name", "department", "logo_url", "bot_name", "welcome_message", "response_mode", "is_published"]) if (key in body) allowed[key] = body[key];
  if (typeof allowed.college_name === "string" && !allowed.college_name.trim()) return NextResponse.json({ error: "College name cannot be empty" }, { status: 400 });
  if ("response_mode" in allowed && !["text", "pdf", "both"].includes(String(allowed.response_mode))) return NextResponse.json({ error: "Invalid response mode" }, { status: 400 });
  if ("is_published" in allowed && typeof allowed.is_published !== "boolean") return NextResponse.json({ error: "is_published must be boolean" }, { status: 400 });
  if ("authorized_emails" in body) {
    if (!Array.isArray(body.authorized_emails) || body.authorized_emails.some((e: unknown) => typeof e !== "string")) return NextResponse.json({ error: "authorized_emails must be an array of email addresses" }, { status: 400 });
    allowed.authorized_emails = [...new Set([user.email, ...body.authorized_emails].filter(Boolean).map((e: string) => normalizeEmail(e)))];
  }
  const db = createAdminClient();
  if (allowed.is_published === true) {
    const { count, error } = await db.from("documents").select("id", { count: "exact", head: true }).eq("workspace_id", id).gt("chunk_count", 0);
    if (error) return NextResponse.json({ error: "Unable to verify indexed knowledge" }, { status: 500 });
    if (!count) return NextResponse.json({ error: "Upload and index at least one knowledge document before publishing" }, { status: 409 });
  }
  const { data, error } = await db.from("workspaces").update(allowed).eq("id", id).select().single();
  if (error) return NextResponse.json({ error: "Unable to update workspace" }, { status: 500 });
  return NextResponse.json({ workspace: data });
}
