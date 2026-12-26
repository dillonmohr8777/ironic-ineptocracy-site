import * as T from 'three';
import {protagonist} from './darnell';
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
// The camera never cuts. The subject passes through the scan and into the helix.
// The flag is already in the room behind him when the reader arrives.
export async function descent(low){
 const group=new T.Group(),person=await protagonist(low),air=atmosphere(),chain=helix(low),cloth=standard(false,low);
 const drops=rain(low),threads=strands(low);
 const actor=person.group,dna=chain.group,flag=cloth.group;
 group.add(air.group,actor,dna,flag,drops,threads);
 const paint=[];
 flag.traverse(o=>{if(o.isMesh){
   const m=o.material;
   if(m?.color)paint.push([m,m.color.clone()]);
 }});
 return {group,close:person.close,update(t,p,x,y,mode,aspect,small,look){
  const day=mode==='daylight';
  const first=smooth(.106,.386,p),last=smooth(.586,.889,p);
  const flash=Math.sin(first*Math.PI),span=aspect*6,anchor=small?0:span*.226;
  const upper=small?1.01:0;
  air.update(t,p,x,y,mode);
  const breathe=.5-.5*Math.cos(t*tau/4.57);
  const scale=(small?Math.min(.655,aspect*1.4):.965)+.008*breathe;
  actor.visible=first<.999;
  if(actor.visible){
    actor.scale.setScalar(scale*(1+first*.34));
    actor.position.set(anchor*(1-first*.37)+.046*Math.sin(.69*t),upper-.24+.024*Math.sin(t*1.38)-first*.4,first*1.64);
    actor.rotation.set(-.014+y*.046+.006*Math.sin(t*.88),.011+.03*Math.sin(t*.64)+x*.066+look*.087-first*.119,.005*Math.sin(t*.42));
    person.update(t,x,y,day,first,1-smooth(.55,1,first));
  }
  drops.visible=first<1;drops.material.uniforms.tick.value=t;
  drops.material.uniforms.a.value=(1-first)*(day?.23:.54);
  const energy=flash+.74*Math.sin(last*Math.PI);
  threads.visible=energy>.018;
  threads.material.uniforms.clock.value=t;threads.material.uniforms.phase.value=energy;
  threads.rotation.z=.44-.82*first+.5*last;
  threads.position.set(anchor*(1-2*first)*(1-last),upper,1.25);
  threads.scale.setScalar(.83+energy*.32);
  dna.visible=first>.03&&last<.98;
  if(dna.visible){
    chain.update(t,p);
    const grow=smooth(0,.83,first)*(1-smooth(.2,1,last));
    dna.scale.setScalar(Math.max(.01,grow*(small?.75:1.28)));
    dna.position.set(anchor*(1-2*first)+anchor*last,upper+Math.sin(t*.47)*.09,1.2-1.91*last+.62*flash);
    dna.rotation.set(-.22+y*.22,t*.136+p*5.9+x*.48+look*1.34,.49+.064*Math.sin(.6*t)-last*.72);
  }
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
