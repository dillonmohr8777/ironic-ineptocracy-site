import {test} from 'node:test';
import assert from 'node:assert/strict';
import {paths} from './edition-files.mjs';

test('public edition only lists the seven introductory profiles',()=>{
  const allowed = ['alec-daheim','avigail','darnell-covington','dijon-garnier','dre-cole','javon-whitfield','ronald-mcnulty'];
  const files = paths.filter(path=>path.startsWith('/characters/') && path!='/characters/');
  assert.equal(files.length, allowed.length);
  for(const slug of allowed) assert.ok(files.includes('/characters/'+slug+'/'));
});
