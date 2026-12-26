import {Depth} from './Depth';
import {Action} from './Publication';
import {pictures,has,type Picture} from '@/lib/pictures';
import {people,portraitsFor,type Section} from '@/lib/people';
import {characterPath} from '@/lib/schema';

const rich=(html:string)=>({dangerouslySetInnerHTML:{__html:html}});
export const Heading=({html,id}:{html:string;id?:string})=><h2 id={id} {...rich(html)}/>;
export const Paragraphs=({p}:{p:string[]})=><>{p.map(t=><p key={t} {...rich(t)}/>)}</>;
export function More({link}:{link?:string[]}){return link?<Action quiet href={link[0]}>{link[1]}</Action>:null}

/** The direct answer sits first in the reading order so a person or a machine can quote it. */
export function Brief({q,a,facts}:{q:string;a:string;facts:string[][]}){
 return <section className="brief" aria-labelledby="brief-q"><div><h2 id="brief-q">{q}</h2><p className="answer">{a}</p></div><Facts rows={facts}/></section>;
}
export function Facts({rows}:{rows:string[][]}){return <dl className="facts">{rows.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
export function Plate({id,wide=false,priority=false}:{id:string;wide?:boolean;priority?:boolean}){
 if(!has(id))return null;
 const {alt,caption}=pictures[id as Picture];
 return <figure className={'plate '+(wide?'wide':'')}><Depth id={id} alt={alt} priority={priority}/><figcaption>{caption}</figcaption></figure>;
}
export function Chapters({sections,scenes=[]}:{sections:Section[];scenes?:string[]}){
 return <div className="chapters">{sections.map((s,i)=>{const pic=scenes[i]&&has(scenes[i])?scenes[i]:null;
  return <section className={'leafed '+(pic?'pictured ':'')+(i%2?'flip':'')} key={s.h}><div><h2>{s.h}</h2><Paragraphs p={s.p}/><More link={s.link}/></div>{pic&&<Plate id={pic}/>}</section>})}</div>;
}
export function Questions({items,title='Quick answers',id='faq'}:{items:string[][];title?:string;id?:string}){
 return <section className="questions" id={id}><h2>{title}</h2><div>{items.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>;
}
export function Cast({slugs,level=3}:{slugs?:string[];level?:2|3}){
 const list=slugs?slugs.map(s=>people.find(p=>p.slug===s)!):people,Name=level===2?'h2':'h3';
 return <div className="cast">{list.map(p=><a className="member" key={p.slug} href={characterPath(p.slug)}>
  <Depth kind="portrait" id={portraitsFor(p.slug)[0]} alt={'Portrait of '+p.name+', '+p.role.toLowerCase()}/>
  <span className="tagline"><Name>{p.name}</Name><span className="meta">{p.role}</span><span className="hook">{p.lead}</span></span></a>)}</div>;
}
export function Bonds({rows}:{rows:string[][]}){
 return <section className="bonds"><h2>Connected files</h2><div className="cast small">{rows.map(([href,name,line])=>{const slug=href.split('/')[2];
  return <a className="member" key={href} href={href}><Depth kind="portrait" id={portraitsFor(slug)[0]} alt={'Portrait of '+name}/><span className="tagline"><h3>{name}</h3><span className="hook">{line}</span></span></a>})}</div></section>;
}
