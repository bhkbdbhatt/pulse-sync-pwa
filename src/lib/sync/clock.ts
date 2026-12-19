export class Clock {
  offset?: number;
  // Local send, remote receive/send, local receive (NTP four-timestamp exchange).
  sample(t0: number, t1: number, t2: number, t3: number) {
    const delay = (t3 - t0) - (t2 - t1);
    if (![t0,t1,t2,t3].every(Number.isFinite) || t2 < t1 || delay < -1 || delay > 250) return false;
    const estimate = ((t1 - t0) + (t2 - t3)) / 2;
    this.offset = this.offset === undefined ? estimate
      : this.offset + Math.max(-5, Math.min(5, (estimate - this.offset) * 0.15));
    return true;
  }
}

export function readStats(report: RTCStatsReport) {
  const entries = [...report.values()];
  const transport = entries.find(row => row.type === 'transport');
  const pair = report.get(transport?.selectedCandidatePairId);
  const candidate = report.get(pair?.localCandidateId);
  const inbound = entries.find(row => row.type === 'inbound-rtp' && Number.isFinite(row.jitter));
  return {
    rtt: Number.isFinite(pair?.currentRoundTripTime) ? pair.currentRoundTripTime * 1000 : undefined,
    jitter: inbound ? inbound.jitter * 1000 : undefined,
    ice: candidate?.candidateType as string | undefined,
    cipher: transport?.dtlsCipher as string | undefined,
    dtls: transport?.dtlsState as string | undefined
  };
}
