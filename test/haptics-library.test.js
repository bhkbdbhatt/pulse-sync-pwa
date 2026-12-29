import test from 'node:test';
import assert from 'node:assert/strict';
import {buildPhonePattern,parsePatternLibrary,tapTempo} from '../dist/phone-haptics.js';
const settings={bpm:100,pulse:120,gap:200,count:4};
test('new presets are finite local cues',()=>{assert.deepEqual(buildPhonePattern('triple',settings),[70,110,70,110,70]);assert.deepEqual(buildPhonePattern('interval',settings),[100,900,100,900,100]);});
test('tap tempo uses median intervals and rejects bad taps',()=>{assert.equal(tapTempo([0,600,1200,1800]),100);assert.equal(tapTempo([0,500,1000,1500,2400]),120);assert.equal(tapTempo([0,100]),undefined);assert.equal(tapTempo([0,100,200]),undefined);});
test('library is bounded, strictly parsed and sanitized',()=>{const p={name:' Focus ',pattern:'custom',settings:{...settings,pulse:999999},extra:'discard'};assert.deepEqual(parsePatternLibrary(JSON.stringify([p])),[{name:'Focus',pattern:'custom',settings:{...settings,pulse:300}}]);assert.throws(()=>parsePatternLibrary(JSON.stringify([p,p])));assert.throws(()=>parsePatternLibrary(JSON.stringify([{...p,pattern:'invalid'}])));assert.throws(()=>parsePatternLibrary(JSON.stringify([{...p,settings:{...settings,bpm:'90'}}])));assert.throws(()=>parsePatternLibrary('x'.repeat(32769)));});
