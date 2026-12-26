// Optional media build. Run from next-daylight with Chromium and ffmpeg installed.
// The website build itself needs only the two finished films and their stills.
import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir,rename} from 'node:fs/promises';
import {join} from 'node:path';
import sharp from 'sharp';
import './bundle-room.mjs';

const output=process.argv[2]||'public/video';
await mkdir(output,{recursive:true});
const browser=await chromium.launch(process.platform==='darwin'
  ?{channel:'chromium',args:['--use-angle=metal','--ignore-gpu-blocklist']}
  :{args:['--enable-unsafe-swiftshader']});
try{
 for(const mode of ['daylight','midnight']){
   const page=await browser.newPage({viewport:{width:1080,height:1200},serviceWorkers:'block'});
   const issues=[];
   page.on('pageerror',error=>issues.push(error.message));
   page.on('console',message=>{if(message.type()==='error')issues.push(message.text().slice(0,400))});
   await page.route('**/*',route=>{
     const {origin,pathname}=new URL(route.request().url());
     if(origin!=='http://localhost')return route.abort();
     if(pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'});
     if(/^\/relief\/darnell-(harvard|military)(-cells\.bin|\.webp)$/.test(pathname))return route.fulfill({path:'public'+pathname});
     return route.abort();
   });
   await page.goto('http://localhost/');
   await page.addScriptTag({path:'public/reading-room.js'});
   await page.evaluate(async()=>{
     window.clock=1000;performance.now=()=>window.clock;
     window.stage=document.createElement('canvas');
     window.film=await window.createReadingRoom(stage,{kind:'film',low:false,still:true,centred:true},event=>{
       if(event.type!=='frame')throw Error('Lost the film renderer');
     });
   });
   const out=join(output,mode==='daylight'?'darnell-melt':'darnell-melt-night');
   const enc=spawn('ffmpeg',['-v','error','-y','-framerate','30','-f','image2pipe','-vcodec','mjpeg','-i','pipe:0',
     '-vf','scale=1080:1200:flags=lanczos','-an','-c:v','libx264','-preset','fast','-threads','3','-crf','18',
     '-maxrate','6400k','-bufsize','6400k','-g','30','-pix_fmt','yuv420p','-movflags','+faststart',out+'.part.mp4'],
     {stdio:['pipe','ignore','inherit']});
   const done=once(enc,'exit');
   enc.stdin.on('error',error=>issues.push(error.message));
   try{
     for(let i=0;i<300;i++){
       const jpeg=await page.evaluate(({i,mode})=>{
         window.clock=1000+i*1000/30;
         const t=i/299,u=Math.min(1,t/.95),progress=.67*(u+u*u*(1-u));
         window.film.set({w:1080,h:1200,dpr:1.5,active:true,mode,progress,x:.14*Math.sin(5*t),y:0});
         return window.stage.toDataURL('image/jpeg',.966).split(',')[1];
       },{i,mode});
       if(!jpeg||issues.length)throw Error(issues.join(', ')||'No frame');
       const data=Buffer.from(jpeg,'base64');
       if(i===161)await sharp(data).resize(1080,1200).webp({quality:92}).toFile(out+'.part.webp');
       if(!enc.stdin.write(data))await once(enc.stdin,'drain');
       if(i%60===0)console.log(mode,i,'/ 300');
     }
   }finally{enc.stdin.end()}
   const [code]=await done;
   if(code!==0||issues.length)throw Error('Encoding failed '+code+' '+issues.join(', '));
   await page.evaluate(()=>window.film.stop());
   await page.close();
   for(const ext of ['.mp4','.webp'])await rename(out+'.part'+ext,out+ext);
   console.log(mode,'300 / 300');
 }
}finally{await browser.close()}
