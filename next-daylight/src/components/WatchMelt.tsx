'use client';
import {useEffect,useRef} from 'react';
import {usePaused,useWorld} from '@/lib/useWorld';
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
   const controls=new AbortController(),start=performance.now(),from=scrollY;
   let id=0;
   function stop(){cancelAnimationFrame(id);controls.abort();cancel.current=undefined}
   cancel.current=stop;
   for(const name of ['wheel','touchstart','pointerdown','keydown','pagehide','orientationchange']){
     window.addEventListener(name,stop,{signal:controls.signal,passive:true});
   }
   document.addEventListener('visibilitychange',stop,{signal:controls.signal});
   const run=reel.offsetHeight-(reel.querySelector<HTMLElement>('.projection')?.offsetHeight??innerHeight);
   const destination=reel.getBoundingClientRect().top+scrollY+run*.67;
   function advance(now:number){
     const t=Math.min(1,Math.max(0,(now-start)/9500));
     // Follow the descending edge, then glide to a stop on the upright strands.
     const f=t+t*t*(1-t);
     window.scrollTo({top:from+(destination-from)*f,behavior:'instant'});
     if(t<1)id=requestAnimationFrame(advance);
     else{stop();end?.focus({preventScroll:true})}
   }
   id=requestAnimationFrame(advance);
 }}><Icon name="play" size={16}/>Watch the melt</a>
}
