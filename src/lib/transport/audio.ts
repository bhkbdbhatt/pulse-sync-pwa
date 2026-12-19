// Only the normalized RMS level leaves this local analyzer.
export async function microphone() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const tracks = stream.getAudioTracks();
  try {
    const context = new AudioContext();
    const analyzer = context.createAnalyser();
    analyzer.fftSize = 1024;
    context.createMediaStreamSource(stream).connect(analyzer);
    const samples = new Float32Array(analyzer.fftSize);
    const bins = new Uint8Array(analyzer.frequencyBinCount);
    return {
      track: tracks[0],
      read() {
        analyzer.getFloatTimeDomainData(samples);
        analyzer.getByteFrequencyData(bins);
        const rms = Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length);
        return { bins, level: Math.min(1, rms * 4) };
      },
      close() {
        tracks.forEach(t => t.stop());
        void context.close();
      }
    };
  } catch (error) {
    tracks.forEach(t => t.stop());
    throw error;
  }
}
