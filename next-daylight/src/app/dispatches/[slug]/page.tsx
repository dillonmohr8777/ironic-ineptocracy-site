import {notFound} from 'next/navigation';
import {Rule,Action} from '@/components/Publication';
import {StructuredData} from '@/components/StructuredData';
import {ReaderForm} from '@/components/ReaderForm';
import {art,figureSlots,other,stills} from '@/lib/editorial';
import {origin} from '@/lib/publication';
import {Share} from '@/components/Chrome';
import {essays,pathFor,type Block} from '@/lib/dispatches';
import {graph,article,breadcrumbs,faqPage} from '@/lib/schema';
import {Plate,Questions} from '@/components/Long';
import {EssayFigure} from '@/components/EssayFigure';
import {edition,modified} from '@/lib/publication';
export const dynamicParams=false;
export const generateStaticParams=()=>essays.map(({slug})=>({slug}));
type P={params:Promise<{slug:string}>};
async function find({params}:P){
 const {slug}=await params;const i=essays.findIndex(e=>e.slug===slug);if(i<0)notFound();
 return {e:essays[i],path:pathFor(slug),next:essays[(i+1)%essays.length]}
}
export async function generateMetadata(params:P){
 const {e,path}=await find(params);return edition(path,e.seoTitle||e.title,e.description,true,e.keywords,{url:origin+'/scenes/'+art[e.slug]+'.webp',width:1536,height:960,alt:e.short})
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
 const figureIndex=figureSlots[e.slug]??-1;
 return <div className="shell interior">
  <StructuredData value={graph(article(e,modified),breadcrumbs(path,['Dispatches','/dispatches/'],[e.short,path]),...(e.faqs.length?[faqPage(path,e.faqs)]:[]))}/>
  <Rule id={'Dispatch '+e.folio}><a href="/dispatches/">All dispatches</a></Rule>
  <div className="essay">
   <article className="prose">
    <h1>{e.title}</h1><p className="meta">Dillon Mohr &nbsp; / &nbsp; {e.minutes} min read{e.published?' \u00a0 / \u00a0 '+new Date(e.published).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'}):''}</p>
    {e.answer&&<div className="short"><h2>The short answer</h2><p className="answer">{e.answer}</p>{e.takeaways.length>0&&<ul>{e.takeaways.map(t=><li key={t}>{t}</li>)}</ul>}</div>}
    <Plate id={art[e.slug]??''} priority/>
    {e.blocks.map((b,i)=><div className="passage" key={i}>{i===Math.floor(e.blocks.length*.51)&&(stills[e.slug]?<figure className="screenstill"><a href="/play/"><img width={1440} height={810} loading="lazy" alt={'A scene from '+e.short} src={'/playable/'+stills[e.slug]+'.jpg'}/></a><figcaption>From the game. <a href="/play/">Play the scene.</a></figcaption></figure>:<Plate id={other[art[e.slug]]}/>) }<Paragraph block={b} index={i}/>{i===figureIndex&&<EssayFigure slug={e.slug}/>}</div>)}
    {e.sources.length>0&&<section className="sources"><h2>Sources</h2><ol>{e.sources.map(x=><li key={x.url}><a href={x.url}>{x.title}</a>, {x.publisher}</li>)}</ol></section>}
    {e.faqs.length>0&&<Questions items={e.faqs.map(f=>[f.q,f.a])}/>}
    <Action quiet href={pathFor(next.slug)}>Next, {next.short}</Action><Share/>
   </article>
   <aside className="marginalia"><span className="eyebrow">In this essay</span>{e.blocks.map((b,i)=>b.type==='h2'?<a key={i} href={'#entry-'+i}>{b.text}</a>:null)}<a href="/correction/">Today’s Correction</a><a href="/play/">Play the game</a><a href="/newsletter/">Letters from Dillon</a></aside>
  </div><ReaderForm/>
 </div>
}
