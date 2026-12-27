// The one-cell shot is a pure function of scroll. Check it without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import sharp from 'sharp';
import {PASSAGE,SCROLL,MARK as M,SECONDS,take,closeness} from '../room/take.mjs';
import {TARGET,FACE,CHEEK,PORE,BOND,SMALL,SEATED,pose,cellPath,lensPose,helixPoint,bondTurns,clock,moment} from '../room/shot.mjs';
import {RADIUS,TURNS,opticalAxis} from '../room/vertical.mjs';

const screens=[['desktop',1440,900],['wide',1920,960],['laptop',1024,640],['phone',390,844],['small phone',320,568],['tablet',768,1024],['phone on its side',740,360]];
const HOME=[.0077,1.62,.355];
function sample(s,w,h){
  const compact=w<861,aspect=compact&&h<=510?w*.42/h:w/h;
  const frame=pose(s/SCROLL,aspect,compact,false,h);
  // The cheek rides with the body, so scale the resting point with it.
  const home=[HOME[0]*frame.height/3.93,(1753-207)/1728*frame.height+frame.crown-frame.height,HOME[2]*frame.height/3.93];
  const cell=cellPath(frame,home);
  return {frame,home,cell,lens:lensPose(frame,cell.position,{aspect,compact})};
}
const gap=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));

test('the clock only runs forward and the watched take covers the whole shot',()=>{
  let last=-1;
  for(let s=0;s<=SCROLL;s+=.5){const m=clock(s/SCROLL);assert.ok(m>=last,'clock went back at '+s);last=m}
  assert.equal(clock(0),0);assert.equal(clock(1),1);
  for(const m of [.1,.3,.5,.62,.9])assert.ok(Math.abs(clock(moment(m))-m)<1e-6);
  last=-1;for(let t=0;t<=SECONDS;t+=.05){assert.ok(take(t)>=last);last=take(t)}
  assert.equal(take(0),0);assert.ok(Math.abs(take(SECONDS)*SCROLL-M.anatomy)<1e-9);
});

test('the lens never jumps on any screen',()=>{
  for(const [name,w,h] of screens){
    let before;
    for(let s=M.push;s<=M.anatomy;s+=.25){
      const {lens}=sample(s,w,h);
      assert.ok([...lens.position,...lens.target,lens.fov,lens.roll,...lens.axis].every(Number.isFinite));
      if(before){
        // Judge movement against how far away the lens is, which is what the eye sees.
        assert.ok(gap(lens.target,before.target)/lens.distance<.08,name+' target jumps at '+s);
        assert.ok(Math.abs(Math.log(lens.distance/before.distance))<.05,name+' distance jumps at '+s);
        assert.ok(gap(lens.direction,before.direction)<.045,name+' swings too fast at '+s);
        assert.ok(Math.abs(lens.fov-before.fov)<.9&&Math.abs(lens.axis[0]-before.axis[0])<.01&&Math.abs(lens.axis[1]-before.axis[1])<.01,name+' reframes at '+s);
      }
      before=lens;
    }
  }
});

test('the shot joins the original film without a seam',()=>{
  for(const [name,w,h] of screens)for(const s of [M.push,M.anatomy]){
    const {lens}=sample(s,w,h),compact=w<861;
    assert.ok(gap(lens.position,[0,0,10])<1e-6,name+' camera moved at '+s+' '+lens.position);
    assert.ok(Math.abs(lens.fov-33.398)<1e-6&&Math.abs(lens.axis[0]-opticalAxis(compact,false))<1e-6&&Math.abs(lens.axis[1]-.5)<1e-6,name+' framing differs at '+s);
    assert.ok(Math.abs(lens.roll)<1e-9);
  }
});

test('the same cell leaves his cheek, clears every bond and ends in the open one',()=>{
  for(const [name,w,h] of screens){
    const start=sample(M.release-30,w,h);
    assert.ok(gap(start.cell.position,start.home)<1e-9,name+' does not start in the skin');
    let nearest=9,last=start.cell.position[1];
    for(let s=M.release;s<=M.dock;s+=.5){
      const {frame,cell}=sample(s,w,h),u=frame.scale;
      if(s<M.dock-14)assert.ok(cell.position[1]<=last+.02*u,name+' rises at '+s);
      last=cell.position[1];
      if(cell.fall<.25||s>M.dock-7)continue;
      // Distance to each placed bond, taken as a rod across the axis.
      for(let j=0;j<49;j++){
        const turns=TURNS*(frame.amount-(j+.5)/49);
        if(turns<.02||j===BOND)continue;
        const a=helixPoint(frame,turns,-RADIUS),b=helixPoint(frame,turns,RADIUS);
        const ab=b.map((v,i)=>v-a[i]),t=Math.min(1,Math.max(0,ab.reduce((n,v,i)=>n+v*(cell.position[i]-a[i]),0)/ab.reduce((n,v)=>n+v*v,0)));
        nearest=Math.min(nearest,(gap(cell.position,a.map((v,i)=>v+ab[i]*t))-frame.radius)/u);
      }
    }
    assert.ok(nearest>.015,name+' cell passes '+nearest.toFixed(3)+' from a bond');
    for(const s of [M.dock,M.settle,M.anatomy,1273,SCROLL]){
      const {frame,cell}=sample(s,w,h),seat=helixPoint(frame,bondTurns(frame),0);
      assert.ok(gap(cell.position,seat)<1e-6,name+' is not seated at '+s);
      assert.ok(Math.abs(frame.radius/frame.scale*.93-SEATED)<1e-6);
    }
    // It is in the picture, facing the reader, when the words return.
    for(const s of [M.anatomy,1273]){
      const {frame}=sample(s,w,h),seat=helixPoint(frame,bondTurns(frame),0),angle=frame.turn+2*Math.PI*bondTurns(frame);
      assert.ok(Math.abs(seat[1])<2.2,name+' cell is out of frame at '+s);
      assert.ok(Math.abs(Math.cos(angle))>.95,name+' bond is edge on at '+s);
    }
  }
  assert.ok(SMALL<SEATED/30);
});

test('each photograph on the way in is sharper than the one above it',async()=>{
  for(const name of ['harvard','military']){
    const base='public/relief/darnell-'+name,size=async part=>{const {width,height}=await sharp(base+part+'.webp').metadata();return [width,height]};
    const [w,h]=await size('');assert.deepEqual([w,h],[887,1774]);
    const face=(await size('-face'))[0]/FACE[2],cheek=(await size('-cheek'))[0]/CHEEK,pore=(await size('-pore'))[0]/PORE;
    assert.ok(face>4&&cheek>4*face&&pore>4*cheek,name+' '+[face,cheek,pore].map(v=>v.toFixed(1)));
    // The target sits on lit skin inside every window.
    const [x,y]=TARGET[name];
    assert.ok(x>FACE[0]+40&&x<FACE[0]+FACE[2]-40&&y>FACE[1]+40&&y<FACE[1]+FACE[3]-40);
    const {data}=await sharp(base+'.webp').ensureAlpha().extract({left:Math.round(x)-2,top:Math.round(y)-2,width:5,height:5}).raw().toBuffer({resolveWithObject:true});
    for(let i=0;i<data.length;i+=4)assert.ok(data[i+3]>249&&data[i]>data[i+1]&&data[i+1]>data[i+2]&&data[i]>95,name+' target is not skin');
  }
});

test('page heights, captions and counts agree with the renderer',async()=>{
  const css=await readFile('src/app/one-cell.css','utf8');
  assert.match(css,new RegExp('\\.beat\\.close\\{[^}]*min-height:max\\('+PASSAGE.cell+'svh,'));
  assert.equal(PASSAGE.cell,PASSAGE.inside);
  assert.match(css,new RegExp('#bond\\{min-height:max\\('+PASSAGE.bond+'svh,'));
  const phone=css.slice(css.indexOf('@media(max-width:860px)')),near=+phone.match(/\.beat\.close\{min-height:(\d+)svh/)[1],bond=+phone.match(/#bond\{min-height:(\d+)svh/)[1];
  // Same share of the scroll on a phone, where the other passages are shorter.
  const before=100+112*2+135,total=before+near*2+bond+112*3-100;
  assert.ok(Math.abs(before/total-PASSAGE.before/SCROLL)<.004,'phone shot starts early or late');
  assert.ok(Math.abs((before+near*2+bond)/total-(PASSAGE.before+PASSAGE.cell*2+PASSAGE.bond)/SCROLL)<.004,'phone shot ends early or late');
  assert.equal(closeness(0),0);assert.equal(closeness(1),0);assert.equal(closeness(M.nucleus/SCROLL),1);
  const cells=JSON.parse(await readFile('src/lib/cells.json','utf8'));
  for(const k of ['harvard','military'])assert.ok(cells[k]>7000);
});

// Drivers may return anything for these, so one phone could show what another does not.
test('no shader relies on a result that GLSL leaves undefined',async()=>{
  const number=/^\s*-?(\d+\.?\d*|\.\d+)\s*$/;
  for(const file of (await readdir('room')).filter(f=>f.endsWith('.js'))){
    const shaders=(await readFile('room/'+file,'utf8')).split('`').filter((_,i)=>i%2).join('\n');
    for(const m of shaders.matchAll(/\b(smoothstep|pow)\(/g)){
      const parts=[''];let depth=0,i=m.index+m[0].length;
      for(;depth||shaders[i]!==')';i++){const c=shaders[i];if(c==='(')depth++;if(c===')')depth--;if(c===','&&!depth)parts.push('');else parts[parts.length-1]+=c}
      const text=file+': '+shaders.slice(m.index,i+1);
      if(m[1]==='smoothstep'&&number.test(parts[0])&&number.test(parts[1]))assert.ok(+parts[0]<+parts[1],'edges run backwards in '+text);
      if(m[1]==='pow')assert.ok(!/^\s*2\.0*\s*$/.test(parts[1])||/^\s*(1\.0? *-|0?\.5 *\+)/.test(parts[0]),'square a value that can be negative by multiplying in '+text);
    }
  }
});
