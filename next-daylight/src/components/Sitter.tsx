'use client';
import {useState} from 'react';
import {Scene} from './Scene';
/** One sitter, up to two portraits, same 3D treatment for both. */
export function Sitter({name,ids}:{name:string;ids:string[]}){
 const [i,pick]=useState(0);
 return <div className="sitter"><Scene key={ids[i]} kind="portrait" subject={ids[i]} priority label={'Three dimensional portrait of '+name}/>
  {ids.length>1&&<div className="sittings" role="group" aria-label={'Portraits of '+name}>{ids.map((id,n)=><button type="button" key={id} aria-pressed={n===i} onClick={()=>pick(n)}><img src={'/relief/'+id+'-c.webp'} alt="" width="72" height="90" loading="lazy"/><span>{n?'Earlier portrait':'Portrait'}</span></button>)}</div>}
 </div>;
}
