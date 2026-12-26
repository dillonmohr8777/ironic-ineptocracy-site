import {notFound} from 'next/navigation';
import {portraits} from '@/lib/portraits';
import profiles from '@/lib/profiles.json';
import {StructuredData} from '@/components/StructuredData';
import {Scene} from '@/components/Scene';
import {Action,Rule} from '@/components/Publication';
import {Share} from '@/components/Chrome';
import {graph,breadcrumbs,characterRef,characterPath} from '@/lib/schema';
import {edition,origin} from '@/lib/publication';

type P={params:Promise<{slug:string}>};
export const dynamicParams=false;
export const generateStaticParams=()=>profiles.map(({slug})=>({slug}));
async function find({params}:P){
 const {slug}=await params;const i=profiles.findIndex(c=>c.slug===slug);
 if(i<0)notFound();
 return {p:profiles[i],i,path:characterPath(slug)}
}
export async function generateMetadata(params:P){
 const {p,path}=await find(params);return edition(path,p.name,p.role+'. '+p.lead)
}
export default async function Profile(params:P){
 const {p,path,i}=await find(params),next=profiles[(i+1)%profiles.length];
 return <div className="shell interior">
  <StructuredData value={graph({'@type':'ProfilePage',url:origin+path,mainEntity:{...characterRef(p),description:p.lead,image:origin+portraits[i]}},breadcrumbs(path,['Characters','/characters/'],[p.name,path]))}/>
  <Rule id={'Subject 0'+(i+1)+' / 07'}><a href="/characters/">Character index</a></Rule>
  <div className="split portrait">
   {i===0?<Scene kind="portrait" priority label="Darnell Covington, rain on his glasses"/>:<div className="portrait-print"><img src={portraits[i]} alt={i===4?'The Capitol':p.name} fetchPriority="high"/></div>}
   <article><span className="eyebrow">{p.role} &nbsp; / &nbsp; {p.where}</span><h1>{p.name}<span>.</span></h1>
    <p className="tag">{p.lead}</p>{p.about.map(t=><p key={t}>{t}</p>)}
    {p.line&&<blockquote>“{p.line}”</blockquote>}
    <div className="actions"><Action quiet href={characterPath(next.slug)}>Next file, {next.name}</Action><Share/></div>
   </article>
  </div>
 </div>
}
