export const channels = ['vibrate', 'rotate', 'oscillate', 'linear'] as const;
export type Channel = typeof channels[number];
export type Curve = 'linear' | 'ease-in' | 'soft-cap';
export type Feature = {
  channel: Channel;
  index: number;
  limit?: number;
  reverse?: boolean;
  scalar?: boolean;
};
export type Profile = { name: string; features: Feature[]; gap?: number };
export type Command = Feature & { value: number };

export function unit(value: number) {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

export function response(input: number, curve: Curve) {
  const x = unit(input);
  return curve === 'ease-in' ? x * x : curve === 'soft-cap' ? Math.tanh(x) : x;
}

export function mapActuators(profile: Profile, input: number, curve: Curve, allowed: readonly Channel[]): Command[] {
  const level = response(input, curve);
  return profile.features.filter(f => allowed.includes(f.channel)).map(f => {
    const direction = f.channel === 'rotate' && f.reverse && !f.scalar ? -1 : 1;
    return { ...f, value: direction * level * unit(f.limit ?? 1) };
  });
}
