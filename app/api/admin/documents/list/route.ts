import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentUser } from "@/lib/admin-auth";
import { getAllowedAdminEmails, normalizeEmail } from "@/lib/auth";

export async function POST(request:Request){
 const user=await currentUser();const email=normalizeEmail(user?.email||"");
 if(!user||!getAllowedAdminEmails().includes(email))return NextResponse.json({error:"Access Denied: Restricted to Authorized College Authorities Only."},{status:403});
 let body:any;try{body=await request.json()}catch{return NextResponse.json({error:"Invalid request"},{status:400})}
 const workspaceId=String(body.workspace_id||"");if(!workspaceId)return NextResponse.json({error:"Workspace required"},{status:400});
 const db=createAdminClient();const {data,error}=await db.from("documents").select("id,filename,subject,semester,exam_year,language,chunk_count,created_at").eq("workspace_id",workspaceId).order("created_at",{ascending:false});
 if(error)return NextResponse.json({error:"Unable to load documents"},{status:500});return NextResponse.json({documents:data});
}
