import { channels, type Profile, type Command } from '../mapper/index.js';

export const profiles: Record<string, Profile> = {
  dual: { name: 'Dual vibrator', features: [
    { channel: 'vibrate', index: 0 }, { channel: 'vibrate', index: 1, limit: 0.8 }
  ] },
  rotator: { name: 'Reverse rotator', features: [{ channel: 'rotate', index: 0, reverse: true }] },
  oscillator: { name: 'Oscillator', features: [{ channel: 'oscillate', index: 0 }] },
  linear: { name: 'Linear stroker', features: [{ channel: 'linear', index: 0, limit: 0.85 }] }
};

export type TraceEvent = { kind: 'command'; commands: Command[] } | { kind: 'disconnect' }
  | { kind: 'ack' | 'jitter'; ms: number };
type Entry = TraceEvent & { at: number };

export class Trace {
  private entries: Entry[] = [];
  constructor(private start: number) {}
  add(now: number, event: TraceEvent) {
    this.entries.push({ ...event, at: now - this.start });
  }
  toJSON() { return this.entries; }
}

// Validate before replay. The sink uses virtual time; never open a device here.
export function replay(json: string, sink: (event: Entry) => void) {
  const entries: Entry[] = JSON.parse(json);
  if (!Array.isArray(entries)) throw Error('Expected a trace array');
  let previous = 0;
  for (const e of entries) {
    const valid = e?.kind === 'command' ? Array.isArray(e.commands) && e.commands.every(c =>
      channels.includes(c.channel) && Number.isInteger(c.index) && c.index >= 0 &&
      Number.isFinite(c.value) && c.value >= (c.channel === 'rotate' ? -1 : 0) && c.value <= 1)
      : e?.kind === 'disconnect' || ((e?.kind === 'ack' || e?.kind === 'jitter') && Number.isFinite(e.ms) && e.ms >= 0);
    if (!valid || !Number.isFinite(e.at) || e.at < previous) throw Error('Invalid trace entry');
    previous = e.at;
  }
  entries.forEach(sink);
}
