// Light and texture shared by everything seen under the lens.
import * as T from 'three';

// What surrounds the cells. By day a low sun stands behind him. By night a cold moon
// is at one shoulder and a red lamp at the other, as in the two costume plates.
export const SUN=[-.600,.580,-.551],MOON=[.520,.452,-.725];
const glsl=v=>`vec3(${v.map(n=>n.toFixed(3)).join(',')})`;
export const sky=`
const vec3 SUN=${glsl(SUN)},MOON=${glsl(MOON)},LAMP=vec3(-.880,-.118,-.460);
vec3 sky(vec3 d,float day){
 float up=.5+.5*d.y;
 vec3 noon=mix(vec3(.17,.105,.062),vec3(.70,.60,.475),smoothstep(.04,.96,up));
 float s=max(dot(d,SUN),0.);
 noon+=vec3(1.,.80,.55)*(.24*pow(s,4.)+.55*pow(s,18.)+4.6*pow(s,260.));
 vec3 dark=mix(vec3(.0016,.0024,.0060),vec3(.0065,.0150,.0360),up*up);
 float m=max(dot(d,MOON),0.),r=max(dot(d,LAMP),0.);
 dark+=vec3(.46,.69,1.)*(.115*pow(m,5.)+.62*pow(m,26.)+7.*pow(m,260.));
 dark+=vec3(1.,.045,.026)*(.085*pow(r,5.)+.50*pow(r,30.));
 return mix(dark,noon,day);
}`;

// Four tiling fields in one small picture: cloud, cell borders, folded ridges, dust.
let shared;
export function grain(){
 if(shared)return shared;
 const n=256,data=new Uint8Array(n*n*4);let seed=90731;
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
 const octave=k=>{
  const g=Array.from({length:k*k},rnd);
  return (x,y)=>{
   const u=x/n*k,v=y/n*k,i=u|0,j=v|0,a=u-i,b=v-j,s=a*a*(3-2*a),t=b*b*(3-2*b),p=(i+1)%k,q=(j+1)%k;
   return (g[j*k+i]*(1-s)+g[j*k+p]*s)*(1-t)+(g[q*k+i]*(1-s)+g[q*k+p]*s)*t;
  };
 };
 const o=[4,8,16,32,64].map(octave),r=[6,13,29].map(octave);
 const pts=Array.from({length:14*14},(_,i)=>[((i%14)+.12+.76*rnd())*n/14,(Math.floor(i/14)+.12+.76*rnd())*n/14]);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=4*(y*n+x);
  let c=0,w=.5;for(const f of o){c+=f(x,y)*w;w*=.5}
  let a=9e9,b=9e9;const cx=Math.floor(x*14/n),cy=Math.floor(y*14/n);
  for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){
   const [px,py]=pts[((cy+v+14)%14)*14+(cx+u+14)%14];
   let dx=Math.abs(px-x),dy=Math.abs(py-y);dx=Math.min(dx,n-dx);dy=Math.min(dy,n-dy);
   const d=dx*dx+dy*dy;if(d<a){b=a;a=d}else if(d<b)b=d;
  }
  let g=0;w=.55;for(const f of r){g+=(1-Math.abs(2*f(x,y)-1))*w;w*=.5}
  data[i]=c*255;data[i+1]=Math.min(255,(Math.sqrt(b)-Math.sqrt(a))*17);data[i+2]=Math.min(255,g*255);data[i+3]=rnd()*255;
 }
 shared=new T.DataTexture(data,n,n,T.RGBAFormat);
 shared.wrapS=shared.wrapT=T.RepeatWrapping;shared.magFilter=T.LinearFilter;shared.minFilter=T.LinearMipmapLinearFilter;
 shared.generateMipmaps=true;shared.anisotropy=4;shared.needsUpdate=true;
 return shared;
}
export function forgetGrain(){shared?.dispose();shared=undefined}
export function dice(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296}
