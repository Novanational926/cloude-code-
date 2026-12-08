import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentUser, isAuthorizedAdmin } from "@/lib/admin-auth";

export async function GET(){
 const user=await currentUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 const db=createAdminClient();const {data:workspaces,error}=await db.from("workspaces").select("id,authorized_emails");
 if(error)return NextResponse.json({error:"Unable to verify authority"},{status:500});
 const workspaceIds=(workspaces||[]).filter(w=>(w.authorized_emails||[]).some((email:string)=>email.toLowerCase().trim()===(user.email||"").toLowerCase().trim())||isAuthorizedAdmin(user.email,w.id)).map(w=>w.id);
 const target=workspaceIds[0];if(!target)return NextResponse.json({students:[],audits:[],documents:[]});
 const [students,audits,documents]=await Promise.all([
  db.from("students").select("id,full_name,roll_number,semester,email,created_at,last_active_at").eq("workspace_id",target).order("created_at",{ascending:false}),
  db.from("audit_logs").select("id,student_id,query_text,retrieved_sources,response_text,created_at,students(full_name,roll_number,semester)").eq("workspace_id",target).order("created_at",{ascending:false}).limit(2000),
  db.from("documents").select("id,workspace_id,filename,subject,semester,exam_year,language,storage_path,chunk_count,created_at").eq("workspace_id",target).order("created_at",{ascending:false})
 ]);const err=students.error||audits.error||documents.error;if(err)return NextResponse.json({error:"Unable to load workspace data"},{status:500});return NextResponse.json({students:students.data,audits:audits.data,documents:documents.data});
}
