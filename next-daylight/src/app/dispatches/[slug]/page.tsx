import {notFound} from 'next/navigation';
import {Rule,Action} from '@/components/Publication';
import {StructuredData} from '@/components/StructuredData';
import {Scene} from '@/components/Scene';
import {Share} from '@/components/Chrome';
import {essays,pathFor,type Block} from '@/lib/dispatches';
import {graph,author,breadcrumbs} from '@/lib/schema';
import {edition,card,origin} from '@/lib/publication';
export const dynamicParams=false;
export const generateStaticParams=()=>essays.map(({slug})=>({slug}));
type P={params:Promise<{slug:string}>};
async function find({params}:P){
 const {slug}=await params;const i=essays.findIndex(e=>e.slug===slug);if(i<0)notFound();
 return {e:essays[i],path:pathFor(slug),next:essays[(i+1)%essays.length]}
}
export async function generateMetadata(params:P){
 const {e,path}=await find(params);return edition(path,e.title,e.description,true)
}
function Paragraph({block:b, index:i}:{block:Block;index:number}) {
  switch(b.type){
    case 'h2': case 'h3': {const H=b.type;return <H id={`entry-${i}`}>{b.text}</H>}
    case 'p': return <p dangerouslySetInnerHTML={{__html:b.html}} />;
    case 'ol': case 'ul': {const L=b.type;return <L start={b.start}>{b.items.map((s,k)=><li key={k} dangerouslySetInnerHTML={{__html:s}} />)}</L>}
    case 'table': return <div className="comparison" role="region" aria-label={b.caption} tabIndex={0}><table><caption>{b.caption}</caption><thead><tr>{b.rows[0].map((cell,k)=><th key={k} scope="col" dangerouslySetInnerHTML={{__html:cell}} />)}</tr></thead><tbody>{b.rows.slice(1).map((row,j)=><tr key={j}>{row.map((cell,k)=><td key={k} dangerouslySetInnerHTML={{__html:cell}} />)}</tr>)}</tbody></table></div>;
  }
}
export default async function Dispatch(params:P){
 const {e,path,next}=await find(params);
 return <div className="shell interior">
  <StructuredData value={graph({'@type':'Article',headline:e.title,author,url:origin+path,description:e.description,image:card.url,articleSection:e.category},breadcrumbs(path,['Dispatches','/dispatches/'],[e.title,path]))}/>
  <Rule id={'Dispatch '+e.folio}><a href="/dispatches/">All dispatches</a></Rule>
  <div className="essay">
   <article className="prose">
    <h1>{e.title}</h1><p className="meta">Dillon Mohr &nbsp; / &nbsp; {e.minutes} min read</p>
    {e.blocks.map((b,i)=><Paragraph key={i} block={b} index={i}/>)}
    <Action quiet href={pathFor(next.slug)}>Next, {next.short}</Action><Share/>
   </article>
   <aside><Scene kind="memo" label="Dispatch cover sheet" headline={e.short}/><a href="/dossier/">Open the Garnier Dossier</a></aside>
  </div>
 </div>
}
