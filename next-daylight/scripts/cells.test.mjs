// Run after bundle-room.mjs. Verify both the baked result and a clean rebuild.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import sharp from 'sharp';
import {compileCells} from './art/cells.mjs';
import {pieces} from '../room/pieces.mjs';
import {TARGET,BOND} from '../room/shot.mjs';

for(const name of ['harvard','military']){
  test(name+' rebuild preserves every visible pixel and each cell source',async t=>{
    const base='public/relief/darnell-'+name;
    const {output,count,covered}=await compileCells(name);
    const data=gunzipSync(await readFile(base+'-cells.bin'));
    assert.ok(data.equals(gunzipSync(output)),'generated map is stale');
    const rgba=await sharp(base+'.webp').ensureAlpha().raw().toBuffer();
    const areas=new Uint16Array(count);
    const offset=8+12*count;
    assert.equal(data.length,offset+rgba.length/2);
    const id=i=>data.readUInt16BE(offset+2*i)>>2;
    let actual=0;
    for(let i=0;i<rgba.length/4;i++)if(rgba[4*i+3]>=16){
      areas[id(i)]++;actual++;
    }
    assert.equal(actual,covered);assert.equal(data.readUInt32LE(4),actual);
    assert.equal(data.readUInt32LE(0),count);
    assert.ok(count>7000);
    for(let k=0;k<count;k++){
      const record=8+12*k;
      const point=data.readUInt16LE(record)+887*data.readUInt16LE(record+2);
      assert.equal(id(point),k,'cell sampled a neighbouring region');
      assert.ok(rgba[4*point+3]>=16,'cell originated outside Darnell');
      assert.equal(areas[k],data.readUInt16LE(record+6));
      assert.ok(areas[k]>0);
    }
    t.diagnostic(covered+' visible pixels assigned to '+count+' cells');
  });
}

test('the cell the lens follows is one of the counted pieces and has one seat',async t=>{
  const quoted=JSON.parse(await readFile('src/lib/cells.json','utf8'));
  for(const name of ['harvard','military']){
    const data=gunzipSync(await readFile('public/relief/darnell-'+name+'-cells.bin')),{count,chosen,at,map,home,slot}=pieces(data,name);
    assert.equal(count,quoted[name],'the page quotes another number');
    // The pixel the lens aims at belongs to the chosen piece.
    const [x,y]=TARGET[name],px=2*(Math.floor(y)*887+Math.floor(x));
    assert.equal((map[px]<<8|map[px+1])>>2,chosen);
    const near=at(chosen);assert.ok(Math.hypot(near[0]-x,near[1]-y)<12);
    // Everyone else pours, each to a place of their own. The chosen piece does not.
    const poured=Array.from({length:home.length/3},(_,i)=>Math.round(slot[3*i]*count-.5));
    assert.equal(poured.length,count-1);assert.equal(new Set(poured).size,count-1);
    assert.ok(!poured.includes(chosen),name+' the followed piece also falls somewhere else');
    // Its seat is the middle of the open bond, with as many on the left as on the right.
    const sides=poured.map((k,i)=>[k,slot[3*i+1],slot[3*i+2]]).filter(([k,white])=>white&&Math.floor((k+.5)/count*49)===BOND).map(v=>v[2]);
    assert.ok(sides.length>20&&sides.every(v=>v!==0)&&Math.abs(sides.filter(v=>v<0).length-sides.filter(v=>v>0).length)<=1);
    t.diagnostic(name+' piece '+chosen+' of '+count);
  }
});
