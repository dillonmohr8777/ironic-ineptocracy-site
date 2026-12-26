import {Rule} from '@/components/Publication';
import {Cast,Heading} from '@/components/Long';
import {edition} from '@/lib/publication';
import {StructuredData} from '@/components/StructuredData';
import {collection,characterPath} from '@/lib/schema';
import {Share} from '@/components/Chrome';
import {people} from '@/lib/people';
import pages from '@/lib/pages.json';
const about='Meet all ten characters in The Ironic Ineptocracy: two Harvard roommates, a billionaire, a president, three people from the CIA and a hotel clerk.';
export const metadata=edition('/characters/','Characters',about);
export default function Characters(){
 const m=pages.margins;
 return <div className="shell interior">
  <StructuredData value={collection('/characters/','Characters',about,people.map(p=>({name:p.name,path:characterPath(p.slug)})))}/>
  <Rule id={people.length+' files'}>Subject index</Rule>
  <h1>Character <em>files.</em></h1>
  <p className="intro">Two students, one billionaire, one president, and a number of people who are very good at finding you. Start with Darnell.</p>
  <Cast level={2}/>
  <section className="margins"><Heading html={m.h}/><p className="intro">{m.intro}</p><dl>{m.items.map(([name,role,line])=><div key={name}><dt>{name}<span>{role}</span></dt><dd>{line}</dd></div>)}</dl></section>
  <Share/>
 </div>
}
