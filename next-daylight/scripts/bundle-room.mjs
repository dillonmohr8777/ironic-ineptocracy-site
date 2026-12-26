import {build} from 'esbuild';
import {writeFile} from 'node:fs/promises';
import {compileCells} from './art/cells.mjs';

for(const name of ['harvard','military']){
 const {output,count,covered}=await compileCells(name);
 await writeFile('public/relief/darnell-'+name+'-cells.bin',output);
 console.log(name,count,'cells from',covered,'source pixels,',output.length,'bytes');
}
await build({entryPoints:['room/main.js'],bundle:true,format:'iife',target:'es2020',minify:true,outfile:'public/reading-room.js',legalComments:'inline'});
