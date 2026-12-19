// Buttplug v3. Only the locally selected device can receive output.
export function connectHardware(url, update) {
  const socket = new WebSocket(url);
  const devices = new Map();
  let id = 0, selected, ping, timer, pending, next = 0;
  let status = 'Connecting…';

  function send(type, body = {}) {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify([{ [type]: { Id: ++id, ...body } }]));
    }
  }

  function stop() {
    clearTimeout(timer);
    timer = undefined;
    next = 0;
    if (selected) send('StopDeviceCmd', { DeviceIndex: selected.DeviceIndex });
  }

  function flush() {
    timer = undefined;
    if (!selected) return;
    if (socket.bufferedAmount) return stop();
    next = performance.now() + Math.max(50, selected.DeviceMessageTimingGap || 0);
    send('ScalarCmd', {
      DeviceIndex: selected.DeviceIndex,
      Scalars: selected.indexes.map(Index => ({ Index, ActuatorType: 'Vibrate', Scalar: pending }))
    });
  }

  function add(device) {
    const features = device.DeviceMessages?.ScalarCmd || [];
    const indexes = features.flatMap((feature, i) => feature.ActuatorType === 'Vibrate' ? [i] : []);
    if (indexes.length) devices.set(device.DeviceIndex, { ...device, indexes });
  }

  function report() {
    update([...devices.values()], status, selected?.DeviceIndex, socket.readyState === WebSocket.CLOSED);
  }

  socket.onopen = () => send('RequestServerInfo', { ClientName: 'Pulse Sync', MessageVersion: 3 });
  socket.onmessage = event => {
    try {
      for (const msg of JSON.parse(event.data)) {
        if (msg.ServerInfo) {
          status = 'Intiface connected';
          const limit = msg.ServerInfo.MaxPingTime;
          if (limit > 0) ping = setInterval(() => send('Ping'), limit / 2);
          send('RequestDeviceList');
        } else if (msg.DeviceList) {
          msg.DeviceList.Devices.forEach(add);
        } else if (msg.DeviceAdded) {
          add(msg.DeviceAdded);
        } else if (msg.DeviceRemoved) {
          devices.delete(msg.DeviceRemoved.DeviceIndex);
          if (selected && !devices.has(selected.DeviceIndex)) {
            selected = undefined;
            stop();
          }
        } else if (msg.Error) {
          status = msg.Error.ErrorMessage;
          stop();
          selected = undefined;
        } else continue;
        report();
      }
    } catch {
      stop();
      socket.close();
    }
  };
  socket.onclose = () => {
    clearInterval(ping);
    selected = undefined;
    stop();
    devices.clear();
    status = 'Intiface disconnected';
    report();
  };
  return {
    select(index) {
      stop();
      selected = devices.get(index);
    },
    write(value) {
      if (!selected) return;
      if (!Number.isFinite(value) || value <= 0 || value > 100) return stop();
      pending = value / 100;
      if (timer !== undefined) return;
      const delay = next - performance.now();
      if (delay <= 0) flush();
      else timer = setTimeout(flush, delay);
    },
    scan() { send('StartScanning'); },
    close() {
      stop();
      selected = undefined;
      socket.close();
    }
  };
}
