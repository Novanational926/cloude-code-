import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(_request: Request, { params }: { params: Promise<{ collegeId: string }> }) {
  const { collegeId } = await params;
  const db = createAdminClient();
  const { data, error } = await db.from("workspaces").select("id,college_name,department,logo_url,bot_name,welcome_message,response_mode,is_published").eq("id", collegeId).maybeSingle();
  if (error) return NextResponse.json({ error: "Unable to load college" }, { status: 500 });
  if (!data || !data.is_published) return NextResponse.json({ offline: true }, { status: 404 });
  return NextResponse.json({ workspace: data });
}
