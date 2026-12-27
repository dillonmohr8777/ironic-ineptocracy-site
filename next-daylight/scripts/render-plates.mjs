// Render the same geometry used by the worker, without a network connection.
// Production is a static export. Chromium and Sharp stay on the build host.
import {chromium} from 'playwright-core';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import sharp from 'sharp';
import {artwork} from './edition-files.mjs';
import {moment,at,MARK} from '../room/shot.mjs';

// Moments of the film, by the clock that melts him or by a mark in the shot.
const scene={'melt-1':moment(.23),'melt-2':moment(.48),helix:moment(.67),'cell-1':at(MARK.cell+14),'cell-2':at(MARK.strand),'cell-3':at(MARK.dock+18)};

const dir=process.argv[2]==='dev'?'public':'out';
await mkdir(dir+'/plates',{recursive:true});
await mkdir(dir+'/images/social',{recursive:true});
const server=process.platform==='linux'&&process.arch==='x64'?(await import('@sparticuz/chromium')).default:null;
const browser=await chromium.launch(server?{
 executablePath:await server.executablePath(),args:[...server.args,'--enable-unsafe-swiftshader']
}:{args:['--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1200,height:630},serviceWorkers:'block'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{
   const {origin,pathname}=new URL(route.request().url());
   if(origin!=='http://localhost')return route.abort();
   if(pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'});
   if(/^\/(images\/cast\/char-(darnell|javon|garnier)\.webp|fonts\/[a-z0-9-]+\.woff2|plates\/(case|portrait)\.webp|relief\/[a-z-]+\.(webp|bin))$/.test(pathname))return route.fulfill({path:dir+pathname});
   return route.abort();
 });
 await page.goto('http://localhost/');
 await page.addScriptTag({path:'public/reading-room.js'});
 async function render(name,w,h,phase=1.32,x=0){
  const code=name.replace(/-night$/,'');
  const mode=name.endsWith('-night')?'midnight':'daylight';
  const dpr=process.env.ROOM_SUPERSAMPLE==='2'&&code!=='logo'?2:1;
  const data=await page.evaluate(async({code,w,h,phase,x,dpr,mode,progress})=>{
    const canvas=document.createElement('canvas');
    const kind=code==='helix'||/^(opening|melt|cell)-/.test(code)?'film':code.startsWith('case')?'case':code;
    let ok=false;
    const room=await window.createReadingRoom(canvas,{kind,centred:code==='helix',still:true,low:false,phase},r=>{ok=r.type==='frame'});
    room.set({w,h,active:true,dpr,x,mode:kind==='film'?mode:'dusk',progress});
    if(!ok)throw Error('No frame for '+code);
    const result=canvas.toDataURL('image/png').split(',')[1];
    room.stop();canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
    return result;
  },{code,w,h,phase,x,dpr,mode,progress:code==='case1'?.5:code==='case2'?1:scene[code]??0});
  const png=Buffer.from(data,'base64');
  if(png.length<800)throw Error('Empty artwork '+code);
  return png;
 }
 for(const code of artwork){
   const dest=dir+'/plates/'+code+'.webp';
   if(code==='ribbons'){
     const strips=[];
     for(let i=0;i<25;i++)strips.push({input:await render('logo',144,96,.3+i*.11,.6*Math.sin(i*.17)),top:0,left:i*144});
     await sharp({create:{width:3600,height:96,channels:4,background:'#00000000'}}).composite(strips).webp({quality:86}).toFile(dest);
   }else{
     const [w,h]=/^(opening-wide|melt-|cell-)/.test(code)?[1600,1000]:code.startsWith('opening-phone')?[780,1688]:code==='portrait'?[896,1200]:code.startsWith('helix')?[900,1200]:code==='logo'?[400,270]:[1200,960];
     const png=await render(code,w,h);
     await sharp(png).webp({quality:/^(opening|melt|cell)-/.test(code)?78:86,effort:5}).toFile(dest);
     if(code==='logo'&&dir==='out'){
       for(const n of [180,192,512,48]){
         const b=await sharp(png).resize(n,n,{fit:'contain',background:'#151617'}).flatten({background:'#151617'}).png().toBuffer();
         if(n===48){
           const hdr=Buffer.alloc(22);
           hdr.writeUInt16LE(1,2);hdr.writeUInt16LE(1,4);hdr[6]=hdr[7]=48;
           hdr.writeUInt16LE(1,10);hdr.writeUInt16LE(32,12);
           hdr.writeUInt32LE(b.length,14);hdr.writeUInt32LE(22,18);
           await writeFile('out/favicon.ico',Buffer.concat([hdr,b]));
         }else await writeFile('out/'+(n===180?'apple-touch-icon':'icon-'+n)+'.png',b);
       }
     }
   }
 }
 const fonts=await readFile('src/app/fonts.css','utf8');
 await page.setContent(`<!doctype html><style>${fonts}
 body{margin:0;padding:95px 66px;background:radial-gradient(ellipse at 79% 44%,#314454,transparent 58%),#050d15;color:#f7eedc;height:630px;box-sizing:border-box}
 h1{font:400 129px/.91 "Instrument Serif";letter-spacing:-.047em;margin:40px 0}
 i{font-weight:400}b{color:#ee6045;font-weight:400}
 small{font:500 18px "IBM Plex Mono";color:#f5856c;letter-spacing:.13em}
 p{font:400 37px "Instrument Serif";margin:0}
 img{position:absolute;width:560px;top:-5px;left:592px;filter:drop-shadow(12px 30px 21px #0009)}
 </style><small>A NOVEL BY DILLON MOHR</small><h1>The <i>Ironic</i><br>Ineptocracy<b>.</b></h1><p>Failure isn’t an accident. It’s policy.</p><img src="/plates/portrait.webp">`);
 await page.evaluate(async()=>{await document.fonts.ready;await document.images[0].decode()});
 await page.screenshot({path:dir+'/images/social/case-017.png'});
 if(errors.length)throw Error(errors.join(', '));
 console.log('Rendered',artwork.length,'3D plates and press card');
}finally{await browser.close()}
