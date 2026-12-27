import {build} from 'esbuild';
import {writeFile} from 'node:fs/promises';
import {compileCells} from './art/cells.mjs';

const counts={};
for(const name of ['harvard','military']){
 const {output,count,covered}=await compileCells(name);
 await writeFile('public/relief/darnell-'+name+'-cells.bin',output);
 counts[name]=count;
 console.log(name,count,'cells from',covered,'source pixels,',output.length,'bytes');
}
// The page quotes these numbers, so they are written only here.
await writeFile('src/lib/cells.json',JSON.stringify(counts)+'\n');
await build({entryPoints:['room/main.js'],bundle:true,format:'iife',target:'es2020',minify:true,outfile:'public/reading-room.js',legalComments:'inline'});
