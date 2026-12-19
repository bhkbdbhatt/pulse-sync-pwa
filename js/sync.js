export function acceptFrame({ seq, at, value }, last, remoteNow) {
  return Number.isSafeInteger(seq) && seq > last && Number.isFinite(at)
    && Number.isFinite(value) && value >= 0 && value <= 100
    && (value === 0 || Math.abs(remoteNow - at) <= 250);
}

export function joinRoom(roomId, receive, status, stats) {
  let ws, peer, channel, heartbeat, retry, closed = false;
  let sequence = 0;
  const signal = data => ws.send(JSON.stringify(data));

  function reset(label) {
    clearInterval(heartbeat);
    const old = peer;
    peer = channel = null;
    old?.close();
    status(label, false);
  }

  function attach(dc, pc) {
    if (pc !== peer) return;
    channel = dc;
    let last = 0, offset, lastReply = Date.now(), probe;
    async function measure() {
      if (dc.readyState !== 'open') return;
      if (Date.now() - lastReply > 3500) return ws.close();
      probe = Date.now();
      dc.send(JSON.stringify({ ping: probe }));
      const report = await pc.getStats();
      if (pc !== peer) return;
      const transport = [...report.values()].find(row => row.type === 'transport');
      const pair = report.get(transport?.selectedCandidatePairId);
      stats(pair?.currentRoundTripTime, offset, transport?.dtlsCipher);
    }
    dc.onopen = () => {
      if (dc !== channel) return;
      status('Measuring…', false);
      measure();
      heartbeat = setInterval(measure, 1000);
    };
    dc.onclose = () => { if (dc === channel) ws.close(); };
    dc.onmessage = event => {
      if (dc !== channel || typeof event.data !== 'string' || event.data.length > 512) return;
      let data;
      try { data = JSON.parse(event.data); } catch { return; }
      if (!data || typeof data !== 'object') return;
      const now = Date.now();
      if (Number.isFinite(data.ping)) {
        dc.send(JSON.stringify({ pong: data.ping, at: now }));
      } else if (Number.isFinite(data.pong) && data.pong === probe && Number.isFinite(data.at)) {
        lastReply = now;
        if (now - probe < 500) {
          offset = data.at - (now + probe) / 2;
          status('Peer connected', true);
        }
      } else if (acceptFrame(data, last, now + offset)) {
        last = data.seq;
        receive(data.value);
      }
    };
  }

  // Both peers gather local candidates before relaying a single description.
  async function negotiate(description) {
    if (description?.type === 'answer') return peer?.setRemoteDescription(description);
    if (peer) return;
    const pc = peer = new RTCPeerConnection();
    pc.onconnectionstatechange = () => {
      if (peer === pc && ['disconnected', 'failed'].includes(pc.connectionState)) ws.close();
    };
    pc.onicecandidate = event => {
      if (!event.candidate && peer === pc && ws.readyState === WebSocket.OPEN) {
        signal({ type: 'signal', description: pc.localDescription });
      }
    };
    if (description) {
      pc.ondatachannel = event => attach(event.channel, pc);
      await pc.setRemoteDescription(description);
    } else {
      attach(pc.createDataChannel('pulse'), pc);
    }
    await pc.setLocalDescription();
  }

  function connect() {
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`);
    ws.onopen = () => signal({ type: 'join-room', roomId });
    ws.onmessage = event => {
      const data = JSON.parse(event.data);
      if (data.count === 1) reset('Waiting for peer');
      if (data.type === 'peer-update' && data.count === 2) negotiate().catch(() => ws.close());
      if (data.type === 'signal') negotiate(data.description).catch(() => ws.close());
    };
    ws.onclose = event => {
      if (closed) return;
      if (event.code === 1008) return reset(event.reason);
      reset('Reconnecting…');
      retry = setTimeout(connect, 2000);
    };
  }
  connect();
  return {
    send(value) {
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
