import * as T from 'three';
import {relief,beadpaint} from './relief';
import {atmosphere} from './atmosphere';
import {helix} from './helix';
import {standard} from './standard';

const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
const tau=2*Math.PI;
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
  r=pow(.5+.5*sin(10.*p.z+tick*1.8),4.)*.37;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`uniform float a;varying float r;void main(){gl_FragColor=vec4(.86,.91,.99,r*a);}`}));
 streaks.renderOrder=8;streaks.frustumCulled=false;
 return streaks;
}
function strands(low){
 const geo=new T.BufferGeometry(),coords=[];
 for(let i=0;i<(low?13:28);i++)for(let j=0;j<96;j++)coords.push(j/96,i,0,(j+1)/96,i,0);
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 uniforms:{phase:{value:0},clock:{value:0}},
 vertexShader:`uniform float clock,phase;varying float intensity;
 void main(){
  float u=position.x,i=position.y;
  float t=6.2831853*u*2.+i*.125+clock*.38;
  float x=cos(t)*(.46+i*.023)+(.5-phase)*sin(u*6.)*2.;
  float y=6.*(u-.5)+.06*cos(i*.39+u*8.+clock);
  float z=sin(t)*.92;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(x,y,z,1.);
  intensity=sin(u*3.14159)*(.34+.54*pow(.5+.5*sin(22.*u-i*.25-clock*2.),8.));
 }`,
 fragmentShader:`uniform float phase;varying float intensity;
 void main(){gl_FragColor=vec4(1.,.56,.29,intensity*phase*.68);}`});
 const lines=new T.LineSegments(geo,m);lines.frustumCulled=false;lines.renderOrder=9;return lines;
}
// The film has three movements. The scroll position is the only clock.
//   0.04 to 0.63  the portrait melts, jaw first and eyes last (a material point simulation, played back)
//   0.50 to 0.88  what ran off him climbs into the helix
//   0.86 to 1.00  the bleeding standard
// The older scenery was timed to a shorter film, so it reads the scroll through this map.
const film=[[0,0],[.06,.106],[.62,.386],[.82,.586],[.955,.889],[1,1]];
// Most of the scroll goes to the stretch where only his eyes are left.
const pace=[[.04,0],[.13,.15],[.24,.35],[.37,.52],[.51,.68],[.58,.88],[.64,1]];
function along(path,p){
 if(p<=path[0][0])return path[0][1];
 for(let i=1;i<path.length;i++){const [a,x]=path[i-1],[b,y]=path[i];if(p<=b)return x+(y-x)*(p-a)/(b-a)}
 return 1;
}
const warp=p=>along(film,p);
// Drops leave the skin where the simulation says they do, fall, and then rise onto the strands.
function gold(person,low){
 const n=low?46:120,{flow,shape}=person,cells=[];
 let seed=11;const rnd=()=>(seed=Math.imul(seed,48271)&2147483647)/2147483647;
 while(cells.length<n){
  const u=.1+rnd()*.8,v=.12+rnd()*.86;
  if(person.inside(u,v))cells.push({u,v,size:.018+.05*rnd()**2.2,delay:rnd()*.05,strand:cells.length%2,s:rnd(),spin:rnd()*tau});
 }
 const mesh=new T.InstancedMesh(new T.SphereGeometry(1,low?12:20,low?8:14),new T.ShaderMaterial({...beadpaint,transparent:true,uniforms:{cursor:{value:new T.Vector2()},a:{value:1}}}),n);
 mesh.frustumCulled=false;mesh.renderOrder=5;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const from=new T.Vector3(),to=new T.Vector3(),at=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3(),m=new T.Matrix4();
 return {mesh,update(t,melt,rise,opacity,actor,dna){
  mesh.visible=melt>.12&&opacity>.01;if(!mesh.visible)return;
  mesh.material.uniforms.a.value=opacity;actor.updateMatrixWorld();dna.updateMatrixWorld();
  for(let i=0;i<n;i++){
   const c=cells[i],leave=flow.leaves(c.u,c.v)+c.delay,age=(melt-leave)/.34;
   if(age<=0){scale.setScalar(0);m.compose(from,q,scale);mesh.setMatrixAt(i,m);continue}
   const e=flow.at(c.u,c.v,Math.min(1,leave));
   from.set(e[0]*4.48,e[1]*4.48,e[2]*4.48+.06).applyMatrix4(actor.matrixWorld);
   const drop=Math.min(age,1.4);from.y-=2.9*drop*drop;from.x+=.05*Math.sin(t*1.4+c.spin);
   const y=(c.s-.5)*5.6,a=2.76+(c.s-.5)*1.48*tau+c.strand*2.48+t*.24;
   to.set(Math.cos(a)*1.1,y,Math.sin(a)*1.1).applyMatrix4(dna.matrixWorld);
   const k=smooth(.05+.4*c.s,.55+.45*c.s,rise);
   at.lerpVectors(from,to,k);at.z+=Math.sin(k*Math.PI)*1.1;at.x+=Math.sin(k*Math.PI)*.5*Math.cos(c.spin);
   const fast=Math.min(.9,drop*1.3)*(1-k),r=c.size*(1-.25*k)*Math.min(1,age*6)*(1-smooth(.82,1,rise));
   scale.set(r*(1-.35*fast),r*(1+1.7*fast),r*(1-.35*fast));m.compose(at,q,scale);mesh.setMatrixAt(i,m);
  }
  mesh.instanceMatrix.needsUpdate=true;
 }};
}
export async function descent(low){
 const group=new T.Group(),person=await relief('darnell-b',{low,melt:true,backdrop:false}),air=atmosphere(),chain=helix(low),cloth=standard(false,low);
 const drops=rain(low),threads=strands(low),beads=gold(person,low);
 const actor=person.group,dna=chain.group,flag=cloth.group;
 group.add(air.group,actor,dna,flag,drops,threads,beads.mesh);
 const paint=[];
 flag.traverse(o=>{if(o.isMesh){
   const m=o.material;
   if(m?.color)paint.push([m,m.color.clone()]);
 }});
 return {group,close:person.close,update(t,p,x,y,mode,aspect,small,look){
  const day=mode==='daylight',old=warp(p);
  const melt=along(pace,p);
  const first=smooth(.106,.386,old),last=smooth(.586,.889,old),rise=smooth(.5,.7,p);
  const flash=Math.sin(first*Math.PI),span=aspect*6,anchor=small?0:span*.226,upper=small?1.01:0;
  air.update(t,old,x,y,mode);
  const breathe=.5-.5*Math.cos(t*tau/4.57);
  const scale=(small?Math.min(.72,aspect*1.5):1.06)+.006*breathe;
  actor.visible=p<.69;
  if(actor.visible){
    const push=smooth(.02,.5,p);
    actor.scale.setScalar(scale*(1+push*.13));
    actor.position.set(anchor*(1-.05*push)+.03*Math.sin(.69*t),upper-.3+.018*Math.sin(t*1.38)+(small?0:.1*push),.25*push);
    actor.rotation.set(y*.09+.006*Math.sin(t*.88),.02+.03*Math.sin(t*.64)+x*.2+look*.34-push*.1,.004*Math.sin(t*.42));
    person.update(t,x,y,day,{melt,opacity:1-smooth(.585,.68,p),gild:smooth(.12,.5,p)});
  }
  drops.visible=first<1;drops.material.uniforms.tick.value=t;
  drops.material.uniforms.a.value=(1-first)*(day?.23:.54);
  const energy=smooth(.44,.58,p)*(1-smooth(.66,.8,p))+.74*Math.sin(last*Math.PI);
  threads.visible=energy>.018;
  threads.material.uniforms.clock.value=t;threads.material.uniforms.phase.value=energy;
  threads.rotation.z=.44-.82*first+.5*last;
  threads.position.set(anchor*(1-2*rise)*(1-last),upper,1.25);
  threads.scale.setScalar(.83+energy*.32);
  dna.visible=rise>.02&&last<.98;
  if(dna.visible||beads.mesh.visible||melt>.12){
    chain.update(t,old);
    const grow=smooth(.1,.95,rise)*(1-smooth(.2,1,last));
    dna.scale.setScalar(Math.max(.01,grow*(small?.75:1.28)));
    dna.position.set(anchor*(1-2*rise)+anchor*last,upper+Math.sin(t*.47)*.09,1.2-1.91*last+.3*flash);
    dna.rotation.set(-.22+y*.22,t*.136+old*5.9+x*.48+look*1.34,.49+.064*Math.sin(.6*t)-last*.72);
  }
  beads.update(t,melt,rise,1-smooth(.74,.82,p),actor,dna);
  flag.visible=first<.97||last>.01;
  if(flag.visible){
    const arrival=1-smooth(.15,.97,first);
    const distance=arrival+smooth(.01,.72,last);
    const s=arrival*(small?1.19:Math.max(2.0,aspect*1.55))+(small?.45:Math.min(1.35,aspect*.55))*last;
    flag.scale.setScalar(s);flag.position.set((small?.05:span*.39)*arrival+anchor*last,upper+.27*arrival+.07*Math.sin(t*.7),-3.22+3.35*last);
    flag.rotation.set(.03+y*.28,-.48+.19*last+x*.18+look*.32,.34-.21*last);
    cloth.update(t,.28+.2*Math.abs(x)+.22*last);
    for(const [m,color] of paint)m.color.copy(color).multiplyScalar((day?.49:.12)+last*.86);
    flag.visible=distance>.02;
  }
 }};
}
