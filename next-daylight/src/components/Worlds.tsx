'use client';
import {useEffect,useRef,useState} from 'react';
const titles={south:'The Long Way South',distance:'Two Fronts'};
type Key=keyof typeof titles;
const chapters=[['south','Virginia','Drive south with Darnell and Javon. Watch the townhouse from across the park, enter the apartment and find the file with your photograph in it.','The sedan on a wet stretch of the southbound highway'],['distance','Overseas','The orders split you up. Cross the Málaga waterfront with Javon, then lead Darnell’s group through the forest. Listen for the last name on the roll.','A soldier in a field uniform near the waterfront in Málaga']] as const;
export function Worlds({compact=false}:{compact?:boolean}){
 const [active,set]=useState<Key|null>(null),frame=useRef<HTMLIFrameElement>(null),dialog=useRef<HTMLDialogElement>(null);
 const [ready,mark]=useState(false);
 useEffect(()=>{
   function listen(e:MessageEvent){
     if(e.origin!==location.origin||e.source!==frame.current?.contentWindow)return;
     const {ironic,world,chapter}=e.data??{};
     if(ironic==='exit'){dialog.current?.close();return}
     if(['chapter_start','chapter_complete','world_complete'].includes(ironic)&&Object.hasOwn(titles,world)&&Number.isInteger(chapter))
      window.gtag?.('event',ironic,{world,chapter:String(chapter)})
   }
   addEventListener('message',listen);return()=>removeEventListener('message',listen)
 },[]);
 function launch(k:Key){mark(false);set(k);dialog.current?.showModal();window.gtag?.('event','game_open',{world:k})}
 return <><div className={'routes'+(compact?' compact':'')}>{chapters.map(([key,place,copy,alt],i)=><article key={key} id={key}>
  <a href={'/play/#'+key} className="still" onClick={e=>{if(!compact){e.preventDefault();launch(key)}}} aria-label={(compact?'Discover ':'Play ')+titles[key]}><img src={'/playable/'+key+'.jpg'} width={1440} height={810} alt={alt} loading={compact?'lazy':'eager'}/></a>
  <div className="world-copy"><span className="eyebrow">0{i+1} &nbsp; / &nbsp; {place} &nbsp; / &nbsp; About 25 minutes</span><h2>{titles[key]}</h2>
  <p>{copy}</p>{compact?<a className="text-action world-link" href={'/play/#'+key}>Explore this world</a>:<button className="action" onClick={()=>launch(key)}>Play {place}</button>}</div></article>)}</div>
  {!compact&&<dialog className="playing" ref={dialog} aria-label={active?titles[active]:'Play'} onClose={()=>{set(null);mark(false)}} onCancel={e=>{if(ready)e.preventDefault()}}>
  {active&&<iframe title={titles[active]} ref={frame} allowFullScreen onLoad={()=>{mark(true);frame.current?.focus()}} src={'/playable/worlds.html#'+active}/>}
  {!ready&&<div role="status">Loading the world…</div>}
  <button className="leave" onClick={()=>dialog.current?.close()}>Exit game</button></dialog>}
 </>
}
