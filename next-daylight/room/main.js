// Same bundle in a dedicated worker or a lazy script on older devices.
import * as T from 'three';
import {folder} from './folder';
import {standard} from './standard';
import {bust} from './busts';

const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
export async function createRoom(canvas,{kind,headline,low,still,phase=1.32},emit){
  const isBust=kind.startsWith('bust'),isFlag=kind==='flag'||kind==='logo';
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:!!still});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(31,1,.1,60);
  const key=new T.DirectionalLight(0xffeddd,2.12),fill=new T.HemisphereLight(0xfff4ea,0xa9b6d2,1.34),rim=new T.DirectionalLight(0xffb78b,3);
  key.position.set(-3.6,5.4,6.5);rim.position.set(4,2,-3);
  scene.add(fill,key,rim);
  const shadow=!low&&!isFlag;
  if(shadow){
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    key.castShadow=true;
    Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.2,far:18});
    key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.00027;key.shadow.normalBias=.013;
    key.shadow.camera.updateProjectionMatrix();
  }
  const study=isBust?{group:bust(Number(kind.slice(4)))}:isFlag?standard(kind==='logo'):await folder(kind,headline);
  const {group}=study;
  scene.add(group);
  let tick=0,last=0,since=0,slow=0,draws=0,scale=low?.85:1,time=phase,closed=false;
  const target={x:0,y:0,yaw:0,progress:0,active:false,w:1,h:1,dpr:1,mode:'dusk',zoom:0};
  const pose={x:0,y:0,yaw:0,progress:0,zoom:0};
  const raf=globalThis.requestAnimationFrame?.bind(globalThis)??(cb=>setTimeout(()=>cb(performance.now()),34));
  const cancel=globalThis.cancelAnimationFrame?.bind(globalThis)??clearTimeout;
  function draw(now){
    if(!target.active||closed)return;
    const elapsed=last?now-last:0;
    const fps=low||scale<.8?24:36;
    if(elapsed>0&&elapsed<1000/fps-1&&!still){tick=raf(frame);return}
    last=now;
    const dt=Math.min(.08,elapsed/1000);
    time+=dt;
    if(!still&&elapsed>0&&elapsed<500){
      slow=elapsed>61?slow+1:Math.max(0,slow-1);
      if(slow>8&&scale>.56){scale=Math.max(.55,scale*.78);slow=0}
    }
    const {w,h,mode}=target;
    const limit=still?2300:low?800:1450;
    const s=Math.min(limit/Math.max(w,h),target.dpr,still?3:1.75)*scale;
    const width=Math.max(1,Math.round(w*s)),height=Math.max(1,Math.round(h*s));
    if(canvas.width!==width||canvas.height!==height){
      renderer.setSize(width,height,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    }
    for(const k of Object.keys(pose))pose[k]+=(target[k]-pose[k])*(draws===0||still?1:1-Math.exp(-dt*7));
    const {x,y,progress:p,yaw,zoom}=pose;
    const day=mode==='daylight',night=mode==='midnight';
    const drift=Math.sin(.62*time);
    fill.intensity=isBust?(day?1.48:1.12):(day?1.39:night?.72:1.1);
    key.intensity=isBust?3.05:isFlag?2.25:1.93;
    key.color.set(night?0xe4ebff:day?0xfff8ee:0xffebd6);
    key.position.x=-3.3+1.7*x+.32*drift;
    rim.color.set(day?0xffdbbe:night?0x8ea7ff:0xff7846);
    rim.intensity=isBust?4.4:1.8;
    const frustum=isBust?Math.max(4.55,4.45/camera.aspect):isFlag?Math.max(4.84,6.6/camera.aspect):Math.max(5.44,6.66/camera.aspect);
    camera.position.z=frustum/(2*Math.tan(camera.fov*Math.PI/360))*(1-.14*zoom-(kind==='case'?.059*p:0));
    if(isBust){
      group.rotation.set(.04+y*.16,-.27+.13*drift+x*.31+yaw,0);
      group.position.y=-.035-zoom*.24;
    }else if(isFlag){
      group.rotation.set(-.03+y*.15,x*.29+yaw-.16+.056*drift,.055);
      study.update(time,.36+.42*Math.abs(x)+.19*p);
    }else{
      group.rotation.set(-.37+.10*Math.sin(time*.35)+.22*y+.16*p,-.21+.25*x+yaw+.06*drift,.131+.018*drift-.22*p);
      group.position.set(-.08+.15*p,.02+.044*drift+.14*Math.sin(2*Math.PI*p),0);
      study.update(time,p);
    }
    renderer.render(scene,camera);draws++;
    if(draws===1||now-since>1800){since=now;emit({type:'frame',scale,draws,width,height})}
    if(!still)tick=raf(frame);
  }
  function stop(){
    closed=true;cancel(tick);
    scene.traverse(m=>{m.geometry?.dispose();for(const mat of [m.material].flat()){mat?.map?.dispose();mat?.dispose()}});
    key.shadow.dispose();renderer.dispose();
  }
  function frame(now){try{draw(now)}catch{stop();emit({type:'lost'})}}
  canvas.addEventListener('webglcontextlost',()=>{if(!closed){stop();emit({type:'lost'})}},{once:true});
  return {stop, set(data){
    const active=target.active;
    Object.assign(target,data);
    if(!target.active){cancel(tick);last=0;}
    else if(still||!active){frame(performance.now())}
  }};
}
if(typeof document==='undefined'){
 let room,pending={};
 self.onmessage=async ({data})=>{
   if(data.canvas){
    try{room=await createRoom(data.canvas,data.options,r=>self.postMessage(r));room.set(pending)}
    catch{self.postMessage({type:'lost'})}
   }else{Object.assign(pending,data);room?.set(data)}
 };
}else window.createReadingRoom=createRoom;
