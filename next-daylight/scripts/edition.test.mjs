import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {paths,media} from './edition-files.mjs';

test('public edition lists the ten character files the author approved',()=>{
  const allowed = ['alec-daheim','avigail','darnell-covington','dijon-garnier','dre-cole','javon-whitfield','leah','mark','ronald-mcnulty','sabrina'];
  const files = paths.filter(path=>path.startsWith('/characters/') && path!='/characters/');
  assert.equal(files.length, allowed.length);
  for(const slug of allowed) assert.ok(files.includes('/characters/'+slug+'/'));
});

const read=f=>readFile(new URL('../src/lib/'+f,import.meta.url),'utf8');
const copy=['files.json','pages.json','profiles.json','pictures.json'];
test('late plot stays out of the public copy',async()=>{
  const late=/jerusalem|mamilla|malaga|málaga|keshet|submarine|cannibal|exoskeleton|invisib|internment|orange county|headbutt|belarus|nixon complex|fort benning|the draft notice|drafted|chipped|brain chip|valkyrie|first pitch/i;
  for(const f of copy){const hit=(await read(f)).match(late);assert.equal(hit,null,f+': '+hit)}
});
test('the copy keeps the author’s house style',async()=>{
  for(const f of [...copy,'glossary.json','dispatches.json']){
    const text=await read(f);
    assert.doesNotMatch(text,/[\u2013\u2014]/,f+' has a long dash');
  }
  for(const f of copy)assert.doesNotMatch(await read(f),/\b(unlock|elevate|game-changer|delve|tapestry|testament|resonate|buckle up|bestseller|pre-order|coming soon)\b/i,f);
});
test('no living politician, party or billionaire is named in the book copy',async()=>{
  for(const f of copy)assert.doesNotMatch(await read(f),/\b(Trump|Musk|Biden|Harris|Vance|Bezos|Zuckerberg|Thiel|Obama|Pelosi|McConnell|Republicans?|Democrats?|MAGA)\b/,f);
});
test('every portrait and scene ships with its geometry',()=>{
  for(const f of media.filter(f=>f.startsWith('relief/')&&f.endsWith('-c.webp')))for(const s of ['-n.webp','-b.webp','-z.bin'])assert.ok(media.includes(f.replace('-c.webp',s)),f+s);
  for(const f of media.filter(f=>f.startsWith('scenes/')&&f.endsWith('.webp')))assert.ok(media.includes(f.replace('.webp','-z.bin')),f);
  for(const name of ['harvard','military'])assert.ok(media.includes('relief/darnell-'+name+'.webp'));
});
