"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/browser";

export default function AdminLogin() {
  const supabase=createClient();
  const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [busy,setBusy]=useState(false); const [error,setError]=useState("");
  useEffect(()=>{ if(new URLSearchParams(location.search).get("denied") === "1") setError("Access Denied: Restricted to Authorized College Authorities Only."); },[]);
  async function verify() {
    setBusy(true);setError("");
    const r=await fetch("/api/admin/verify-email",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({})});
    if(r.status!==200){ await supabase.auth.signOut(); setError("Access Denied: Restricted to Authorized College Authorities Only."); }
    else location.href="/admin/dashboard";
    setBusy(false);
  }
  async function passwordLogin(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");
    const r=await supabase.auth.signInWithPassword({email,password});
    if(r.error){setError(r.error.message);setBusy(false);return;} await verify();
  }
  async function google(){ await supabase.auth.signInWithOAuth({provider:"google",options:{redirectTo:`${location.origin}/auth/callback`}}); }
  return <main className="min-h-screen grid place-items-center px-5 bg-slate-50"><form onSubmit={passwordLogin} className="w-full max-w-md rounded-2xl border bg-white p-7 shadow-sm"><h1 className="text-xl font-semibold">College Authority Login</h1>{error&&<p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}<label className="mt-5 block text-sm font-medium">Email<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2"/></label><label className="mt-4 block text-sm font-medium">Password<input required type="password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2"/></label><button disabled={busy} className="mt-5 w-full rounded-lg bg-slate-900 py-2.5 text-sm font-medium text-white">Sign in</button><button type="button" onClick={google} className="mt-3 w-full rounded-lg border py-2.5 text-sm">Continue with Google</button></form></main>;
}
