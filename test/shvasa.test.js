import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveShvasaMode,shvasaPaced,shvasaDuration,breathPhase,phaseCue} from '../dist/shvasa.js';
test('natural and humming modes never prescribe breath timing or output cues',()=>{
 for(const mode of ['natural','humming']){
  assert.equal(shvasaPaced(mode),false);
  for(const ms of [0,4000,9000,300000])assert.equal(phaseCue(breathPhase(mode,ms)),undefined);
 }
 assert.equal(resolveShvasaMode('hold'),'natural');
});
test('gentle phases contain only inhale and exhale with exact boundaries',()=>{
 assert.deepEqual(breathPhase('equal',0),{kind:'inhale',index:0,progress:0});
 assert.deepEqual(breathPhase('equal',4000),{kind:'exhale',index:1,progress:0});
 assert.deepEqual(breathPhase('equal',8000),{kind:'inhale',index:2,progress:0});
 assert.equal(breathPhase('longer',8500).kind,'exhale');
 assert.equal(breathPhase('longer',9000).index,2);
 assert.equal(phaseCue(breathPhase('equal',0)).pulse,50);
 assert.equal(phaseCue(breathPhase('equal',4000)).pulse,80);
});
test('bounded session durations and invalid timestamps',()=>{
 for(const s of [30,60,180,300])assert.equal(shvasaDuration(s),s);
 assert.equal(shvasaDuration(Infinity),60);assert.equal(shvasaDuration(3600),60);
 assert.equal(breathPhase('equal',NaN).index,0);assert.equal(breathPhase('equal',-10).progress,0);
});
