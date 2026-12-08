import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentUser, isAuthorizedAdmin } from "@/lib/admin-auth";
import { normalizeEmail } from "@/lib/auth";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user || !(await isAuthorizedAdmin(user.email, id))) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const body = await request.json();
  const allowed: Record<string, unknown> = {};
  for (const key of ["college_name", "department", "logo_url", "bot_name", "welcome_message", "response_mode", "is_published"]) {
    if (key in body) allowed[key] = body[key];
  }
  if ("response_mode" in allowed && !["text", "pdf", "both"].includes(String(allowed.response_mode))) return NextResponse.json({ error: "Invalid response mode" }, { status: 400 });
  if ("authorized_emails" in body) {
    if (!Array.isArray(body.authorized_emails)) return NextResponse.json({ error: "authorized_emails must be an array" }, { status: 400 });
    allowed.authorized_emails = [...new Set([user.email, ...body.authorized_emails].filter(Boolean).map((e: string) => normalizeEmail(e)))];
  }
  const db = createAdminClient();
  const { data, error } = await db.from("workspaces").update(allowed).eq("id", id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ workspace: data });
}
