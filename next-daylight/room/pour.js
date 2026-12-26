// The molten surface, its two outlets and the DNA are a single continuous path.
// All dimensions are in the same coordinate system as the portrait.
import * as T from 'three';
import {SPAN} from './relief';
import {ease,railPoint,TAU,PITCH,RADIUS} from './vertical.mjs';

const metalLight=`
varying vec3 normalEye,viewEye;
varying float heat,depth;
varying vec3 metal;
uniform float tick;
void main(){
  vec3 N=normalize(normalEye),V=normalize(viewEye);
  if(dot(N,V)<0.)N=-N;
  vec3 R=reflect(-V,N);
  float edge=pow(1.-max(dot(N,V),0.),3.);
  float strip=exp(-pow(abs(4.6*(R.x+.59)),2.))+.92*exp(-pow(abs(8.*(R.x-.55)),2.));
  float key=pow(max(dot(R,normalize(vec3(-.23,.77,.66))),0.),13.);
  float rim=pow(max(dot(R,normalize(vec3(.5,.11,-.62))),0.),8.);
  float glint=pow(max(dot(R,normalize(vec3(.46,.45,.8))),0.),51.);
  float diffuse=.18+.32*max(dot(N,normalize(vec3(.32,.64,.77))),0.);
  float light=1.48*strip+.63*rim+.22*edge;
  vec3 alloy=mix(metal,vec3(1.,.46,.073),heat);
  vec3 c=alloy*(diffuse+light+1.5*key+.32*heat);
  c+=vec3(1.,.85,.62)*(glint*3.+.16*strip+.23*edge);
  c+=vec3(.27,.56,.97)*pow(max(dot(R,normalize(vec3(-.87,.12,-.21))),0.),6.)*.58;
  c*=mix(.47,1.,smoothstep(-.87,.36,depth));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;

const vertex=`
uniform vec4 path;   // first turn, growing tip, radius scale, rotation
uniform float top,tick;
attribute float hand;
varying vec3 normalEye,viewEye,metal;
varying float heat,depth;
const float tau=6.28318530718;
const float pitch=${PITCH.toFixed(5)};
const float R=${RADIUS.toFixed(5)};
void main(){
  float s=mix(path.x,path.y,uv.y);
  float angle=path.w+tau*s;
  float dir=hand;
  vec3 radial=vec3(cos(angle),0.,sin(angle))*dir;
  vec3 crosswise=vec3(-sin(angle),0.,cos(angle))*dir;
  vec3 tangent=normalize(R*tau*crosswise-vec3(0.,pitch,0.));
  vec3 binormal=cross(radial,tangent);
  float phi=tau*uv.x;
  float flow=sin(9.3*s-3.46*tick+dir)+.5*cos(32.*s-4.4*tick+dir);
  float head=1.-smoothstep(.001,.32,s);
  float end=1.-smoothstep(0.,.19,path.y-s);
  float taper=smoothstep(0.,.033,path.y-s)*smoothstep(-.11,.06,s-path.x);
  float size=.069+.032*head+.016*end+.008*flow*(.38+.62*head);
  vec3 n=cos(phi)*radial+sin(phi)*binormal;
  vec3 c=vec3(0.,top-s*pitch*path.z,0.)+path.z*R*radial;
  vec3 point=c+path.z*(size*taper)*n;
  normalEye=normalMatrix*n;
  vec4 v=modelViewMatrix*vec4(point,1.);
  viewEye=-v.xyz;
  depth=radial.z;
  float current=pow(.5+.5*cos(10.*s-3.1*tick),12.);
  heat=clamp(.69*head+.94*end+.13*(1.+flow)+.38*current,0.,1.);
  metal=dir>0.?vec3(1.,.56,.136):vec3(1.,.789,.42);
  gl_Position=projectionMatrix*v;
}`;

// Several independently moving filaments from each cheek gather at each outlet.
// At the common end each bundle has the exact coordinates of the first turn.
const feeder=`
attribute vec3 source,destination;
attribute vec4 params;
uniform float tick;
varying vec3 normalEye,viewEye,metal;
varying float heat,depth;
void main(){
 float f=uv.y,phase=params.y;
 float arc=sin(3.14159265*f);
 float wave=sin(13.*f+phase-tick*4.3);
 float ripple=sin(22.*f-5.7*tick+phase*.87);
 vec3 axis=mix(source,destination,vec3(smoothstep(.025,1.,f),f,smoothstep(.0,.96,f)));
 axis.x+=arc*params.z*(1.+.14*wave);
 axis.z+=arc*.084*params.w;
 vec3 tangent=normalize(vec3((destination.x-source.x)*6.*f*(1.-f)+params.z*3.14159*cos(3.14159*f),
   min(-.001,destination.y-source.y),(destination.z-source.z)*6.*f*(1.-f)));
 vec3 across=normalize(cross(tangent,vec3(0.,0.,1.)));
 vec3 around=cross(across,tangent);
 float phi=6.28318530718*uv.x;
 vec3 n=cos(phi)*across+sin(phi)*around;
 float raw=params.x*mix(.86,1.,f)*max(.16,1.-.27*arc+.115*wave+.071*ripple);
 float r=mix(raw,params.x*.621,smoothstep(.77,.991,f));
 r*=smoothstep(0.,.18,f);
 vec4 point=modelViewMatrix*vec4(axis+r*n,1.);
 viewEye=-point.xyz;
 normalEye=normalMatrix*normalize(n+tangent*wave*.145);
 heat=.72+.225*wave;
 metal=vec3(1.,.65,.22);
 depth=.41+.38*cos(phi);
 gl_Position=projectionMatrix*point;
}`;

function tubes(count,steps,edges,shader,uniforms){
 const sheet=new T.PlaneGeometry(1,1,edges,steps);
 const g=new T.InstancedBufferGeometry();
 g.index=sheet.index;
 g.attributes=sheet.attributes;
 g.instanceCount=count;
 const material=new T.ShaderMaterial({
   side:T.DoubleSide,uniforms,vertexShader:shader,fragmentShader:metalLight
 });
 const mesh=new T.Mesh(g,material);
 mesh.frustumCulled=false;
 return mesh;
}
function instances(group,geo,material,n){
 const m=new T.InstancedMesh(geo,material,n);
 m.instanceMatrix.setUsage(T.DynamicDrawUsage);
 m.frustumCulled=false;
 group.add(m);
 return m;
}

export function pour(person,low){
 const group=new T.Group(),tick={value:0},path={value:new T.Vector4()},top={value:0};
 const rails=tubes(2,low?192:324,low?10:16,vertex,{tick,path,top});
 rails.name='Liquid double helix';
 rails.geometry.setAttribute('hand',new T.InstancedBufferAttribute(new Float32Array([1,-1]),1));
 group.add(rails);
 const n=low?10:16,spouts=tubes(n,low?15:25,low?8:12,feeder,{tick});
 group.add(spouts);
 function perStream(key,dim){
   const a=new T.InstancedBufferAttribute(new Float32Array(n*dim),dim).setUsage(T.DynamicDrawUsage);
   spouts.geometry.setAttribute(key,a);return a;
 }
 const sources=perStream('source',3),sinks=perStream('destination',3),params=perStream('params',4);
 const shine=new T.MeshStandardMaterial({color:0xffffff,metalness:.48,roughness:.22,emissive:0x2e1000,emissiveIntensity:.28});
 const sphere=new T.SphereGeometry(1,low?12:20,low?8:13);
 const bar=new T.CylinderGeometry(1,1,1,low?9:14);
 const pairs=56;
 const joints=instances(group,sphere,shine,2*pairs);
 const bases=instances(group,bar,shine,2*pairs);
 const cores=instances(group,sphere,shine,pairs);
 const drops=instances(group,sphere,shine,low?68:133);
 const caps=instances(group,sphere,shine,4);
 const red=0xb11b24,gold=0xffbb4b,pearl=0xfffae0,champagne=0xffdc95;
 const palette=[0xdb5837,0xffe3ae,0xeec06d,0xfffae3];
 const tint=new T.Color();
 for(let i=0;i<pairs;i++){
  for(let j=0;j<2;j++){
   joints.setColorAt(i*2+j,tint.setHex(j===0?gold:champagne));
   bases.setColorAt(i*2+j,tint.setHex(palette[(i*3+j*2+(i%3===0?1:0))%4]));
  }
  cores.setColorAt(i,tint.setHex(i%4===1?red:pearl));
 }
 for(let i=0;i<4;i++)caps.setColorAt(i,tint.setHex(gold));
 let seed=14253;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
 const streams=Array.from({length:n},(_,i)=>{
   const side=i%2,rank=i>>1;
   return {side,u:.5+(side?-1:1)*(rank===0 ? 0.15:.035+.218*random()),
    lift:rank===0?0:random()*.062-.021,phase:TAU*random(),bend:(random()-.5)*.142,
    size:rank===0 ? 0.096:.013+.027*random(),start:new T.Vector3(),end:new T.Vector3()};
 });
 const scatter=Array.from({length:drops.count},(_,i)=>{
   drops.setColorAt(i,tint.setHex(i%7?gold:pearl));
   return {lane:streams[i%n],phase:random(),wobble:random()*TAU,radius:.008+.027*random()**2};
 });
 const matrix=new T.Matrix4(),stretch=new T.Vector3(),rotation=new T.Quaternion();
 const direction=new T.Vector3(),up=new T.Vector3(0,1,0);
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 function bead(mesh,index,position,r,elongation=1){
   stretch.set(r,r*elongation,r);
   matrix.compose(position,rotation.identity(),stretch);
   mesh.setMatrixAt(index,matrix);
 }
 function halfRung(index,from,to,r){
   direction.subVectors(to,from);
   stretch.set(r,direction.length(),r);
   rotation.setFromUnitVectors(up,direction.normalize());
   c.lerpVectors(from,to,.5);
   matrix.compose(c,rotation,stretch);
   bases.setMatrixAt(index,matrix);
 }
 function update(t,frame){
  const {p,top:origin,unit,scale,start,turns,sink,melt}=frame;
  group.visible=p>.176&&start<turns&&p<.987;
  spouts.visible=p>.176&&p<.607;
  // The first droplets precede the first twist.
  if(spouts.visible)group.visible=true;
  if(!group.visible)return;
  tick.value=t;top.value=origin;
  path.value.set(start,turns,scale,frame.turn);
  rails.visible=turns>.0001;
  const born=ease(.215,.26,p);
  const tail=sink;
  const flow=ease(.184,.268,p)*(1-tail);
  let bars=0;
  for(let i=0;i<pairs;i++){
    const s=.047+i/10.75;
    const reveal=ease(s+.008,s+.099,turns)*ease(0,.04,s-start);
    if(reveal<.0001)continue;
    railPoint(frame,s,0,a);railPoint(frame,s,1,b);
    const r=scale*reveal;
    bead(joints,2*bars,a,r*.089);
    bead(joints,2*bars+1,b,r*.089);
    c.lerpVectors(a,b,.5);
    bead(cores,bars,c,r*.059);
    c.lerpVectors(a,b,.5*reveal);
    halfRung(2*bars,a,c,r*.038);
    c.lerpVectors(b,a,.5*reveal);
    halfRung(2*bars+1,b,c,r*.038);
    bars++;
  }
  joints.count=bases.count=bars*2;
  cores.count=bars;
  for(let j=0;j<2;j++){
    bead(caps,j,railPoint(frame,start,j,a),scale*(.058+.025*tail)*born);
    bead(caps,j+2,railPoint(frame,turns,j,b),scale*.081*born,1.22);
  }
  for(const obj of [joints,bases,cores,caps])obj.instanceMatrix.needsUpdate=true;

  drops.visible=spouts.visible;
  if(!spouts.visible)return;
  person.group.updateMatrixWorld(true);
  for(let i=0;i<n;i++){
    const item=streams[i];
    const v=.55+item.lift-.096*ease(.303,.554,p);
    const pos=person.flow.at(item.u,v,Math.min(melt,.772));
    item.start.set(pos[0]*SPAN,pos[1]*SPAN,pos[2]*SPAN-.021).applyMatrix4(person.group.matrixWorld);
    railPoint(frame,0,item.side,item.end);
    const length=ease(.174+.006*(i%5),.239+(i%4)*.004,p);
    item.end.lerp(item.start,1-length);
    item.start.lerp(item.end,tail);
    const width=unit*flow*item.size*ease(0,.19*unit,item.start.y-item.end.y);
    sources.setXYZ(i,item.start.x,item.start.y,item.start.z);
    sinks.setXYZ(i,item.end.x,item.end.y,item.end.z);
    params.setXYZW(i,width,item.phase,item.bend*unit,unit);
  }
  sources.needsUpdate=sinks.needsUpdate=params.needsUpdate=true;
  for(let i=0;i<scatter.length;i++){
    const drop=scatter[i],lane=drop.lane;
    const f=(drop.phase+t*.557+p*5.7)%1;
    const d=Math.min(1,f/.70)**2;
    if(f<.7){
      a.lerpVectors(lane.start,lane.end,d);
      const drift=Math.sin(d*Math.PI)*unit;
      a.x+=drift*.085*Math.sin(drop.wobble);
      a.z+=drift*(.18+.12*Math.cos(drop.wobble));
    }else railPoint(frame,Math.min(turns,(f-.7)*1.74),lane.side,a);
    const size=drop.radius*unit*flow*ease(0,.115,f)*(1-ease(.91,1,f));
    bead(drops,i,a,size,1+1.84*d*(1-ease(.6,.71,f)));
  }
  drops.instanceMatrix.needsUpdate=true;
 }
 return {group,update};
}
