import type {ReactNode} from 'react';
import {portraits} from '@/lib/portraits';
import profiles from '@/lib/profiles.json';
import {essays,pathFor} from '@/lib/dispatches';
import {Icon} from './Icon';

export function Action({href,children,quiet=false}:{href:string;children:ReactNode;quiet?:boolean}){
 return <a className={quiet?'text-action':'action'} href={href}>{children}<Icon name="right" size={19}/></a>
}
export function Rule({id,children}:{id:string;children:ReactNode}){
 return <div className="rule"><span className="eyebrow">{children}</span><span className="meta">{id}</span></div>
}
export function Profiles({limit=profiles.length}:{limit?:number}){
 return <div className={'profiles '+(limit===3?'three':'')} >{profiles.slice(0,limit).map((p,i)=>
  <a className="subject" key={p.slug} href={'/characters/'+p.slug+'/'}>
   <div className="plinth"><span className="meta">Nº 0{i+1}</span><img src={portraits[i]} width="820" height="860" loading="lazy" alt=""/></div>
   <div className="row"><h3>{p.name}</h3><Icon name="up" size={17}/></div>
   <span className="meta">{p.role}</span>
  </a>)}</div>
}
export function Articles({limit=essays.length}:{limit?:number}){
 return <div className="articles">{essays.slice(0,limit).map(e=>
  <a key={e.slug} href={pathFor(e.slug)}><span className="meta">{e.folio}</span><div><h3>{e.short}</h3><p>{e.excerpt}</p></div><span className="meta">{e.minutes} min read</span><Icon name="up"/></a>)}</div>
}
