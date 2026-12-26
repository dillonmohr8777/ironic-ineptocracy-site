// A cell leaves precisely when the matching region in the surface opens.
// Both layers read the same release stamp and the same 3D costume coordinates.
import * as T from 'three';
import {picture,bytes} from './relief';
import {suit} from './body.mjs';
import {common,cellVertex,cellFragment} from './pour';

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
const surfaceFragment=common+`
uniform sampler2D atlas;
uniform float day,total;
varying vec2 tex;
varying vec3 norm,eye;
void main(){
  vec4 color=texture2D(costume,tex);
  vec2 cell=texture2D(atlas,vec2(tex.x,1.-tex.y)).rg;
  float address=dot(floor(cell*255.+.5),vec2(256.,1.));
  float rank=(floor(address*.25)+.5)/total;
  float age=progress-releaseAt(rank);
  if(color.a<.065||age>=0.)discard;
  vec3 N=normalize(norm),V=normalize(eye);
  float rim=pow(max(0.,1.-abs(dot(N,V))),2.2);
  float key=max(dot(N,normalize(vec3(-.24,.52,.81))),0.);
  vec3 dye=mix(ruby,cobalt,smoothstep(.20,.79,tex.x));
  vec3 rgb=color.rgb*(1.02+.17*day+.21*key)+rim*.014*dye;
  // A fine membrane appears around each living cell before it separates.
  float activeCell=smoothstep(-.088,-.004,age);
  float membrane=mod(address,4.)/3.*activeCell;
  rgb=mix(rgb,rgb*.68+dye*.045,activeCell);
  rgb+=membrane*(.08*dye+vec3(.36,.41,.46)*smoothstep(-.056,0.,age));
  gl_FragColor=vec4(rgb,color.a);
  #include <colorspace_fragment>
}`;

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
 for(const [key,values,n] of [['home',home,3],['info',info,3],['slot',slot,3]]){
   cell.setAttribute(key,new T.InstancedBufferAttribute(values,n));
 }
 return {texture,shape,atlas,cell};
}

export async function figure(low){
 const outfits=await Promise.all(['military','harvard'].map(name=>wardrobe(name,low)));
 const uniforms={costume:{value:outfits[0].texture},atlas:{value:outfits[0].atlas}};
 for(const k of ['total','height','crown','progress','top','amount','scale','turn','leave','tick','unit','yaw','day'])uniforms[k]={value:0};
 const mesh=new T.Group();
 function layer(geometry,vertexShader,fragmentShader){
   const m=new T.Mesh(geometry,new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true}));
   m.frustumCulled=false;mesh.add(m);return m;
 }
 const skin=layer(outfits[0].shape,surfaceVertex,surfaceFragment);
 const cells=layer(outfits[0].cell,cellVertex,cellFragment);
 skin.renderOrder=1;cells.renderOrder=2;
 return {mesh,close(){
   for(const {texture,atlas,cell,shape} of outfits){
     texture.image.close();texture.dispose();atlas.dispose();cell.dispose();shape.dispose();
   }
 },update(t,frame,x,look,day){
   const outfit=outfits[day?1:0];
   skin.visible=frame.p<.571;cells.visible=frame.p>.244&&frame.p<.988;
   skin.geometry=outfit.shape;cells.geometry=outfit.cell;
   uniforms.total.value=outfit.cell.instanceCount;
   uniforms.costume.value=outfit.texture;uniforms.atlas.value=outfit.atlas;
   for(const key of ['height','crown','top','unit','amount','scale','turn','leave'])uniforms[key].value=frame[key];
   uniforms.tick.value=t;uniforms.progress.value=frame.p;uniforms.day.value=day?1:0;
   uniforms.yaw.value=(.022*Math.sin(.75*t)+.08*x+.18*look)*(1-frame.sink);
 }};
}
