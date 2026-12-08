import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentUser } from "@/lib/admin-auth";
import { isPublishedWorkspace } from "@/lib/workspace";

export async function GET(request: Request) {
  const user=await currentUser();if(!user)return NextResponse.json({error:"Sign in required"},{status:401});
  const workspaceId=new URL(request.url).searchParams.get("workspace_id");if(!workspaceId||!(await isPublishedWorkspace(workspaceId)))return NextResponse.json({error:"Workspace unavailable"},{status:404});
  const db=createAdminClient();const {data,error}=await db.from("students").select("id,workspace_id,full_name,roll_number,semester,email").eq("auth_user_id",user.id).eq("workspace_id",workspaceId).maybeSingle();
  if(error)return NextResponse.json({error:"Unable to load student profile"},{status:500});return NextResponse.json({student:data});
}
