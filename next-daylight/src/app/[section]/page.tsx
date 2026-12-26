import {notFound} from 'next/navigation';
import {Scene} from '@/components/Scene';
import {Action,Rule} from '@/components/Publication';
import {DossierRequest} from '@/components/DossierRequest';
import {Share} from '@/components/Chrome';
import {StructuredData} from '@/components/StructuredData';
import {edition} from '@/lib/publication';
import {graph,author,book,breadcrumbs,faqPage,type Answer} from '@/lib/schema';
import {inbox} from '@/lib/contact';
import archive from '@/lib/archive.json';

const sectionKeywords: Record<string, string[]> = {
  book: ["The Ironic Ineptocracy book", "Dillon Mohr novel", "satirical political thriller", "NeuroClick fiction", "Darnell Covington", "political satire novel"],
  world: ["The Ironic Ineptocracy world map", "East Atlanta to Harvard", "Washington DC political fiction", "Dijon Garnier Tecca BankIt", "NeuroClick worldbuilding"],
  dossier: ["The Garnier Dossier", "Dijon Garnier", "political thriller reader dossier", "Tecca BankIt NeuroClick", "The Ironic Ineptocracy free reader file"],
  press: ["The Ironic Ineptocracy press kit", "Dillon Mohr author press room", "satirical political thriller review copy", "ironicineptocracy@agentmail.to"],
  "reader-guide": ["The Ironic Ineptocracy reader guide", "political thriller book club questions", "satirical political fiction discussion guide", "classroom reading companion"],
};
const sectionFaqs: Partial<Record<string, readonly Answer[]>> = {
  book: [
    { q: "What is The Ironic Ineptocracy about?", a: "A perfect SAT score takes Darnell Covington from East Atlanta to Harvard, where his talent draws the attention of people who see promise as property. The novel blends political satire, political thriller tension, and dark humor around private capital and public memory." },
    { q: "Who wrote The Ironic Ineptocracy?", a: "The Ironic Ineptocracy is written by Dillon Mohr. The manuscript is in active revision and readers can explore seven character files, nine dispatches, and The Garnier Dossier online." },
    { q: "Where should new readers start in the public archive?", a: "Read selected lines from the novel, open the free Garnier Dossier or start with The File Opens in Dispatches." },
  ],
  "reader-guide": [
    { q: "Is this reader guide spoiler-safe for book clubs?", a: "Yes. Every prompt on the reader guide and across the public archive focuses on early character choices, institutional pressure, and thematic questions without revealing the ending." },
    { q: "How many questions should a book club cover in one meeting?", a: "Pick five to eight prompts from this guide and the twenty-question dispatch in Dispatches, grounding each point in a specific scene or institutional choice." },
  ],
};
const sections: Record<string, [string, string, string, string]> = {
  read: ['Selected lines','Selected lines','Read short excerpts from The Ironic Ineptocracy, a novel by Dillon Mohr.',''],
  author: ['About the author','Dillon Mohr','About the author of The Ironic Ineptocracy. Contact Dillon Mohr for reader questions and press inquiries.',''],
  book: [
    "Book file",
    "The book",
    "Explore Dillon Mohr's satirical political thriller The Ironic Ineptocracy: a country losing the ability to tell competence from authority.",
    "hero-daylight",
  ],
  world: [
    "Field geography",
    "The world",
    "Follow Darnell from East Atlanta to Harvard and Philadelphia.",
    "plate-harvard-daylight",
  ],
  dossier: [
    "Restricted reader file",
    "The Garnier Dossier",
    "Power rarely arrives under its own name. Read all seven open leaves mapping Dijon Garnier, Tecca, BankIt, and NeuroClick.",
    "/images/cast/char-garnier.webp",
  ],
  press: [
    "For the record",
    "Press room",
    "Book facts, release status, official press contact (ironicineptocracy@agentmail.to), and a spoiler-safe briefing for reviewers, podcasters, and booksellers.",
    "hero-daylight",
  ],
  "reader-guide": [
    "Reading companion",
    "Reader guide",
    "Spoiler-safe political thriller discussion prompts and reading companion questions for book clubs, classrooms, and launch readers.",
    "plate-harvard-daylight",
  ],
};
export const dynamicParams=false;
export const generateStaticParams=()=>Object.keys(sections).map(section=>({section}));
type Params={params:Promise<{section:string}>};
async function lookup({params}:Params){
 const {section}=await params;if(!Object.hasOwn(sections,section))notFound();
 const [,title,description]=sections[section as keyof typeof sections];
 return {section,title,description,path:'/'+section+'/'};
}
export async function generateMetadata(p:Params){
 const {section,title,description,path}=await lookup(p);return edition(path,title,description,false,sectionKeywords[section]);
}
const file=[
 ['Subject','Dijon Garnier. Born in France. The richest man alive. A terrible public speaker, which ought to be more of a handicap than it is.'],
 ['Tecca','Garnier makes cars. Start with the ordinary transaction. You want to get somewhere, so you buy a car. How many more decisions do you make about the company once the keys are in your hand?'],
 ['BankIt','Now put the same name on a bank. Take a pencil and draw two columns. Put the things you own on the left. Put the people you owe on the right. Where do you put Garnier?'],
 ['NeuroClick','A device for the brain. Garnier sells it as mercy. A person in pain has an excellent reason to listen. How many questions would you ask if the person in pain were somebody you loved?'],
 ['Public speaking','“Any good marketer knows you have to convince the consumer before they buy the product.” Read that sentence again with a ballot in your hand.'],
 ['The podium','President Ronald McNulty likes winners. He knows exactly where to stand when the cameras turn on. Garnier knows how to sell something before anyone has seen it.'],
 ['A note in the margin','Fold the sheet down the middle. On one side, write the name of the person who can lose an election. On the other, write the name of the person who still owns all three companies the next morning.']
];
function Reading(){
 return <article className="prose reading">
   <h1>Selected <em>lines.</em></h1>
   <p>Short excerpts from <cite>The Ironic Ineptocracy</cite> by Dillon Mohr.</p>
   <blockquote>“The worst part is that it’s beautiful. That’s how they get you. They make oppression gorgeous.”</blockquote>
   <blockquote>“Maybe America was a faux leather seat, but it was still his seat.”</blockquote>
   <blockquote>“You want to know what capitalism really looks like? Don’t read a textbook. Just look up.”</blockquote>
   <blockquote>“I have no answer and absolutely no idea. Maybe that’s the fun of it.”<cite>Avigail</cite></blockquote>
   <div className="actions"><Action href="/dispatches/the-file-opens/">Read the first dispatch</Action><Action quiet href="/characters/">Meet the characters</Action></div>
 </article>
}
function About({press}:{press:boolean}){
 return <>
   <h1>{press?<>Press <em>room.</em></>:<>Dillon <em>Mohr.</em></>}</h1>
   <p>Dillon Mohr is writing <cite>The Ironic Ineptocracy</cite>, a dark political satire about two Harvard roommates and the people taking an interest in them.</p>
   {!press&&<p>Part of the work of revising the novel is getting the villains to spend less time explaining their plans. Another part is making sure the characters sound different when they’re angry.</p>}
   <Action href={'mailto:'+inbox+'?subject='+encodeURIComponent((press?'Press inquiry':'Reader note')+' / The Ironic Ineptocracy')}>{press?'Contact for press':'Email Dillon'}</Action>
   <p className="address"><a href={'mailto:'+inbox}>{inbox}</a></p>
 </>
}
function Copy({name}:{name:string}){
 switch(name){
  case 'author':case 'press':return <About press={name==='press'}/>;
  case 'book':return <><h1>The <em>Ironic</em><br/>Ineptocracy<span>.</span></h1>
   <p>At seventeen, Darnell Covington sits for the SAT the morning after losing his grandmother. Medicaid wouldn’t cover her surgery. He gets every question right.</p>
   <p>He’s headed for Harvard. The stranger at his graduation is headed wherever Darnell goes.</p>
   <Action href="/read/">Read an excerpt</Action></>;
  case 'world':return <><h1>Three <em>places.</em></h1><p>A graduation, a dorm room and a baseball game. Follow Darnell from the one place he knows everyone to the places where someone knows him.</p><Action quiet href="#places">Follow the route</Action></>;
  case 'reader-guide':return <><h1>Reader <em>guide.</em></h1><p>Start with a few lines from the novel. Meet Darnell and Javon, then keep a pencil handy for the Garnier Dossier.</p><Action href="/read/">Start reading</Action></>;
  default:return <><h1>The Garnier <em>Dossier.</em></h1><p>Seven pages on the richest man alive. A fictional file from the world of the novel, open to read without an email address.</p><div className="actions"><Action href="#dossier-reader">Read the file</Action><Action quiet href="#request">Email a copy</Action></div></>
 }
}
function Notes({name}:{name:string}){
 switch(name){
 case 'book':return <><h2>Ineptocracy</h2><p>A government run by the least capable people in it.</p><p>Darnell’s new roommate, Javon Whitfield, would like a seat in the Senate. First, the two valedictorians have to figure out how to share three hundred square feet.</p><Action quiet href="/characters/">Open the character files</Action></>;
 case 'author':return <><h2>From the writing desk</h2><p>Read Dillon’s essays about what makes a political novel funny and who gets to decide which version of an event survives.</p><Action quiet href="/dispatches/">Read the dispatches</Action></>;
 case 'world':return <div id="places"><h2>East Atlanta</h2><p>There are 197 graduates. Darnell can account for every parent but one. The stranger has green eyes.</p><h2>Harvard</h2><p>Javon passed up fifty-seven Division I offers to be here. Darnell takes a look around their room. “Ironic how small our dorm is.”</p><h2>Philadelphia</h2><p>At a bar, a CIA agent tails a teenager. The Phillies are in the thirteenth inning. For a while the agent has another priority.</p><Action quiet href="/characters/alec-daheim/">Open Alec’s file</Action></div>;
 case 'press':return <><h2>Book details</h2><dl>{[['Title',archive.title],['Author',archive.author],['Genre','Political satire / thriller'],['Status','Novel in progress']].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><h2>Short description</h2><p>{archive.premise}</p>
 <a className="press-image" download="The-Ironic-Ineptocracy.png" href="/images/social/ineptocracy-og.png"><img width="1200" height="630" loading="lazy" src="/images/social/ineptocracy-og.png" alt="The Bleeding Standard with the novel title and author"/>Download press image (PNG, 1200 × 630)</a><p><a href="/author/">Author biography</a></p></>;
 case 'reader-guide':return <><h2>For discussion</h2><ol><li><a href="/characters/darnell-covington/">Darnell</a> received one B. Why does it matter that it was in history?</li><li><a href="/characters/javon-whitfield/">Javon</a> distrusts the government. Why would that make him want to join it?</li><li>Where in <a href="/dossier/">Garnier’s file</a> would you draw the line between buying a service and trusting a person?</li></ol><Action quiet href="/dispatches/political-thriller-book-club-questions/">Twenty more book club questions</Action></>;
 default:return <>
   <article id="dossier-reader" tabIndex={-1}><h2>Reader’s copy</h2>
    <nav className="leaves" aria-label="Dossier pages">{file.map(([k],i)=><a key={k} href={'#leaf-'+(i+1)} aria-label={'Page '+(i+1)+', '+k}>{i+1}</a>)}</nav>
    {file.map(([k,v],i)=><section id={'leaf-'+(i+1)} className="leaf" key={k}><span className="meta">DG / 04 &nbsp; &nbsp; 0{i+1} / 07</span><h3>{k}</h3><p>{v}</p></section>)}
   </article><DossierRequest/>
 </>
 }
}
export default async function Section(p:Params){
 const {section,title,path}=await lookup(p);
 const faqs=sectionFaqs[section]??[];
 const kind=section==='dossier'?'dossier':['book','world'].includes(section)?'flag':'memo';
 return <div className="shell interior">
   <StructuredData value={graph(author,book,breadcrumbs(path,[title,path]),...(faqs.length?[faqPage(path,faqs)]:[]))}/>
   <Rule id="Case 017">{section==='read'?'From the novel':title}</Rule>
   {section==='read'?<Reading/>:<>
    <div className="split reverse"><div><Copy name={section}/></div>
     <Scene kind={kind} priority label={kind==='flag'?'A flag dripping red ink':title+' archival folder'} headline={title}/></div>
    <div className="prose"><Notes name={section}/>{faqs.length>0&&<section><h2>Reader questions</h2>{faqs.map(({q,a})=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>}</div></>}
   <Share/>
 </div>
}
