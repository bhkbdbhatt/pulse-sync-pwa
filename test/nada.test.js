import test from 'node:test';
import assert from 'node:assert/strict';
import {nadaIds,nadaCatalog,generateNada,nadaMix,isNadaId} from '../dist/nada.js';
test('seven distinct finite audible original sounds and localized descriptions',()=>{
 const fingerprints=new Set();
 for(const id of nadaIds){
  let seed=12;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const data=generateNada(id,8000,rand);assert.equal(data.length,48000);
  assert.ok(data.every(x=>Number.isFinite(x)&&Math.abs(x)<=1),id);
  assert.ok(data.some(x=>Math.abs(x)>0.05),id);
  assert.ok(Math.abs(data[0])===0&&Math.abs(data.at(-1))===0,id);
  fingerprints.add(data.slice(1000,1040).join(','));
  for(const lang of ['en','hi','gu']){assert.ok(nadaCatalog[id].name[lang]);assert.ok(nadaCatalog[id].description[lang].length>20);}
 }
 assert.equal(fingerprints.size,7);assert.equal(isNadaId('rain'),false);assert.throws(()=>generateNada('tabla',Infinity));
});
test('tanpura accompaniment shares bounded gain and never duplicates itself',()=>{
 for(const id of nadaIds)for(const volume of [0,25,100,1000,NaN]){
  const gain=nadaMix(true,id,volume);assert.ok(gain.main+gain.drone<=0.12000001);
  if(id==='tanpura')assert.equal(gain.drone,0);
 }
 assert.equal(nadaMix(false,'bansuri',100).drone,0);
});
