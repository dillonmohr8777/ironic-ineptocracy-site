import * as T from 'three';
import {figure} from './figure';
import {atmosphere} from './atmosphere';
import {standard} from './standard';
import {skin,cell,company,ground} from './cell';
import {lens} from './lens';
import {grain,SUN,MOON} from './gel';
import {MARK as M,SMALL,ramp,pose,cellPath,lensPose,bondTurns,bearing,iris,racked} from './shot.mjs';
import {RADIUS} from './vertical.mjs';

const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),bell=(v,w)=>Math.exp(-(v/w)*(v/w));
function rain(low){
 let seed=73;
 const rnd=()=> (seed=Math.imul(seed,16807)>>>0)/4294967296;
 const vertices=[];
 for(let i=0;i<(low?150:410);i++){
   const x=rnd()*19-9.5,y=rnd()*12-6,z=-3+rnd()*5;
   const len=.025+rnd()*.13;
   vertices.push(x,y,z,x+.016,y+len,z);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 const streaks=new T.LineSegments(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tick:{value:0},a:{value:1}},
 vertexShader:`uniform float tick;varying float r;void main(){
  vec3 p=position;float speed=2.+p.z*.22;
  p.y=mod(p.y-tick*speed+6.,12.)-6.;
  p.x+=sin(tick+p.z)*.08;
  r=pow(max(0.,.5+.5*sin(10.*p.z+tick*1.8)),4.)*.37;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`uniform float a;varying float r;void main(){gl_FragColor=vec4(.86,.91,.99,r*a);}`}));
 streaks.renderOrder=8;streaks.frustumCulled=false;
 return streaks;
}

// One tracking shot. Keep the sitter, the two streams and the completed
// molecule in the same local coordinates for both directions of scrolling.
// Steady leaves out the lens's own motion blur, for films that expose each frame several times.
export async function descent(low,centred=false,{still=false,steady=false}={}){
 const group=new T.Group(),noise=grain(),person=await figure(low,noise,{closeUps:still});
 const air=atmosphere(),cloth=standard(false,low),drops=rain(low);
 // The world inside his skin is built after the first picture is up.
 let patch,hero,others,backdrop;
 function build(){
  if(hero)return;
  patch=skin(low,noise);hero=cell(low,patch.walls,noise);others=company(low,noise);backdrop=ground(noise);
  for(const o of [backdrop.mesh,patch.group,others.mesh,hero.group]){o.visible=false;group.add(o)}
 }
 const actor=person.mesh,flag=cloth.group;
 group.add(air.group,actor,flag,drops);
 if(still)build();
 const paint=[];
 flag.traverse(o=>{
  if(o.isMesh&&o.material?.color){
   o.material.transparent=true;
   o.renderOrder=-2;
   paint.push([o.material,o.material.color.clone(),o.material.opacity]);
  }
 });
 const eye=new T.PerspectiveCamera(33.398,1,.1,60),v=new T.Vector3(),z=new T.Vector3(0,0,1),sun=new T.Vector3();
 // The clear stretch of DNA faces the lens when it arrives.
 const facing=new T.Quaternion().setFromUnitVectors(z,v.set(...bearing(M.strand+6))),tumble=new T.Quaternion(),rest=new T.Quaternion(),axis=new T.Vector3(.35,.25,.90).normalize();
 let frame,shot,mode,look,optics,refused=false,before,when=0,rush=0,fell=0,lastFall=0;
 // Where the lens is, in the cell's own space. It drives refraction and parts the pigment.
 function see(camera,distance,fov,width,height){
  const k=hero.uniforms;
  k.view.value.set(width,height);k.disc.value=.5*frame.radius/(distance*Math.tan(fov*Math.PI/360));
  hero.group.updateMatrixWorld(true);k.eyeL.value.copy(hero.group.worldToLocal(v.copy(camera.position)));
 }
 return {group,close(){
  person.close();patch?.close();hero?.close();others?.close();optics?.close();noise.dispose();
 },update(t,p,x,y,tone,aspect,small,yaw,h){
  mode=tone;
  const day=mode==='daylight';
  frame=pose(p,aspect,small,centred,h);
  const s=frame.s;
  frame.hold=ramp(M.push,M.face,s);
  // Idle sway goes still while the lens is close, or the cell would swing out of frame.
  const idle=1-.88*ramp(M.push,M.face,s)*(1-ramp(M.settle,M.anatomy,s));
  frame.turn+=(.126*Math.sin(.72*t)+.18*x+.52*yaw)*idle+frame.dive*.32*Math.sin(.43*t)*(s>M.dock?ramp(M.settle,M.anatomy,s):1);
  const {compact,spill,exit}=frame,m=frame.p;
  air.update(t,m,x,y,mode,small||centred||h<=510||still ? 0 : 1-ramp(0,115,s));
  const U=person.uniforms;
  U.calm.value=ramp(M.push,M.push+56,s);U.skinFade.value=ramp(M.tissue-8,M.tissue+8,s);
  const seat=(frame.radius+.0205*frame.scale)/(RADIUS*frame.scale);
  U.gap.value=seat*(1+.85*(1-ramp(M.dock-12,M.dock+1,s)));
  U.pulse.value=frame.pulse;
  frame.tissue=ramp(M.skin-8,M.tissue-10,s);
  U.shy.value=1.4+1.5*ramp(M.release,M.chase,s)*(1-ramp(M.dive,M.dock-20,s))+5.6*ramp(M.face-10,M.cheek,s)*(1-ramp(M.release-2,M.chase,s));
  const home=person.update(t,frame,x,yaw,day);
  rest.setFromUnitVectors(z,person.lean(day));
  const path=cellPath(frame,home),R=frame.radius;
  shot=lensPose(frame,path.position,{aspect,compact:small,centred,x,y,look:yaw,t});
  U.cellP.value.set(...path.position);U.eyeP.value.set(...shot.position);
  U.clearing.value=R*1.75*ramp(M.release-4,M.release+12,s)*(1-ramp(M.dock-36,M.dock-14,s));

  const far=shot.distance/R;
  if(!hero&&s>M.push)build();
  if(hero){
  // The patch of skin it lives in.
  const inSkin=s>M.skin-34&&s<M.dive-8;
  patch.group.visible=inSkin;
  if(inSkin){
   const k=patch.uniforms;
   patch.group.position.set(...home);patch.group.scale.setScalar(SMALL);patch.group.quaternion.copy(rest);
   k.day.value=day?1:0;k.s.value=s;k.tick.value=t;
   k.open.value=frame.tissue;k.strain.value=ramp(M.leave,M.release+6,s);
   patch.threads.offset.value.set(...path.position.map((a,i)=>(a-home[i])/SMALL)).applyQuaternion(tumble.copy(rest).invert());
   patch.threads.tear.value=path.sag;
  }
  // The cell.
  const shown=s>M.skin-8&&exit<.995;
  hero.group.visible=shown;
  if(shown){
   const k=hero.uniforms,gone=ramp(.22,.62,frame.leave-bondTurns(frame));
   hero.group.position.set(...path.position);hero.group.scale.setScalar(R*(1-gone)+1e-7);
   hero.group.quaternion.setFromAxisAngle(axis,3.4*ramp(M.release+6,M.dock-6,s)).premultiply(tumble.identity().slerp(rest,1-ramp(M.release+6,M.dive,s)));
   k.open.value=ramp(M.skin-4,M.tissue-8,s);
   hero.inside.visible=far<48&&k.open.value>.02;hero.inside.scale.setScalar(Math.max(.001,k.open.value));hero.inside.quaternion.copy(facing).multiply(tumble.setFromAxisAngle(z,.05*Math.sin(.21*t)));
   k.day.value=day?1:0;k.s.value=s;k.tick.value=t;k.radius.value=R;
   k.loose.value=ramp(M.release-6,M.release+18,s);
   k.tear.value=ramp(M.release-24,M.release-1,s)*(1-ramp(M.release+2,M.release+22,s));
   k.wobble.value=(s>M.release?Math.exp(-(s-M.release)/34)*ramp(M.release,M.release+6,s):0)+(s>M.dock?.75*Math.exp(-(s-M.dock)/11):0);
   k.seated.value=ramp(M.dock-6,M.dock+4,s);
   k.glow.value=(.10*ramp(M.chase,M.dive,s)+.26*ramp(M.dock-12,M.dock+2,s)+(s>M.dock-4?.40*bell(s-M.dock-1,9):0)+.16*ramp(M.settle,M.anatomy,s))*(1-gone);
   k.clean.value=ramp(M.release+8,M.chase+18,s);
   k.near.value=clamp(1.6-far/22);k.part.value=ramp(M.cell+6,M.nucleus,s)*(1-ramp(M.leave,M.out,s));
   k.twist.value=.42*t+(s-M.nucleus)*.030;
   hero.halo.visible=k.glow.value>.01;
  }
  // What falls with it.
  {const step=t-when;fell=!steady&&step>1e-4&&step<.3?(path.fall-lastFall)/step:0;lastFall=path.fall}
  const falling=ramp(M.release+1,M.release+16,s)*(1-ramp(M.dock-52,M.dock-18,s));
  others.mesh.visible=falling>.004;
  if(others.mesh.visible){
   const k=others.uniforms;others.mesh.position.set(...path.position);others.mesh.scale.setScalar(R);
   k.day.value=day?1:0;k.tick.value=t;k.amount.value=falling;k.travel.value=118*Math.pow(path.fall,1.25)+t*.5;k.dyed.value=ramp(M.chase,M.dive,s);k.streak.value=clamp(Math.abs(fell)*2.6,0,3.2);
   k.eyeR.value.set(...shot.direction).multiplyScalar(far);
  }
  }
  drops.visible=!day&&m<.415;drops.material.uniforms.tick.value=t;
  drops.material.uniforms.a.value=(1-spill)*(day ? .18 : .47);
  flag.visible=exit>.001;
  if(flag.visible){
    const k=(compact ? .48:Math.min(1.32,aspect*.67))*(.57+.43*exit);
    flag.scale.setScalar(k);
    flag.position.set(0,(compact ? .68:0)+.061*Math.sin(t*.7)-1.8*(1-exit),-3.22+3.35*exit);
    flag.rotation.set(.03+y*.28,-.48+.19*exit+x*.18+yaw*.32,.34-.21*exit);
    cloth.update(t,.28+.2*Math.abs(x)+.22*exit);
    for(const [k,color,opacity] of paint){
      k.color.copy(color).multiplyScalar((day ? .43 : .092)+exit*.87);
      k.opacity=opacity*exit;
    }
  }
  // How it is photographed.
  const log=Math.log(shot.distance),dt=t-when,moved=before===undefined?0:log-before;
  rush=!steady&&dt>1e-4&&dt<.3?clamp(moved/dt/48*.62,-.085,.085):0;before=log;when=t;
  const q=(1.13-far)/.26,through=s>M.enter-10&&s<M.out&&q>0&&q<1?q:0;
  look={amount:frame.cine,day:day?1:0,tick:t,speed:rush,blur:iris(s),
   focus:shot.distance*(s>M.cell&&s<M.release?racked(s):1)-R*.12*ramp(M.tissue,M.cell,s)*(1-ramp(M.enter,M.nucleus,s)),
   threshold:day?1.05:.62,glow:day?.30:.46,
   shafts:(day?.30:.46)*(.35*ramp(M.tissue,M.cell,s)*(1-ramp(M.cell,M.enter,s))+ramp(M.leave+6,M.release-4,s)*(1-ramp(M.chase,M.dive,s))),
   shaftTint:day?[1.,.74,.42]:[.42,.62,1.],flash:(s>M.dock-3?.085*bell(s-M.dock,4.5):0)+.05*through*(1-through)*4,ripple:through,dark:1,
   centre:[shot.axis[0],1-shot.axis[1]],sun:[.5,.5]};
 },
 // Compile the close shaders while the reader is still on the first passage.
 prepare(renderer,scene,width,height){
  build();
  if(!optics&&!refused){optics=lens(renderer,low);refused=!optics}
  optics?.warm(scene,eye,width,height,person.closeMaterials());
 },render(renderer,scene,camera,w,h,width,height){
  const s=frame.s;
  if(!(s>M.push&&s<M.anatomy)){
   if(hero){backdrop.mesh.visible=false;hero.uniforms.hasMist.value=0;if(hero.group.visible)see(camera,camera.position.z,camera.fov,width,height)}
   renderer.render(scene,camera);return;
  }
  eye.fov=shot.fov;eye.aspect=w/h;eye.near=Math.max(1e-5,shot.distance*.018);eye.far=60;
  eye.setViewOffset(w,h,(.5-shot.axis[0])*w,(.5-shot.axis[1])*h,w,h);
  eye.position.set(...shot.position);
  eye.up.set(Math.sin(shot.roll),Math.cos(shot.roll),0);
  // Looking almost straight down, keep the horizon tied to the heading.
  const steep=Math.abs(shot.direction[1]);
  if(steep>.6){const k=ramp(.6,.97,steep);eye.up.lerp(v.set(-shot.direction[0],0,-shot.direction[2]).normalize().multiplyScalar(Math.sign(shot.direction[1])),k).normalize()}
  eye.lookAt(...shot.target);eye.updateMatrixWorld();
  if(!optics&&!refused){optics=lens(renderer,low);refused=!optics}
  const parts=group.children,wanted=parts.map(o=>o.visible),show=test=>parts.forEach((o,i)=>{o.visible=wanted[i]&&test(o)});
  const cover=ramp(M.skin+4,M.tissue+6,s)*(1-ramp(M.release+10,M.dive-10,s));
  wanted[parts.indexOf(backdrop.mesh)]=cover>.002;
  const day=mode==='daylight'?1:0;
  backdrop.uniforms.cover.value=cover;backdrop.uniforms.day.value=day;backdrop.uniforms.tick.value=look.tick;backdrop.aim(eye);
  const k=hero.uniforms;
  see(eye,shot.distance,shot.fov,width,height);
  sun.set(...(day?SUN:MOON)).multiplyScalar(8).add(eye.position).project(eye);
  look.sun=[clamp(sun.x*.5+.5,-1,2),clamp(sun.y*.5+.5,-1,2)];
  if(sun.z>1)look.shafts=0;
  // The threads are drawn with the cell, so it never bends their own highlights into it.
  const drawWorld=()=>{patch.sheet.visible=true;patch.strings.visible=false;show(o=>o!==air.group&&o!==hero.group);renderer.render(scene,eye)};
  const drawCell=wanted[parts.indexOf(hero.group)]?mist=>{k.mist.value=mist;k.hasMist.value=mist?1:0;patch.sheet.visible=false;patch.strings.visible=true;show(o=>o===hero.group||o===patch.group);renderer.render(scene,eye);k.mist.value=null;patch.sheet.visible=true}:null;
  const drawSky=()=>{show(o=>o===air.group);renderer.render(scene,camera)};
  if(optics)optics.expose({camera:eye,width,height,drawSky,drawWorld,drawCell,look});
  else{
   // No float targets on this device: the same take without the glass.
   const auto=renderer.autoClear;drawSky();renderer.autoClear=false;renderer.clearDepth();drawWorld();k.hasMist.value=0;drawCell?.(null);renderer.autoClear=auto;
  }
  parts.forEach((o,i)=>{o.visible=wanted[i]});
 }};
}
