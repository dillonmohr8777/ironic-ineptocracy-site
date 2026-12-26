import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import worker,{ReaderDesk} from './worker.mjs'
test('letters require explicit consent and inbox action, held messages and replays never repeat',async()=>{
 const db=new DatabaseSync(':memory:')
 const desk=new ReaderDesk({storage:{sql:{exec:(stmt,...a)=>({toArray:()=>db.prepare(stmt).all(...a)})},getAlarm:async()=>1}})
 const env={DESK_KEY:crypto.randomUUID(),DESK:{idFromName:()=>1,get:()=>desk}}
 const call=(path,body,headers={})=>worker.fetch(new Request('https://site.example'+path,{method:body?'POST':'GET',headers:{origin:'https://ironicineptocracy.com','content-length':'144','content-type':'application/json',...headers},body:body&&JSON.stringify(body)}),env)
 const admin=async(action,id,state)=>(await call('/desk',{action,id,state},{authorization:'Bearer '+env.DESK_KEY})).json()
 const join={type:'letter',email:'reader@example.invalid'}
 assert.equal((await call('/request',join)).status,400)
 join.consent='letters-v1'
 assert.equal((await call('/request',join,{origin:'https://example.invalid'})).status,403)
 assert.equal((await call('/desk',{})).status,403)
 for(let i=0;i<2;i++)assert.equal((await call('/request',join)).status,202)
 const rows=async()=>(await admin('queue')).rows
 const [r]=await rows();assert.equal((await rows()).length,1)
 assert.ok((await admin('claim',r.id,'new')).claimed)
 assert.ok(!(await admin('claim',r.id,'new')).claimed)
 await admin('finish',r.id,'waiting')
 const confirm='/confirm/'+r.opt
 await call(confirm);assert.equal((await rows()).length,0)
 const post=path=>worker.fetch(new Request('https://site.example'+path,{method:'POST',headers:{'content-length':'10'},body:new URLSearchParams({intent:'yes'})}),env)
 await post(confirm);assert.equal((await rows())[0].state,'confirmed')
 await admin('claim',r.id,'confirmed');await admin('finish',r.id,'first')
 assert.equal((await rows()).length,0)
 await post('/stop/'+r.optout);await post(confirm);await call('/request',join)
 assert.equal((await rows()).length,0)
 await call('/request',{...join,type:'file'});assert.equal((await rows())[0].type,'file')
 assert.equal((await call('/request',{...join,type:'press'})).status,400)
 assert.equal((await call('/request',{...join,type:'press',message:'Interview request'})).status,202)
 assert.equal((await rows()).length,2);assert.ok((await rows()).every(r=>r.type!=='letter'))
})
test('a follow-up inquiry is either stored or reported as not accepted',async()=>{
 const db=new DatabaseSync(':memory:')
 const desk=new ReaderDesk({storage:{sql:{exec:(stmt,...a)=>({toArray:()=>db.prepare(stmt).all(...a)})},getAlarm:async()=>1}})
 const env={DESK_KEY:crypto.randomUUID(),DESK:{idFromName:()=>1,get:()=>desk}}
 const call=(path,body,headers={})=>worker.fetch(new Request('https://site.example'+path,{method:'POST',headers:{origin:'https://ironicineptocracy.com','content-length':'144','content-type':'application/json',...headers},body:JSON.stringify(body)}),env)
 const admin=async(action,id,state)=>(await call('/desk',{action,id,state},{authorization:'Bearer '+env.DESK_KEY})).json()
 const send=message=>call('/request',{type:'press',email:'press@example.invalid',message})
 const rows=async()=>(await admin('queue')).rows
 assert.equal((await send('First message')).status,202)
 const early=await send('Second message')
 assert.equal(early.status,409);assert.equal((await early.json()).accepted,false)
 let [r]=await rows();assert.equal(r.body,'First message')
 await admin('claim',r.id,'new')
 assert.equal((await send('Second message')).status,409)
 for(const state of ['held','uncertain']){
  await admin('finish',r.id,state)
  assert.equal((await send('After '+state)).status,202)
  ;[r]=await rows();assert.equal(r.body,'After '+state)
  await admin('claim',r.id,'new')
 }
})
