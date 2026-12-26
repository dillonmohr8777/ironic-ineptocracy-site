// Run after bundle-room.mjs. Verify both the baked result and a clean rebuild.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import sharp from 'sharp';
import {compileCells} from './art/cells.mjs';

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
