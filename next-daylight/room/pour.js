import * as T from 'three';
import {strandPoint} from './helix';
import {SPAN} from './relief';

const {smoothstep:step}=T.MathUtils;
const vertexShader=`
attribute vec3 start,finish;
attribute vec4 params;
uniform float time;
varying vec3 n,eye;
varying float heat;
void main(){
  float f=uv.y, u=f*params.w, phase=params.y;
  float k=smoothstep(0.,1.,u);
  float wave=sin(time*3.2-8.5*u+phase);
  float rim=sin(3.14159*u);
  vec3 axis=mix(start,finish,vec3(k,u,k));
  axis.x+=rim*(params.z+.011*wave);
  axis.z+=rim*(.1+.02*cos(phase));
  float bulge=.75*exp(-pow(abs((f-.96)*19.),2.))+.65*exp(-pow(abs(f*8.),2.));
  float pulse=.15*wave+.1*cos(phase+9.*u-1.74*time)+.18*sin(phase*7.+18.*u-time*4.);
  float radius=params.x*max(.19,1.03-.6*rim+bulge+pulse)*smoothstep(0.,.13,f);
  float ang=6.2831853*uv.x;
  vec3 offset=vec3(cos(ang),0.,sin(ang));
  vec3 p=axis+offset*radius;
  vec3 tangent=normalize(vec3((finish.x-start.x)*6.*u*(1.-u)+params.z*3.14*cos(3.14*u),min(-.001,finish.y-start.y),(finish.z-start.z)*6.*u*(1.-u)));
  n=normalMatrix*normalize(offset-tangent*dot(offset,tangent)+vec3(0.,pulse*.36,0.));
  vec4 mv=modelViewMatrix*vec4(p,1.);
  eye=-mv.xyz;
  heat=.5+.5*wave;
  gl_Position=projectionMatrix*mv;
}`;
const fragmentShader=`
varying vec3 n,eye;
varying float heat;
void main(){
 vec3 N=normalize(n),V=normalize(eye);
 if(dot(N,V)<0.)N=-N;
 vec3 r=reflect(-V,N);
 float fres=pow(1.-max(dot(N,V),0.),3.);
 float strip=exp(-pow(abs((r.x+.58)*5.),2.))+.75*exp(-pow(abs((r.x-.48)*7.),2.));
 float glint=pow(max(dot(r,normalize(vec3(.36,.35,.8))),0.),23.);
 vec3 c=mix(vec3(.21,.057,.007),vec3(1.,.47,.079),.3+.26*r.y+.32*heat);
 c+=strip*vec3(1.58,.89,.32)+vec3(1.,.72,.42)*(glint*4.+fres*.9);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;

// Each stream follows a point on the simulated face and ends on one of the two
// rotating DNA rails. Droplets accelerate in free fall, then travel on that rail.
export function pour(person,chain,low){
 const group=new T.Group();
 const streams=low?11:17, segments=low?20:32;
 const sheet=new T.PlaneGeometry(1,1,low?8:14,segments);
 const channels=new T.InstancedBufferGeometry();
 channels.index=sheet.index;channels.attributes=sheet.attributes;channels.instanceCount=streams;
 function attribute(name,n){
   const a=new T.InstancedBufferAttribute(new Float32Array(streams*n),n).setUsage(T.DynamicDrawUsage);
   channels.setAttribute(name,a);return a;
 }
 const starts=attribute('start',3),ends=attribute('finish',3),params=attribute('params',4);
 const metal=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time:{value:0}},vertexShader,fragmentShader});
 const threads=new T.Mesh(channels,metal);threads.frustumCulled=false;
 group.add(threads);
 let seed=457;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 const lanes=Array.from({length:streams},(_,i)=>{
   const index=(i+.35+.3*rnd())/streams;
   const u=.255+index*.49;
   const rail=i%3===0?1:0;
   const s=.5+(index-.5)*.43+.02*(rnd()-.5);
   return {u,s,rail,delay:rnd()*.042,width:(i%4===1 ? .061 : .019+.019*rnd()),phase:rnd()*6.28,
    start:new T.Vector3(),end:new T.Vector3(),lift:rnd()*.065,bend:(rnd()-.5)*.084};
 });
 const count=low?108:216;
 const beads=new T.InstancedMesh(new T.SphereGeometry(1,low?8:12,low?6:9),
   new T.MeshStandardMaterial({color:0xffae37,emissive:0x84400a,metalness:.67,roughness:.19}),count);
 beads.frustumCulled=false;beads.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(beads);
 const seeds=Array.from({length:count},(_,i)=>({lane:lanes[i%streams],offset:rnd(),size:.009+.039*rnd()**2,phase:rnd()*6.283,travel:(rnd()-.5)*.56}));
 const a=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3(),matrix=new T.Matrix4();
 const ease=(a,b,x)=>step(x,a,b);
 function update(time,p,melt,dim){
  group.visible=p>.215&&p<.73;if(!group.visible)return;
  person.group.updateMatrixWorld(true);chain.group.updateMatrixWorld(true);
  const rail=(s,i,out)=>strandPoint(s,i,out).applyMatrix4(chain.rig.matrixWorld);
  const run=ease(.22,.32,p)*(1-ease(.531,.603,p)),size=dim;
  threads.visible=run>.001;metal.uniforms.time.value=time;
  for(const [i,l] of lanes.entries()){
   // Move the source back up over the cheeks as the lower material gives way.
   const v=.66-l.lift-.148*ease(.30,.545,p);
   const [x,y,z]=person.flow.at(l.u,v,Math.min(melt,.755));
   l.start.set(x*SPAN,y*SPAN,z*SPAN-.048).applyMatrix4(person.group.matrixWorld);
   rail(l.s,l.rail,l.end);
   const d=ease(.218+l.delay,.316+l.delay,p);
   const reach=1-ease(.526+l.delay,.591+l.delay,p);
   l.start.lerp(l.end,1-reach);
   const r=l.width*size*run*reach*ease(0,.27,l.start.y-l.end.y);
   starts.setXYZ(i,l.start.x,l.start.y,l.start.z);
   ends.setXYZ(i,l.end.x,l.end.y,l.end.z);
   params.setXYZW(i,r,l.phase,l.bend*size,d);
  }
  starts.needsUpdate=ends.needsUpdate=params.needsUpdate=true;
  for(let i=0;i<count;i++){
   const b=seeds[i],l=b.lane;
   const u=(b.offset+p*8.7+time*.46)%1;
   const fall=Math.min(1,u/.67)**2;
   const wrap=ease(.61,.96,u);
   const power=ease(.231,.335,p)*(1-ease(.54,.65,p));
   const inRail=ease(.505,.623,p);
   rail(T.MathUtils.clamp(l.s+b.travel*Math.max(wrap,inRail),0,1),l.rail,a);
   const f=Math.max(fall,inRail);
   const spread=(.092+.145*Math.sin(b.phase))*size*(1-f);
   a.lerp(l.start,1-f);
   a.x+=spread*Math.sin(2*u+b.phase);a.z+=spread*Math.cos(b.phase);
   const lift=1-ease(.59,.72,p);
   const r=b.size*size*ease(.222,.342,p)*lift*ease(0,.05,u)*(1-ease(.89,1,u));
   const stretch=1+power*2.25*fall*(1-wrap)*(1-inRail);
   scale.set(r/Math.sqrt(stretch),r*stretch,r/Math.sqrt(stretch));
   matrix.compose(a,q,scale);beads.setMatrixAt(i,matrix);
  }
  beads.instanceMatrix.needsUpdate=true;
 }
 return {group,update};
}
