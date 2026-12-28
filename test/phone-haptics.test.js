import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPhonePattern, requestPhoneVibration } from '../dist/phone-haptics.js';

const defaults = { bpm: 100, pulse: 120, gap: 200, count: 4 };
test('phone presets and rhythm use alternating on/off milliseconds', () => {
  assert.deepEqual(buildPhonePattern('test', defaults), [180]);
  assert.deepEqual(buildPhonePattern('double', defaults), [90, 120, 90]);
  assert.deepEqual(buildPhonePattern('rhythm', defaults), [70,530,70,530,70,530,70,530,70,530,70]);
  assert.deepEqual(buildPhonePattern('custom', defaults), [120,200,120,200,120,200,120]);
});
test('custom and tempo input is bounded, including malformed numbers', () => {
  const p = buildPhonePattern('custom', { bpm: NaN, pulse: 1e9, gap: -1, count: 1e9 });
  assert.equal(p.length, 11);
  assert.equal(p.reduce((a,b) => a+b,0), 2050);
  assert.deepEqual(buildPhonePattern('custom', { bpm: NaN, pulse: NaN, gap: Infinity, count: NaN }),
    buildPhonePattern('custom', defaults));
  for (const bpm of [40,180,NaN,-1,Infinity]) {
    const rhythm = buildPhonePattern('rhythm', {...defaults,bpm});
    assert.ok(rhythm.reduce((a,b)=>a+b,0) <= 7570);
    assert.ok(rhythm.every(n=>Number.isInteger(n)&&n>0));
  }
});
test('only visible pages request vibration; missing, rejected and throwing APIs preview', () => {
  const pattern = [180];
  let called = 0;
  const accept = value => { called++; assert.deepEqual(value, pattern); return true; };
  assert.equal(requestPhoneVibration(accept, pattern, false), 'hidden');
  assert.equal(called, 0);
  assert.equal(requestPhoneVibration(accept, pattern, true), 'accepted');
  assert.equal(called, 1);
  assert.equal(requestPhoneVibration(undefined, pattern, true), 'preview');
  assert.equal(requestPhoneVibration(()=>false, pattern, true), 'preview');
  assert.equal(requestPhoneVibration(()=>{throw Error('blocked')}, pattern, true), 'preview');
});
