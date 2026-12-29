import { invite, joinRoom, type Metrics } from './lib/sync/index.js';
import { initStudio, paintRange } from './studio.js';
import { initPhoneHaptics } from './phone-haptics.js';
import { initProductionTools } from './production-tools.js';
import { initSpanda } from './spanda.js';
import { channels, unit, type Curve } from './lib/mapper/index.js';
import { heartbeatMs, type Permissions } from './lib/safety/index.js';
import { profiles } from './lib/testing/index.js';
import { microphone } from './lib/transport/audio.js';
import type { Request, Reply } from './lib/transport/worker.js';
import type { BridgeState } from './lib/transport/index.js';

declare global {
  interface Window {
    quickPause(): void;
    playPattern(levels: number[]): void;
    createNewRoom(): void;
    copyRoomInvite(): void;
    triggerToast(message: string): void;
  }
}

const el = (id: string) => document.getElementById(id)!;
const input = (id: string) => el(id) as HTMLInputElement;
const button = (id: string) => el(id) as HTMLButtonElement;
const slider = input('intensity-slider');
const setWave = initStudio();
const outputs = el('device-list') as HTMLSelectElement;
const worker = new Worker(new URL('./lib/transport/worker.js', import.meta.url), { type: 'module' });
const post = (data: Request) => worker.postMessage(data);
const offsets = new Map<string, number>();
let room: ReturnType<typeof joinRoom> | undefined, loop: number | undefined;
let privateMode = false;
let mic: Awaited<ReturnType<typeof microphone>> | undefined;
let following = false, armed = false, connected = false, connecting = false, recording = false;
let generation = 0, dropped = 0, activePeer = false;
const stopPhone = initPhoneHaptics(() => window.quickPause());
const stopTools = initProductionTools();
const devSimulation = ['localhost','127.0.0.1','[::1]'].includes(location.hostname) && new URLSearchParams(location.search).get('demo') === '1';
const outputMode = () => connected ? 'Intiface' : devSimulation ? 'Developer simulation' : 'Local / no external output';

function settings(): Permissions {
  return {
    maxIntensity: input('cap').valueAsNumber / 100,
    maxRampPerSecond: input('ramp').valueAsNumber,
    allowedChannels: channels.filter(channel => input(channel).checked),
    reverseRotation: input('reverse').checked,
    curve: (el('curve') as HTMLSelectElement).value as Curve,
    latencyMs: input('latency').valueAsNumber
  };
}

function output(value: number, age = 0) {
  slider.value = String(Math.round(unit(value) * 100));
  const pct = `${slider.value}%`;
  el('level').textContent = pct;
  slider.setAttribute('aria-valuetext', pct);
  paintRange(slider);
  setWave(slider.valueAsNumber / 100);
  if (!privateMode || !outputs.value) return;
  if (!armed && value > 0) {
    post({ type: 'arm', id: outputs.value, limits: settings() });
    armed = true;
  }
  if (armed) post({ type: 'input', value, age });
}

function transmit(value: number) {
  output(value);
  if (privateMode) room?.send(value);
}

function cancelSource() {
  stopPhone();
  clearInterval(loop);
  generation++;
  mic?.close();
  mic = undefined;
  button('mic-toggle-btn').textContent = 'Start Mic Audio';
  const canvas = el('audio-spectrum-canvas') as HTMLCanvasElement;
  canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
}

function setLeader(partner: boolean) {
  post({ type: 'stop' });
  armed = false;
  cancelSource();
  following = partner;
  slider.disabled = partner;
  for (const [id, pressed] of [['partner', partner], ['local', !partner]] as const) {
    el(id).classList.toggle('btn-primary', pressed);
    el(id).classList.toggle('btn-secondary', !pressed);
    el(id).setAttribute('aria-pressed', String(pressed));
  }
  output(0);
}

window.quickPause = () => {
  setLeader(false);
  stopTools();
  room?.send(0);
};
setInterval(() => {
  if (armed && !following) post({ type: 'beat' });
}, heartbeatMs);
button('partner').onclick = () => {
  if (!privateMode || !activePeer) return;
  room?.send(0);
  setLeader(true);
};
button('local').onclick = window.quickPause;
slider.oninput = () => {
  cancelSource();
  transmit(slider.valueAsNumber / 100);
};
window.playPattern = levels => {
  if (!privateMode) return;
  window.quickPause();
  const start = performance.now();
  loop = setInterval(() => {
    const phase = ((performance.now() - start) % 3000) / 3000;
    transmit(unit(levels[Math.floor(phase * levels.length)] / 100));
  }, 50);
  window.triggerToast('Pattern playing · Stop output to end');
};

button('mic-toggle-btn').onclick = async () => {
  if (!privateMode) return;
  const wasRunning = !!mic;
  window.quickPause();
  if (wasRunning) return;
  const token = generation;
  button('mic-toggle-btn').textContent = 'Requesting microphone…';
  try {
    const source = await microphone();
    if (generation !== token) return source.close();
    mic = source;
    source.track.onended = window.quickPause;
    button('mic-toggle-btn').textContent = 'Stop Mic Audio';
    const canvas = el('audio-spectrum-canvas') as HTMLCanvasElement;
    const ctx = canvas.getContext('2d')!;
    loop = setInterval(() => {
      const { bins, level } = source.read();
      transmit(level);
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
      ctx.fillStyle = getComputedStyle(canvas).getPropertyValue('--accent-rose');
      const width = canvas.width / 32;
      for (let i = 0; i < 32; i++) {
        ctx.fillRect(i * width, canvas.height, width - 2, -bins[i * 3] * canvas.height / 255);
      }
    }, 50);
  } catch (error) {
    if (generation !== token) return;
    button('mic-toggle-btn').textContent = 'Start Mic Audio';
    console.warn('Microphone startup failed', error);
    window.triggerToast('Microphone unavailable');
  }
};

function deviceStatus(state: BridgeState) {
  const failed = connecting && !state.connected;
  const previous = outputs.value;
  const wasConnected = connected;
  connected = state.connected;
  connecting = false;
  const options = connected
    ? state.devices.map(d => new Option(d.name, String(d.id)))
    : devSimulation ? Object.entries(profiles).map(([id, p]) => new Option(p.name, id)) : [];
  outputs.replaceChildren(new Option('No output', ''), ...options);
  outputs.value = options.some(o => o.value === previous) ? previous : '';
  if (wasConnected !== connected || previous !== outputs.value) window.quickPause();
  outputs.disabled = !options.length;
  el('demo').hidden = connected || !devSimulation;
  button('connect').textContent = connected ? 'Disconnect' : 'Connect Intiface';
  button('scan').disabled = !connected;
  el('hardware-status').textContent = connected ? `${state.label} · ${options.length} supported devices` : state.label;
  if (failed) el('hardware-status').textContent = 'Couldn’t connect. Start Intiface Central and try again.';
  showSelection();
}
function showSelection() {
  input('latency').value = String(offsets.get(outputs.value) ?? 0);
  paintRange(input('latency'));
  el('channels').hidden = !outputs.value;
  el('latency-val').textContent = `${input('latency').value} ms`;
  el('device-summary').textContent = `${outputMode()} · ${outputs.selectedOptions[0]?.text ?? 'No output'}`;
}
deviceStatus({ connected: false, label: 'Intiface disconnected', devices: [] });
button('connect').onclick = () => {
  if (!privateMode) return;
  window.quickPause();
  if (connected || connecting) return post({ type: 'close' });
  connecting = true;
  outputs.disabled = true;
  outputs.replaceChildren(new Option('No output', ''));
  el('hardware-status').textContent = 'Connecting…';
  button('connect').textContent = 'Cancel';
  post({ type: 'connect' });
};
button('scan').onclick = () => post({ type: 'scan' });
outputs.onchange = () => {
  window.quickPause();
  post({ type: 'select', id: outputs.value });
  showSelection();
};
el('permissions').oninput = () => {
  window.quickPause();
  offsets.set(outputs.value, input('latency').valueAsNumber);
  el('cap-val').textContent = `${input('cap').value}%`;
  el('ramp-val').textContent = `${input('ramp').value}/s`;
  showSelection();
};

button('trace').onclick = () => {
  post({ type: recording ? 'download' : 'record' });
  recording = !recording;
  button('trace').textContent = recording ? 'Save JSON trace' : 'Record commands';
};
worker.onmessage = ({ data }: MessageEvent<Reply>) => {
  switch (data.type) {
    case 'state': deviceStatus(data.state); break;
    case 'trip':
      window.quickPause();
      window.triggerToast('Output stopped • signal lost');
      break;
    case 'metrics': {
      const last = data.last ? new Date(data.last).toISOString() : '—';
      const values = data.commands.map(c => `${c.channel} ${c.index + 1}: ${c.value.toFixed(2)}`).join(' · ');
      const mode = outputMode();
      el('output-stats').textContent = `${mode} · ${data.hz} Hz · ${dropped + data.dropped} dropped · Last command ${last}`;
      el('channels').textContent = values || 'No active commands';
      break;
    }
    case 'trace': {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([data.json], { type: 'application/json' }));
      a.download = 'pulse-trace.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
  }
};

function metrics(m?: Metrics) {
  if (m?.variation !== undefined && m.variation >= 50) post({ type: 'jitter', ms: m.variation });
  const ms = (n?: number) => n === undefined ? '—' : `${n.toFixed(1)} ms`;
  el('rtt').textContent = `RTT ${ms(m?.rtt)}`;
  el('presence-rtt').textContent = el('rtt').textContent;
  el('metrics').textContent = m
    ? `${el('rtt').textContent} · Clock offset ${ms(m.offset)} · ICE ${m.ice ?? '—'} · DTLS ${m.dtls ?? '—'} ${m.cipher ?? '—'} · RTP jitter ${ms(m.jitter)} · Ping variation ${ms(m.variation)}`
    : 'No connected peer';
}

function openRoom() {
  if (!privateMode) return;
  room?.close();
  room = undefined;
  const endpoint = document.querySelector<HTMLMetaElement>('meta[name=pulse-signaling]')?.content ?? 'same-origin';
  if (endpoint === 'disabled') {
    el('peer-count-badge').textContent = 'Local mode';
    el('presence-status').textContent = 'Remote signaling not configured';
    el('room-help').textContent = 'Local tools are available. Remote rooms require a configured signaling server.';
    button('partner').disabled = true;
    document.querySelectorAll<HTMLButtonElement>('.room .btn-grid button').forEach(b => b.disabled = true);
    return;
  }
  const session = invite(location.hash);
  history.replaceState(null, '', session.hash);
  el('room-id-display').textContent = session.roomId.slice(0, 8);
  dropped = 0;
  room = joinRoom(session, {
    receive(value, age) { if (following) output(value, age); },
    beat() { if (following && armed) post({ type: 'beat' }); },
    drop() { dropped++; },
    stats: metrics,
    status(label, ready) {
      if (!privateMode) return;
      const badge = el('peer-count-badge');
      if (badge.textContent !== label) badge.textContent = label;
      badge.classList.toggle('ready', ready);
      el('presence-status').textContent = ready ? 'Authenticated peer connected' : label;
      el('room-help').textContent = ready
        ? 'Choose Partner leads to accept their input.'
        : 'Share an invite link to connect with a partner.';
      button('partner').disabled = !ready;
      if (!ready) {
        metrics();
        if (activePeer) post({ type: 'disconnect' });
        if (following || activePeer) setLeader(false);
      }
      activePeer = ready;
    }
  }, endpoint === 'same-origin' ? undefined : endpoint);
}
window.createNewRoom = () => {
  if (!privateMode) return;
  window.quickPause();
  location.hash = invite().hash;
};
window.copyRoomInvite = async () => {
  if (!privateMode || !room) return;
  try {
    await navigator.clipboard.writeText(location.href);
    window.triggerToast('Invite copied');
  } catch {
    window.prompt('Copy the room link', location.href);
  }
};
window.addEventListener('hashchange', openRoom);
window.addEventListener('pagehide', () => {
  window.quickPause();
  post({ type: 'close' });
  room?.close();
});
window.addEventListener('pageshow', event => { if (event.persisted && privateMode) openRoom(); });
initSpanda({
  enter() {
    if (privateMode) return;
    privateMode = true;
    window.quickPause();
    openRoom();
  },
  exit() {
    if (!privateMode) return;
    window.quickPause();
    privateMode = false;
    document.dispatchEvent(new Event('spanda-private-exit'));
    room?.close(); room = undefined;
    activePeer = false;
    if (recording) {post({type:'discard-trace'});recording=false;button('trace').textContent='Record commands';}
    post({ type: 'close' });
    button('partner').disabled = true;
    outputs.value = '';
    post({type:'select',id:''});
    showSelection();
    history.replaceState(null,'',location.pathname+location.search);
  }
});

document.addEventListener('keydown', event => { if (event.key === 'Escape') window.quickPause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) window.quickPause(); });
document.addEventListener('pulse-tab-change', () => stopPhone());

// Network status is a browser hint, not evidence that signaling is reachable.
function networkStatus(){el('network-status').textContent=navigator.onLine?'Network available':'Offline · local tools';}
window.addEventListener('online',networkStatus);window.addEventListener('offline',networkStatus);networkStatus();
