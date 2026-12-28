// Browser-native, local-only haptics. Never consume peer or external device input.
export type PatternName = 'test' | 'double' | 'rhythm' | 'custom';
export type PatternSettings = { bpm: number; pulse: number; gap: number; count: number };
const integer = (n: number, min: number, max: number, fallback: number) =>
  Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;

export function buildPhonePattern(name: PatternName, settings: PatternSettings): number[] {
  if (name === 'test') return [180];
  if (name === 'double') return [90, 120, 90];
  const rhythm = name === 'rhythm';
  const bpm = integer(settings.bpm, 40, 180, 100);
  const pulse = rhythm ? 70 : integer(settings.pulse, 30, 300, 120);
  const gap = rhythm ? Math.round(60000 / bpm) - pulse : integer(settings.gap, 50, 600, 200);
  const count = rhythm ? 6 : integer(settings.count, 1, 6, 4);
  const pattern: number[] = [];
  for (let i = 0; i < count; i++) {
    if (i) pattern.push(gap);
    pattern.push(pulse);
  }
  return pattern;
}

export function requestPhoneVibration(
  vibrate: ((pattern: number | number[]) => boolean) | undefined,
  pattern: number[], visible: boolean
): 'accepted' | 'preview' | 'hidden' {
  if (!visible) return 'hidden';
  try { return vibrate?.(pattern) === true ? 'accepted' : 'preview'; }
  catch { return 'preview'; }
}

export function initPhoneHaptics(prepareLocal: () => void): () => void {
  const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const select = get<HTMLSelectElement>('phone-pattern');
  const status = get<HTMLElement>('phone-status');
  const progress = get<HTMLProgressElement>('phone-progress');
  const play = get<HTMLButtonElement>('phone-play');
  const vibrate = typeof navigator.vibrate === 'function' ? navigator.vibrate.bind(navigator) : undefined;
  let frame = 0;
  let active = false;
  let requested = false;
  const ready = vibrate ? 'Browser vibration API available. Tap Play to test the motor.' :
    'Vibration API unavailable; visual preview only.';
  status.textContent = ready;
  function stop(message = 'Phone pattern stopped.') {
    if (!active) return;
    active = false;
    cancelAnimationFrame(frame);
    if (requested) { try { vibrate?.(0); } catch { /* browser may refuse */ } }
    requested = false;
    progress.value = 0;
    status.textContent = message;
  }
  function updateFields() {
    get<HTMLInputElement>('phone-bpm').disabled = select.value !== 'rhythm';
    for (const id of ['phone-pulse', 'phone-gap', 'phone-count']) {
      get<HTMLInputElement>(id).disabled = select.value !== 'custom';
    }
  }
  updateFields();
  select.addEventListener('change', () => { stop(); updateFields(); });
  for (const id of ['phone-bpm', 'phone-pulse', 'phone-gap', 'phone-count']) {
    get<HTMLInputElement>(id).addEventListener('input', () => stop());
  }
  play.addEventListener('click', () => {
    // Stop other output and revoke peer control before a user-initiated local cue.
    prepareLocal();
    stop();
    const value = (id: string) => get<HTMLInputElement>(id).valueAsNumber;
    const pattern = buildPhonePattern(select.value as PatternName, {
      bpm: value('phone-bpm'), pulse: value('phone-pulse'),
      gap: value('phone-gap'), count: value('phone-count')
    });
    const result = requestPhoneVibration(vibrate, pattern, !document.hidden);
    if (result === 'hidden') { status.textContent = 'Open this page to play a pattern.'; return; }
    requested = result === 'accepted';
    active = true;
    status.textContent = requested ? 'Vibration requested. Confirm by feeling the phone.' :
      'Visual preview only: browser did not accept vibration.';
    const duration = pattern.reduce((a, b) => a + b, 0);
    const started = performance.now();
    progress.value = 0;
    function draw(now: number) {
      if (!active) return;
      if (document.hidden) { stop(); return; }
      if (now - started >= duration) {
        stop(requested ? 'Pattern complete. Motor movement is not measured.' : 'Visual preview complete.');
        return;
      }
      progress.value = Math.max(0, (now - started) / duration);
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
  });
  get<HTMLButtonElement>('phone-stop').addEventListener('click', () => stop());
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', () => stop());
  document.querySelector('.nav-dock')?.addEventListener('click', () => stop());
  return () => stop();
}
