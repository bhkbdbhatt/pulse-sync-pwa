import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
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
  browser = await chromium.launch({ channel: 'chrome' });
  const leader = await browser.newPage();
  const receiver = await browser.newPage();
  const errors = [];
  for (const page of [leader, receiver]) {
    page.setDefaultTimeout(8000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  }
  await leader.goto(url);
  await receiver.goto(leader.url());
  await receiver.waitForSelector('#partner:enabled');
  await leader.locator('#intensity-slider').press('ArrowRight');
  await receiver.waitForFunction(() => /RTT \d.*Clock offset -?\d.*TLS_/.test(document.querySelector('#metrics').textContent));
  console.log(await receiver.locator('#metrics').textContent());
  const intensity = receiver.locator('#intensity-slider');
  assert.equal(await intensity.inputValue(), '0', 'partner control must be opt-in');

  await receiver.click('#connect');
  await receiver.waitForSelector('#scan:enabled');
  const logs = [];
  device = mockDevice(undefined, message => {
    logs.push(message);
    console.log(message);
  });
  await receiver.waitForSelector('#device-list:enabled');
  assert.ok(logs.some(line => line.includes('DeviceType;')));
  assert.equal(engine.exitCode, null);
  await receiver.selectOption('#device-list', { label: 'Lovense Hush' });
  await receiver.click('#partner');
  await leader.locator('#intensity-slider').press('PageUp');
  await receiver.getByText('11%', { exact: true }).waitFor();
  await leader.click('.floating-thumb-btn');
  await receiver.locator('#intensity-val').filter({ hasText: /^0%$/ }).waitFor();
  await leader.getByText('Canvas', { exact: true }).click();
  await leader.getByText('Ocean Tide').click();
  await leader.getByText('Loop & Play Pattern').click();
  await receiver.waitForFunction(() => document.querySelector('#intensity-slider').valueAsNumber > 40);
  await receiver.click('.floating-thumb-btn');
  await receiver.waitForSelector('#intensity-slider:enabled');
  assert.equal(await intensity.inputValue(), '0');
  await receiver.click('#partner');
  await receiver.waitForFunction(() => document.querySelector('#intensity-slider').valueAsNumber > 0);
  await leader.close();
  await receiver.getByText('Waiting for peer').waitFor();
  assert.equal(await intensity.inputValue(), '0');
  await receiver.waitForSelector('#intensity-slider:enabled');
  device.close(1000);
  await once(device, 'close');
  assert.match(logs.join(' '), /Vibrate:[1-9].*STOP.*Vibrate:[1-9].*STOP.*Vibrate:[1-9].*STOP/);
  assert.deepEqual(errors, []);
  console.log('PASS: WebRTC → Intiface → mock, pattern playback, both pause paths and peer loss');
} finally {
  await browser?.close();
  device?.close();
  engine?.kill();
  app.kill();
}
