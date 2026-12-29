import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once, EventEmitter } from 'node:events';
import { createServer } from 'node:net';
import { chromium } from 'playwright-core';
import { mockDevice } from '../mock-device.js';

// Never run the test against an existing Central session or real device.
const executable = process.env.INTIFACE_ENGINE;
assert.ok(executable, 'Set INTIFACE_ENGINE to the Intiface Engine executable path');
for (const port of [12345, 54817]) {
  const probe = createServer().listen(port, '127.0.0.1');
  await once(probe, 'listening');
  probe.close();
}

const app = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, HOST: '127.0.0.1', PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit']
});
let engine, browser, device;
try {
  const [line] = await once(app.stdout, 'data', { signal: AbortSignal.timeout(5000) });
  const url = line.toString().match(/http:\/\/localhost:\d+/)[0];
  engine = spawn(executable, [
    '--websocket-port', '12345', '--use-device-websocket-server', '--log', 'warn',
    '--user-device-config-file', './buttplug-user-device-config.json'
  ], { stdio: 'inherit' });
  await once(engine, 'spawn');
  browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const leader = await browser.newPage();
  const receiver = await browser.newPage();
  const errors = [];
  for (const page of [leader, receiver]) {
    page.setDefaultTimeout(8000);
    page.on('pageerror', error => { console.error(error); errors.push(error.message); });
    page.on('console', msg => {
      if (msg.type() === 'warning') console.warn(msg.text());
      if (msg.type() === 'error') errors.push(msg.text());
    });
  }
  await leader.goto(`${url}/?demo=1`);
  await leader.locator('.spanda-private summary').click();
  await leader.check('#private-consent');await leader.click('#private-enter');
  const { hash } = new URL(leader.url());
  assert.match(hash, /^#[\w-]+\.[a-f0-9]{64}$/);
  const frames = [];
  receiver.on('websocket', socket => socket.on('framesent', ({ payload }) => frames.push(String(payload))));
  await receiver.clock.install();
  await receiver.goto(leader.url());
  await receiver.locator('.spanda-private summary').click();
  await receiver.check('#private-consent');await receiver.click('#private-enter');
  await receiver.waitForSelector('#partner:enabled');
  assert.ok(frames.length && frames.every(frame => !frame.includes(hash.split('.')[1])));
  assert.ok(await receiver.locator('#demo').isVisible());
  await receiver.selectOption('#device-list', 'dual');
  await receiver.locator('#intensity-slider').press('End');
  await receiver.locator('#channels').filter({ hasText: 'vibrate 2: 0.48' }).waitFor();
  await receiver.click('.floating-thumb-btn');
  await receiver.getByText('Sound', { exact: true }).click();
  await receiver.click('#mic-toggle-btn');
  await receiver.getByText('Stop Mic Audio').waitFor();
  await receiver.waitForFunction(() => document.querySelector('#intensity-slider').valueAsNumber > 0);
  await receiver.click('#mic-toggle-btn');
  await receiver.getByText('Session', { exact: true }).click();
  await leader.locator('#intensity-slider').press('ArrowRight');
  await receiver.waitForFunction(() => /RTT \d.*Clock offset -?\d.*TLS_/.test(document.querySelector('#metrics').textContent));
  console.log(await receiver.locator('#metrics').textContent());
  const intensity = receiver.locator('#intensity-slider');
  assert.equal(await intensity.inputValue(), '0', 'partner control must be opt-in');

  await receiver.click('#connect');
  await receiver.waitForSelector('#scan:enabled');
  assert.ok(await receiver.locator('#demo').isHidden());
  const logs = [];
  const events = new EventEmitter();
  const next = kind => once(events, kind, { signal: AbortSignal.timeout(4000) });
  device = mockDevice(undefined, message => {
    logs.push(message);
    if (/Vibrate:[1-9]/.test(message)) events.emit('active');
    if (message.includes('STOP')) events.emit('stop');
    console.log(message);
  });
  await receiver.waitForSelector('#device-list:enabled');
  assert.ok(logs.some(line => line.includes('DeviceType;')));
  assert.equal(engine.exitCode, null);
  await receiver.selectOption('#device-list', { label: 'Lovense Hush' });
  await receiver.click('#partner');
  const first = next('active');
  await leader.locator('#intensity-slider').press('PageUp');
  await receiver.getByText('11%', { exact: true }).waitFor();
  await first;
  const paused = next('stop');
  await leader.click('.floating-thumb-btn');
  await paused;
  await receiver.locator('#intensity-val').filter({ hasText: /^0%$/ }).waitFor();
  await leader.getByText('Canvas', { exact: true }).click();
  await leader.getByText('Ocean Tide').click();
  await leader.getByText('Loop & Play Pattern').click();
  await receiver.waitForFunction(() => document.querySelector('#intensity-slider').valueAsNumber > 40);
  const localStop = next('stop');
  await receiver.click('.floating-thumb-btn');
  await localStop;
  await receiver.waitForSelector('#intensity-slider:enabled');
  assert.equal(await intensity.inputValue(), '0');
  const resumed = next('active');
  await receiver.click('#partner');
  await resumed;
  const peerStop = next('stop');
  await leader.close();
  await peerStop;
  await receiver.getByText('Waiting for peer').waitFor();
  assert.equal(await intensity.inputValue(), '0');
  await receiver.waitForSelector('#intensity-slider:enabled');
  // Freeze main-window timers only; the independent device worker must expire.
  await receiver.clock.pauseAt(new Date(Date.now() + 1000));
  const started = next('active');
  await intensity.press('End');
  await started;
  const stalled = next('stop');
  await stalled;
  await receiver.clock.resume();
  await receiver.locator('#intensity-val').filter({ hasText: /^0%$/ }).waitFor();
  await receiver.click('#connect');
  await receiver.waitForSelector('#demo:visible');
  device.close(1000);
  await once(device, 'close');
  assert.match(logs.join(' '), /Vibrate:[1-9].*STOP.*Vibrate:[1-9].*STOP.*Vibrate:[1-9].*STOP/);
  assert.deepEqual(errors, []);
  console.log('PASS: demo bounds, microphone, WebRTC → Intiface → mock, pattern, pause, peer loss and UI stall');
} finally {
  await browser?.close();
  device?.close();
  engine?.kill();
  app.kill();
}
