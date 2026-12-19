import test from 'node:test';
import assert from 'node:assert/strict';
import { mapActuators } from '../dist/lib/mapper/index.js';
import { OutputGuard, defaults } from '../dist/lib/safety/index.js';
import { Clock, readStats } from '../dist/lib/sync/clock.js';
import { profiles, Trace, replay } from '../dist/lib/testing/index.js';
import { invite, signer } from '../dist/lib/sync/index.js';

test('fragment key authenticates the room description and is not part of the room ID', async () => {
  const room = invite();
  assert.deepEqual(invite(room.hash), room);
  const sdp = { type:'offer', sdp:'example' };
  const auth = signer(room.roomId, room.key);
  const tag = await auth.sign(sdp);
  assert.ok(await auth.verify(sdp, tag));
  assert.ok(!await signer(room.roomId, invite().key).verify(sdp, tag));
  assert.ok(!await auth.verify({ ...sdp, type:'answer' }, tag));
});

test('mapping respects device indexes, bounds, curves, direction and permissions', () => {
  const all = ['vibrate', 'rotate', 'oscillate', 'linear'];
  const map = (profile, value, curve = 'linear') => mapActuators(profile, value, curve, all);
  assert.deepEqual(map(profiles.dual, 1).map(c => c.value), [1, 0.8]);
  assert.equal(map(profiles.rotator, 0.5)[0].value, -0.5);
  assert.equal(map(profiles.linear, 2)[0].value, 0.85);
  assert.equal(map(profiles.oscillator, 0.5, 'ease-in')[0].value, 0.25);
  assert.ok(map(profiles.dual, 1, 'soft-cap')[0].value < 1);
  assert.deepEqual(mapActuators(profiles.rotator, 1, 'linear', ['vibrate']), []);
});

test('receiver coalesces bursts, caps output, slews after idle and stops without waiting', () => {
  const sent = [];
  const guard = new OutputGuard(profiles.dual, { ...defaults, maxIntensity: 0.12, maxRampPerSecond: 1 },
    commands => sent.push(commands));
  guard.arm(0);
  for (let t = 0; t < 200; t++) {
    guard.input(1, t);
    guard.tick(t);
  }
  assert.equal(sent.length, 3);
  assert.ok(sent[0][0].value <= 0.05);
  assert.equal(sent.at(-1)[0].value, 0.12);
  guard.stop();
  assert.deepEqual(sent.at(-1), []);
  guard.input(1, 210);
  guard.tick(300);
  assert.deepEqual(sent.at(-1), []);
});

test('heartbeat deadline cannot be revived by a late callback or queued input', () => {
  const sent = [];
  const guard = new OutputGuard(profiles.dual, defaults, commands => sent.push(commands));
  guard.arm(0);
  guard.input(1, 10);
  guard.tick(50);
  guard.beat(250);
  guard.tick(999);
  assert.ok(sent.at(-1).length);
  guard.beat(1000);
  guard.tick(1050);
  assert.deepEqual(sent.at(-1), []);
  assert.equal(guard.armed, false);
});

test('mixed channels are filtered locally and nonlinear curves cannot bypass the ramp', () => {
  const sent = [];
  const profile = { name:'mixed', features:[...profiles.dual.features, ...profiles.rotator.features] };
  const guard = new OutputGuard(profile, {
    ...defaults, allowedChannels:['rotate'], reverseRotation:true, curve:'ease-in', maxIntensity:0.4
  }, commands => sent.push(commands));
  guard.arm(0);
  guard.input(1, 0);
  for (let now = 50; now <= 500; now += 50) guard.tick(now);
  assert.ok(sent.every(batch => batch.length === 1 && batch[0].channel === 'rotate'));
  assert.equal(sent.at(-1)[0].value, 0.4);
  guard.input(1, 510, 300);
  assert.equal(guard.dropped, 1);
  guard.stop();
  assert.deepEqual(sent.at(-1), []);
});

test('latency is relative to source time; stop clears delayed frames', () => {
  const sent = [];
  const guard = new OutputGuard(profiles.dual, { ...defaults, latencyMs: 150 }, c => sent.push(c));
  guard.arm(0);
  guard.input(1, 0, 50);
  guard.tick(50);
  assert.equal(sent.length, 0);
  guard.tick(100);
  assert.equal(sent.length, 1);
  guard.input(1, 125);
  guard.input(0, 130);
  guard.tick(300);
  assert.deepEqual(sent.at(-1), []);
});

test('a mixed device uses the matching v3 commands and stop applies to the whole device', async () => {
  const { packets } = await import('../dist/lib/transport/index.js');
  const batch = packets(3, [
    { channel:'rotate', index:1, value:-0.4 },
    { channel:'linear', index:0, value:0.5 },
    { channel:'oscillate', index:2, value:0.3 }
  ]);
  assert.deepEqual(batch.RotateCmd.Rotations, [{ Index:1, Speed:0.4, Clockwise:false }]);
  assert.equal(batch.LinearCmd.Vectors[0].Position, 0.5);
  assert.equal(batch.ScalarCmd.Scalars[0].ActuatorType, 'Oscillate');
  assert.deepEqual(packets(3, []), { StopDeviceCmd: { DeviceIndex:3 } });
});

test('NTP clock removes processing time and smooths minor drift; data-only stats omit RTP jitter', () => {
  const clock = new Clock();
  clock.sample(0, 105, 125, 30);
  assert.equal(clock.offset, 100);
  clock.sample(1000, 1115, 1115, 1010);
  assert.ok(clock.offset > 100 && clock.offset < 110);
  const stats = readStats(new Map([
    ['transport', { type:'transport', selectedCandidatePairId:'pair' }],
    ['pair', { localCandidateId:'local', currentRoundTripTime:0.023 }],
    ['local', { candidateType:'host' }]
  ]));
  assert.equal(stats.rtt, 23);
  assert.equal(stats.ice, 'host');
  assert.equal(stats.jitter, undefined);
});

test('JSON replay preserves event order and relative times, including late ACKs', () => {
  const trace = new Trace(50);
  trace.add(60, { kind:'command', commands:[] });
  trace.add(70, { kind:'jitter', ms:120 });
  trace.add(75, { kind:'disconnect' });
  trace.add(180, { kind:'ack', ms:120 });
  const events = [];
  replay(JSON.stringify(trace), event => events.push([event.at, event.kind]));
  assert.deepEqual(events, [[10,'command'], [20,'jitter'], [25,'disconnect'], [130,'ack']]);
  assert.throws(() => replay('[{"at":-1,"kind":"disconnect"}]', () => {}));
});
