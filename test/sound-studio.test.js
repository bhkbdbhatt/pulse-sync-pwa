import test from 'node:test';
import assert from 'node:assert/strict';
import {layerNames,generateLayer,mixGains,timerSeconds,presets} from '../dist/sound-studio.js';
test('all twelve generated layers are finite, audible and bounded with zero edges',()=>{
  for(const layer of layerNames){
    let state=42;const rng=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
    const data=generateLayer(layer,8000,rng);
    assert.equal(data.length,48000);assert.ok(data.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));
    assert.ok(Math.abs(data[0])===0&&Math.abs(data.at(-1))===0);
    assert.ok(data.some(x=>Math.abs(x)>0.01),layer);
  }
});
test('mix gain normalization bounds the aggregate even at maximum',()=>{
  const all=Object.fromEntries(layerNames.map(k=>[k,100]));
  assert.ok(Object.values(mixGains(all,100)).reduce((a,b)=>a+b,0)<=0.280000001);
  assert.ok(Object.values(mixGains(all,100,true)).every(x=>x===0));
  assert.ok(Object.values(mixGains(all,NaN)).every(x=>x===0));
  assert.equal(Object.keys(presets).length,6);
});
test('timer is limited to supported durations',()=>{assert.equal(timerSeconds(5),300);assert.equal(timerSeconds(30),1800);assert.equal(timerSeconds(-1),0);assert.equal(timerSeconds(Infinity),0);});
