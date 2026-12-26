import {Icon} from "@/components/Icon";
import {Scene} from '@/components/Scene';
import {Action,Articles,Profiles,Rule} from '@/components/Publication';
import {StructuredData} from '@/components/StructuredData';
import {graph,website,book,author} from '@/lib/schema';

export default function Home(){
 return <>
 <StructuredData value={graph(website,book,author)}/>
 <div className="opening">
  <section className="first">
   <div className="shell">
    <div className="lead">
     <a href="/author/" className="eyebrow">A novel by Dillon Mohr</a>
     <h1>The <em>Ironic</em><br/>Ineptocracy<span>.</span></h1>
     <p className="tag">Failure isn’t an accident. It’s policy.</p>
     <p className="pitch">Darnell Covington scored a perfect 1600. Harvard noticed. So did a man with thirty-three passports.</p>
     <div className="actions"><Action href="/read/">Read an excerpt</Action><Action quiet href="/dossier/">Open the dossier</Action></div>
    </div>
    <Scene kind="case" label="A stamped folder opens to two student records" priority/>
   </div>
   <div className="shell rail meta"><span>Public archive &nbsp; / &nbsp; 017</span><a href="#standard">The bleeding standard <Icon name="right" size={16}/></a></div>
  </section>
 </div>
 <div className="shell">
 <section className="chapter" id="standard"><Rule id="01 / The book">The bleeding standard</Rule>
  <div className="split">
   <Scene kind="flag" label="A cloth American flag sheds drops of red ink"/>
   <div><h2>One B.<br/><em>In history.</em></h2>
    <p>At seventeen, Darnell knows calculus, his way around East Atlanta and every parent in the room at graduation. Except one.</p>
    <p>At Harvard, he gets three hundred square feet and a roommate who wants to be a senator. Javon Whitfield has very little faith in the government.</p>
    <Action quiet href="/book/">More about the novel</Action>
   </div>
  </div>
 </section>
 <section className="chapter"><Rule id="02 / Characters">Under observation</Rule>
 <div className="row heading"><h2>Two students. <em>One tail.</em></h2><Action quiet href="/characters/">All seven files</Action></div>
 <Profiles limit={3}/></section>
 <section className="chapter"><Rule id="03 / Dispatches">From the archive</Rule>
 <div className="row heading"><h2>Dispatches</h2><Action quiet href="/dispatches/">All dispatches</Action></div>
 <Articles limit={3}/></section>
 <section className="chapter"><Rule id="04 / Reader file">Private holdings</Rule>
 <div className="split reverse"><div><h2>The Garnier <em>Dossier.</em></h2>
 <p>One man owns a car company, a bank and a piece of technology he sells as mercy. Which one would you trust him with?</p>
 <Action href="/dossier/">Read the free dossier</Action></div>
 <Scene kind="dossier" label="The Garnier Dossier in a sealed folder"/></div></section>
 </div></>
}
