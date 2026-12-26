// Serve a local static export, then READER_URL=http://127.0.0.1:3000 node --test scripts/melt.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {moment} from '../room/shot.mjs';
import {MARK,at} from '../room/take.mjs';

const base=new URL(process.env.READER_URL||'http://127.0.0.1:3000');
assert.equal(base.protocol,'http:');
assert.ok(['127.0.0.1','localhost'].includes(base.hostname));
async function localReader(t,options={}){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());
  const page=await browser.newPage({serviceWorkers:'block',...options});
  await page.route('**/*',route=>{
    const req=route.request(),url=new URL(req.url());
    if(req.method()!=='GET'||url.origin!==base.origin)return route.abort();
    if(url.pathname==='/film-test/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'});
    return route.continue();
  });
  return page;
}

// Progress is a share of the scroll. The first checks use the clock that melts him.
test('both outfits have two legs above the descending red, white and blue helix',async t=>{
  const page=await localReader(t);
  await page.goto(base.origin+'/film-test/');
  await page.addScriptTag({url:'/reading-room.js'});
  for(const [w,h,axis,cut] of [[1024,640,.739,.64],[390,844,.5,.42]]){
    // Inspect the lower part of each stage, below the cloud of loose cells.
    const wide=[.35,.405,.445,.475,.49,.475,.445,.405,.35].map(m=>({m,progress:moment(m)})),whole=[.669,.70].map(m=>({m,progress:moment(m)}));
    const runs=await page.evaluate(async ({w,h,axis,cut,wide,whole,standingAt})=>{
      const source=document.createElement('canvas'),copy=document.createElement('canvas');
      copy.width=w;copy.height=h;
      const ctx=copy.getContext('2d',{willReadFrequently:true});
      const film=await window.createReadingRoom(source,{kind:'film',low:w<640,still:true},()=>{});
      const result=[];
      try{
        for(const mode of ['daylight','midnight']){
          const render=progress=>{
            film.set({w,h,progress,active:true,dpr:1,mode});
            ctx.clearRect(0,0,w,h);ctx.drawImage(source,0,0,w,h);
            return ctx.getImageData(0,0,w,h).data;
          };
          const standing=render(standingAt);
          // Sample both shins and the gap, in fractions of the standing height.
          const H=h*(w<640?.38:.72);
          const pixel=(dx,dy)=>{
            const i=4*(Math.round(.16*h+dy*H)*w+Math.round(axis*w+H*dx));
            return [...standing.slice(i,i+3)];
          };
          // Average over the folds of each trouser leg, including the camo print.
          const legs=[-.084,0,.084].map(x=>{
            let sum=0;
            for(let i=-3;i<=3;i++)for(let j=-4;j<=4;j++)sum+=pixel(x+i*.004,.81+j*.009)[0];
            return Math.round(sum/63);
          });
          const chest=pixel(0,.34);
          const frames=[...wide,...whole].map(({m,progress})=>{
            const data=render(progress);
            let left=w,right=0,top=h,bottom=0,red=0,blue=0,white=0;
            const mask=new Uint8Array(w*h);
            for(let y=Math.ceil(cut*h);y<h;y++)for(let x=0;x<w;x++){
              const i=(y*w+x)*4,r=data[i],g=data[i+1],b=data[i+2];
              if(r>132&&r>1.7*g&&r>1.5*b)red++;
              else if(b>128&&b>1.38*g&&b>1.65*r)blue++;
              else{
                // Cool white crossbars in the centre, excluding the warm day backdrop.
                if(Math.abs(x/w-axis)<.03&&r>135&&g>135&&b>=r&&b-r<41)white++;
                continue;
              }
              mask[y*w+x]=1;
              left=Math.min(left,x);right=Math.max(right,x);
              top=Math.min(top,y);bottom=Math.max(bottom,y);
            }
            // Count isolated nontrivial patches during flight. Only measure
            // the axis of the largest connected strand, excluding loose cells.
            let patches=0,longest=0,span=0;
            const stack=[];
            for(let i=0;i<mask.length;i++){
              if(!mask[i])continue;
              stack.push(i);mask[i]=0;
              let lo=w,hi=0,last=0,num=0;
              while(stack.length){
                const j=stack.pop(),x=j%w,y=Math.floor(j/w);
                lo=Math.min(lo,x);hi=Math.max(hi,x);last=Math.max(last,y);num++;
                for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
                  const k=j+dy*w+dx;
                  if(x+dx>=0&&x+dx<w&&mask[k]){mask[k]=0;stack.push(k)}
                }
              }
              if(num>=2&&num<=80)patches++;
              const length=last-Math.floor(i/w)+1;
              if(length>longest){longest=length;span=hi-lo+1}
            }
            return {progress:m,red,blue,white,patches,longest,span,top,bottom,width:right-left+1,height:bottom-top+1,centre:(left+right)/(2*w)};
          });
          result.push({mode,legs,chest,frames});
        }
        return result;
      }finally{film.stop()}
    },{w,h,axis,cut,wide,whole,standingAt:moment(.23)});
    t.diagnostic(JSON.stringify({w,runs}));
    for(const {mode,legs,chest,frames} of runs){
      const day=mode==='daylight';
      for(const i of [0,2])assert.ok(day?legs[1]-legs[i]>75:legs[i]-legs[1]>25,mode+' missing leg '+i);
      assert.equal(chest[0]>chest[1]*1.65,day,mode+' wrong uniform');
      for(const f of frames){
        assert.ok(f.red>50&&f.blue>50,mode+' missing a strand at '+f.progress);
        assert.ok(Math.abs(f.centre-axis)<.05,mode+' left the vertical axis at '+f.progress);
        if(f.progress===.405)assert.ok(f.patches>32,'missing individual cells in flight');
        if(f.progress>=.669){
          assert.ok(f.white>18,'missing white crossbars');
          assert.ok(f.height>.3*h,'assembled helix is cut short');
        }
      }
      for(let i=1;i<=4;i++){
        assert.ok(frames[i].bottom>=Math.min(h-2,frames[i-1].bottom+.008*h),'tip must descend');
        assert.ok(Math.abs(frames[i].bottom-frames[8-i].bottom)<.04*h,'scroll must rewind');
      }
    }
  }
});

test('the lens goes through his skin to the strand and follows the cell to its seat, by day and by night',async t=>{
  const page=await localReader(t);
  await page.goto(base.origin+'/film-test/');
  await page.addScriptTag({url:'/reading-room.js'});
  for(const [w,h] of [[640,400],[234,506]]){
    const stops=Object.fromEntries(Object.entries({face:MARK.face,skin:MARK.cheek+14,cell:MARK.cell+8,strand:MARK.strand+4,tear:MARK.release-2,fall:MARK.dive,seat:MARK.settle}).map(([k,v])=>[k,at(v)]));
    const seen=await page.evaluate(async ({w,h,stops})=>{
      const source=document.createElement('canvas'),copy=Object.assign(document.createElement('canvas'),{width:w,height:h}),ctx=copy.getContext('2d',{willReadFrequently:true});
      // Hold the clock. The strand turns on its own, and only scroll should matter here.
      performance.now=()=>4000;
      const events=[],film=await window.createReadingRoom(source,{kind:'film',low:true,still:true},e=>events.push(e.type+(e.reason??'')));
      const shoot=(mode,progress)=>{film.set({w,h,progress,active:true,dpr:1,mode});ctx.drawImage(source,0,0,w,h);return ctx.getImageData(0,0,w,h).data};
      const count=(d,test)=>{let n=0;for(let i=0;i<d.length;i+=4)if(test(d[i],d[i+1],d[i+2]))n++;return n/(d.length/4)};
      const red=(r,g,b)=>r>95&&r>2.1*g&&r>1.9*b,blue=(r,g,b)=>b>95&&b>1.45*r&&b>1.35*g,flesh=(r,g,b)=>r>70&&r>1.12*g&&g>1.04*b;
      const middle=(d,test)=>{let n=0,all=0;const cy=w>h?.5:.37;for(let y=Math.round((cy-.05)*h);y<(cy+.05)*h;y++)for(let x=Math.round(.5*w-.05*h);x<.5*w+.05*h;x++){const i=4*(y*w+x);all++;if(test(d[i],d[i+1],d[i+2]))n++}return n/all};
      const out={};
      for(const mode of ['daylight','midnight']){
        const r=out[mode]={},frames={};
        for(const k of ['face','skin','cell','strand','tear','fall','seat'])frames[k]=new Uint8ClampedArray(shoot(mode,stops[k]));
        r.face=count(frames.face,flesh);r.skin=count(frames.skin,flesh);r.cell=count(frames.cell,flesh);
        r.strand=[count(frames.strand,red),count(frames.strand,blue)];r.fall=[count(frames.fall,red),count(frames.fall,blue)];
        r.seat=middle(frames.seat,(r,g,b)=>r>120&&r>1.25*b);
        // Scrolling back has to put every piece where it was.
        r.rewind=['fall','tear','strand','cell','skin'].map(k=>{const again=shoot(mode,stops[k]);let sum=0;for(let i=0;i<again.length;i+=4)sum+=Math.abs(again[i]-frames[k][i]);return +(sum/(again.length/4)).toFixed(2)});
      }
      film.stop();return {out,events:[...new Set(events)]};
    },{w,h,stops});
    t.diagnostic(JSON.stringify({w,...seen}));
    assert.deepEqual(seen.events,['frame'],'renderer lost: '+seen.events);
    for(const [mode,r] of Object.entries(seen.out)){
      assert.ok(r.face>.14,mode+' his face does not fill the frame');
      assert.ok(r.skin>.70,mode+' skin does not surround the lens');
      assert.ok(r.cell>.45,mode+' the cells lost his colour');
      assert.ok(r.strand.every(v=>v>.05),mode+' the strand inside the cell is missing a colour');
      assert.ok(r.fall.every(v=>v>.012),mode+' the fall lost a strand');
      assert.ok(r.seat>.45,mode+' the cell is not in the middle of the bond');
      assert.ok(r.rewind.every(v=>v<.5),mode+' rewinding changed the picture '+r.rewind);
    }
  }
});

test('changing outfit keeps the scroll position and respects reduced motion without a pause control',async t=>{
  const page=await localReader(t,{viewport:{width:390,height:844}});
  await page.addInitScript(()=>localStorage.setItem('archive:motion','pause'));
  await page.goto(base.origin+'/?mode=daylight#melt');
  assert.equal(await page.locator('button.pause,button.motion-btn').count(),0);
  await page.waitForSelector('.film[data-ready=true]',{timeout:15000});
  await page.evaluate(()=>document.fonts.ready);
  const y=await page.evaluate(()=>scrollY);
  assert.ok(y>0);
  for(const [name,asset,copy] of [['Night','-night','black goggles'],['Day','','bookbag']]){
    const choice=page.getByRole('button',{name,exact:true});
    await choice.click();
    await page.locator('.outfits button[aria-pressed=true]').filter({hasText:name}).waitFor();
    assert.ok((await page.locator('.film .model').getAttribute('aria-label')).includes(copy));
    assert.equal(await page.locator('.watch').getAttribute('href'),'/video/darnell-melt'+asset+'.mp4');
    assert.equal(await page.evaluate(()=>scrollY),y);
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('.film canvas').waitFor({state:'detached'});
  await page.getByRole('button',{name:'Night',exact:true}).click();
  await page.locator('.film img[src$="opening-wide-night.webp"]').waitFor({state:'attached'});
  assert.equal(await page.locator('.film canvas').count(),0);
});

test('the head clears the fixed header in a short landscape column',async()=>{
  const {verticalPose}=await import('../room/vertical.mjs');
  for(const [w,h] of [[568,320],[740,360],[896,414]]){
    const compact=w<=860;
    for(const progress of [0,.23,.48]){
      const {crown,height}=verticalPose(progress,w*(compact ? .42 : 1)/h,compact,false,h);
      // Allow the forehead to project in front of the body plane.
      const top=h*(.5-crown/(6*(1-.007*height)));
      assert.ok(top>54,'head meets the header at '+w+' x '+h);
    }
  }
});
