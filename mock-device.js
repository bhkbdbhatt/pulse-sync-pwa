import WebSocket from 'ws';

export function mockDevice(url = 'ws://127.0.0.1:54817', log = console.log) {
  const address = '8A3D9FAC2A45';
  const socket = new WebSocket(url);
  let previous;
  socket.on('open', () => {
    socket.send(JSON.stringify({ identifier: 'LVSDevice', address, version: 0 }));
    log(`LVSDevice registration sent to ${url}`);
  });
  socket.on('message', data => {
    const command = data.toString();
    const now = performance.now();
    const gap = previous === undefined ? '' : ` +${(now - previous).toFixed(1)}ms`;
    previous = now;
    const stop = /^Vibrate\d*:0;/.test(command);
    log(`${new Date().toISOString()}${gap} ${command}${stop ? ' STOP' : ''}`);
    if (command === 'DeviceType;') socket.send(Buffer.from(`Z:10:${address};`));
    if (command.startsWith('Battery')) socket.send(Buffer.from('90;'));
  });
  socket.on('error', error => log(`Device socket error: ${error.message}`));
  socket.on('close', (code, reason) => log(`Disconnected: ${code} ${reason}`));
  return socket;
}

if (import.meta.main) {
  const device = mockDevice(process.argv[2]).on('close', code => {
    if (code !== 1000) process.exitCode = 1;
  });
  process.once('SIGINT', () => device.close(1000));
}
