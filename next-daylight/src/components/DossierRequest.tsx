"use client";
import { useRef, useEffect, useState, type FormEvent } from "react";
import { collector } from "@/lib/contact";
import { Icon } from "./Icon";
export function DossierRequest() {
  const [status,set]=useState<"idle"|"sending"|"received"|"offline">("idle");
  const [ready,enable]=useState(false);useEffect(()=>enable(true),[]);
  const pending=useRef(false);
  const jump="#dossier-reader";
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(pending.current)return;
    pending.current=true;
    const form=e.currentTarget;
    set("sending");
    try {
      const url=new URL(location.href);
      // Keep campaign labels separate from the page URL and discard address-like values.
      function campaign(key:string) {
        const value=url.searchParams.get(key);
        return value && /^[a-z0-9][a-z0-9._ -]{0,79}$/i.test(value) ? value : null;
      }
      const payload=JSON.stringify({
        email:String(new FormData(form).get("email")).trim(),
        source:"public-archive",
        project:"The Ironic Ineptocracy",
        consent:"garnier-dossier-v1",
        pageUrl:url.origin+url.pathname,
        utmSource:campaign('utm_source'),
        utmMedium:campaign('utm_medium'),
        utmCampaign:campaign('utm_campaign'),
      });
      const response=await fetch(collector+"/api/dossier-leads",{
        method:"POST",headers:{"Content-Type":"application/json"},body:payload,
        credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(12000),
      });
      if(!response.ok||(await response.json()).accepted!==true)throw Error("Request not accepted");
      form.reset();set("received");
    } catch { set("offline"); return; }
    finally { pending.current=false; }
    try { window.gtag?.("event", "generate_lead", {event_category:"dossier",event_label:"garnier_dossier"}); }
    catch { /* Analytics does not change the receipt shown to the reader. */ }
  }
  return <section id="request">
    <h2>Keep a copy.</h2>
    <p>The file is open to everyone. Enter your email only if you want the archive to send you the dossier.</p>
    <form method="post" onSubmit={submit}>
      <label htmlFor="request-email">Email address</label>
      <div className="fields">
        <input id="request-email" name="email" type="email" autoComplete="email" maxLength={254} required disabled={!ready||status==="sending"} onChange={()=>set("idle")}/>
        <button type="submit" className="action" disabled={!ready||status==="sending"}>{status==="sending"?"Requesting…":"Email me the dossier"}<Icon name="right"/></button>
      </div>
      <div role="status">{status==="received"?"Request accepted. Check your inbox for the Garnier Dossier.":status==="offline"?"No receipt from the archive. You can read all seven pages here.":""}</div>
      <a href={jump}>Read without email</a>
      <noscript> Email requests require JavaScript.</noscript>
    </form>
  </section>
}
