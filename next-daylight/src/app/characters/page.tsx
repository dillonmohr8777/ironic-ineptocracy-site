import {Rule,Profiles} from '@/components/Publication';
import {edition} from '@/lib/publication';
import {StructuredData} from '@/components/StructuredData';
import {book,graph,breadcrumbs} from '@/lib/schema';
import {Share} from '@/components/Chrome';
export const metadata=edition('/characters/','Characters','Meet the seven characters in the public files of The Ironic Ineptocracy. Read Darnell’s file and follow the people in his orbit.');
export default function Characters(){
 return <div className="shell interior">
  <StructuredData value={graph(book,breadcrumbs('/characters/',['Characters','/characters/']))}/>
  <Rule id="01 / 07">Subject index</Rule>
  <h1>Character <em>files.</em></h1>
  <p className="intro">Start with Darnell, then follow the people in his orbit.</p>
  <Profiles/><Share/>
 </div>
}
