import {Icon} from "@/components/Icon";
import {Scene} from '@/components/Scene';
import {Action,Articles,Profiles,Rule} from '@/components/Publication';
import {StructuredData} from '@/components/StructuredData';
import {graph,website,book,author} from '@/lib/schema';

export default function Home(){
 return <>
 <StructuredData value={graph(website,book,author)}/>
 <div className="sequence" id="story">
   <div className="projection"><Scene kind="film" label="Darnell appears through the rain. His outline gives way to a helix of gold and the bleeding flag." priority/></div>
   <div className="reel">
   <section className="beat lead" id="darnell">
    <div className="frame">
     <a href="/author/" className="eyebrow">A novel by Dillon Mohr</a>
     <h1>The <em>Ironic</em><br/>Ineptocracy</h1>
     <p className="tag">Failure isn’t an accident. It’s policy.</p>
     <p className="pitch">Darnell Covington scored a perfect 1600. Harvard noticed. So did a man with thirty-three passports.</p>
     <div className="actions"><Action href="/read/">Read an excerpt</Action><Action quiet href="/dossier/">Open the dossier</Action></div>
    </div>
    <a href="#anatomy" className="continue"><Icon name="right" size={17}/>Scroll to explore</a>
   </section>
   <section className="beat other" id="anatomy">
    <div className="frame">
     <span className="eyebrow">01 / The price of promise</span>
     <h2>Anatomy of a<br/><em>broken capitalist</em><br/>society.</h2>
     <p>The morning after losing his grandmother, Darnell took the SAT. Medicaid wouldn’t cover her surgery. He got every question right.</p>
     <Action quiet href="/characters/darnell-covington/">Meet Darnell</Action>
    </div>
    <a href="#standard" className="continue"><Icon name="right" size={17}/>The bleeding standard</a>
   </section>
   <section className="beat" id="standard">
    <div className="frame">
     <span className="eyebrow">02 / The bleeding standard</span>
     <h2>One B.<br/><em>In history.</em></h2>
     <p>At seventeen, Darnell knows calculus, his way around East Atlanta and every parent in the room at graduation. Except one.</p>
     <Action quiet href="/book/">About the book</Action>
    </div>
    <a href="#records" className="continue"><Icon name="right" size={17}/>Open the file</a>
   </section>
   </div>
 </div>
 <div className="opening" id="records">
  <section className="first">
   <div className="shell">
    <div>
     <span className="eyebrow">03 / Two student records</span>
     <h2>Three hundred<br/><em>square feet.</em></h2>
     <p className="pitch">At Harvard, Darnell shares a room with another valedictorian. Javon Whitfield wants to be a senator. He has very little faith in the government.</p>
     <Action quiet href="/characters/javon-whitfield/">Meet Javon</Action>
    </div>
    <Scene kind="case" label="A stamped folder opens to two student records"/>
   </div>
  </section>
 </div>
 <div className="shell archive-rest">
 <section className="chapter"><Rule id="04 / Characters">Under observation</Rule>
 <div className="row heading"><h2>Two students. <em>One tail.</em></h2><Action quiet href="/characters/">All seven files</Action></div>
 <Profiles limit={3}/></section>
 <section className="chapter"><Rule id="05 / Dispatches">From the archive</Rule>
 <div className="row heading"><h2>Dispatches</h2><Action quiet href="/dispatches/">All dispatches</Action></div>
 <Articles limit={3}/></section>
 <section className="chapter"><Rule id="06 / Reader file">Private holdings</Rule>
 <div className="split reverse"><div><h2>The Garnier <em>Dossier.</em></h2>
 <p>One man owns a car company, a bank and a piece of technology he sells as mercy. Which one would you trust him with?</p>
 <Action href="/dossier/">Read the free dossier</Action></div>
 <Scene kind="dossier" label="The Garnier Dossier in a sealed folder"/></div></section>
 </div></>
}
