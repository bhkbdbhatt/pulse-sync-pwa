import { Clock, readStats } from './clock.js';
import { heartbeatMs, timeoutMs } from '../safety/index.js';

type Frame = { seq: number; at: number; value: number };
export type Metrics = ReturnType<typeof readStats> & { offset?: number; variation?: number };
type Listener = {
  receive(value: number, age: number): void;
  status(label: string, connected: boolean): void;
  stats(metrics: Metrics): void;
  beat(): void;
  drop(): void;
};

export function acceptFrame({ seq, at, value }: Frame, last: number, remoteNow: number) {
  return Number.isSafeInteger(seq) && seq > last && Number.isFinite(at)
    && Number.isFinite(value) && value >= 0 && value <= 1
    && (value === 0 || Math.abs(remoteNow - at) <= 250);
}

export function invite(hash = '') {
  const match = /^#([\w-]{1,64})\.([\da-f]{64})$/.exec(hash);
  const roomId = match?.[1] ?? crypto.randomUUID();
  const key = match?.[2] ?? Array.from(crypto.getRandomValues(new Uint8Array(32)),
    n => n.toString(16).padStart(2, '0')).join('');
  return { roomId, key, hash: `#${roomId}.${key}` };
}

// Authenticate the SDP (including the DTLS fingerprint) without signaling the invite key.
export function signer(roomId: string, secret: string) {
  const encoder = new TextEncoder();
  const key = crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' },
    false, ['sign', 'verify']);
  const bytes = (sdp: RTCSessionDescriptionInit) => encoder.encode(JSON.stringify([roomId, sdp.type, sdp.sdp]));
  return {
    async sign(sdp: RTCSessionDescriptionInit) {
      const result = await crypto.subtle.sign('HMAC', await key, bytes(sdp));
      return btoa(String.fromCharCode(...new Uint8Array(result)));
    },
    async verify(sdp: RTCSessionDescriptionInit, tag: string) {
      return crypto.subtle.verify('HMAC', await key, Uint8Array.from(atob(tag), c => c.charCodeAt(0)), bytes(sdp));
    }
  };
}

export function joinRoom({ roomId, key }: ReturnType<typeof invite>, listener: Listener, signalingUrl?: string) {
  const auth = signer(roomId, key);
  let ws: WebSocket, peer: RTCPeerConnection | undefined, channel: RTCDataChannel | undefined;
  let heartbeat: number | undefined, retry: number | undefined;
  let closed = false, sequence = 0;
  const signal = (data: object) => ws.send(JSON.stringify(data));

  function reset(label: string) {
    clearInterval(heartbeat);
    const old = peer;
    peer = channel = undefined;
    old?.close();
    listener.status(label, false);
  }
  function lost() {
    reset('Peer disconnected');
    ws.close();
  }

  function attach(dc: RTCDataChannel, pc: RTCPeerConnection) {
    if (pc !== peer || channel) return dc.close();
    channel = dc;
    const clock = new Clock();
    let last = 0, deadline = 0, probe = -1, count = 0;
    let previous: number | undefined, variation: number | undefined;
    async function measure() {
      if (dc !== channel || dc.readyState !== 'open') return;
      if (performance.now() >= deadline) return lost();
      probe = Date.now();
      dc.send(JSON.stringify({ ping: probe }));
      if (count++ % 4) return;
      const report = await pc.getStats();
      if (peer === pc) listener.stats({ ...readStats(report), offset: clock.offset, variation });
    }
    dc.onopen = () => {
      if (dc !== channel) return;
      deadline = performance.now() + timeoutMs;
      listener.status('Measuring…', false);
      void measure();
      heartbeat = setInterval(measure, heartbeatMs);
    };
    dc.onclose = () => { if (dc === channel) lost(); };
    dc.onmessage = event => {
      if (dc !== channel || typeof event.data !== 'string' || event.data.length > 512) return;
      if (performance.now() >= deadline) return lost();
      const now = Date.now();
      let data;
      try { data = JSON.parse(event.data); } catch { return; }
      if (!data || typeof data !== 'object') return;
      if (Number.isFinite(data.ping)) {
        dc.send(JSON.stringify({ pong: data.ping, received: now, at: Date.now() }));
      } else if (data.pong !== undefined) {
        if (probe < 0 || data.pong !== probe || !clock.sample(probe, data.received, data.at, now)) return;
        const elapsed = now - probe;
        if (previous !== undefined) variation = Math.abs(elapsed - previous);
        previous = elapsed;
        probe = -1;
        deadline = performance.now() + timeoutMs;
        listener.beat();
        listener.status('Peer connected', true);
      } else {
        const remoteNow = now + (clock.offset ?? NaN);
        if (!acceptFrame(data, last, remoteNow)) return listener.drop();
        last = data.seq;
        listener.receive(data.value, remoteNow - data.at);
      }
    };
  }

  async function negotiate(description?: RTCSessionDescriptionInit, tag?: string) {
    const socket = ws;
    const current = peer;
    if (description) {
      const valid = tag && await auth.verify(description, tag);
      if (closed || socket !== ws || current !== peer || socket.readyState !== WebSocket.OPEN) return;
      if (!valid) return reset('Invite key mismatch');
      if (description.type === 'answer') return peer?.setRemoteDescription(description);
    }
    if (peer) return;
    const pc = peer = new RTCPeerConnection();
    pc.onconnectionstatechange = () => {
      if (peer === pc && ['disconnected', 'failed'].includes(pc.connectionState)) lost();
    };
    pc.onicecandidate = async event => {
      const local = pc.localDescription;
      if (event.candidate || !local) return;
      const tag = await auth.sign(local);
      if (peer === pc && socket.readyState === WebSocket.OPEN) signal({ type: 'signal', description: local, tag });
    };
    if (description) {
      pc.ondatachannel = event => attach(event.channel, pc);
      await pc.setRemoteDescription(description);
    } else attach(pc.createDataChannel('pulse'), pc);
    if (pc === peer) await pc.setLocalDescription();
  }

  function connect() {
    const socket = ws = new WebSocket(signalingUrl ?? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`);
    socket.onopen = () => signal({ type: 'join-room', roomId });
    socket.onmessage = event => {
      const data = JSON.parse(event.data);
      if (data.count === 1) reset('Waiting for peer');
      if (data.type === 'peer-update' && data.count === 2) negotiate().catch(() => socket.close());
      if (data.type === 'signal') negotiate(data.description, data.tag).catch(() => socket.close());
    };
    socket.onclose = event => {
      if (closed) return;
      if (event.code === 1008) return reset(event.reason);
      reset('Reconnecting…');
      retry = setTimeout(connect, 2000);
    };
  }
  connect();
  return {
    send(value: number) {
      if (channel?.readyState !== 'open' || (value && channel.bufferedAmount > 1024)) return;
      channel.send(JSON.stringify({ value, seq: ++sequence, at: Date.now() }));
    },
    close() {
      closed = true;
      clearTimeout(retry);
      ws.onmessage = null;
      reset('Offline');
      ws.close();
    }
  };
}
