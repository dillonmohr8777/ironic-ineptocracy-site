// A cell leaves precisely when the matching region in the surface opens.
// Both layers read the same release stamp and the same 3D costume coordinates.
import * as T from 'three';
import {picture,bytes} from './relief';
import {suit} from './body.mjs';
import {common,photograph,outline,cellVertex,cellFragment} from './pour';
import {TARGET,BOND} from './shot.mjs';
import {grain} from './gel';

const surfaceVertex=common+`
varying vec2 tex;
varying vec3 norm,eye;
void main(){
  tex=uv;
  vec3 n=normal;
  n.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*n.xz;
  norm=normalMatrix*n;
  vec4 view=modelViewMatrix*vec4(body(position),1.);
  eye=-view.xyz;
  gl_Position=projectionMatrix*view;
}`;
const surfaceFragment=common+photograph+`
uniform sampler2D atlas;
uniform float day,total,calm,skinFade;
varying vec2 tex;
varying vec3 norm,eye;
#ifdef CLOSE
${outline}
#endif
void main(){
  vec2 px=vec2(tex.x*887.,(1.-tex.y)*1774.);
  vec4 color=photograph(px,max(length(dFdx(px)),length(dFdy(px))));
  float rank,seam;
#ifdef CLOSE
  seam=owner(px,rank);
  seam=1.-smoothstep(.10,.95,seam);
#else
  vec2 cell=texture2D(atlas,vec2(tex.x,1.-tex.y)).rg;
  float address=dot(floor(cell*255.+.5),vec2(256.,1.));
  rank=(floor(address*.25)+.5)/total;
  seam=mod(address,4.)/3.;
#endif
  float age=progress-leaves(rank,px);
  if(color.a<.065||age>=0.)discard;
  vec3 N=normalize(norm),V=normalize(eye);
  float rim=pow(max(0.,1.-abs(dot(N,V))),2.2);
  float key=max(dot(N,normalize(vec3(-.24,.52,.81))),0.);
  vec3 dye=mix(ruby,cobalt,smoothstep(.20,.79,tex.x));
  vec3 rgb=color.rgb*(1.02+.17*day+.21*key)+rim*.014*dye;
  // A fine membrane appears around each living cell before it separates.
  // His face stays whole until the edge actually reaches it.
  float still=calm*(1.-smoothstep(262.,330.,px.y));
  float activeCell=mix(smoothstep(-.088,-.004,age),.55*smoothstep(-.0042,-.0004,age),still);
  float membrane=seam*activeCell;
  rgb=mix(rgb,rgb*.68+dye*.045,activeCell);
  rgb+=membrane*mix(.08*dye+vec3(.36,.41,.46)*smoothstep(-.056,0.,age),mix(vec3(.20,.24,.32),vec3(.62,.40,.22),day),still);
  float hush=skinFade*(1.-smoothstep(5.,9.,length(px-spot)));
  if(hush>.995)discard;
  gl_FragColor=vec4(rgb,color.a*(1.-hush));
  #include <colorspace_fragment>
}`;

// The seeds that cut him into cells, repeated here so an edge is exact at any size.
const WIDE=99,TALL=198;
function sites(records,count){
 let seed=17294;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
 const data=new Float32Array(WIDE*TALL*4);
 for(let id=0;id<WIDE*TALL;id++){
  data[4*id]=(id%WIDE+.13+.74*rand())*9+.5;data[4*id+1]=(Math.floor(id/WIDE)+.13+.74*rand())*9+.5;
  data[4*id+2]=-1;data[4*id+3]=rand();rand();
 }
 for(let k=0;k<count;k++){
  const [x,y]=records(k),c=Math.floor(x/9),r=Math.floor(y/9);let best=1e9,id=-1;
  for(let v=Math.max(0,r-2);v<=Math.min(TALL-1,r+2);v++)for(let u=Math.max(0,c-2);u<=Math.min(WIDE-1,c+2);u++){
   const i=v*WIDE+u,d=(data[4*i]-.5-x)**2+(data[4*i+1]-.5-y)**2;if(d<best){best=d;id=i}
  }
  data[4*id+2]=(k+.5)/count;
 }
 const t=new T.DataTexture(data,WIDE,TALL,T.RGBAFormat,T.FloatType);t.needsUpdate=true;return t;
}

async function wardrobe(name,low){
 const base='/relief/darnell-'+name;
 const [texture,data]=await Promise.all([picture(base+'.webp'),bytes(base+'-cells.bin')]);
 const view=new DataView(data.buffer,data.byteOffset,data.byteLength);
 const count=view.getUint32(0,true),offset=8+count*12;
 if(count<1||offset+887*1774*2!==data.length)throw Error('Invalid cell map');
 const atlas=new T.DataTexture(data.subarray(offset),887,1774,T.RGFormat);
 atlas.needsUpdate=true;
 const shape=suit(low,name==='harvard');
 const cell=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(2,2);
 cell.index=quad.index;cell.attributes=quad.attributes;cell.instanceCount=count;
 const home=new Float32Array(count*3),info=new Float32Array(count*3),slot=new Float32Array(count*3);
 for(let k=0;k<count;k++){
   const i=8+k*12,x=view.getUint16(i,true)+.5,y=view.getUint16(i+2,true)+.5;
   home.set([(x-434)/1728,(1753-y)/1728,view.getInt16(i+4,true)/32767],3*k);
   info.set([view.getUint16(i+8,true)/65535,view.getUint16(i+10,true)/65535,
     Math.sqrt(view.getUint16(i+6,true)/Math.PI)/1728],3*k);
   const rank=(k+.5)/count,row=Math.floor(rank*49);
   const begin=Math.ceil((row*count/49-.5)/4),end=Math.ceil(((row+1)*count/49-.5)/4);
   const across=2*((k/4-begin+.5)/(end-begin))-1;
   slot.set([rank,k%4===0?1:0,across],3*k);
 }
 // The open bond is even on both sides, so the last cell sits in the exact middle.
 const row=[];for(let k=0;k<count;k+=4)if(Math.floor((k+.5)/count*49)===BOND)row.push(k);
 const half=Math.floor(row.length/2);
 row.forEach((k,i)=>{const left=i<half,n=left?half:row.length-half,j=left?half-1-i:i-half;slot[3*k+2]=(left?-1:1)*Math.max(1e-4,j/Math.max(1,n-1))});
 for(const [key,values,n] of [['home',home,3],['info',info,3],['slot',slot,3]]){
   cell.setAttribute(key,new T.InstancedBufferAttribute(values,n));
 }
 // The point under his eye that the lens is looking for, on the front of the face.
 const spot=TARGET[name],p=shape.attributes.position.array,uv=shape.attributes.uv.array,index=shape.index.array;
 let front=-1,lean=[0,0,1];const nor=shape.attributes.normal.array;
 for(let i=0;i<index.length;i+=3){
  const v=[0,1,2].map(k=>[uv[2*index[i+k]]*887,(1-uv[2*index[i+k]+1])*1774,p[3*index[i+k]+2]]);
  const [a,b,c]=v,det=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
  if(Math.abs(det)<1e-9)continue;
  const u=((b[1]-c[1])*(spot[0]-c[0])+(c[0]-b[0])*(spot[1]-c[1]))/det,w=((c[1]-a[1])*(spot[0]-c[0])+(a[0]-c[0])*(spot[1]-c[1]))/det;
  if(u<0||w<0||u+w>1)continue;
  const depth=u*a[2]+w*b[2]+(1-u-w)*c[2];
  if(depth>front){front=depth;lean=[0,1,2].map(k=>u*nor[3*index[i]+k]+w*nor[3*index[i+1]+k]+(1-u-w)*nor[3*index[i+2]+k])}
 }
 return {name,texture,shape,atlas,cell,spot,point:[(spot[0]-434)/1728,(1753-spot[1])/1728,front],lean:new T.Vector3(...lean).normalize(),
  seeds:sites(k=>{const i=8+k*12;return [view.getUint16(i,true),view.getUint16(i+2,true)]},count),near:null};
}

export async function figure(low,{closeUps=false}={}){
 const outfits=await Promise.all(['military','harvard'].map(name=>wardrobe(name,low)));
 const blank=new T.DataTexture(new Uint8Array([128,96,80,255]),1,1);blank.needsUpdate=true;
 const uniforms={costume:{value:outfits[0].texture},atlas:{value:outfits[0].atlas},face:{value:blank},cheek:{value:blank},pore:{value:blank},
  depths:{value:new T.Vector3()},spot:{value:new T.Vector2()},eyeP:{value:new T.Vector3()},cellP:{value:new T.Vector3()},seeds:{value:outfits[0].seeds},grainMap:{value:grain()}};
 for(const k of ['total','height','crown','progress','top','amount','scale','turn','leave','tick','unit','yaw','day','calm','skinFade','gap','pulse','clearing','shy','near'])uniforms[k]={value:0};
 const mesh=new T.Group();
 let closed=false,dressed;
 function layer(geometry,vertexShader,fragmentShader,options={}){
   const m=new T.Mesh(geometry,new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,...options}));
   m.frustumCulled=false;mesh.add(m);return m;
 }
 const skin=layer(outfits[0].shape,surfaceVertex,surfaceFragment);
 const cells=layer(outfits[0].cell,cellVertex,cellFragment);
 const round=new T.ShaderMaterial({vertexShader:cellVertex,fragmentShader:cellFragment,uniforms,transparent:false,defines:{CLOSE:1}}),flat=cells.material;
 const fine=new T.ShaderMaterial({vertexShader:surfaceVertex,fragmentShader:surfaceFragment,uniforms,transparent:true,defines:{CLOSE:1}}),plain=skin.material;
 skin.renderOrder=1;cells.renderOrder=2;
 // The close photographs follow the first frame. Until then the plate carries the shot.
 async function approach(outfit){
  if(outfit.near)return outfit.near;
  outfit.near={ready:false,since:0};
  const base='/relief/darnell-'+outfit.name;
  try{
   outfit.near.face=await picture(base+'-face.webp');
   [outfit.near.cheek,outfit.near.pore]=await Promise.all([picture(base+'-cheek.webp'),picture(base+'-pore.webp')]);
   outfit.near.ready=true;
  }catch{outfit.near.failed=true}
  if(closed)release(outfit.near);
  return outfit.near;
 }
 function release(near){for(const k of ['face','cheek','pore'])if(near?.[k]){near[k].image?.close?.();near[k].dispose();near[k]=undefined}}
 if(closeUps){for(const o of outfits){await approach(o);if(!o.near.ready)throw Error('Missing close photographs')}}
 // The same transform the shader applies, so the lens and the skin agree exactly.
 function home(outfit){
  const {height,crown,yaw,tick}=Object.fromEntries(['height','crown','yaw','tick'].map(k=>[k,uniforms[k].value]));
  const [x,y,z0]=outfit.point,sm=(a,b,v)=>{const u=Math.min(1,Math.max(0,(v-a)/(b-a)));return u*u*(3-2*u)};
  const z=z0+sm(.43,.75,y)*(1-sm(.77,.9,y))*.0027*Math.sin(tick*1.43),c=Math.cos(yaw),s=Math.sin(yaw);
  return [(c*x+s*z)*height,y*height+crown-height,(-s*x+c*z)*height];
 }
 return {mesh,close(){
   closed=true;blank.dispose();for(const m of [round,flat,fine,plain])m.dispose();
   for(const o of outfits){
     o.texture.image.close();o.texture.dispose();o.atlas.dispose();o.cell.dispose();o.shape.dispose();o.seeds.dispose();release(o.near);
   }
 },update(t,frame,x,look,day){
   const outfit=outfits[day?1:0],close=frame.cine>0;
   skin.visible=frame.p<.571;cells.visible=frame.p>.244&&frame.p<.988;
   skin.geometry=outfit.shape;cells.geometry=outfit.cell;cells.material=close?round:flat;skin.material=close?fine:plain;
   // Once living tissue lies over the photograph, the photograph stops hiding it.
   skin.material.depthWrite=!(frame.tissue>0);uniforms.seeds.value=outfit.seeds;uniforms.near.value=frame.cine;
   uniforms.total.value=outfit.cell.instanceCount;
   uniforms.costume.value=outfit.texture;uniforms.atlas.value=outfit.atlas;
   for(const key of ['height','crown','top','unit','amount','scale','turn','leave'])uniforms[key].value=frame[key];
   uniforms.tick.value=t;uniforms.progress.value=frame.p;uniforms.day.value=day?1:0;
   uniforms.yaw.value=(.022*Math.sin(.75*t)+.08*x+.18*look)*(1-frame.sink)*(1-.8*(frame.hold??0));
   uniforms.spot.value.set(...outfit.spot);
   if(dressed!==outfit){dressed=outfit;if(outfit.near)outfit.near.since=closeUps?-9:t}
   const near=outfit.near;
   if(!near)approach(outfit);
   else{
    for(const [i,k] of ['face','cheek','pore'].entries()){
     if(near[k]&&uniforms[k].value!==near[k])uniforms[k].value=near[k];
     if(near[k]&&!near[k].seen)near[k].seen=closeUps?-9:t;
     uniforms.depths.value.setComponent(i,near[k]?Math.min(1,Math.max(0,(t-near[k].seen)*2.4)):0);
    }
   }
   return home(outfit);
 },lean:day=>outfits[day?1:0].lean,closeMaterials:()=>[[skin,fine],[cells,round]],uniforms,skin,cells};
}
