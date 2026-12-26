import {notFound} from 'next/navigation';
import {StructuredData} from '@/components/StructuredData';
import {Sitter} from '@/components/Sitter';
import {Action,Rule} from '@/components/Publication';
import {Bonds,Chapters,Facts,Questions} from '@/components/Long';
import {Share} from '@/components/Chrome';
import {graph,breadcrumbs,characterPage,characterPath,faqPage} from '@/lib/schema';
import {edition,origin} from '@/lib/publication';
import {fileFor,people,portraitsFor,portraitUrl,scenery} from '@/lib/people';

type P={params:Promise<{slug:string}>};
export const dynamicParams=false;
export const generateStaticParams=()=>people.map(({slug})=>({slug}));
async function find({params}:P){
 const {slug}=await params;const i=people.findIndex(c=>c.slug===slug);
 if(i<0)notFound();
 return {p:people[i],i,path:characterPath(slug),file:fileFor(slug)}
}
const short=(s:string)=>{if(s.length<=155)return s;const c=s.slice(0,156),stop=c.lastIndexOf('. ');return stop>70?c.slice(0,stop+1):c.slice(0,c.lastIndexOf(' '))+'.'};
export async function generateMetadata(params:P){
 const {p,path,file}=await find(params);
 return edition(path,p.name+', '+p.role,short(file.answer),false,[p.name,p.name+' character','The Ironic Ineptocracy characters'],{url:origin+portraitUrl(p.slug),width:960,height:1200,alt:'Portrait of '+p.name})
}
export default async function Profile(params:P){
 const {p,path,i,file}=await find(params),next=people[(i+1)%people.length];
 return <div className="shell interior profile">
  <StructuredData value={graph(characterPage(p,file.answer,portraitUrl(p.slug)),breadcrumbs(path,['Characters','/characters/'],[p.name,path]),faqPage(path,file.faqs.map(([q,a])=>({q,a}))))}/>
  <Rule id={'File '+(i+1)+' of '+people.length}><a href="/characters/">Character index</a></Rule>
  <div className="split portrait">
   <Sitter name={p.name} ids={portraitsFor(p.slug)}/>
   <article><span className="eyebrow">{p.role} &nbsp; / &nbsp; {p.where}</span><h1>{p.name}<span>.</span></h1>
    <p className="tag">{p.lead}</p>
    <h2 className="ask">{file.question}</h2><p className="answer">{file.answer}</p>
    {p.line&&<blockquote>“{p.line}”</blockquote>}
   </article>
  </div>
  <Facts rows={file.facts}/>
  <Chapters sections={file.sections} scenes={scenery[p.slug]}/>
  <Bonds rows={file.bonds}/>
  <Questions items={file.faqs}/>
  <div className="actions onward"><Action href={characterPath(next.slug)}>Next file, {next.name}</Action><Share/></div>
 </div>
}
