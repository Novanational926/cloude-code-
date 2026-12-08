import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentUser, isAuthorizedAdmin } from "@/lib/admin-auth";
import { normalizeEmail } from "@/lib/auth";

export async function GET() {
  const user = await currentUser();
  if (!user || !(await isAuthorizedAdmin(user.email))) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const db = createAdminClient();
  const email = normalizeEmail(user.email || "");
  const { data, error } = await db.from("workspaces").select("*").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Unable to load workspaces" }, { status: 500 });
  const env = (process.env.ALLOWED_ADMIN_EMAILS || "").split(",").map(normalizeEmail).filter(Boolean);
  return NextResponse.json({ workspaces: (data || []).filter(w => env.includes(email) || (w.authorized_emails || []).map(normalizeEmail).includes(email)) });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user || !(await isAuthorizedAdmin(user.email))) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const college_name = typeof body.college_name === "string" ? body.college_name.trim() : "";
  if (!college_name || college_name.length > 160) return NextResponse.json({ error: "A valid college name is required" }, { status: 400 });
  const emails = Array.isArray(body.authorized_emails) ? body.authorized_emails.filter((v): v is string => typeof v === "string") : [];
  const authorized_emails = [...new Set([user.email, ...emails].filter(Boolean).map(e => normalizeEmail(e!)))];
  const db = createAdminClient();
  const { data, error } = await db.from("workspaces").insert({ college_name, department: body.department || null, logo_url: body.logo_url || null, bot_name: body.bot_name || `${college_name} Assistant`, welcome_message: body.welcome_message || `Welcome to ${college_name}'s academic assistant.`, response_mode: ["text", "pdf", "both"].includes(String(body.response_mode)) ? body.response_mode : "both", authorized_emails, created_by: user.id, is_published: false }).select().single();
  if (error) return NextResponse.json({ error: "Unable to create workspace" }, { status: 500 });
  return NextResponse.json({ workspace: data }, { status: 201 });
}
