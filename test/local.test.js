import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { WebSocketServer } from 'ws';

test('only fresh ordered intensity is accepted, but delayed stop still wins', async () => {
  const { acceptFrame } = await import('../dist/lib/sync/index.js');
  const frame = { seq: 8, at: 900, value: 0.3 };
  assert.ok(acceptFrame(frame, 7, 1000));
  assert.ok(!acceptFrame(frame, 8, 1000));
  assert.ok(!acceptFrame(frame, 7, 1300));
  assert.ok(!acceptFrame({ ...frame, value: '30' }, 7, 1000));
  assert.ok(!acceptFrame({ ...frame, value: 101 }, 7, 1000));
  assert.ok(acceptFrame({ ...frame, value: 0 }, 7, 1300));
});

async function loopback(t, connect) {
  const server = new WebSocketServer({ host: '127.0.0.1', port: 0 });
  t.after(() => {
    for (const socket of server.clients) socket.terminate();
    server.close();
  });
  await once(server, 'listening');
  const connection = once(server, 'connection');
  connect(`ws://127.0.0.1:${server.address().port}`);
  return (await connection)[0];
}

test('mock registers by name, answers binary queries and logs stop', { timeout: 3000 }, async t => {
  const { mockDevice } = await import('../mock-device.js');
  const logs = [];
  const peer = await loopback(t, url => mockDevice(url, line => logs.push(line)));
  const [hello, binary] = await once(peer, 'message');
  assert.equal(binary, false);
  const { identifier, address, version } = JSON.parse(hello);
  assert.equal(identifier, 'LVSDevice');
  assert.equal(version, 0);
  peer.send(Buffer.from('DeviceType;'));
  const [reply, bytes] = await once(peer, 'message');
  assert.equal(bytes, true);
  assert.match(reply.toString(), new RegExp(`^Z:.*${address}`));
  peer.send(Buffer.from('Vibrate:13;'));
  peer.send(Buffer.from('Vibrate:0;'));
  peer.send(Buffer.from('Battery;'));
  assert.equal(String((await once(peer, 'message'))[0]), '90;');
  assert.match(logs.join('\n'), /Vibrate:13;.*\n.*Vibrate:0;.*STOP/);
});

test('vibration targets the right feature and stop cancels queued output', { timeout: 3000 }, async t => {
  const { connectHardware } = await import('../dist/lib/transport/index.js');
  const { OutputGuard, defaults } = await import('../dist/lib/safety/index.js');
  const { promise: ready, resolve } = Promise.withResolvers();
  let hub;
  const peer = await loopback(t, url => {
    hub = connectHardware(({ devices }) => { if (devices.length) resolve(devices[0]); }, url);
  });
  const receive = async () => JSON.parse((await once(peer, 'message'))[0])[0];
  assert.equal((await receive()).RequestServerInfo.MessageVersion, 3);
  peer.send(JSON.stringify([{ ServerInfo: { MaxPingTime: 0 } }]));
  assert.ok((await receive()).RequestDeviceList);
  peer.send(JSON.stringify([{ DeviceAdded: {
    DeviceIndex: 4, DeviceName: 'Test',
    DeviceMessages: { ScalarCmd: [{ ActuatorType: 'Rotate' }, { ActuatorType: 'Vibrate' }] }
  } }]));
  const profile = await ready;
  const guard = new OutputGuard(profile, defaults, batch => hub.write(profile.id, batch));
  guard.arm(0);
  guard.input(0.55, 0);
  guard.tick(50);
  guard.input(0.9, 60);
  const { ScalarCmd } = await receive();
  assert.equal(ScalarCmd.DeviceIndex, 4);
  assert.deepEqual(ScalarCmd.Scalars, [{ Index: 1, ActuatorType: 'Vibrate', Scalar: 0.05 }]);
  guard.stop();
  guard.tick(100);
  assert.equal((await receive()).StopDeviceCmd.DeviceIndex, 4);
  const extra = [];
  peer.on('message', data => extra.push(data));
  await new Promise(done => setTimeout(done, 100));
  assert.equal(extra.length, 0);
  hub.close();
});
