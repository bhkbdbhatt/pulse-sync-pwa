import { connectHardware, type BridgeState, type Transport } from './index.js';
import { OutputGuard, type Permissions } from '../safety/index.js';
import { profiles, Trace } from '../testing/index.js';
import type { Command } from '../mapper/index.js';

export type Request =
  | { type: 'connect' | 'close' | 'scan' | 'stop' | 'beat' | 'record' | 'download' | 'discard-trace' }
  | { type: 'arm'; id: string; limits: Permissions }
  | { type: 'select'; id: string }
  | { type: 'disconnect' }
  | { type: 'jitter'; ms: number }
  | { type: 'input'; value: number; age: number };
export type Reply =
  | { type: 'state'; state: BridgeState }
  | { type: 'trip' }
  | { type: 'trace'; json: string }
  | { type: 'metrics'; hz: number; dropped: number; last?: number; commands: Command[] };

const reply = (data: Reply) => postMessage(data);
let bridge: Transport | undefined, guard: OutputGuard | undefined;
let state: BridgeState = { connected: false, label: 'Intiface disconnected', devices: [] };
let selected = '', dropped = 0, last: number | undefined;
let commands: Command[] = [], times: number[] = [];
let trace: Trace | undefined;

function stop(tripped = false) {
  guard?.stop();
  dropped += guard?.dropped ?? 0;
  guard = undefined;
  if (tripped) reply({ type: 'trip' });
}

function report() {
  const now = performance.now();
  times = times.filter(t => now - t < 1000);
  reply({ type: 'metrics', hz: times.length, last, dropped: dropped + (guard?.dropped ?? 0), commands });
}

function resetMetrics() {
  times = [];
  last = undefined;
  commands = [];
  dropped = 0;
  report();
}

function change(next: BridgeState) {
  if (!next.connected) bridge = undefined;
  if (guard && !next.devices.some(d => String(d.id) === selected)) {
    stop(true);
    resetMetrics();
  }
  if (state.connected !== next.connected) resetMetrics();
  state = next;
  reply({ type: 'state', state });
}

function arm(id: string, limits: Permissions) {
  stop();
  if (id !== selected) resetMetrics();
  selected = id;
  const device = state.devices.find(d => String(d.id) === id);
  const demo = !bridge && Object.hasOwn(profiles, id) ? profiles[id] : undefined;
  const profile = device ?? demo;
  if (!profile) return;
  guard = new OutputGuard(profile, limits, batch => {
    if (device && !bridge?.write(device.id, batch)) {
      if (batch.length) {
        dropped++;
        stop(true);
      }
      return;
    }
    commands = batch;
    last = Date.now();
    times.push(performance.now());
    trace?.add(performance.now(), { kind: 'command', commands });
    report();
  });
  guard.arm(performance.now());
}

// Own both the lease and the socket here: a blocked rendering thread cannot
// keep the bridge alive by merely leaving a nonzero slider on screen.
function check() {
  guard?.tick(performance.now());
  if (guard && !guard.armed) stop(true);
}
setInterval(check, 10);
setInterval(report, 250);
onmessage = ({ data }: MessageEvent<Request>) => {
  const now = performance.now();
  switch (data.type) {
    case 'connect':
      stop();
      resetMetrics();
      bridge ??= connectHardware(change, undefined, ms => trace?.add(performance.now(), { kind: 'ack', ms }));
      break;
    case 'close': stop(); bridge?.close(); break;
    case 'scan': bridge?.scan(); break;
    case 'select':
      stop();
      selected = data.id;
      resetMetrics();
      break;
    case 'stop': stop(); break;
    case 'arm': arm(data.id, data.limits); break;
    case 'beat': guard?.beat(now); break;
    case 'input': guard?.input(data.value, now, data.age); break;
    case 'disconnect': trace?.add(now, { kind: 'disconnect' }); break;
    case 'jitter': trace?.add(now, { kind: 'jitter', ms: data.ms }); break;
    case 'record': trace = new Trace(now); break;
    case 'discard-trace': trace = undefined; break;
    case 'download':
      reply({ type: 'trace', json: JSON.stringify(trace ?? []) });
      trace = undefined;
      break;
  }
  if (guard && !guard.armed) stop(true);
};
