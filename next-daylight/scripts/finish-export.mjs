// Only distribute reviewed assets, including on hosts that serve out/ directly.
// The legacy publication in the repository is never an asset source.
import {access,readdir,rm} from 'node:fs/promises';
import {paths,assets,media} from './edition-files.mjs';
const allowed = new Set([...assets,...media,'images/cast/char-darnell.webp','images/cast/char-javon.webp','images/cast/char-garnier.webp','images/cast/char-alec.webp','images/cast/char-dre.webp','images/cast/char-avigail.webp','images/editorial/plate-capitol-daylight.webp']);
async function filter(dir=''){
 for(const entry of await readdir('public/'+dir,{withFileTypes:true})){
  const file=dir+entry.name;
  if(entry.isDirectory()) await filter(file+'/');
  else if(!allowed.has(file)&&!/^fonts\/[\w-]+\.woff2$/.test(file)) await rm('out/'+file,{force:true});
 }
}
await filter();
for(const path of [...paths.map(s=>s.slice(1)+'index.html'),...allowed]) await access('out/'+path);
await rm('.next',{recursive:true,force:true});
console.log('Verified static reader and reviewed assets.');
