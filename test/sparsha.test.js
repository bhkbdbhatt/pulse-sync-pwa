import test from 'node:test';
import assert from 'node:assert/strict';
import {rhythmIds,rhythmSteps,rhythmSchedule,rhythmSample,boundedTempo} from '../dist/sparsha.js';
test('simplified tala groupings have bounded beat counts and exact cycle durations',()=>{
 const lengths=[16,8,6,7,8];
 for(const [i,id] of rhythmIds.entries()){
  const steps=rhythmSteps(id,[2,1,0,1,2,1,0,1]);
  assert.equal(steps.length,lengths[i]);const s=rhythmSchedule(steps,80);
  assert.equal(s.duration,steps.length*750);assert.equal(s.pattern.reduce((a,b)=>a+b,0),s.duration);
  assert.ok(s.pattern.every(x=>x>=0));
  assert.ok(s.pattern.filter((_,i)=>i%2===0).every(x=>x<=100));
 }
 assert.equal(boundedTempo(10000),120);assert.equal(boundedTempo(NaN),80);
 assert.deepEqual(rhythmSchedule([0,0,0],80).pattern,[]);
 assert.deepEqual(rhythmSchedule([0,2],120).pattern,[0,500,100,400]);
});
test('audio shares exact beat offsets, respects rests and remains bounded',()=>{
 const steps=[0,1,2,0],s=rhythmSchedule(steps,120),rate=8000;
 const data=rhythmSample(steps,120,rate);assert.equal(data.length,s.duration*rate/1000);
 assert.ok(data.slice(0,4000).every(x=>x===0));assert.ok(data.slice(4000,4400).some(x=>Math.abs(x)>0.02));
 assert.ok(data.slice(8000,8800).some(x=>Math.abs(x)>0.02));assert.ok(data.slice(12000).every(x=>x===0));
 assert.ok(data.every(x=>Number.isFinite(x)&&Math.abs(x)<=.42));
});
