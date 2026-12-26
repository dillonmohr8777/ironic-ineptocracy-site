'use client';
import {useId,useState,useRef,useEffect,type FormEvent} from 'react';
const kinds={
 file:['Keep a copy','Read all seven pages here, or request a link by email. This is a one-time request.','Email me the dossier','Request saved. You can also read it on this page.'],
 letter:['Letters from Dillon','Three short letters about the novel and the game, then occasional updates. Confirm by email. Unsubscribe in any letter.','Send the confirmation','Request saved. Confirm from your inbox to join.'],
 press:['Get in touch','For interviews, coverage and review questions. Include your outlet and the best way to reach you.','Send my inquiry','Your inquiry is in the press inbox.'],
 reader:['Write to Dillon','What stayed with you? Send a note about the book or tell me where you got stuck in the game.','Send my note','Your note is in the reader inbox.']
} as const;
export function ReaderForm({type='letter'}:{type?:keyof typeof kinds}){
 const [title,body,label,received]=kinds[type],id=useId(),busy=useRef(false);
 const [state,update]=useState('pending');useEffect(()=>update('idle'),[]);
 const message=type==='press'||type==='reader';
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(busy.current)return;
  const form=event.currentTarget,f=new FormData(form);
  busy.current=true;update('saving');
  try{
   const source=new URL(location.href).searchParams.get('utm_source')||location.pathname;
   const payload={type,email:String(f.get('email')).trim(),message:f.get('message'),company:f.get('company'),consent:f.get('consent'),source:/^[a-z0-9_/-]{1,96}$/i.test(source)?source:'direct'};
   const res=await fetch('https://ironic-reader-desk.dillonmohr8777.workers.dev/request',{method:'POST',body:JSON.stringify(payload),headers:{'Content-Type':'application/json'},referrerPolicy:'no-referrer',credentials:'omit',signal:AbortSignal.timeout(12000)});
   if(res.status!==202||(await res.json()).accepted!==true)throw Error();
   form.reset();update('saved');
   try{window.gtag?.('event','reader_request',{request_type:type})}catch{}
  }catch{update('failed')}finally{busy.current=false}
 }
 return <section id={type==='file'?'request':type==='letter'?'letters':'contact'} className="letter">
  <div><h2>{title}</h2><p>{body}</p>{type==='letter'&&<a href="/feed.xml">Read by RSS</a>}{type==='file'&&<a href="#dossier-reader">Read without email</a>}</div>
  <form method="post" onSubmit={submit}>
   <label htmlFor={id}>Your email</label>
   <input id={id} type="email" name="email" autoComplete="email" required maxLength={254} disabled={state==='pending'}/>
   <input type="text" autoComplete="off" hidden name="company" tabIndex={-1} aria-hidden/>
   {message&&<label>Message<textarea required name="message" minLength={5} maxLength={1600} rows={4}/></label>}
   {type==='letter'&&<label className="agree"><input type="checkbox" name="consent" required value="letters-v1"/>Yes, send me letters about the book and game.</label>}
   <button className="action" disabled={state==='pending'||state==='saving'||state==='saved'}>{state==='saving'?'Saving…':state==='saved'?'Received':label}</button>
   <div role="status">{state==='failed'?'Couldn’t confirm receipt. Your entry is still here. Please retry.':state==='saved'?received:''}</div>
   <noscript>Enable JavaScript to use this form.</noscript>
  </form>
 </section>
}
