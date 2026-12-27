'use client';
import {useEffect,useRef} from 'react';
import {usePaused,useWorld} from '@/lib/useWorld';
import {SECONDS,take} from '../../room/take.mjs';
import {Icon} from './Icon';

// Drive the same camera as normal scrolling. Wheel, touch, pointer or keyboard
// input immediately gives control back to the reader.
export function WatchMelt(){
 const paused=usePaused(),day=useWorld()==='daylight';
 const cancel=useRef<(()=>void)|undefined>(undefined);
 useEffect(()=>()=>cancel.current?.(),[paused]);
 return <a className="text-action watch" href={day?'/video/darnell-melt.mp4':'/video/darnell-melt-night.mp4'} onClick={event=>{
   if(paused||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
   const reel=document.getElementById('story'),end=document.getElementById('anatomy');
   if(!reel||!end||!reel.querySelector('.film[data-ready=true]'))return;
   event.preventDefault();
   cancel.current?.();
   const controls=new AbortController(),start=performance.now();
   let id=0;
   function stop(){cancelAnimationFrame(id);controls.abort();cancel.current=undefined}
   cancel.current=stop;
   for(const name of ['wheel','touchstart','pointerdown','keydown','pagehide','orientationchange']){
     window.addEventListener(name,stop,{signal:controls.signal,passive:true});
   }
   document.addEventListener('visibilitychange',stop,{signal:controls.signal});
   // Measured on every frame, so resizing the window never loses the place.
   const measure=()=>({top:reel.getBoundingClientRect().top+scrollY,run:reel.offsetHeight-(reel.querySelector<HTMLElement>('.projection')?.offsetHeight??innerHeight)});
   const {top,run}=measure(),here=(scrollY-top)/run;
   // Pick up the take wherever the reader already is.
   let from=0;while(from<SECONDS&&take(from)<here)from+=.05;
   if(from>=SECONDS)from=0;
   function advance(now:number){
     const t=Math.max(0,(now-start)/1000)+from,{top,run}=measure();
     window.scrollTo({top:top+run*take(t),behavior:'instant'});
     if(t<SECONDS)id=requestAnimationFrame(advance);
     else{stop();end?.focus({preventScroll:true})}
   }
   id=requestAnimationFrame(advance);
 }}><Icon name="play" size={16}/>Watch the melt</a>
}
