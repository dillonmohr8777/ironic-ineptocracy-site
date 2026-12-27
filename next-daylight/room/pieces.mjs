// Who goes where. Every piece of the costume map has one start and one seat in
// the DNA. The piece under his eye is the cell the lens follows, so it is left
// out of the pour and its seat is the open place in the middle of one bond.
import {TARGET,BOND} from './shot.mjs';

const W=887;
export function pieces(data,name){
 const view=new DataView(data.buffer,data.byteOffset,data.byteLength),count=view.getUint32(0,true),offset=8+count*12;
 if(count<1||offset+W*1774*2!==data.length)throw Error('Invalid cell map');
 const at=k=>[view.getUint16(8+k*12,true),view.getUint16(10+k*12,true)];
 const spot=TARGET[name],px=offset+2*(Math.floor(spot[1])*W+Math.floor(spot[0]));
 const chosen=(data[px]<<8|data[px+1])>>2;
 const home=new Float32Array(count*3),info=new Float32Array(count*3),slot=new Float32Array(count*3);
 for(let k=0;k<count;k++){
  const i=8+k*12,[x,y]=at(k);
  home.set([(x+.5-434)/1728,(1753-y-.5)/1728,view.getInt16(i+4,true)/32767],3*k);
  info.set([view.getUint16(i+8,true)/65535,view.getUint16(i+10,true)/65535,Math.sqrt(view.getUint16(i+6,true)/Math.PI)/1728],3*k);
  const rank=(k+.5)/count,row=Math.floor(rank*49);
  const begin=Math.ceil((row*count/49-.5)/4),end=Math.ceil(((row+1)*count/49-.5)/4);
  slot.set([rank,k%4===0?1:0,2*((k/4-begin+.5)/(end-begin))-1],3*k);
 }
 // The open bond is even on both sides, so the last cell sits in the exact middle.
 const row=[];for(let k=0;k<count;k+=4)if(Math.floor((k+.5)/count*49)===BOND&&k!==chosen)row.push(k);
 const half=Math.floor(row.length/2);
 row.forEach((k,i)=>{const left=i<half,n=left?half:row.length-half,j=left?half-1-i:i-half;slot[3*k+2]=(left?-1:1)*Math.max(1e-4,j/Math.max(1,n-1))});
 const poured=[home,info,slot].map(a=>a.copyWithin(3*chosen,3*chosen+3).subarray(0,3*(count-1)));
 return {count,chosen,at,map:data.subarray(offset),home:poured[0],info:poured[1],slot:poured[2]};
}
