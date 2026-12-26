import * as T from 'three';
import {relief} from './relief';
import {pour} from './pour';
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
// The same time is used for camera, surface simulation and metal transfer.
// Keep the jaw and both rails in view for two full passages of the story.
const pace=[[0,0],[.055,.055],[.154,.31],[.235,.465],[.31,.54],[.42,.595],[.49,.64],[.534,.713],[.56,.826],[.60,.976],[.63,1]];
function along(path,p){
 for(let i=1;i<path.length;i++){
   const [a,x]=path[i-1],[b,y]=path[i];
   if(p<=b)return x+(y-x)*(p-a)/(b-a);
 }
 return 1;
}
const mix=T.MathUtils.lerp;
export async function descent(low){
 const group=new T.Group(),person=await relief('darnell-b',{low,melt:true,backdrop:false}),air=atmosphere(),chain=helix(low),cloth=standard(false,low);
 const drops=rain(low),metal=pour(person,chain,low);
 const actor=person.group,dna=chain.group,flag=cloth.group;
 group.add(air.group,actor,dna,flag,drops,metal.group);
 const paint=[];
 flag.traverse(o=>{if(o.isMesh&&o.material?.color)paint.push([o.material,o.material.color.clone()])});
 return {group,close:person.close,update(t,p,x,y,mode,aspect,small,look){
  const day=mode==='daylight',melt=along(pace,p);
  const phone=small;
  const zoom=smooth(.035,.149,p)*(1-smooth(.167,.297,p));
  const spill=smooth(.158,.338,p),pouring=smooth(.196,.318,p);
  const finish=smooth(.512,.615,p),turn=smooth(.51,.676,p);
  const study=smooth(.687,.81,p),last=smooth(.835,.97,p);
  const side=1-2*zoom-2*turn+2*study-2*last;
  const anchor=phone?0:6*aspect*.233;
  const center=anchor*side;
  const mobileScale=Math.min(1,aspect/.46);
  const breathe=.5-.5*Math.cos(t*tau/4.57);
  const stageScale=phone?Math.min(.71,aspect*1.41):Math.min(1.035,aspect*.67);
  const castScale=phone ? 0.506*mobileScale:Math.min(.91,aspect*.63);
  const scale=mix(stageScale,castScale,spill)+.003*breathe;
  air.update(t,p,x,y,mode);
  actor.visible=p<.612;
  if(actor.visible){
    const actorY=phone?mix(.53,1.18,spill):mix(-.417,.265,spill);
    actor.scale.setScalar(scale*(1+.245*zoom));
    actor.position.set(center-.08*zoom+.012*Math.sin(.69*t),actorY-.32*zoom+.014*Math.sin(t*1.38),.46*zoom);
    actor.rotation.set(y*.077+.004*Math.sin(t*.88),.015+.024*Math.sin(t*.64)+x*.128+look*.31-.23*zoom,.018*zoom);
    person.uniforms.landing.value=mix(-7,phone ? 0.265:-1.01,pouring)+.23*finish;
    person.update(t,x,y,day,{melt,opacity:1-smooth(.547,.602,p),gild:smooth(.243,.596,p)*.91});
  }
  drops.visible=p<.32;drops.material.uniforms.tick.value=t;
  drops.material.uniforms.a.value=(1-spill)*(day ? 0.18:.47);

  // The helix enters at full width from directly below the sitter. The camera
  // follows the falling metal down, past the upper strand and into a macro view.
  dna.visible=p>.172&&p<.974;
  if(dna.visible){
    const contact=phone ? 0.485*mobileScale:Math.min(.84,aspect*.565);
    const macro=phone?Math.min(.93,aspect*1.64):Math.min(1.36,aspect*.88);
    const radius=mix(contact,macro,turn)*(1+.18*study);
    dna.scale.setScalar(radius);
    const bed=phone ? 0.045:-1.56;
    const base=mix(-4.74,bed,pouring);
    dna.position.set(center,mix(base,phone ? 0.93:-.28,turn)+.095*Math.sin(t*.47)*turn+.37*study+4.95*last,
      .37+.5*turn+.54*study-.6*last);
    // Rotate the entire axis in screen space. Axial spin stays in the inner rig.
    dna.rotation.set(-.067+y*.093+turn*.14,x*.085+look*.15,-1.375-.053*Math.sin(.48*t)+1.81*turn-.68*study+.64*last);
    chain.update(t,p);
  }
  metal.update(t,p,melt,phone ? 0.69:1);

  const arrival=1-smooth(.016,.156,p);
  flag.visible=arrival>.001||last>.001;
  if(flag.visible){
    const s=arrival*(phone?1.15:Math.max(1.85,aspect*1.52))+(phone ? 0.48:Math.min(1.32,aspect*.67))*last;
    flag.scale.setScalar(s);
    flag.position.set((phone?0:6*aspect*.39*side)*arrival-anchor*last, (phone ? 0.68:0)+.24*arrival+.061*Math.sin(t*.7)-1.8*(1-last)*(1-arrival),-3.22+3.35*last);
    flag.rotation.set(.03+y*.28,-.48+.19*last+x*.18+look*.32,.34-.21*last);
    cloth.update(t,.28+.2*Math.abs(x)+.22*last);
    for(const [m,color] of paint)m.color.copy(color).multiplyScalar((day ? 0.43:.092)+last*.87);
  }
 }};
}
