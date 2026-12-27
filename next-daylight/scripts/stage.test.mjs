// What the film changes on the page around it, and whether it is put back.
// Serve a local static export, then READER_URL=http://127.0.0.1:3000 node --test scripts/stage.test.mjs
import {test as check} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
import {MARK,SCROLL,STOPS,along,at,captions} from '../room/take.mjs';

// A page that never answers fails here instead of holding up the run.
const test=(name,run)=>check(name,{timeout:60000},run);
const base=new URL(process.env.READER_URL||'http://127.0.0.1:3000');
assert.equal(base.protocol,'http:');
assert.ok(['127.0.0.1','localhost'].includes(base.hostname));
async function open(t,mode,{args=['--enable-unsafe-swiftshader'],block,init,...options}={}){
  const browser=await chromium.launch({args});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1000,height:640},serviceWorkers:'block',...options}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  if(init)await page.addInitScript(init);
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(route.request().method()!=='GET'||url.origin!==base.origin||block?.test(url.pathname))return route.abort();
    if(url.pathname==='/film-test/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'});
    return route.continue();
  });
  if(mode)await page.goto(base.origin+'/?mode='+mode);
  return {page,errors};
}
// One film on an empty page, with the clock and the frames in the hands of the test.
async function bench(t,options){
  const opened=await open(t,undefined,options),{page}=opened;
  await page.goto(base.origin+'/film-test/');
  await page.evaluate(()=>{
    let now=1000,queue=[];performance.now=()=>now;
    window.requestAnimationFrame=f=>queue.push(f);window.cancelAnimationFrame=()=>{queue=[]};
    window.step=(ms=0)=>{now+=ms;const due=queue;queue=[];due.forEach(f=>f(now))};
    const paper=Object.assign(document.createElement('canvas'),{width:300,height:200}).getContext('2d',{willReadFrequently:true});
    window.see=source=>{paper.clearRect(0,0,300,200);paper.drawImage(source,0,0,300,200);return paper.getImageData(0,0,300,200).data};
    // Average difference per pixel, 0 to 765.
    window.apart=(a,b)=>{let sum=0;for(let i=0;i<a.length;i++)sum+=Math.abs(a[i]-b[i]);return +(sum/(a.length/4)).toFixed(2)};
    window.view={w:300,h:200,dpr:1,active:true,x:0,y:0,yaw:0,zoom:0};
  });
  await page.addScriptTag({url:'/reading-room.js'});
  return opened;
}
// Two frames on, whatever moved with the scroll has been drawn.
const drawn=page=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
// Scroll to a mark of the film, wherever this screen's layout puts it.
async function goTo(page,mark){
  const stops=await page.evaluate(()=>{
    const story=document.getElementById('story'),top=story.getBoundingClientRect().top;
    return [0,...['cell','inside','bond','anatomy'].map(id=>document.getElementById(id).getBoundingClientRect().top-top),story.offsetHeight-document.querySelector('.projection').offsetHeight];
  });
  await page.evaluate(y=>scrollTo({top:document.getElementById('story').offsetTop+y,behavior:'instant'}),along(STOPS,stops,mark));
}
const brightness=async color=>color.match(/[\d.]+/g).slice(0,3).reduce((a,v)=>a+ +v,0)/3;

test('inside the shot the masthead is light, the index stays readable and both return to normal',async t=>{
  const {page,errors}=await open(t,'daylight');
  await page.waitForSelector('.film[data-ready=true]',{timeout:20000});
  const color=selector=>page.locator(selector).first().evaluate(e=>getComputedStyle(e).color);
  assert.ok(await brightness(await color('.mast nav a'))<90);
  await goTo(page,MARK.nucleus);
  await page.waitForSelector(':root[data-shot=inside]',{state:'attached',timeout:8000});
  assert.ok(await brightness(await color('.mast nav a'))>220,'masthead is dark on dark');
  await page.getByRole('button',{name:'Open index'}).click();
  assert.ok(await brightness(await color('.mast dialog nav a'))<90,'index links are pale on paper');
  await page.keyboard.press('Escape');
  // Leave in one jump, without passing the end of the shot.
  await page.evaluate(()=>scrollTo({top:document.body.scrollHeight,behavior:'instant'}));
  await page.waitForFunction(()=>!document.documentElement.dataset.shot,null,{timeout:5000});
  assert.ok(await brightness(await color('.mast nav a'))<90,'masthead kept the colours of the shot');
  assert.deepEqual(errors,[]);
});

for(const [name,how] of [['without scripts',{javaScriptEnabled:false}],['without a renderer',{args:['--disable-gpu','--disable-software-rasterizer']}]])test('captions stay readable '+name,async t=>{
  const {page}=await open(t,'daylight',how);
  if(how.args)await page.waitForSelector('.film .model[data-renderer=poster]',{state:'attached',timeout:20000});
  for(const id of ['cell','inside','bond']){
    await page.evaluate(id=>scrollTo({top:document.getElementById(id).getBoundingClientRect().bottom+scrollY-innerHeight,behavior:'instant'}),id);
    // Wait out here. Timers inside a page without scripts never fire.
    await page.waitForTimeout(250);
    const seen=await page.evaluate(id=>{
      const words=document.getElementById(id).querySelector('.frame'),box=words.getBoundingClientRect();
      return {opacity:+getComputedStyle(words).opacity,top:box.top,bottom:box.bottom,shot:document.documentElement.dataset.shot};
    },id);
    assert.equal(seen.opacity,1,id+' caption is hidden');
    assert.ok(seen.top>0&&seen.bottom<=640,id+' caption is off screen');
    assert.equal(seen.shot,undefined);
  }
});

test('captions fade with the picture they belong to on every shape of screen',async t=>{
  for(const [width,height] of [[1440,900],[390,844],[740,360],[932,430],[1280,500]]){
    const {page}=await open(t,'daylight',{viewport:{width,height}});
    await page.waitForSelector('.film[data-ready=true]',{timeout:20000});
    let partly=0;
    for(const mark of [500,536,566,596,640,713,760,806,860,960,1000,1030,1062,1100]){
      await goTo(page,mark);await drawn(page);
      const shown=await page.evaluate(()=>['cell','inside','bond'].map(id=>+getComputedStyle(document.querySelector('#'+id+' .frame')).opacity));
      captions(mark/SCROLL).forEach(([wanted],i)=>assert.ok(Math.abs(wanted-shown[i])<.03,[width,height,'caption',i+1,'shows',shown[i],'at',mark,'instead of',wanted.toFixed(2)].join(' ')));
      partly+=shown.filter(v=>v>.05&&v<.95).length;
    }
    assert.ok(partly>4,'captions snap instead of fading at '+width);
    await page.close();
  }
});

const light=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4},shine=c=>.2126*light(c[0])+.7152*light(c[1])+.0722*light(c[2]);
for(const [mode,width,height] of [['daylight',1280,720],['midnight',1280,720],['daylight',740,360],['daylight',932,430],['midnight',932,430],['daylight',1280,500]]){
  test(['captions stay readable over the film,',mode,width,'x',height].join(' '),async t=>{
    const {page}=await open(t,mode,{viewport:{width,height}});
    await page.waitForSelector('.film[data-ready=true]',{timeout:20000});
    for(const [id,mark] of [['cell',566],['inside',762],['bond',1034]]){
      await goTo(page,mark);await page.waitForTimeout(1500);
      // Where each line of words sits, then the same picture with the words hidden.
      const lines=await page.evaluate(id=>{
        const found=[];
        const words=document.createTreeWalker(document.querySelector('#'+id+' .frame'),NodeFilter.SHOW_TEXT);
        for(let node;node=words.nextNode();){
          const range=document.createRange(),e=node.parentElement;range.selectNodeContents(node);
          for(const r of range.getClientRects())if(r.width>8)found.push({what:node.data.slice(0,24),color:getComputedStyle(e).color.match(/[\d.]+/g).slice(0,3).map(Number),left:Math.max(0,Math.floor(r.x)),top:Math.floor(r.y),width:Math.floor(r.width),height:Math.floor(r.height)});
        }
        document.head.append(Object.assign(document.createElement('style'),{id:'hidden-words',textContent:'#'+id+' .frame *{color:transparent!important;text-shadow:none!important}'}));
        return found;
      },id);
      const picture=await page.screenshot();
      await page.evaluate(()=>document.getElementById('hidden-words').remove());
      assert.ok(lines.length>2);
      for(const {what,color,...box} of lines){
        const {data}=await sharp(picture).removeAlpha().extract(box).blur(1.2).raw().toBuffer({resolveWithObject:true}),words=shine(color),all=[];
        for(let i=0;i<data.length;i+=3){const behind=shine([data[i],data[i+1],data[i+2]]);all.push((Math.max(words,behind)+.05)/(Math.min(words,behind)+.05))}
        const worst=all.sort((a,b)=>a-b)[Math.floor(all.length*.04)];
        assert.ok(worst>=4.5,[mode,width,id,what].join(' ')+' has contrast '+worst.toFixed(1));
      }
    }
  });
}

test('a link into the shot starts the film and lands on its words, with or without workers',async t=>{
  for(const [id,init,renderer] of [['cell'],['inside'],['bond'],['inside',()=>{delete HTMLCanvasElement.prototype.transferControlToOffscreen},'main']]){
    const {page,errors}=await open(t,undefined,{init});
    await page.goto(base.origin+'/?mode=daylight#'+id);
    await page.waitForSelector('.film .model[data-renderer='+(renderer??'worker')+']',{state:'attached',timeout:20000});
    await drawn(page);
    assert.ok(await page.evaluate(id=>+getComputedStyle(document.querySelector('#'+id+' .frame')).opacity,id)>.95,'#'+id+' lands before its words appear');
    assert.deepEqual(errors,[]);
    await page.close();
  }
});

test('resizing the window while the film plays still ends at the right place',async t=>{
  // Frames report a later time when the test asks, so the end comes at once.
  const {page}=await open(t,'daylight',{viewport:{width:1440,height:900},init:()=>{const raf=requestAnimationFrame.bind(window);window.skip=0;window.requestAnimationFrame=f=>raf(time=>f(time+window.skip))}});
  await page.waitForSelector('.film[data-ready=true]',{timeout:20000});
  await page.locator('a.watch').click();
  await page.waitForFunction(()=>scrollY>4);
  await page.setViewportSize({width:1440,height:650});
  await page.evaluate(()=>{window.skip=60000});
  await page.waitForFunction(()=>document.activeElement?.id==='anatomy',null,{timeout:8000});
  const top=await page.evaluate(()=>document.getElementById('anatomy').getBoundingClientRect().top);
  assert.ok(Math.abs(top)<120,'the reader was left '+Math.round(top)+' pixels away');
});

test('the first frame after a jump or a change of outfit is already right',async t=>{
  const {page,errors}=await bench(t,{block:/darnell-military-(face|cheek|pore)\.webp$/});
  const jump=await page.evaluate(async ({from,to})=>{
    const canvas=document.createElement('canvas');
    // Still films need every photograph, so lend this one the day set for the night.
    const get=window.fetch;window.fetch=(url,o)=>get(String(url).replace(/military-(face|cheek|pore)/,'harvard-$1'),o);
    const film=await window.createReadingRoom(canvas,{kind:'film',low:true,still:true},()=>{}),out={};
    window.fetch=get;
    for(const mode of ['daylight','midnight']){
      film.set({...view,mode,progress:from});
      film.set({...view,mode,progress:to});const first=see(canvas);
      film.set({...view,mode,progress:to});out[mode]=apart(first,see(canvas));
    }
    film.stop();return out;
  },{from:at(600),to:at(776)});
  for(const [mode,change] of Object.entries(jump))assert.ok(change<.5,mode+' first frame inside the cell differs by '+change);
  const swap=await page.evaluate(async face=>{
    const canvas=document.createElement('canvas'),film=await window.createReadingRoom(canvas,{kind:'film',low:true},()=>{});
    let loaded=0;const get=window.createImageBitmap;window.createImageBitmap=async(...a)=>{const b=await get(...a);loaded++;return b};
    film.set({...view,mode:'daylight',progress:face});
    for(let i=0;i<400&&loaded<3;i++){step(34);await new Promise(r=>setTimeout(r,5))}
    const plate=see(canvas);
    for(let i=0;i<40;i++)step(34);
    const day=see(canvas);
    film.set({mode:'midnight'});step();const first=see(canvas);step();
    const out={loaded,sharper:apart(plate,day),change:apart(first,see(canvas))};film.stop();return out;
  },at(MARK.face));
  t.diagnostic(JSON.stringify({jump,swap}));
  assert.equal(swap.loaded,3);assert.ok(swap.sharper>1,'his day photographs never appeared');
  assert.ok(swap.change<.5,'the first night frame borrowed his day face, a difference of '+swap.change);
  assert.deepEqual(errors,[]);
});

test('closing a film stops its downloads and frees every picture, and no other film notices',async t=>{
  const {page,errors}=await bench(t,{block:/darnell-harvard-pore\.webp$/});
  const asked=[];page.on('request',r=>asked.push(new URL(r.url()).pathname));
  const seen=await page.evaluate(async()=>{
    const open=new Set(),make=window.createImageBitmap,held=[],get=window.fetch,wait=ms=>new Promise(r=>setTimeout(r,ms));
    window.createImageBitmap=async(...a)=>{const b=await make(...a),close=b.close.bind(b);open.add(b);b.close=()=>{open.delete(b);close()};return b};
    const live=new Map();
    for(const [name,change] of [['createTexture',1],['deleteTexture',-1]]){
      const call=WebGL2RenderingContext.prototype[name];
      WebGL2RenderingContext.prototype[name]=function(...a){if(change>0||a[0])live.set(this,(live.get(this)??0)+change);return call.apply(this,a)};
    }
    const start=async mode=>{const canvas=document.createElement('canvas'),film=await window.createReadingRoom(canvas,{kind:'film',low:true},()=>{});film.set({...view,mode,progress:.36});for(let i=0;i<6;i++)step(34);return {film,gl:canvas.getContext('webgl2')}};
    // One photograph is missing. The others still have to be let go.
    const a=await start('daylight');await wait(900);
    const partial=open.size;
    const b=await start('daylight');await wait(900);
    const before=live.get(b.gl);a.film.stop();for(let i=0;i<3;i++){b.film.set({mode:'daylight'});step(34)}
    const after=live.get(b.gl);b.film.stop();
    const left={a:live.get(a.gl),b:live.get(b.gl)},still=open.size;
    // Hold the first photograph back and leave before it arrives.
    window.fetch=(url,o)=>/-face\.webp$/.test(url)?new Promise((go,stop)=>{held.push(()=>go(get(url)));o?.signal?.addEventListener('abort',()=>stop(new DOMException('Left','AbortError')))}):get(url,o);
    const c=await start('midnight');await wait(200);c.film.stop();held.forEach(f=>f());await wait(500);
    return {partial,before,after,left,still,held:held.length,end:open.size};
  });
  t.diagnostic(JSON.stringify(seen));
  assert.ok(seen.partial>2,'the photographs that did load were thrown away');
  assert.equal(seen.after,seen.before,'closing one film took a texture from the other');
  // Three keeps four empty textures of its own for each context.
  assert.deepEqual(seen.left,{a:4,b:4},'a film left a texture behind');
  assert.equal(seen.still,0,'pictures stayed open after both films closed');
  assert.equal(seen.held,1);assert.equal(seen.end,0);
  assert.ok(!asked.some(p=>/military-(cheek|pore)/.test(p)),'downloads went on after the film closed');
  assert.deepEqual(errors,[]);
});

test('leaving while the close shaders are being prepared raises nothing',async t=>{
  const {page,errors}=await open(t);
  await page.goto(base.origin+'/film-test/');
  await page.addScriptTag({url:'/reading-room.js'});
  const drawn=await page.evaluate(async()=>{
    const reports=[];let count=0;
    for(let i=0;i<3;i++){
      const film=await window.createReadingRoom(document.createElement('canvas'),{kind:'film',low:true},r=>reports.push(r.type));
      const raf=window.requestAnimationFrame;let frames=0;
      film.set({w:300,h:200,dpr:1,active:true,mode:'midnight',progress:.1,x:0,y:0,yaw:0,zoom:0});
      while(frames++<6)await new Promise(r=>raf(r));
      film.stop();count++;
    }
    await new Promise(r=>setTimeout(r,500));
    return {count,reports:[...new Set(reports)]};
  });
  assert.deepEqual(drawn,{count:3,reports:['frame']});
  assert.deepEqual(errors,[]);
});
