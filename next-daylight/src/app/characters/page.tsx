import {Rule,Profiles} from '@/components/Publication';
import {edition} from '@/lib/publication';
import {StructuredData} from '@/components/StructuredData';
import {book,graph,breadcrumbs} from '@/lib/schema';
import {Share} from '@/components/Chrome';
export const metadata=edition('/characters/','Characters','Meet the seven characters in the public files of The Ironic Ineptocracy. Turn each sculpt and read the character’s record.');
export default function Characters(){
 return <div className="shell interior">
  <StructuredData value={graph(book,breadcrumbs('/characters/',['Characters','/characters/']))}/>
  <Rule id="01 / 07">Subject index</Rule>
  <h1>Character <em>files.</em></h1>
  <p className="intro">Choose a portrait to turn the sculpture and read the file.</p>
  <Profiles/><Share/>
 </div>
}
