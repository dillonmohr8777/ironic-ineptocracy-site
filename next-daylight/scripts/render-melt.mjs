// Optional media build. Run from next-daylight with Chromium and ffmpeg installed.
// The website build itself needs only the two finished films and their stills.
//   node scripts/render-melt.mjs [folder] [width] [height] [daylight,midnight] [soundtrack.wav]
import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir,rename} from 'node:fs/promises';
import {join} from 'node:path';
import sharp from 'sharp';
import {SECONDS,MARK,at,take} from '../room/take.mjs';

const [output='public/video',w='1080',h='1200',modes='daylight,midnight',sound='']=process.argv.slice(2);
const width=+w,height=+h,RATE=24,HOLD=1.4,EXPOSURES=9,FRAMES=Math.round((SECONDS+HOLD)*RATE);
await mkdir(output,{recursive:true});
const browser=await chromium.launch(process.platform==='darwin'
  ?{channel:'chromium',args:['--use-angle=metal','--ignore-gpu-blocklist']}
  :{args:['--enable-unsafe-swiftshader']});
async function record(mode){
   const page=await browser.newPage({viewport:{width:1080,height:1200},serviceWorkers:'block'});
   const issues=[];
   page.on('pageerror',error=>issues.push(error.message));
   page.on('console',message=>{if(message.type()==='error')issues.push(message.text().slice(0,400))});
   await page.route('**/*',route=>{
     const {origin,pathname}=new URL(route.request().url());
     if(origin!=='http://localhost')return route.abort();
     if(pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'});
     if(/^\/relief\/darnell-(harvard|military)(-cells\.bin|(-face|-cheek|-pore)?\.webp)$/.test(pathname))return route.fulfill({path:'public'+pathname});
     return route.abort();
   });
   await page.goto('http://localhost/');
   await page.addScriptTag({path:'public/reading-room.js'});
   await page.evaluate(async({width,height})=>{
     window.clock=1000;performance.now=()=>window.clock;
     window.stage=document.createElement('canvas');
     // Exposures add up in half floats, so dark gradients stay smooth.
     window.print=Object.assign(document.createElement('canvas'),{width,height});
     window.paper=print.getContext('2d',{colorType:'float16'});
     window.film=await window.createReadingRoom(stage,{kind:'film',low:false,still:true,centred:true,steady:true},event=>{
       if(event.type!=='frame')throw Error('Lost the film renderer');
     });
   },{width,height});
   const out=join(output,mode==='daylight'?'darnell-melt':'darnell-melt-night');
   const enc=spawn('ffmpeg',['-v','error','-y','-framerate',String(RATE),'-f','image2pipe','-vcodec','mjpeg','-i','pipe:0',
     ...(sound?['-i',sound]:[]),
     '-c:v','libx264','-preset','slow','-threads','5','-crf','23',
     '-maxrate',width*height>1.6e6?'14M':'4000k','-bufsize',width*height>1.6e6?'28M':'8M','-g','48','-pix_fmt','yuv420p',
     ...(sound?['-c:a','aac','-b:a','160k','-shortest']:['-an']),'-movflags','+faststart',out+'.part.mp4'],
     {stdio:['pipe','ignore','inherit']});
   const done=once(enc,'exit');
   enc.stdin.on('error',error=>issues.push(error.message));
   // The poster is the cell as it tears loose.
   let poster=0;while(take(poster/RATE)<at(MARK.release-1))poster++;
   try{
     for(let i=0;i<FRAMES;i++){
       const jpeg=await page.evaluate(({mode,width,height,steps})=>{
         steps.forEach(({t,progress},k)=>{
           window.clock=1000+t*1000;
           window.film.set({w:width,h:height,dpr:1.25,active:true,mode,progress,x:.10*Math.sin(.34*t),y:0});
           paper.globalCompositeOperation=k?'lighter':'copy';paper.globalAlpha=1/steps.length;
           paper.drawImage(stage,0,0,width,height);
         });
         return window.print.toDataURL('image/jpeg',.97).split(',')[1];
       },{mode,width,height,steps:Array.from({length:EXPOSURES},(_,k)=>{const t=(i+k/EXPOSURES*.5)/RATE;return {t,progress:take(Math.min(SECONDS,t))}})});
       if(!jpeg||issues.length)throw Error(issues.join(', ')||'No frame');
       const data=Buffer.from(jpeg,'base64');
       if(i===poster)await sharp(data).webp({quality:88}).toFile(out+'.part.webp');
       if(!enc.stdin.write(data))await once(enc.stdin,'drain');
       if(i%120===0)console.log(mode,i,'/',FRAMES);
     }
   }finally{enc.stdin.end()}
   const [code]=await done;
   if(code!==0||issues.length)throw Error('Encoding failed '+code+' '+issues.join(', '));
   await page.evaluate(()=>window.film.stop());
   await page.close();
   for(const ext of ['.mp4','.webp'])await rename(out+'.part'+ext,out+ext);
   console.log(mode,FRAMES,'/',FRAMES);
}
try{await Promise.all(modes.split(',').map(record))}finally{await browser.close()}
