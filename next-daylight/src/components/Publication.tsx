import {art} from '@/lib/editorial';
import type {ReactNode} from 'react';
import {essays,pathFor} from '@/lib/dispatches';
import {Icon} from './Icon';

export function Action({id,href,children,quiet=false}:{id?:string;href:string;children:ReactNode;quiet?:boolean}){
 return <a id={id} className={quiet?'text-action':'action'} href={href}>{children}<Icon name="right" size={19}/></a>
}
export function Rule({id,children}:{id:string;children:ReactNode}){
 return <div className="rule"><span className="eyebrow">{children}</span><span className="meta">{id}</span></div>
}
export function Articles({limit=essays.length,newest=false,category,level=3}:{limit?:number;newest?:boolean;category?:string;level?:2|3}){
 const list=category?essays.filter(e=>e.category===category):newest?[...essays].reverse():essays,Name=level===2?'h2':'h3';
 return <div className="articles">{list.slice(0,limit).map(e=>
  <a key={e.slug} href={pathFor(e.slug)}><span className="essay-thumb"><img loading="lazy" width={320} height={200} alt="" src={'/scenes/'+art[e.slug]+'.webp'}/></span><div><Name>{e.short}</Name><p>{e.excerpt}</p></div><span className="meta">{e.minutes} min read</span><Icon name="up"/></a>)}</div>
}
