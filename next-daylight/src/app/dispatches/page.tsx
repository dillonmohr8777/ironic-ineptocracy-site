import {Rule,Articles,Action} from '@/components/Publication';
import {Scene} from '@/components/Scene';
import {Share} from '@/components/Chrome';
import {edition} from '@/lib/publication';
import {StructuredData} from '@/components/StructuredData';
import {graph,book,breadcrumbs} from '@/lib/schema';
export const metadata=edition('/dispatches/','Dispatches','Read Dillon Mohr’s essays on satire, power and memory, with a guide for book clubs.');
export default function Dispatches(){
 return <div className="shell interior">
  <StructuredData value={graph(book,breadcrumbs('/dispatches/',['Dispatches','/dispatches/']))}/>
  <Rule id="Nine essays">Field notes</Rule>
  <div className="split reverse">
   <div><h1>Dispatches<span>.</span></h1><p>Who gets left out of the record? Who gets to edit it? Nine short reads from Dillon Mohr on the politics of a good story.</p>
   <Action href="/dispatches/the-file-opens/">Start with The File Opens</Action></div>
   <Scene kind="memo" priority headline="Dispatches" label="A stack of typed dispatches"/>
  </div><Articles/><Share/>
 </div>
}
