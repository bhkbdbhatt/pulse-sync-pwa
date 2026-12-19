import { connectHardware } from './hardware.js';
import { joinRoom } from './sync.js';

const el = id => document.getElementById(id);
const slider = el('intensity-slider');
const outputs = el('device-list');
let hub, room, loop, following = false;

function output(value) {
  slider.value = Math.max(0, Math.min(100, value));
  el('intensity-val').textContent = `${slider.value}%`;
  hub?.write(slider.valueAsNumber);
}

function transmit(value) {
  output(value);
  room?.send(slider.valueAsNumber);
}

function setLeader(partner) {
  clearInterval(loop);
  following = partner;
  slider.disabled = partner;
  el('partner').classList.toggle('btn-primary', partner);
  el('partner').classList.toggle('btn-secondary', !partner);
  el('local').classList.toggle('btn-primary', !partner);
  el('local').classList.toggle('btn-secondary', partner);
  el('partner').setAttribute('aria-pressed', partner);
  el('local').setAttribute('aria-pressed', !partner);
  output(0);
}

window.quickPause = () => {
  setLeader(false);
  room?.send(0);
};
el('partner').onclick = () => setLeader(true);
el('local').onclick = window.quickPause;
slider.oninput = () => {
  clearInterval(loop);
  transmit(slider.valueAsNumber);
};
window.playPattern = levels => {
  setLeader(false);
  const start = performance.now();
  loop = setInterval(() => {
    const phase = ((performance.now() - start) % 3000) / 3000;
    transmit(levels[Math.floor(phase * levels.length)]);
  }, 50);
  triggerToast('Looping • Pause to stop');
};

function deviceStatus(devices, label, selected, disconnected) {
  if (disconnected) hub = undefined;
  if (outputs.value && selected === undefined) window.quickPause();
  el('connect').textContent = disconnected ? 'Connect Intiface' : 'Disconnect';
  el('hardware-status').textContent = `${label} · ${devices.length} vibration devices`;
  outputs.replaceChildren(new Option('No output', ''), ...devices.map(device =>
    new Option(device.DeviceName, device.DeviceIndex)));
  outputs.value = selected ?? '';
  outputs.disabled = !devices.length;
  el('scan').disabled = disconnected;
  el('device-summary').textContent = `${label} · ${outputs.selectedOptions[0].text}`;
}

el('connect').onclick = () => {
  if (hub) {
    window.quickPause();
    hub.close();
    return;
  }
  el('hardware-status').textContent = 'Connecting…';
  el('connect').textContent = 'Cancel';
  hub = connectHardware('ws://127.0.0.1:12345', deviceStatus);
};
el('scan').onclick = () => hub?.scan();
outputs.onchange = () => {
  window.quickPause();
  hub?.select(outputs.value === '' ? undefined : Number(outputs.value));
  el('device-summary').textContent = outputs.selectedOptions[0].text;
};

function metrics(rtt, offset, cipher) {
  const ms = n => Number.isFinite(n) ? `${n.toFixed(1)} ms` : '—';
  el('rtt').textContent = `RTT ${ms(rtt * 1000)}`;
  el('metrics').textContent = `${el('rtt').textContent} · Clock offset ${ms(offset)} · DTLS ${cipher || '—'}`;
}

function openRoom() {
  room?.close();
  const hash = new URLSearchParams(location.hash.slice(1)).get('room');
  const id = hash && /^[\w-]{1,64}$/.test(hash) ? hash : crypto.randomUUID();
  history.replaceState(null, '', `#room=${id}`);
  el('room-id-display').textContent = id.slice(0, 8);
  room = joinRoom(id, value => {
    if (following) output(value);
  }, (label, connected) => {
    el('peer-count-badge').textContent = label;
    el('partner').disabled = !connected;
    if (!connected) {
      metrics();
      if (following) setLeader(false);
    }
  }, metrics);
}

window.createNewRoom = () => {
  window.quickPause();
  location.hash = `room=${crypto.randomUUID()}`;
};
window.copyRoomInvite = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    triggerToast('Invite copied');
  } catch {
    window.prompt('Copy the room link', location.href);
  }
};
window.addEventListener('hashchange', openRoom);
window.addEventListener('pagehide', () => {
  window.quickPause();
  hub?.close();
  room.close();
});
window.addEventListener('pageshow', event => { if (event.persisted) openRoom(); });
openRoom();
