'use client';
import {useEffect,useRef,useState} from 'react';
import {usePaused,useWorld} from '@/lib/useWorld';
import {currentMode,observeWorld} from '@/lib/worldMode';
import {captions,closeness,surrounded} from '../../room/take.mjs';
import {Icon} from './Icon';

type State={active:boolean;mode:string;w:number;h:number;dpr:number;progress:number;x:number;y:number;yaw:number;zoom:number};
type Engine={set:(state:State)=>void;stop:()=>void};
type Report={type:string;scale:number;draws:number;reason?:string};
type Start=(c:HTMLCanvasElement,opts:{kind:string;headline?:string;subject?:string;low:boolean},emit:(r:Report)=>void)=>Promise<Engine>;
declare global {interface Window {createReadingRoom?: Start}}
let loading:Promise<Start>|undefined;
const bundle='/reading-room.js';
function mainRenderer(){
 if(!loading)loading=new Promise<Start>((resolve,reject)=>{
  const script=document.createElement('script');script.src=bundle;
  script.onload=()=>window.createReadingRoom?resolve(window.createReadingRoom):reject();
  script.onerror=()=>{loading=undefined;reject()};document.head.appendChild(script)
 });
 return loading;
}
const records=['Case 017','Darnell Covington','Javon Whitfield'];
const links=['/book/','/characters/darnell-covington/','/characters/javon-whitfield/'];
const clamp=(n:number)=>Math.min(1,Math.max(0,n));

export function Scene({kind,label,headline,subject='darnell-b',priority=false}:{kind:string;label:string;headline?:string;subject?:string;priority?:boolean}){
 const stage=useRef<HTMLDivElement>(null), paused=usePaused(),night=useWorld()!=='daylight';
 const isFile=kind==='case', isBust=kind==='portrait',film=kind==='film';
 const [file,select]=useState(0),[rendered,show]=useState(false);
 const [expanded,expand]=useState(false);
 const pose=useRef({yaw:0,zoom:0,progress:0});
 const repaint=useRef(()=>{});
 const manual=useRef(false);
 // A keyboard-selected student can differ from the default scroll position.
 useEffect(()=>{
   if(!isFile)return;
   const saved=history.state?.readerReturn;
   const nav=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined;
   const index=saved?.folder&&nav?.type==='back_forward'?links.indexOf(saved.path):-1;
   if(index>0){manual.current=true;pose.current.progress=index/2;select(index)}
 },[isFile]);
 function step(direction:number){
   manual.current=true;
   if(isFile){
     const n=(Math.round(pose.current.progress*2)+direction+3)%3;
     pose.current.progress=n/2;select(n);
   }else pose.current.yaw+=direction*(isBust ? 0.58 : 0.19);
   if(!isFile)pose.current.yaw=Math.max(-1,Math.min(1,pose.current.yaw));
   repaint.current();
 }
 useEffect(()=>{
  const host=stage.current!;
  if(paused||document.documentElement.dataset.motion==='paused'||!window.IntersectionObserver||!window.ResizeObserver)return;
  let disposed=false,worker:Worker|undefined,engine:Engine|undefined,visible=false,started=false,watchdog=0;
  let canvas:HTMLCanvasElement;
  let x=0,y=0,shade='';
  const state=():State=>({active:visible&&!document.hidden,w:host.clientWidth,h:host.clientHeight,dpr:Math.max(devicePixelRatio||1,host.clientWidth<500?1.6:1),mode:film&&currentMode()!=='daylight'?'midnight':currentMode(),x,y,...pose.current});
  function sync(){
    if(disposed)return;
    const s=state();
    host.dataset.active=String(s.active);
    if(s.active&&!started){started=true;start()}
    worker?.postMessage(s);engine?.set(s);
  }
  repaint.current=sync;
  const captionsOf=()=>host.closest('.sequence')?.querySelectorAll<HTMLElement>('.close .frame')??[];
  // The film also dims the reading shade, lights the masthead and fades three captions.
  // Put all of that back whenever there is no picture behind them.
  function leaveStage(){
    if(!film)return;
    shade='';host.closest<HTMLElement>('.projection')?.style.removeProperty('--near');
    delete document.documentElement.dataset.shot;
    captionsOf().forEach(f=>f.style.removeProperty('opacity'));
  }
  function clear(){window.clearTimeout(watchdog);leaveStage();worker?.terminate();worker=undefined;engine?.stop();engine=undefined;canvas?.remove();delete host.dataset.renderer;show(false)}
  // Only the last failure turns the page into stills. They are laid out without the
  // pinned picture, so doing it early would push the next renderer out of view.
  function reset(){clear();host.dataset.renderer='poster'}
  function fresh(){canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');host.appendChild(canvas)}
  function frame(r:Report){
    if(disposed)return;
    if(r.type==='lost'){if(worker)fallback();else reset();return}
    window.clearTimeout(watchdog);
    const first=!host.dataset.renderer;
    host.dataset.renderer=worker?'worker':'main';
    host.dataset.quality=String(r.scale);host.dataset.frames=String(r.draws);show(true);
    if(film&&first)scroll();
  }
  const low=(navigator.hardwareConcurrency||4)<=4||innerWidth<640||((navigator as Navigator & {deviceMemory?:number}).deviceMemory??8)<=4;
  const opts={kind,headline,subject,low};
  async function fallback(){
    if(disposed)return;
    clear();fresh();
    try{
      const create=await mainRenderer();
      if(disposed)return;
      const local=await create(canvas,opts,frame);
      if(disposed){local.stop();return}
      engine=local;sync();
    }catch{if(!disposed)reset()}
  }
  function start(){
    fresh();
    if(!window.Worker||!canvas.transferControlToOffscreen){fallback();return}
    try{
      worker=new Worker(bundle);worker.onmessage=e=>frame(e.data);
      worker.onerror=e=>{e.preventDefault();fallback()};
      const off=canvas.transferControlToOffscreen();
      worker.postMessage({canvas:off,options:opts},[off]);
      watchdog=window.setTimeout(()=>{if(visible&&!document.hidden&&worker)fallback()},10000);
    }catch{fallback()}
  }
  const path=host.closest<HTMLElement>('.opening');
  const timed=!!globalThis.CSS?.supports('(animation-timeline:scroll()) and (animation-range:0% 100%)');
  function scroll(){
    if(!visible)return;
    if(film){
      const sequence=host.closest<HTMLElement>('.sequence');
      if(sequence){
        const r=sequence.getBoundingClientRect();
        const p=pose.current.progress=clamp(-r.top/Math.max(1,r.height-host.clientHeight));
        if(host.dataset.renderer==='worker'||host.dataset.renderer==='main'){
         // The shade that keeps the words readable lifts while the lens is close.
         const near=closeness(p).toFixed(3),inside=surrounded(p),root=document.documentElement.dataset;
         if(near!==shade){shade=near;host.closest<HTMLElement>('.projection')?.style.setProperty('--near',near)}
         if(inside!==(root.shot==='inside')){if(inside)root.shot='inside';else delete root.shot}
         if(!timed){const words=captions(p);captionsOf().forEach((f,i)=>{f.style.opacity=words[i].toFixed(2)})}
        }
      }
    }else if(isFile&&path&&!manual.current){
      const r=path.getBoundingClientRect(),run=r.height-(path.firstElementChild as HTMLElement).offsetHeight;
      if(run>50){
       const f=clamp(-r.top/run);
       const p=.5*clamp((f-.035)/.34)+.5*clamp((f-.55)/.34);
       pose.current.progress=p;select(Math.round(p*2));
      }
    } else if(!isFile) {
      const r=host.getBoundingClientRect();pose.current.progress=clamp((innerHeight-r.top)/(innerHeight+r.height))
    }
    sync()
  }
  const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)scroll();else{leaveStage();sync()}});observer.observe(host);
  const size=new ResizeObserver(()=>{if(visible)scroll();else sync()});size.observe(host);
  const off=observeWorld(sync);
  let down:number|undefined,prev=0;
  function startDrag(e:PointerEvent){down=prev=e.clientX;host.setPointerCapture(e.pointerId)}
  function move(e:PointerEvent){
    const r=host.getBoundingClientRect();
    if(down!==undefined&&(isBust||film))pose.current.yaw=Math.max(-1,Math.min(1,pose.current.yaw+(e.clientX-prev)*3/r.width));
    prev=e.clientX;
    x=clamp((e.clientX-r.left)/r.width)*2-1;y=clamp((e.clientY-r.top)/r.height)*2-1;
    sync()
  }
  function leave(){x=0;y=0;sync()}
  function up(e:PointerEvent){
    if(e.type==='pointerup'&&down!==undefined&&isFile&&Math.abs(e.clientX-down)>36)step(e.clientX<down?1:-1);
    down=undefined;leave()
  }
  host.addEventListener('pointerdown',startDrag);host.addEventListener('pointermove',move);host.addEventListener('pointerleave',leave);host.addEventListener('pointerup',up);host.addEventListener('pointercancel',up);
  window.addEventListener('scroll',scroll,{passive:true});document.addEventListener('visibilitychange',sync);
  return ()=>{
    disposed=true;off();observer.disconnect();size.disconnect();reset();repaint.current=()=>{};
    host.removeEventListener('pointerdown',startDrag);host.removeEventListener('pointermove',move);host.removeEventListener('pointerleave',leave);host.removeEventListener('pointerup',up);host.removeEventListener('pointercancel',up);
    window.removeEventListener('scroll',scroll);document.removeEventListener('visibilitychange',sync)
  }
 },[paused,kind,headline,subject,isFile,isBust,film]);
 const controls=isFile||rendered;
 const suffix=night?'-night':'';
 const description=film?(night?'Darnell wears a military uniform and black goggles. ':'Darnell wears a Harvard sweatshirt and carries a bookbag. ')+label:label;
 return <figure className={'exhibit '+kind} data-ready={rendered}>
  <div className="model" role="img" aria-label={isFile?label+' / '+records[file]:description} ref={stage}>
   {film?<picture><source media="(max-width:860px)" srcSet={'/plates/opening-phone'+suffix+'.webp'}/><img src={'/plates/opening-wide'+suffix+'.webp'} alt="" fetchPriority="high" draggable={false}/></picture>:<img src={isBust?'/relief/'+subject+'-c.webp':'/plates/'+kind+(isFile&&file?file:'')+'.webp'} alt={isBust?label:''} fetchPriority={priority?'high':'auto'} loading={priority?'eager':'lazy'} draggable={false}/>}
  </div>
  {!film&&<figcaption onKeyDown={e=>{if(controls&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}}}>
   {controls&&<button type="button" aria-label={isFile?'Previous file':'Rotate left'} onClick={()=>step(-1)}><Icon name="left"/></button>}
   {isFile?<a aria-live="polite" href={links[file]}><span>0{file+1} / 03</span> {records[file]} <Icon name="up" size={14}/></a>:rendered?<button className="closeup" aria-pressed={expanded} onClick={()=>{pose.current.zoom=expanded?0:1;expand(!expanded);repaint.current()}}>{expanded?'Full view':'Closer look'}</button>:<span>Still study</span>}
   {controls&&<button type="button" aria-label={isFile?'Next file':'Rotate right'} onClick={()=>step(1)}><Icon name="right"/></button>}
  </figcaption>}
 </figure>
}
