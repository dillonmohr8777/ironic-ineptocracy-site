import {Rule,Articles,Action} from '@/components/Publication';
import {Plate} from '@/components/Long';
import {ReaderForm} from '@/components/ReaderForm';
import {Share} from '@/components/Chrome';
import {edition} from '@/lib/publication';
import {StructuredData} from '@/components/StructuredData';
import {collection} from '@/lib/schema';
import {essays,groups,pathFor} from '@/lib/dispatches';
const about='Essays by Dillon Mohr on satire, power and the public record: Medicaid denials, brain data, Mississippi’s senators, war advertising and what ineptocracy means.';
export const metadata=edition('/dispatches/','Dispatches',about);
export default function Dispatches(){
 return <div className="shell interior">
  <StructuredData value={collection('/dispatches/','Dispatches',about,essays.map(e=>({name:e.title,path:pathFor(e.slug)})))}/>
  <Rule id={essays.length+' essays'}>Field notes</Rule>
  <div className="split reverse">
   <div><h1>Dispatches<span>.</span></h1><p>Who gets left out of the record? Who gets to edit it? Short reads from Dillon Mohr. The political ones come with their sources attached.</p>
   <div className="actions"><Action href="/dispatches/the-file-opens/">Start with The File Opens</Action><Action quiet href="/correction/">Try Today’s Correction</Action></div></div>
   <div className="still-life dispatch"><Plate id="philadelphia" priority/></div>
  </div>{groups.map(g=>essays.some(e=>e.category===g)&&<section className="chapter" key={g}><h2 className="hall">{g}</h2><Articles category={g}/></section>)}<ReaderForm/><Share/>
 </div>
}
