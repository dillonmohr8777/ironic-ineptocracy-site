'use client';
import {useEffect,useRef,useState} from 'react';
import {usePaused} from '@/lib/useWorld';
import {mount,type Kind} from '@/lib/depth';

/** A photograph with real depth. Without WebGL or with motion off it is simply the photograph. */
export function Depth({id,kind='scene',alt,width,height,priority=false,className=''}:{id:string;kind?:Kind;alt:string;width?:number;height?:number;priority?:boolean;className?:string}){
 const box=useRef<HTMLSpanElement>(null),canvas=useRef<HTMLCanvasElement>(null),paused=usePaused(),[ready,show]=useState(false);
 const portrait=kind==='portrait';
 useEffect(()=>{
  const host=box.current,c=canvas.current;
  if(!host||!c||paused||document.documentElement.dataset.motion==='paused'||!window.IntersectionObserver)return;
  const picture=mount(c,id,kind,()=>show(true));if(!picture)return;
  const seen=new IntersectionObserver(([e])=>picture.visible(e.isIntersecting),{rootMargin:'12% 0px'});seen.observe(host);
  function move(e:PointerEvent){
   if(e.pointerType==='touch')return;
   const r=host!.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/Math.max(r.width,innerWidth*.45),y=(e.clientY-r.top-r.height/2)/Math.max(r.height,innerHeight*.6);
   picture!.point(Math.max(-1,Math.min(1,x*1.3)),Math.max(-1,Math.min(1,y*1.3)));
  }
  addEventListener('pointermove',move,{passive:true});
  return()=>{seen.disconnect();picture.stop();removeEventListener('pointermove',move);show(false)};
 },[id,kind,paused]);
 const src=portrait?'/relief/'+id+'-c.webp':'/scenes/'+id+'.webp';
 return <span className={'depth '+kind+' '+className} data-ready={ready} ref={box}>
  <img src={src} alt={alt} width={width??(portrait?960:1536)} height={height??(portrait?1200:960)} loading={priority?'eager':'lazy'} fetchPriority={priority?'high':'auto'} draggable={false}/>
  <canvas ref={canvas} aria-hidden="true"/>
 </span>;
}
