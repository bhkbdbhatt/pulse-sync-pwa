import test from 'node:test';
import assert from 'node:assert/strict';
import { heartRate, breathingPhase, parseHistory } from '../dist/production-tools.js';
test('Bluetooth heart rate uses the flag and little endian encoding',()=>{
  const read=a=>heartRate(new DataView(Uint8Array.from(a).buffer));
  assert.equal(read([0,72]),72);
  assert.equal(read([1,44,1]),300);
  assert.equal(read([1,44]),undefined);
  assert.equal(read([0,0]),undefined);
});
test('4-7-8 timing and repeat boundaries',()=>{
  assert.equal(breathingPhase(0).label,'Inhale');
  assert.equal(breathingPhase(4).label,'Hold');
  assert.equal(breathingPhase(11).label,'Exhale');
  assert.equal(breathingPhase(19).label,'Inhale');
  assert.equal(breathingPhase(18).remaining,1);
});
test('history validates entries, strips extra fields and bounds retention',()=>{
  assert.deepEqual(parseHistory('broken'),[]);
  assert.deepEqual(parseHistory(JSON.stringify([{ended:100,seconds:5,secret:'x'},{ended:-1,seconds:7},{ended:100,seconds:90000}])),[{ended:100,seconds:5}]);
  assert.equal(parseHistory(JSON.stringify(Array.from({length:80},()=>({ended:100,seconds:2})))).length,50);
});
