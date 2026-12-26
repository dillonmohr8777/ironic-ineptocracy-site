import * as T from 'three';
import {figure} from './figure';
import {atmosphere} from './atmosphere';
import {verticalPose} from './vertical.mjs';
import {standard} from './standard';

const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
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

// One tracking shot. Keep the sitter, the two streams and the completed
// molecule in the same local coordinates for both directions of scrolling.
export async function descent(low,centred=false){
 const group=new T.Group(),person=await figure(low);
 const air=atmosphere(),cloth=standard(false,low),drops=rain(low);
 const actor=person.mesh,flag=cloth.group;
 group.add(air.group,actor,flag,drops);
 const paint=[];
 flag.traverse(o=>{
  if(o.isMesh&&o.material?.color){
   o.material.transparent=true;
   o.renderOrder=-2;
   paint.push([o.material,o.material.color.clone(),o.material.opacity]);
  }
 });
 return {group,close:person.close,update(t,p,x,y,mode,aspect,small,look,h){
  const day=mode==='daylight';
  const frame=verticalPose(p,aspect,small,centred,h);
  frame.turn+=.126*Math.sin(.72*t)+.18*x+.52*look+frame.dive*.32*Math.sin(.43*t);
  const {compact,spill,exit}=frame;
  air.update(t,p,x,y,mode);
  person.update(t,frame,x,look,day);
  drops.visible=!day&&p<.415;drops.material.uniforms.tick.value=t;
  drops.material.uniforms.a.value=(1-spill)*(day ? .18 : .47);
  const arrival=1-smooth(.022,.191,p);
  flag.visible=arrival>.001||exit>.001;
  if(flag.visible){
    const s=arrival>0 ? (compact?1.15:centred?1.86:Math.max(1.85,aspect*1.48))
      : (compact ? .48:Math.min(1.32,aspect*.67))*(.57+.43*exit);
    flag.scale.setScalar(s);
    flag.position.set(0,(compact ? .68:0)+.21*arrival+.061*Math.sin(t*.7)-(exit>0 ? 1.8*(1-exit) : 0),-3.22+3.35*exit);
    flag.rotation.set(.03+y*.28,-.48+.19*exit+x*.18+look*.32,.34-.21*exit);
    cloth.update(t,.28+.2*Math.abs(x)+.22*exit);
    for(const [m,color,opacity] of paint){
      m.color.copy(color).multiplyScalar((day ? .43 : .092)+exit*.87);
      m.opacity=opacity*(arrival+exit);
    }
  }
 }};
}
