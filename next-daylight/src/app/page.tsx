import {Worlds} from '@/components/Worlds';
import {ReaderForm} from '@/components/ReaderForm';
import {Icon} from "@/components/Icon";
import {WatchMelt} from '@/components/WatchMelt';
import {Scene} from '@/components/Scene';
import {CellCount} from '@/components/CellCount';
import {Depth} from '@/components/Depth';
import {Action,Articles,Rule} from '@/components/Publication';
import {Brief,Cast,Heading,More,Paragraphs,Plate,Questions} from '@/components/Long';
import {StructuredData} from '@/components/StructuredData';
import {graph,website,book,author,faqPage} from '@/lib/schema';
import {has} from '@/lib/pictures';
import pages from '@/lib/pages.json';

const h=pages.home;
export default function Home(){
 return <>
 <StructuredData value={graph(website,book,author,faqPage('/',h.faqs.map(([q,a])=>({q,a}))))}/>
 <div className="sequence" id="story">
   <div className="projection"><Scene kind="film" label="The camera pulls back to show Darnell from head to toe. His body comes apart from his shoes up and pours into red and blue strands of DNA joined by white rungs. The camera moves into the skin under his eye until one cell fills the frame, goes through its membrane to the DNA inside, then follows that same cell as it drops like a tear and lands in the one open place between the red strand and the blue. The double helix gives way to a bleeding American flag." priority/></div>
   <div className="reel">
   <section className="beat lead" id="darnell">
    <div className="frame">
     <a href="/author/" className="eyebrow">A novel by Dillon Mohr</a>
     <h1>The <em>Ironic</em>{' '}<br/>Ineptocracy</h1>
     <p className="tag">Failure isn’t an accident. It’s policy.</p>
     <p className="pitch">Darnell Covington scored a perfect 1600. Harvard noticed. So did a man with thirty-three passports.</p>
     <div className="actions"><Action id="reader" href="/read/">Read an excerpt</Action><WatchMelt/><a href="/play/" className="hero-tertiary">Play the game<Icon name="right" size={16}/></a></div>
    </div>
    <a href="#melt" className="continue"><Icon name="right" size={17}/>Go to the melt</a>
   </section>
   <section className="beat" id="promise">
    <div className="frame">
     <span className="eyebrow">What they see</span>
     <h2>1600.</h2>
     <p>A perfect score. Calculus at thirteen. First in his class at a school where half a percent of the students look like him. Everybody loves a number like that.</p>
    </div>
   </section>
   <section className="beat" id="cost">
    <div className="frame">
     <span className="eyebrow">What it cost</span>
     <h2>The day <em>before.</em></h2>
     <p>His grandmother needed surgery Medicaid wouldn’t cover. She died on a Friday night. The test was Saturday morning, and he went.</p>
     <Action quiet href="/characters/darnell-covington/">Meet Darnell</Action>
    </div>
   </section>
   <section className="beat" id="melt">
    <div className="frame">
     <span className="eyebrow">What they want</span>
     <h2>Melt him down. <em>Call it opportunity.</em></h2>
     <p>A country can admire a kid and strip him for parts in the same week. What runs off him is worth something. Ask who gets to keep it.</p>
    </div>
   </section>
   <section className="beat close" id="cell">
    <div className="frame">
     <span className="eyebrow">What they miss</span>
     <h2>One of <em><CellCount/>.</em></h2>
     <p>Everybody’s watching the whole kid come apart. Stay with one cell, the one under his eye.</p>
    </div>
   </section>
   <section className="beat close" id="inside">
    <div className="frame">
     <span className="eyebrow">What he carries</span>
     <h2>Six feet of him, <em>folded.</em></h2>
     <p>That’s how much DNA fits in one cell. The dark grains over it are melanin, parked there like an umbrella. Good against the sun. No good against anybody else.</p>
    </div>
   </section>
   <section className="beat close" id="bond">
    <div className="frame">
     <span className="eyebrow">Where it lands</span>
     <h2>Red. Blue. Him <em>in the middle.</em></h2>
     <p>One place on the strand was left open. The whole thing holds because he’s standing in it.</p>
    </div>
   </section>
   <section className="beat" id="anatomy" tabIndex={-1}>
    <div className="frame">
     <span className="eyebrow">Anatomy</span>
     <h2>Anatomy of a{' '}<br/><em>broken capitalist</em>{' '}<br/>society.</h2>
     <p>One man owns the car company, the app that holds your money and a device for your brain. He’d like to own the president too, but he’s already got one on loan.</p>
     <Action quiet href="/characters/dijon-garnier/">Meet Dijon Garnier</Action>
    </div>
   </section>
   <section className="beat" id="price">
    <div className="frame">
     <span className="eyebrow">The price of promise</span>
     <h2>Excellence is <em>an address.</em></h2>
     <p>A perfect score makes you easy to find. Colleges keep a list. So do companies. So does an office in Langley, Virginia, and theirs has a map.</p>
     <Action quiet href="/themes/">What the book is about</Action>
    </div>
   </section>
   <section className="beat" id="standard">
    <div className="frame">
     <span className="eyebrow">The bleeding standard</span>
     <h2>One B.{' '}<br/><em>In history.</em></h2>
     <p>He got it in the one subject that could have warned him.</p>
     <Action quiet href="/book/">About the book</Action>
    </div>
    <a href="#answer" className="continue"><Icon name="right" size={17}/>Open the file</a>
   </section>
   </div>
 </div>
 <div className="shell archive-rest" id="answer"><Brief {...h.brief}/></div>
 <section className="spread shell"><div className="words"><Heading html={h.morning.h}/><Paragraphs p={h.morning.p}/><More link={h.morning.link}/></div><Plate id="exam"/></section>
 <div className="opening" id="records">
  <section className="first">
   <div className="shell">
    <div><Heading html={h.dorm.h}/><Paragraphs p={h.dorm.p}/><More link={h.dorm.link}/></div>
    <Scene kind="case" label="A stamped folder opens to two student records"/>
   </div>
  </section>
 </div>
 {has('dorm')&&<div className="panorama"><Depth id="dorm" alt="A very small dorm room with two narrow beds, one with paperbacks and one with a football"/><p>“It’s ironic how small our dorm is despite this being the school everyone dreams of attending.”</p></div>}
 <section className="spread shell flip"><div className="words"><Heading html={h.tail.h}/><Paragraphs p={h.tail.p}/><More link={h.tail.link}/></div><Plate id="window"/></section>
 <div className="shell">
  <section className="chapter"><Rule id="Ten files">Under observation</Rule>
   <div className="row heading"><h2>Everyone <em>in the file.</em></h2><Action quiet href="/characters/">Character index</Action></div>
   <Cast/></section>
  <section className="chapter holdings"><div className="heading"><Heading html={h.companies.h}/><p>{h.companies.p}</p></div>
   <div className="trio">{h.companies.items.map(([id,name,kind,line])=><article key={name}>{has(id)&&<Depth id={id} alt={name+', '+kind.toLowerCase()}/>}<h3>{name}</h3><span className="meta">{kind}</span><p>{line}</p></article>)}</div>
   <Action href="/dossier/">Read the free Garnier Dossier</Action></section>
 </div>
 <section className="spread shell"><div className="words"><Heading html={h.president.h}/><Paragraphs p={h.president.p}/><More link={h.president.link}/></div><Plate id="podium"/></section>
 <section className="shell invitation"><Rule id="Game preview">Play the story</Rule><Worlds compact/></section>
 <section className="lines"><div className="shell"><Heading html={h.lines.h}/>{h.lines.items.map(([t,who])=><blockquote key={t}>“{t}”{who&&<cite>{who}</cite>}</blockquote>)}<Action quiet href="/read/">More lines from the novel</Action></div></section>
 <section className="shell belief"><div className="row heading"><h2>What it’s <em>arguing with.</em></h2><Action quiet href="/themes/">All five themes</Action></div>
  <div className="tenets">{pages.themes.items.map(x=><a key={x.id} href={'/themes/#'+x.id}><h3>{x.h}</h3><p>{x.p[0]}</p></a>)}</div></section>
 <section className="journey"><div className="shell row heading"><h2>Eight places. <em>One kid.</em></h2><Action quiet href="/world/">Follow the route</Action></div>
  <div className="strip" tabIndex={0} role="region" aria-label="Places in the novel, scroll sideways">{pages.world.places.map(x=><a key={x.id} href={'/world/#'+x.id}>{has(x.k)&&<Depth id={x.k} alt={x.h}/>}<h3>{x.h}</h3><p>{x.p[0]}</p></a>)}</div></section>
 <div className="shell">
  <section className="chapter"><Rule id="Dispatches">From the public record</Rule>
   <div className="row heading"><h2>Politics, <em>with receipts.</em></h2><div className="actions"><Action quiet href="/correction/">Today’s Correction</Action><Action quiet href="/dispatches/">All dispatches</Action></div></div>
   <Articles limit={6} newest/></section>
 </div>
 <section className="spread shell flip"><div className="words"><Heading html={h.desk.h}/><Paragraphs p={h.desk.p}/><More link={h.desk.link}/></div><Plate id="archive"/></section>
  <section className="shell start"><h2>Where to <em>start.</em></h2><ol>
  <li><a href="/correction/"><span className="meta step-num">01</span><h3>One minute</h3><p>Today’s Correction. Spot one altered fact in a sourced public record, then check the primary citation.</p></a></li>
  <li><a href="/read/"><span className="meta step-num">02</span><h3>Five minutes</h3><p>Nine lines from the novel, and where each one is standing when it happens.</p></a></li>
  <li><a href="/characters/darnell-covington/"><span className="meta step-num">03</span><h3>Ten minutes</h3><p>Darnell’s file. Then Javon’s. They only make sense together.</p></a></li>
  <li><a href="/dossier/"><span className="meta step-num">04</span><h3>Twenty minutes</h3><p>The Garnier Dossier, free, with a pencil. You’ll want to argue with it.</p></a></li></ol></section>
 <div className="shell"><ReaderForm/><Questions items={h.faqs} title="Questions people ask"/></div></>
}
