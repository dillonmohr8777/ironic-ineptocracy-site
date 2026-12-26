'use client';
import {useRef,useEffect} from 'react';
import {mountStage} from '@/lib/stage';
import {PRINT_PHASE,webRenderer} from '@/lib/flag';
import {usePaused} from '@/lib/useWorld';
import {portraits} from '@/lib/portraits';

function Cloth(){
 const ref=useRef<HTMLCanvasElement>(null),paused=usePaused();
 useEffect(()=>{
   const c=ref.current;
   if(paused||!c||document.documentElement.dataset.motion==='paused')return;
   return mountStage(c,()=>{
      const r=webRenderer(c);if(!r)return null;
      return {dispose:r.dispose,draw(frame){
        const dpr=Math.min(devicePixelRatio,1.5),w=Math.round(c.clientWidth*dpr),h=Math.round(c.clientHeight*dpr);
        if(c.width!==w||c.height!==h){c.width=w;c.height=h}
        r.draw(PRINT_PHASE+frame.time,.21+.19*Math.abs(frame.x),.5+.4*frame.x,frame.y*.3,frame.mode,frame.flicker);
      }};
   });
 },[paused]);
 return <div className="cloth"><img src="/images/editorial/standard-cutout.webp" alt="An American flag drips red ink"/>{!paused&&<canvas ref={ref} aria-hidden="true"/>}</div>
}
export function Scene({kind,label,priority=false}:{kind:string;label:string;headline?:string;priority?:boolean}){
 if(kind==='case'||kind==='flag')return <Cloth/>;
 const src=kind.startsWith('bust')?portraits[Number(kind.slice(4))]:kind==='dossier'?portraits[3]:'/images/editorial/plate-harvard-daylight.webp';
 const alt=kind.startsWith('bust')?label:kind==='dossier'?'Portrait of Dijon Garnier':'Sunlit archway at Harvard';
 return <figure className="print-study"><img src={src} alt={alt}fetchPriority={priority?'high':'auto'} loading={priority?'eager':'lazy'}/></figure>
}
