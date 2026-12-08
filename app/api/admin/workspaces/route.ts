import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentUser, isAuthorizedAdmin } from "@/lib/admin-auth";
import { normalizeEmail } from "@/lib/auth";

export async function GET() {
  const user = await currentUser();
  if (!user || !(await isAuthorizedAdmin(user.email))) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const db = createAdminClient();
  const { data: workspaces, error } = await db.from("workspaces").select("*").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const normalized = normalizeEmail(user.email || "");
  return NextResponse.json({ workspaces: (workspaces || []).filter(w => (w.authorized_emails || []).map(normalizeEmail).includes(normalized) || (process.env.ALLOWED_ADMIN_EMAILS || "").split(",").map(normalizeEmail).includes(normalized)) });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user || !(await isAuthorizedAdmin(user.email))) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const body = await request.json();
  const college_name = String(body.college_name || "").trim();
  if (!college_name) return NextResponse.json({ error: "College name is required" }, { status: 400 });
  const db = createAdminClient();
  const authorized_emails = [...new Set([user.email, ...(Array.isArray(body.authorized_emails) ? body.authorized_emails : [])].filter(Boolean).map(normalizeEmail))];
  const { data, error } = await db.from("workspaces").insert({
    college_name, department: body.department || null, logo_url: body.logo_url || null,
    bot_name: body.bot_name || `${college_name} Assistant`,
    welcome_message: body.welcome_message || `Welcome to ${college_name}'s academic assistant.`,
    response_mode: ["text", "pdf", "both"].includes(body.response_mode) ? body.response_mode : "both",
    authorized_emails, created_by: user.id, is_published: false
  }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ workspace: data }, { status: 201 });
}
