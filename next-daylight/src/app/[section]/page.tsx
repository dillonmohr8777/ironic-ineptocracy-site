import {notFound} from 'next/navigation';
import {Scene} from '@/components/Scene';
import {Depth} from '@/components/Depth';
import {Action,Rule} from '@/components/Publication';
import {Chapters,Facts,Heading,More,Paragraphs,Plate,Questions} from '@/components/Long';
import {DossierRequest} from '@/components/DossierRequest';
import {Share} from '@/components/Chrome';
import {StructuredData} from '@/components/StructuredData';
import {edition,origin} from '@/lib/publication';
import {graph,author,authorPage,book,bookRef,breadcrumbs,faqPage,glossary} from '@/lib/schema';
import {gallery,pictures} from '@/lib/pictures';
import {people,portraitsFor} from '@/lib/people';
import {ReaderForm} from '@/components/ReaderForm';
import archive from '@/lib/archive.json';
import pages from '@/lib/pages.json';
import terms from '@/lib/glossary.json';

type Info={title:string;tab:string;description:string;keywords:string[];kind?:string;faqs?:string[][]};
const sections:Record<string,Info>={
 read:{title:'Selected lines',tab:'Read selected lines',description:'Lines from The Ironic Ineptocracy, a dark political satire by Dillon Mohr. Free to read, no email address needed.',keywords:['The Ironic Ineptocracy excerpt','political satire quotes','Dillon Mohr novel']},
 book:{title:'The book',tab:'The book',description:'What The Ironic Ineptocracy is about: Darnell Covington, a perfect SAT score, a small dorm room at Harvard and the powerful people who come looking for him.',keywords:['The Ironic Ineptocracy book','Dillon Mohr novel','satirical political thriller','political satire novel'],
  faqs:[['What is The Ironic Ineptocracy about?','Darnell Covington, seventeen, gets a perfect SAT score the morning after his grandmother dies. At Harvard he and his roommate Javon Whitfield find out that a billionaire, a president and the CIA have all taken an interest in them.'],['Who wrote The Ironic Ineptocracy?','Dillon Mohr. The novel is in revision.'],['How long is the book?','The draft is about 99,000 words over thirty-eight chapters, and the author plans to cut twenty to thirty percent.']]},
 themes:{title:'Themes',tab:'Themes',description:'Five ideas run through The Ironic Ineptocracy: excellence as a target, war as a product, memory as jurisdiction, loyalty as a trap and who gets to name the enemy.',keywords:['The Ironic Ineptocracy themes','political satire themes','surveillance fiction'],faqs:pages.themes.faqs},
 world:{title:'The world',tab:'The world',description:'The places in The Ironic Ineptocracy, from East Atlanta and Rosedale, Mississippi to a dorm at Harvard, a bar in Philadelphia and a hallway in Langley.',keywords:['The Ironic Ineptocracy setting','Rosedale Mississippi fiction','Harvard novel']},
 dossier:{title:'The Garnier Dossier',tab:'The Garnier Dossier',kind:'dossier',description:'A free file on Dijon Garnier, the richest man alive in The Ironic Ineptocracy. Seven short pages on Tecca, BankIt and NeuroClick. No email address needed.',keywords:['The Garnier Dossier','Dijon Garnier','NeuroClick','free reader file']},
 'reader-guide':{title:'Reader guide',tab:'Reader guide',description:'A spoiler-safe guide to The Ironic Ineptocracy for readers, book clubs and classrooms, with ten discussion questions and a place to start.',keywords:['book club questions political satire','The Ironic Ineptocracy reader guide','classroom discussion guide'],
  faqs:[['Is this reader guide spoiler-safe?','Yes. Every question uses only what you can read on this site.'],['How many questions should a book club cover?','Five to eight in an hour. Pick the ones that start an argument.']]},
 glossary:{title:'Glossary',tab:'Ineptocracy, kakistocracy and other words for who is in charge',description:'Plain definitions of ineptocracy, kakistocracy, plutocracy, kleptocracy, oligarchy and more, where each word came from and how they differ.',keywords:['ineptocracy definition','kakistocracy meaning','plutocracy vs oligarchy','incompetent government meaning']},
 gallery:{title:'Gallery',tab:'Portraits and places',description:'Portraits and places from The Ironic Ineptocracy, each one built with real depth. Move your cursor or scroll and the picture turns.',keywords:['The Ironic Ineptocracy art','character portraits','3D book art']},
 faq:{title:'Questions and answers',tab:'Questions and answers',description:'Short answers about The Ironic Ineptocracy: the plot, the characters, the word in the title, where to start and when it comes out.',keywords:['The Ironic Ineptocracy FAQ','what is ineptocracy','Dillon Mohr'],faqs:pages.faq.groups.flatMap(g=>g.items)},
 press:{title:'Press room',tab:'Press room',description:'Book details, a one-sentence and a one-paragraph description, story angles, a press image and a contact for The Ironic Ineptocracy by Dillon Mohr.',keywords:['The Ironic Ineptocracy press kit','Dillon Mohr press']},
 author:{title:'Dillon Mohr',tab:'Dillon Mohr, author',description:'Dillon Mohr is the author of The Ironic Ineptocracy, a dark political satire. Notes on where the draft stands and how to reach him.',keywords:['Dillon Mohr','Dillon Mohr author']},
};
export const dynamicParams=false;
export const generateStaticParams=()=>Object.keys(sections).map(section=>({section}));
type Params={params:Promise<{section:string}>};
async function lookup({params}:Params){
 const {section}=await params;if(!Object.hasOwn(sections,section))notFound();
 return {section,...sections[section],path:'/'+section+'/'};
}
export async function generateMetadata(p:Params){
 const {tab,description,path,keywords}=await lookup(p);return edition(path,tab,description,false,keywords);
}
const file=[
 ['Subject','Dijon Garnier. Born in France. The richest man alive. A terrible public speaker, which ought to be more of a handicap than it is.'],
 ['Tecca','Garnier makes cars. Start with the ordinary transaction. You want to get somewhere, so you buy a car. How many more decisions do you make about the company once the keys are in your hand?'],
 ['BankIt','Now put the same name on the app that holds your money. Take a pencil and draw two columns. Put the things you own on the left. Put the people you owe on the right. Where do you put Garnier?'],
 ['NeuroClick','A device for the brain. Garnier sells it as mercy. A person in pain has an excellent reason to listen. How many questions would you ask if the person in pain were somebody you loved?'],
 ['Public speaking','“Any good marketer knows you have to convince the consumer before they buy the product.” Read that sentence again with a ballot in your hand.'],
 ['The podium','President Ronald McNulty likes winners. He knows exactly where to stand when the cameras turn on. Garnier knows how to sell something before anyone has seen it.'],
 ['A note in the margin','Fold the sheet down the middle. On one side, write the name of the person who can lose an election. On the other, write the name of the person who still owns all three companies the next morning.']
];
type Group={h:string;p?:string[];ol?:string[];ul?:string[];link?:string[]};
function Prose({items}:{items:Group[]}){
 return <>{items.map(s=><section key={s.h}><h2>{s.h}</h2>{s.p&&<Paragraphs p={s.p}/>}{s.ol&&<ol>{s.ol.map(t=><li key={t} dangerouslySetInnerHTML={{__html:t}}/>)}</ol>}{s.ul&&<ul>{s.ul.map(t=><li key={t}>{t}</li>)}</ul>}<More link={s.link}/></section>)}</>;
}
const lines:[string,string,string][]=[
 ['You want to know what capitalism really looks like? Don’t read a textbook. Just look up.','Javon','He’s looking at something expensive.'],
 ['The worst part is that it’s beautiful. That’s how they get you. They make oppression gorgeous.','Javon','Still looking at it.'],
 ['It’s ironic how small our dorm is despite this being the school everyone dreams of attending.','Darnell','Three hundred square feet.'],
 ['Maybe America was a faux leather seat, but it was still his seat.','Darnell','He grew up being told it was real.'],
 ['What you need, fool, why are you always bothering me?','Dre Cole','He has already started helping.'],
 ['Dijon knew war was shaped by perception.','','The first line of a chapter about selling one.'],
 ['You’re walking around like you swallowed a classified document whole.','Dijon Garnier','To Alec Daheim, who had.'],
 ['There are no rooms for the next six hours. Come back later.','Avigail','She doesn’t look up.'],
 ['I have no answer and absolutely no idea. Maybe that’s the fun of it.','Avigail','Somebody asked her about the future.'],
];
function Reading(){
 return <article className="reading">
   <header className="reading-head">
    <h1>Selected <em>lines.</em></h1>
    <p>Nine short pieces of <cite>The Ironic Ineptocracy</cite> by Dillon Mohr, with a little about where each one is standing when it happens.</p>
   </header>
   <div className="reading-grid">{lines.map(([t,who,note],i)=><figure key={t}><span className="meta">0{i+1} / 09</span><blockquote>“{t}”</blockquote><figcaption>{who&&<strong>{who}. </strong>}{note}</figcaption></figure>)}</div>
   <div className="actions"><Action href="/characters/darnell-covington/">Start with Darnell</Action><Action quiet href="/dossier/">Read the dossier</Action></div>
 </article>
}
function Head({name}:{name:string}){
 switch(name){
  case 'author':return <><h1>Dillon <em>Mohr.</em></h1><p>Dillon Mohr is writing <cite>The Ironic Ineptocracy</cite>, a dark political satire about two Harvard roommates and the people taking an interest in them.</p><Action href="#contact">Write to Dillon</Action></>;
  case 'press':return <><h1>Press <em>room.</em></h1><p>Download images, play both stories or ask Dillon about the novel and the game.</p><Action href="#contact">Contact for press</Action></>;
  case 'book':return <><h1>The <em>Ironic</em>{' '}<br/>Ineptocracy<span>.</span></h1><p>A perfect score, a small room and a country run by the people least able to run it. A dark political satire by Dillon Mohr.</p><div className="actions"><Action id="reader" href="/read/">Read an excerpt</Action><Action quiet href="/characters/">Meet the characters</Action></div></>;
  case 'world':return <><h1>Eight <em>places.</em></h1><p>A graduation, a dorm room, a ballgame, a front desk. Follow Darnell from the one place where he knows everybody to the places where somebody knows him.</p><Action quiet href="#places">Follow the route</Action></>;
  case 'reader-guide':return <><h1>Reader <em>guide.</em></h1><p>For one reader, a book club or a classroom. Keep a pencil handy.</p><Action href="/read/">Start reading</Action></>;
  default:return <><h1>The Garnier <em>Dossier.</em></h1><p>Seven pages on the richest man alive. A fictional file from the world of the novel, open to read without an email address.</p><div className="actions"><Action href="#dossier-reader">Read the file</Action><Action quiet href="#request">Email a copy</Action></div></>;
 }
}
function Body({name}:{name:string}){
 switch(name){
 case 'book':return <><Facts rows={pages.home.brief.facts}/><Chapters sections={pages.book.sections} scenes={['exam','corridor','podium','paperback','archive']}/></>;
 case 'world':return <div id="places" className="places">{pages.world.places.map((x,i)=><section id={x.id} key={x.id} className={i%2?'flip':''}><Plate id={x.k} wide/><div><span className="meta">Place {i+1} of {pages.world.places.length}</span><h2>{x.h}</h2><Paragraphs p={x.p}/><More link={x.link}/></div></section>)}</div>;
 case 'author':return <div className="prose"><Prose items={pages.author.sections}/><Action quiet href="/dispatches/">Read Dillon’s essays</Action></div>;
 case 'press':return <div className="press-kit"><div className="press-grid"><section className="press-meta"><h2>Book details</h2><dl>{[['Title',archive.title],['Author',archive.author],['Genre','Dark political satire, thriller pacing'],['Length','About 99,000 words in draft'],['Status','In revision'],['Characters',people.map(p=>p.name).join(', ')]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section><div className="press-copy prose"><Prose items={pages.press.sections}/><section><h2>Two playable stories</h2><p>In <em>The Long Way South</em>, two roommates follow a lead from Cambridge to a townhouse in Virginia. <em>Two Fronts</em> puts the same friends on opposite sides of a deployment order. Each standalone preview saves progress in the browser. The full game is in development.</p><Action href="/play/">Play the previews</Action></section></div></div>
  <section className="press-media"><h2>Game stills</h2><div className="press-stills">{[['south','The drive south'],['inside','The upstairs study'],['coast','The coastal road'],['woods','The forest']].map(([id,label])=><a key={id} download href={'/playable/'+id+'.jpg'}><img loading="lazy" alt={label} width={1440} height={810} src={'/playable/'+id+'.jpg'}/><span>{label} (JPG)</span></a>)}</div><p className="press-credit">Credit the game stills to Dillon Mohr, The Ironic Ineptocracy.</p></section>
  <section className="press-media press-hero-asset"><h2>Press image</h2><a className="press-image" download="The-Ironic-Ineptocracy.png" href="/images/social/case-017.png"><img width="1200" height="630" loading="lazy" src="/images/social/case-017.png" alt="Darnell Covington with the novel title and author"/><span>Download press image (PNG, 1200 × 630)</span></a><p className="press-credit">Every portrait and scene is in the <a href="/gallery/">evidence room</a>. All of the people in them are fictional.</p></section></div>;
 case 'reader-guide':return <div className="prose"><Prose items={pages.guide.sections}/><Action quiet href="/dispatches/political-thriller-book-club-questions/">Twenty more book club questions</Action></div>;
 default:return <><div className="dossier-workspace"><aside className="dossier-rail" aria-label="Dossier index"><span className="eyebrow">DG / 04 Contents</span><nav className="dossier-toc" aria-label="Dossier pages">{file.map(([k],i)=><a key={k} href={'#leaf-'+(i+1)}><span className="meta">0{i+1}</span><span>{k}</span></a>)}</nav><Action quiet href="/characters/dijon-garnier/">Open Garnier’s file</Action></aside><div className="dossier-sheets"><article id="dossier-reader" tabIndex={-1} className="prose"><h2>Reader’s copy</h2>
    <nav className="leaves" aria-label="Dossier pages">{file.map(([k],i)=><a key={k} href={'#leaf-'+(i+1)} aria-label={'Page '+(i+1)+', '+k}>{i+1}</a>)}</nav>
    {file.map(([k,v],i)=><section id={'leaf-'+(i+1)} className="leaf" key={k}><span className="meta">DG / 04 &nbsp; &nbsp; 0{i+1} / 07</span><h3>{k}</h3><p>{v}</p></section>)}
   </article><div className="dossier-mobile-link"><Action quiet href="/characters/dijon-garnier/">Open Garnier’s character file</Action></div></div></div><DossierRequest/></>;
 }
}
function Themes(){
 const t=pages.themes;
 return <><div className="opening-words"><Heading html={t.h}/><p className="intro">{t.intro}</p></div>
  <div className="ideas">{t.items.map((x,i)=><section id={x.id} key={x.id} className={i%2?'flip':''}><Plate id={x.k} wide priority={!i}/><div><h2>{x.h}</h2><Paragraphs p={x.p}/><More link={x.link}/></div></section>)}</div></>;
}
function Glossary(){
 return <><h1>Words for <em>who’s in charge.</em></h1><p className="intro">There’s a name for every way a government can go wrong. An ineptocracy is run by the least capable people in it. Here’s how it compares with the others.</p>
  <dl className="terms">{terms.map(t=><div key={t.term} id={t.term.toLowerCase()}><dt>{t.term}</dt><dd><p className="answer">{t.meaning}</p><p>{t.differs}</p><p className="origin"><strong>Where it came from.</strong> {t.origin} <a href={t.source}>Source</a></p></dd></div>)}</dl>
  <div className="actions"><Action href="/dispatches/what-is-ineptocracy/">Read What Is an Ineptocracy?</Action><Action quiet href="/characters/ronald-mcnulty/">Meet one in office</Action></div></>;
}
function Gallery(){
 return <><h1>Portraits <em>&amp; places.</em></h1><p className="intro">Ten people, the rooms they leave behind and the things they take with them.</p>
  <h2 className="hall">Portraits</h2><div className="wall faces">{people.flatMap(p=>portraitsFor(p.slug).slice(0,1).map((id)=><figure key={id}><a href={'/characters/'+p.slug+'/'}><Depth kind="portrait" id={id} alt={'Portrait of '+p.name}/></a><figcaption>{p.name}</figcaption></figure>))}</div>
  {gallery.length>0&&<><h2 className="hall">Places and objects</h2><div className="wall">{gallery.map(id=><figure key={id}><Depth id={id} alt={pictures[id].alt}/><figcaption>{pictures[id].caption}</figcaption></figure>)}</div></>}</>;
}
export default async function Section(p:Params){
 const {section,title,description,path,kind,faqs=[]}=await lookup(p);
 const page={'@type':'WebPage','@id':origin+path,url:origin+path,name:title,description,inLanguage:'en-US',about:bookRef,isPartOf:{'@id':origin+'/#website'}};
 const nodes=[section==='author'?{...authorPage}:page,...(section==='author'?[author]:section==='book'?[author,book]:[]),breadcrumbs(path,[title,path]),...(faqs.length?[faqPage(path,faqs.map(([q,a])=>({q,a})))]:[]),...(section==='glossary'?[glossary(path,terms)]:[])];
 const long=['read','themes','glossary','gallery','faq'].includes(section);
 const scenes:Record<string,string>={world:'philadelphia',book:'dorm',author:'desk',press:'televisions','reader-guide':'coffee'};
 return <div className={'shell interior '+section}>
   <StructuredData value={graph(...nodes)}/>
   <Rule id="The Ironic Ineptocracy">{title}</Rule>
   {section==='read'&&<Reading/>}{section==='glossary'&&<Glossary/>}{section==='gallery'&&<Gallery/>}
   {section==='themes'&&<><h1 className="sr">Themes in The Ironic Ineptocracy</h1><Themes/></>}
   {section==='faq'&&<><h1>Questions, <em>answered.</em></h1><p className="intro">{pages.faq.intro}</p>{pages.faq.groups.map((g,i)=><Questions key={g.h} title={g.h} items={g.items} id={'group-'+(i+1)}/>)}</>}
   {!long&&<><div className="split reverse"><div><Head name={section}/></div>{section==='dossier'?<Scene kind="dossier" priority label="The Garnier Dossier" headline={title}/>:<div className={'still-life '+section}><Plate id={scenes[section]} priority/></div>}</div><Body name={section}/></>}
   {section!=='faq'&&faqs.length>0&&<Questions items={faqs}/>}
   {(section==='press'||section==='faq')&&<ReaderForm type="press"/>}{section==='author'&&<ReaderForm type="reader"/>}
   {section==='world'&&<Action href="/play/">Play both worlds</Action>}
   {['book','read','dossier'].includes(section)&&<ReaderForm/>}
   <Share/>
 </div>
}
