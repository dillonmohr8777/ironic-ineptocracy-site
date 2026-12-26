// A reader can ask for the file without joining the mailing list. The delivery
// process sees only approved job types. No recipient appears in a link or log.
const origin='https://ironicineptocracy.com'
const headers={'cache-control':'no-store','referrer-policy':'no-referrer','x-content-type-options':'nosniff','access-control-allow-origin':origin,'access-control-allow-headers':'Content-Type','access-control-allow-methods':'POST, OPTIONS'}
const json=(o,status=200)=>Response.json(o,{status,headers})
const random=()=>crypto.randomUUID().replaceAll('-','')
const day=86400000
function page(title,copy,action){
 return new Response('<!doctype html><html lang="en"><meta charset=utf-8><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+title+' | The Ironic Ineptocracy</title><style>body{background:#17191b;color:#fff4df;margin:15vh auto;padding:24px;max-width:580px;font:18px/1.6 system-ui}h1{font:48px/1 Georgia}button{border:none;padding:14px 24px;background:#fcba89;font:inherit;cursor:pointer}a{color:#ffb99d}</style><main><small>DILLON MOHR</small><h1>'+title+'</h1><p>'+copy+'</p>'+(action?'<form method="post"><button name="intent" value="yes">'+action+'</button></form>':'')+'<p><a href="'+origin+'/play/">Play the two worlds</a></p></main></html>',{headers:{...headers,'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'",'x-robots-tag':'noindex'}})
}
export default {async fetch(req,env){
 const u=new URL(req.url)
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
 if(u.pathname==='/health')return json({ok:true,version:1})
 if(req.method==='POST'&&(!req.headers.has('content-length')||Number(req.headers.get('content-length'))>5000))return json({accepted:false},413)
 if(u.pathname==='/request'){
  if(req.method!=='POST'||req.headers.get('origin')!==origin||!req.headers.get('content-type')?.includes('application/json'))return json({},403)
 }else if(u.pathname==='/desk'){
  if(!env.DESK_KEY||req.method!=='POST'||req.headers.get('authorization')!=='Bearer '+env.DESK_KEY)return json({},403)
 }else if(!/^\/(confirm|stop)\/[a-f0-9]{32}$/.test(u.pathname))return json({},404)
 try{return await env.DESK.get(env.DESK.idFromName('readers')).fetch(req)}catch{return json({accepted:false},503)}
}}
export class ReaderDesk{
 constructor(ctx){this.store=ctx.storage;this.sql=this.store.sql;this.run('CREATE TABLE IF NOT EXISTS inbox (id TEXT PRIMARY KEY, type TEXT, addr TEXT, body TEXT, source TEXT, state TEXT, created INTEGER, stamp INTEGER, opt TEXT UNIQUE, optout TEXT UNIQUE, UNIQUE(addr,type))');this.run('CREATE TABLE IF NOT EXISTS rate (k TEXT PRIMARY KEY,n INTEGER)')}
 run(stmt,...args){return this.sql.exec(stmt,...args).toArray()}
 async fetch(req){
 const path=new URL(req.url).pathname,now=Date.now()
 if(path==='/request'){
  let b;try{b=await req.json()}catch{return json({accepted:false},400)}
  const email=String(b?.email||'').trim().toLowerCase(),type=b?.type
  const note=String(b?.message||'').trim()
  if(!['letter','file','press','reader'].includes(type)||b.company||email.length>254||!/^[-a-z0-9.+_]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)||!['letter','file'].includes(type)&&(note.length<5||note.length>1600)||type==='letter'&&b.consent!=='letters-v1')return json({accepted:false},400)
  const key=req.headers.get('cf-connecting-ip')||'unknown'
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(Math.floor(now/day)+key)))).join('.')
  const source=/^[a-zA-Z0-9/_-]{1,96}$/.test(b.source||'')?b.source:'direct'
  const count=this.run('INSERT INTO rate VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+1 RETURNING n',hash)[0].n
  if(count>10)return json({accepted:false},429)
  // Messages may recur, a stopped reader never silently re-enters.
  // letters.py saves an inquiry's text locally before claiming it, so held and uncertain rows can make way.
  if(!['letter','file'].includes(type))this.run("DELETE FROM inbox WHERE addr=? AND type=? AND state IN ('archived','held','uncertain')",email,type)
  const added=this.run("INSERT OR IGNORE INTO inbox VALUES(?,?,?,?,?,'new',?,?,?,?) RETURNING id",random(),type,email,['letter','file'].includes(type)?'':note,source,now,now,random(),random())
  if(!(await this.store.getAlarm()))await this.store.setAlarm(now+day)
  // An inquiry that was not stored is never reported as received.
  if(!added.length&&!['letter','file'].includes(type))return json({accepted:false},409)
  return json({accepted:true},202)
 }
 if(path==='/desk'){
  const {action,id,state}=await req.json()
  if(action==='counts')return json({rows:this.run('SELECT type,state,count(*) AS n FROM inbox GROUP BY type,state')})
  if(action==='queue')return json({rows:this.run("SELECT id,type,addr,body,source,state,stamp,opt,optout FROM inbox WHERE state IN ('new','confirmed') OR (state='first' AND stamp<=?) OR (state='second' AND stamp<=?) ORDER BY created LIMIT 30",now-3*day,now-6*day)})
  if(action==='claim'&&['new','confirmed','first','second'].includes(state)){
   return json({claimed:!!this.run("UPDATE inbox SET state='sending',stamp=? WHERE id=? AND state=? RETURNING id",now,id,state)[0]})
  }
  if(action==='finish'&&['held','archived','sent','waiting','first','second','subscribed','uncertain'].includes(state)){
   return json({done:!!this.run("UPDATE inbox SET state=?,stamp=? WHERE id=? AND state='sending' RETURNING id",state,now,id)[0]})
  }
  if(action==='pending')return json({valid:!!this.run("SELECT id FROM inbox WHERE id=? AND state='sending'",id)[0]})
  if(action==='suppress')return json({stopped:!!this.run("UPDATE inbox SET state='stopped',body='',stamp=? WHERE id=? RETURNING id",now,id)[0]})
  return json({},400)
 }
 const [,operation,code]=path.split('/'),yes=operation==='confirm'
 if(req.method==='GET')return page(yes?'Confirm your place':'Leave the list',yes?'Get three notes about the book and game, then occasional news from Dillon. You can leave at any time.':'Stop future letters about The Ironic Ineptocracy.',yes?'Send me the letters':'Unsubscribe')
 if(req.method!=='POST'||(await req.formData()).get('intent')!=='yes')return json({},400)
 if(!yes){this.run("UPDATE inbox SET state='stopped',body='',stamp=? WHERE optout=?",now,code);return page('Unsubscribed','No further letters will be sent.')}
 const result=this.run("UPDATE inbox SET state='confirmed',stamp=? WHERE type='letter' AND state='waiting' AND opt=? AND created>? RETURNING id",now,code,now-7*day)
 return result.length?page('You’re on the list','The first note is about the moment two students decide to drive south.'):page('This link is no longer active','If you confirmed earlier, your choice is saved.')
 }
 async alarm(){
 this.run('DELETE FROM rate')
 this.run("DELETE FROM inbox WHERE (state IN ('archived','sent') AND stamp<?) OR (state IN ('waiting','new') AND stamp<?)",Date.now()-30*day,Date.now()-7*day)
 await this.store.setAlarm(Date.now()+day)
 }
}
