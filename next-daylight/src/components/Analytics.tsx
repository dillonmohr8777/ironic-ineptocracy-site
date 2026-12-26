"use client";
import Script from "next/script";
import { useEffect, useState } from "react";

declare global { interface Window { gtag?: (command: string, event: string, params: Record<string,string>) => void } }
export function Analytics() {
  const [production, enable] = useState(false);
  useEffect(() => enable(["ironicineptocracy.com", "www.ironicineptocracy.com"].includes(location.hostname)), []);
  useEffect(()=>{
    if(!production)return;
    const essay=location.pathname.startsWith('/dispatches/')&&location.pathname!=='/dispatches/';
    const article=document.querySelector('main article.prose')||document.querySelector('main');
    if(!article)return;
    let seconds=0,measured=false;
    function observe(){
      if(document.visibilityState!=='visible'||measured||!document.hasFocus()||!article)return;
      seconds+=1;
      const bounds=article.getBoundingClientRect();
      if(seconds>=30&&innerHeight-bounds.top>=bounds.height*.65){
        measured=true;
        window.gtag?.('event',essay?'essay_read':'deep_read',{page_path:location.pathname})
      }
    }
    const timer=setInterval(observe,1000);
    return()=>clearInterval(timer)
  },[production]);
  // Do not record local readers or preview traffic in the book's production property.
  return production ? <><Script id="ga-init" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config','G-H06CG798DT');`}</Script><Script src="https://www.googletagmanager.com/gtag/js?id=G-H06CG798DT" strategy="afterInteractive" /></> : null;
}
