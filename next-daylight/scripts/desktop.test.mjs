// After a production build run node --test scripts/desktop.test.mjs.
// READER_URL can point at a different local export for a before/after check.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
import {fileURLToPath} from 'node:url';

const base=new URL(process.env.READER_URL || 'http://127.0.0.1:3000');
assert.equal(base.protocol,'http:');
assert.ok(['127.0.0.1','localhost'].includes(base.hostname));
async function open(t){
  const linux=process.platform==='linux'&&process.arch==='x64'?(await import('@sparticuz/chromium')).default:null;
  const browser=await chromium.launch(linux?{executablePath:await linux.executablePath(),args:linux.args}:{});
  t.after(()=>browser.close());
  const page=await browser.newPage({reducedMotion:'reduce', serviceWorkers:'block'});
  await page.route('**/*',route=>{
    const req=route.request();
    const url=new URL(req.url());
    if(req.method()!=='GET'||url.origin!==base.origin)return route.abort();
    if(process.env.READER_URL)return route.continue();
    // Resolve the published assets in-process. Never open a public listener.
    const name=url.pathname==='/'?'index.html':url.pathname.slice(1);
    if(!/^[a-z0-9_.-]+(?:\/[a-z0-9_.-]+)*$/i.test(name)||name.includes('..'))return route.abort();
    return route.fulfill({path:fileURLToPath(new URL('../out/'+name,import.meta.url))});
  });
  return page;
}

test('the desktop cover keeps its controls together and above the fold',async t=>{
  const page=await open(t);
  assert.equal((await page.goto(base.href)).status(),200);
  await page.evaluate(()=>document.fonts.ready);
  const problems=[];
  for(const [width,height] of [[861,840],[961,500],[961,510],[961,511],[961,640],[1024,768],[1151,640],[1280,540],[1280,720],[1366,650],[1440,900],[1920,1080],[2560,1080]]){
    await page.setViewportSize({width,height});
    const issues=await page.evaluate(()=>{
      const bounds=s=>document.querySelector(s).getBoundingClientRect();
      const mast=bounds('.mast'), title=bounds('.lead h1'), down=bounds('.lead .continue');
      const links=[...document.querySelectorAll('.lead .actions a')];
      const buttons=links.map(e=>e.getBoundingClientRect());
      const out=[];
      if([...links,document.querySelector('.lead .continue')].some(e=>{
        const r=e.getBoundingClientRect();
        return !e.checkVisibility({opacityProperty:true,visibilityProperty:true}) ||
          r.width<=0||r.height<=0||r.left<0||r.right>innerWidth||r.top<mast.bottom||r.bottom>innerHeight;
      }))out.push('hidden or clipped control');
      if(buttons.length!==3||buttons.some(b=>Math.abs(b.y-buttons[0].y)>2))out.push('action row');
      if(!down.height||down.bottom>innerHeight||buttons.some(b=>b.bottom>down.top))out.push('scroll control');
      if(title.top<mast.bottom||buttons.some(b=>b.right>bounds('.lead .frame').right+1))out.push('crowded cover');
      if(document.documentElement.scrollWidth>innerWidth)out.push('overflow');
      return out;
    });
    if(issues.length)problems.push([width,height,...issues]);
  }
  assert.deepEqual(problems,[]);
});

function luminance(rgb){
  const c=Array.from(rgb,x=>x/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return .2126*c[0]+.7152*c[1]+.0722*c[2];
}

test('the dorm quote stays readable over the photograph by day and night',async t=>{
  const page=await open(t);
  await page.setViewportSize({width:1440,height:900});
  for(const mode of ['daylight','midnight']){
    const target=new URL(base.href);
    target.searchParams.set('mode',mode);
    assert.equal((await page.goto(target.href)).status(),200);
    await page.waitForFunction(expected=>document.documentElement.dataset.mode===expected,mode,{timeout:5000});
    const quote=page.locator('.panorama p');
    await quote.scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelector('.panorama img').naturalWidth>0,null,{timeout:8000});
    await page.evaluate(()=>document.fonts.ready);
    const rgb=await quote.evaluate(e=>getComputedStyle(e).color.match(/\d+/g).slice(0,3).map(Number));
    const pixels=async()=>sharp(await quote.screenshot()).removeAlpha().raw().toBuffer();
    const ink=await pixels();
    await quote.evaluate(e=>e.style.opacity='0');
    const photo=await pixels();
    assert.equal(ink.length,photo.length);
    let count=0,minimum=Infinity;
    for(let i=0;i<ink.length;i+=3){
      if(!rgb.every((v,k)=>Math.abs(ink[i+k]-v)<7))continue;
      const a=luminance(rgb),b=luminance(photo.subarray(i,i+3));
      minimum=Math.min(minimum,(Math.max(a,b)+.05)/(Math.min(a,b)+.05));
      count++;
    }
    assert.ok(count>500,'no text pixels sampled');
    t.diagnostic(mode+' lowest contrast '+minimum.toFixed(2)+' across '+count+' pixels');
    assert.ok(minimum>=4.5,mode+' quote washed out over the bedding');
  }
});
