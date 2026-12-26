// Assign each nontransparent source pixel to its nearest seed. The atlas is
// shared by the intact surface shader and the individual cells in flight.
import sharp from 'sharp';
import {gzipSync} from 'node:zlib';
import {suit} from '../../room/body.mjs';

const W=887,H=1774,step=9,columns=Math.ceil(W/step),rows=Math.ceil(H/step);
const clamp=x=>Math.min(1,Math.max(0,x));

// Project the actual frontmost surface of each piece onto its UVs. The
// shoulder strap, hand and pack can overlap, so keep the nearest triangle.
function depthBuffer(day){
 const mesh=suit(false,day),index=mesh.index.array,p=mesh.attributes.position.array,uv=mesh.attributes.uv.array;
 const depth=new Float32Array(W*H).fill(-1);
 for(let i=0;i<index.length;i+=3){
   const a=index[i],b=index[i+1],c=index[i+2];
   const x=uv[2*a]*W,y=(1-uv[2*a+1])*H;
   const u=uv[2*b]*W-x,v=(1-uv[2*b+1])*H-y;
   const r=uv[2*c]*W-x,s=(1-uv[2*c+1])*H-y;
   const det=u*s-v*r;
   if(Math.abs(det)<1e-6)continue;
   const x0=Math.max(0,Math.floor(x+Math.min(0,u,r))),x1=Math.min(W-1,Math.ceil(x+Math.max(0,u,r)));
   const y0=Math.max(0,Math.floor(y+Math.min(0,v,s))),y1=Math.min(H-1,Math.ceil(y+Math.max(0,v,s)));
   for(let j=y0;j<=y1;j++)for(let k=x0;k<=x1;k++){
     const m=((k+.5-x)*s-(j+.5-y)*r)/det,n=((j+.5-y)*u-(k+.5-x)*v)/det;
     if(m<0||n<0||m+n>1)continue;
     const z=(1-m-n)*p[a*3+2]+m*p[b*3+2]+n*p[c*3+2];
     depth[j*W+k]=Math.max(z,depth[j*W+k]);
   }
 }
 mesh.dispose();return depth;
}
export async function compileCells(name){
 const base='public/relief/darnell-'+name;
 const {data,info}=await sharp(base+'.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true});
 if(info.width!==W||info.height!==H)throw Error('Fit the costume to the full-length body landmarks first');
 const z=depthBuffer(name==='harvard');
 let seed=17294;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
 const points=Array.from({length:columns*rows},(_,id)=>({
   x:(id%columns+.13+.74*rand())*step,y:(Math.floor(id/columns)+.13+.74*rand())*step,
   sample:-1,nearest:Infinity,count:0,noise:rand(),spin:rand()
 }));
 const ids=new Int32Array(W*H).fill(-1),atlas=Buffer.alloc(W*H*2);
 let covered=0;
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
   if(data[i*4+3]<16)continue;
   const col=Math.floor(x/step),row=Math.floor(y/step);
   let a=Infinity,b=Infinity,selected=-1;
   for(let dy=Math.max(0,row-2);dy<=Math.min(rows-1,row+2);dy++){
     for(let k=dy*columns+Math.max(0,col-2),end=dy*columns+Math.min(columns-1,col+2);k<=end;k++){
       const pt=points[k],d=(pt.x-x)**2+(pt.y-y)**2;
       if(d<a){b=a;a=d;selected=k}else if(d<b)b=d;
     }
   }
   const cell=points[selected];
   // Even a sliver at a fingertip gets a sample on the silhouette.
   const score=a+(255-data[i*4+3])*.12+(z[i]===-1?500:0);
   if(score<cell.nearest){cell.nearest=score;cell.sample=i}
   ids[i]=selected;cell.count++;covered++;
   atlas[2*i+1]=Math.round(3*clamp(1-(Math.sqrt(b)-Math.sqrt(a))/2.55));
 }
 const cells=points.filter(c=>c.count>0);
 for(const c of cells){
   const x=c.sample%W,y=Math.floor(c.sample/W);
   const u=(x-434)/1728,v=(1753-y)/1728;
   // Motions propagate through neighbouring cells, with a different rate
   // along the hems, elbows and sides. Protect the eye line until the end.
   const eyes=Math.exp(-(((v-.915)/.064)**2+((u+.014)/.075)**2));
   const ripples=.063*Math.sin(u*32+v*20)+.039*Math.sin(u*61-v*37)+.024*Math.cos(91*u+v*84);
   c.order=v+(.16+.84*Math.sin(Math.PI*clamp(v)))*(ripples+.32*(c.noise-.5))
     -.205*clamp((Math.abs(u)-.083)*10)+.135*eyes;
 }
 cells.sort((a,b)=>a.order-b.order||a.sample-b.sample);
 // One record for every occupied cell. Packed source pixel, depth, area,
 // release rank and variation. Rank is also its address along the molecule.
 if(cells.length>=16384||!cells.length)throw Error('Cell map does not fit 14-bit identifiers');
 const records=Buffer.alloc(8+cells.length*12);
 records.writeUInt32LE(cells.length,0);records.writeUInt32LE(covered,4);
 cells.forEach((c,k)=>{
   const i=8+12*k;
   records.writeUInt16LE(c.sample%W,i);records.writeUInt16LE(Math.floor(c.sample/W),i+2);
   records.writeInt16LE(Math.round((z[c.sample]===-1?0:z[c.sample])*32767),i+4);
   records.writeUInt16LE(c.count,i+6);
   c.index=k;
   records.writeUInt16LE(Math.round(65535*c.spin),i+8);
   records.writeUInt16LE(Math.round(65535*rand()),i+10);
 });
 // 14 bits for the exact source cell, 2 for distance from its membrane.
 for(let i=0;i<ids.length;i++)if(ids[i]!==-1){
   atlas.writeUInt16BE((points[ids[i]].index<<2)|atlas[2*i+1],i*2);
 }
 const output=gzipSync(Buffer.concat([records,atlas]),{level:6});

 return {output,count:cells.length,covered};
}
