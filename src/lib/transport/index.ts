import type { Command, Feature, Profile } from '../mapper/index.js';

export type Device = Profile & { id: number };
export type BridgeState = { connected: boolean; label: string; devices: Device[] };
export interface Transport {
  scan(): void;
  write(id: number, batch: Command[]): boolean;
  close(): void;
}

type Descriptor = {
  DeviceIndex: number;
  DeviceName: string;
  DeviceMessageTimingGap?: number;
  DeviceMessages: {
    ScalarCmd?: { ActuatorType: string }[];
    RotateCmd?: unknown[];
    LinearCmd?: unknown[];
  };
};

function describe(d: Descriptor): Device {
  const features: Feature[] = [];
  const messages = d.DeviceMessages;
  messages.ScalarCmd?.forEach(({ ActuatorType }, index) => {
    if (ActuatorType === 'Vibrate') features.push({ channel: 'vibrate', index });
    if (ActuatorType === 'Oscillate') features.push({ channel: 'oscillate', index });
    if (ActuatorType === 'Rotate' && !messages.RotateCmd?.length) {
      features.push({ channel: 'rotate', scalar: true, index });
    }
  });
  messages.RotateCmd?.forEach((_, index) => features.push({ channel: 'rotate', index }));
  messages.LinearCmd?.forEach((_, index) => features.push({ channel: 'linear', index, limit: 0.85 }));
  return { id: d.DeviceIndex, name: d.DeviceName, gap: d.DeviceMessageTimingGap, features };
}

export function packets(DeviceIndex: number, batch: Command[]) {
  if (!batch.length) return { StopDeviceCmd: { DeviceIndex } };
  const Scalars = [], Rotations = [], Vectors = [];
  for (const { channel, index: Index, value, scalar } of batch) {
    if (channel === 'linear') Vectors.push({ Index, Position: value, Duration: 100 });
    else if (channel === 'rotate' && !scalar) Rotations.push({ Index, Speed: Math.abs(value), Clockwise: value >= 0 });
    else Scalars.push({ Index, Scalar: value, ActuatorType: channel[0].toUpperCase() + channel.slice(1) });
  }
  return {
    ...(Scalars.length && { ScalarCmd: { DeviceIndex, Scalars } }),
    ...(Rotations.length && { RotateCmd: { DeviceIndex, Rotations } }),
    ...(Vectors.length && { LinearCmd: { DeviceIndex, Vectors } })
  };
}

// Buttplug v3: one WebSocket message may contain several command families.
export function connectHardware(update: (state: BridgeState) => void, url = 'ws://127.0.0.1:12345',
  acknowledge?: (ms: number) => void): Transport {
  const socket = new WebSocket(url);
  const devices = new Map<number, Device>();
  const pending = new Map<number, number>();
  let id = 0, ping: number | undefined;
  let label = 'Connecting…';
  const send = (messages: Record<string, object | undefined>) => {
    if (socket.readyState !== WebSocket.OPEN) return false;
    socket.send(JSON.stringify(Object.entries(messages).map(([type, body]) => {
      const Id = ++id;
      if (acknowledge && type.endsWith('Cmd')) {
        if (pending.size >= 128) pending.delete(pending.keys().next().value!);
        pending.set(Id, performance.now());
      }
      return { [type]: { Id, ...body } };
    })));
    return true;
  };
  function add(d: Descriptor) {
    const device = describe(d);
    if (device.features.length) devices.set(device.id, device);
  }
  socket.onopen = () => send({ RequestServerInfo: { ClientName: 'Pulse Sync', MessageVersion: 3 } });
  socket.onmessage = event => {
    try {
      for (const msg of JSON.parse(event.data)) {
        if (msg.Ok) {
          const start = pending.get(msg.Ok.Id);
          if (start !== undefined) acknowledge?.(performance.now() - start);
          pending.delete(msg.Ok.Id);
          continue;
        } else if (msg.ServerInfo) {
          label = 'Intiface connected';
          const limit = msg.ServerInfo.MaxPingTime;
          if (limit > 0) ping = setInterval(() => send({ Ping: {} }), limit / 2);
          send({ RequestDeviceList: {} });
        } else if (msg.DeviceList) {
          devices.clear();
          msg.DeviceList.Devices.forEach(add);
        } else if (msg.DeviceAdded) add(msg.DeviceAdded);
        else if (msg.DeviceRemoved) devices.delete(msg.DeviceRemoved.DeviceIndex);
        else if (msg.Error) {
          label = `Intiface error: ${msg.Error.ErrorMessage}`;
          socket.close();
          return;
        } else continue;
        update({ connected: true, label, devices: [...devices.values()] });
      }
    } catch {
      socket.close();
    }
  };
  socket.onclose = () => {
    clearInterval(ping);
    update({ connected: false, label: label.startsWith('Intiface error') ? label : 'Intiface disconnected', devices: [] });
  };
  return {
    scan() { send({ StartScanning: {} }); },
    write(index, batch) {
      if (!devices.has(index) || (batch.length && socket.bufferedAmount)) return false;
      return send(packets(index, batch));
    },
    close() { socket.close(); }
  };
}
