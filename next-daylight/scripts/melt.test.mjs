// Run against a local static build with READER_URL=http://127.0.0.1:3000 node --test scripts/melt.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';

test('the liquid grows down into a vertical helix in the same column as the face', async t=>{
  const base=new URL(process.env.READER_URL||'http://127.0.0.1:3000');
  assert.equal(base.protocol,'http:');
  assert.ok(['127.0.0.1','localhost'].includes(base.hostname));
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.route('**/*',route=>{
    const req=route.request(),url=new URL(req.url());
    if(req.method()!=='GET'||url.origin!==base.origin)return route.abort();
    if(url.pathname==='/film-test/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'});
    return route.continue();
  });
  await page.goto(base.origin+'/film-test/');
  await page.addScriptTag({url:'/reading-room.js'});
  for(const [w,h,axis,cut] of [[1024,640,.739,.555],[390,844,.5,.375]]){
    // Inspect pixels from the published renderer, independent of its pose math.
    // Only sample the area below the chin, excluding the eyes and the face.
    const frames=await page.evaluate(async ({w,h,cut})=>{
      const source=document.createElement('canvas'),copy=document.createElement('canvas');
      copy.width=w;copy.height=h;
      const ctx=copy.getContext('2d',{willReadFrequently:true});
      const film=await window.createReadingRoom(source,{kind:'film',low:w<640,still:true},()=>{});
      try{
        return [.30,.35,.40,.48,.53,.48,.40,.35,.30].map(progress=>{
          film.set({w,h,progress,active:true,dpr:1,mode:'dusk'});
          ctx.clearRect(0,0,w,h);ctx.drawImage(source,0,0,w,h);
          const {data}=ctx.getImageData(0,0,w,h);
          let left=w,right=0,top=h,bottom=0,pixels=0;
          for(let y=Math.ceil(cut*h);y<h;y++)for(let x=0;x<w;x++){
            const i=(y*w+x)*4;
            if(data[i]<138||data[i+1]<76||data[i]<data[i+2]*1.26)continue;
            left=Math.min(left,x);right=Math.max(right,x);
            top=Math.min(top,y);bottom=Math.max(bottom,y);
            pixels++;
          }
          return {progress,pixels,top,bottom,width:right-left+1,height:bottom-top+1,centre:(left+right)/(2*w)};
        });
      }finally{film.stop()}
    },{w,h,cut});
    t.diagnostic(JSON.stringify({w,frames}));
    for(const f of frames){
      assert.ok(f.pixels>80,'missing molten strand at '+f.progress);
      assert.ok(Math.abs(f.centre-axis)<.05,'face and helix must share a column at '+f.progress);
      if(f.progress>=.48)assert.ok(f.height>1.65*f.width,'helix turned sideways at '+f.progress);
    }
    for(let i=1;i<4;i++){
      // The tip can leave the viewport before the face finishes melting.
      assert.ok(frames[i].bottom>=Math.min(h-1,frames[i-1].bottom+.03*h),'the leading edge must travel down');
      assert.ok(Math.abs(frames[i].bottom-frames[8-i].bottom)<.05*h,'scroll must rewind');
    }
  }
});
