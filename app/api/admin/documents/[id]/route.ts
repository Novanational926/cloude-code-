import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentUser, isAuthorizedAdmin } from "@/lib/admin-auth";

export async function DELETE(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;const user=await currentUser();const db=createAdminClient();const {data:doc}=await db.from("documents").select("id,workspace_id,storage_path").eq("id",id).single();
 if(!doc||!user||!(await isAuthorizedAdmin(user.email,doc.workspace_id)))return NextResponse.json({error:"Not found"},{status:404});
 const {error}=await db.from("documents").delete().eq("id",id);if(error)return NextResponse.json({error:"Unable to delete document"},{status:500});await db.storage.from("knowledge-documents").remove([doc.storage_path]);return NextResponse.json({success:true});
}
