import {build} from 'esbuild';
await build({entryPoints:['room/main.js'],bundle:true,format:'iife',target:'es2020',minify:true,outfile:'public/reading-room.js',legalComments:'inline'});
