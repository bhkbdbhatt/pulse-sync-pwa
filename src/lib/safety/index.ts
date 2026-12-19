import { mapActuators, response, unit, type Profile, type Channel, type Curve, type Command } from '../mapper/index.js';

export type Permissions = {
  maxIntensity: number;
  maxRampPerSecond: number;
  allowedChannels: Channel[];
  curve: Curve;
  latencyMs: number;
  reverseRotation?: boolean;
};
export const defaults: Permissions = {
  maxIntensity: 0.6, maxRampPerSecond: 1, allowedChannels: ['vibrate'], curve: 'linear', latencyMs: 0
};
export const heartbeatMs = 250;
export const timeoutMs = 750;

// The only path to the actuator sink. Time is monotonic milliseconds.
// Empty command batches mean an immediate device-wide stop, not position zero.
export class OutputGuard {
  armed = false;
  dropped = 0;
  private deadline = 0;
  private last = 0;
  private current = 0;
  private target = 0;
  private queue: { due: number; value: number }[] = [];
  private gap: number;

  constructor(private profile: Profile, private limits: Permissions, private emit: (commands: Command[]) => void) {
    this.gap = Math.max(50, profile.gap || 0);
    if (limits.reverseRotation) {
      this.profile = { ...profile, features: profile.features.map(f =>
        f.channel === 'rotate' && !f.scalar ? { ...f, reverse: !f.reverse } : f) };
    }
  }

  arm(now: number) {
    if (this.armed) this.stop();
    this.armed = true;
    this.last = now;
    this.deadline = now + timeoutMs;
  }

  private alive(now: number) {
    if (this.armed && now >= this.deadline) this.stop();
    return this.armed;
  }

  beat(now: number) {
    if (this.alive(now)) this.deadline = now + timeoutMs;
  }

  input(value: number, now: number, age = 0) {
    if (!this.alive(now)) return;
    if (!Number.isFinite(value) || value < 0 || value > 1) return this.stop();
    if (value === 0) {
      this.queue.length = 0;
      this.target = 0;
      if (this.current) this.emit([]);
      this.current = 0;
      this.last = now;
      return;
    }
    if (!Number.isFinite(age) || Math.abs(age) > 250) {
      this.dropped++;
      return;
    }
    const delay = Math.min(200, Math.max(0, this.limits.latencyMs - age));
    const due = now + delay;
    // Bound memory even when a peer floods the receiver.
    if (this.queue.length >= 32) {
      this.queue.shift();
      this.dropped++;
    }
    this.queue.push({ due, value });
  }

  tick(now: number) {
    if (!this.alive(now) || now - this.last < this.gap) return;
    while (this.queue.length && this.queue[0].due <= now) {
      const sample = this.queue.shift()!;
      if (now - sample.due > 250) this.dropped++;
      else this.target = sample.value;
    }
    const step = Math.min(now - this.last, 100) / 1000 * Math.max(0, this.limits.maxRampPerSecond);
    this.last = now;
    const target = Math.min(unit(this.limits.maxIntensity), response(this.target, this.limits.curve));
    const next = Math.min(this.current + step, Math.max(this.current - step, target));
    if (next === this.current) return;
    this.current = next;
    const commands = mapActuators(this.profile, next, 'linear', this.limits.allowedChannels);
    if (commands.length) this.emit(commands);
  }

  stop() {
    this.queue.length = 0;
    this.current = this.target = 0;
    if (this.armed) this.emit([]);
    this.armed = false;
  }
}
