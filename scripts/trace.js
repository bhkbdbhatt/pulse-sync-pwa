import { readFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { profiles, Trace, replay } from '../dist/lib/testing/index.js';
import { OutputGuard, defaults } from '../dist/lib/safety/index.js';

const [name = 'dual', path] = process.argv.slice(2);
if (name === 'replay') {
  const events = [];
  replay(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''), event => events.push(event));
  const start = performance.now();
  for (const event of events) {
    await wait(Math.max(0, event.at - (performance.now() - start)));
    console.log(`${event.at} ms`, event.kind, JSON.stringify(event.commands ?? event.ms ?? ''));
  }
} else {
  if (!Object.hasOwn(profiles, name)) throw Error(`Select ${Object.keys(profiles).join(', ')} or replay <file>`);
  const profile = profiles[name];
  const trace = new Trace(0);
  let now = 0;
  const guard = new OutputGuard(profile, {
    ...defaults, allowedChannels: profile.features.map(feature => feature.channel)
  }, commands => trace.add(now, { kind: 'command', commands }));
  guard.arm(now);
  guard.input(0.9, now);
  for (now = 50; now <= 1000; now += 50) {
    if (now === 250) guard.beat(now);
    if (now === 350) {
      trace.add(now, { kind: 'jitter', ms: 300 });
      guard.input(0.1, now, 300);
    }
    if (now === 400) trace.add(now, { kind: 'ack', ms: 350 });
    if (now === 500) trace.add(now, { kind: 'disconnect' }); // silent loss: no more heartbeats
    guard.tick(now);
  }
  console.log(JSON.stringify(trace, null, 2));
}
