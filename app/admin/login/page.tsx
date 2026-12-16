"use client";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AdminLogin() {
  const [username,setUsername]=useState("");
  const [password,setPassword]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault(); setBusy(true); setMessage("");
    const supabase=createClient();
    const normalizedUsername=username.trim().toLowerCase();
    const loginEmail=normalizedUsername==="mzizi"?"mzizi@gmail.com":`${normalizedUsername}@admin.mizizi.local`;
    const {data,error}=await supabase.auth.signInWithPassword({email:loginEmail,password});
    if(error){setMessage("Those login details were not recognised.");setBusy(false);return;}
    if(data.user?.app_metadata?.role!=="admin"){
      await supabase.auth.signOut();setMessage("This account does not have store administrator access.");setBusy(false);return;
    }
    window.location.href="/admin";
  }
  return <main className="admin-login-page"><a className="admin-login-brand" href="/">MIZIZI <span>KENYA</span></a><section className="admin-login-card"><span className="shop-kicker">STORE MANAGEMENT</span><h1>Welcome back.</h1><p>Sign in to manage products, stock and customer orders.</p><form onSubmit={submit}><label>Username<input value={username} onChange={e=>setUsername(e.target.value)} autoComplete="username" required placeholder="Your admin username"/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" required placeholder="Your password"/></label>{message&&<div className="admin-error">{message}</div>}<button disabled={busy}>{busy?"Signing in…":"Sign in to dashboard ↗"}</button></form><small>Authorised Mizizi personnel only.</small></section></main>;
}
