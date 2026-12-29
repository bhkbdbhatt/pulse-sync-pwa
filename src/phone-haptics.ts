// Browser-native, local-only haptics. Never consume peer or external device input.
export type PatternName = 'test' | 'double' | 'rhythm' | 'custom' | 'triple' | 'interval';
export type PatternSettings = { bpm: number; pulse: number; gap: number; count: number };
const integer = (n: number, min: number, max: number, fallback: number) =>
  Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;

export function buildPhonePattern(name: PatternName, settings: PatternSettings): number[] {
  if (name === 'test') return [180];
  if (name === 'double') return [90, 120, 90];
  if (name === 'triple') return [70, 110, 70, 110, 70];
  if (name === 'interval') return [100, 900, 100, 900, 100];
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

export type SavedPattern = { name: string; pattern: PatternName; settings: PatternSettings };
const names: PatternName[] = ['test','double','rhythm','custom','triple','interval'];
export const libraryLimit = 20;
export function normalizeSettings(s: PatternSettings): PatternSettings {
  return { bpm: integer(s.bpm,40,180,100), pulse:integer(s.pulse,30,300,120),
    gap:integer(s.gap,50,600,200), count:integer(s.count,1,6,4) };
}
export function parsePatternLibrary(raw: string): SavedPattern[] {
  if (raw.length > 32768) throw Error('Library too large');
  const value: unknown = JSON.parse(raw);
  if (!Array.isArray(value) || value.length > libraryLimit) throw Error('Invalid library size');
  const seen = new Set<string>();
  return value.map((item: unknown) => {
    if (!item || typeof item !== 'object') throw Error('Invalid pattern');
    const p = item as Partial<SavedPattern>;
    if (typeof p.name !== 'string' || !p.name.trim() || p.name.trim().length > 40 ||
        typeof p.pattern !== 'string' || !names.includes(p.pattern as PatternName) ||
        !p.settings || typeof p.settings !== 'object') throw Error('Invalid pattern fields');
    const name = p.name.trim();
    if (seen.has(name.toLowerCase())) throw Error('Duplicate pattern name');
    seen.add(name.toLowerCase());
    if (![p.settings.bpm,p.settings.pulse,p.settings.gap,p.settings.count].every(Number.isFinite))
      throw Error('Invalid numeric settings');
    return { name, pattern:p.pattern as PatternName, settings:normalizeSettings(p.settings) };
  });
}
export function tapTempo(taps: number[]): number | undefined {
  if (taps.length < 3 || taps.some(t=>!Number.isFinite(t))) return;
  const intervals = taps.slice(1).map((t,i)=>t-taps[i]).sort((a,b)=>a-b);
  if (intervals.some(t=>t<250 || t>2000)) return;
  const mid = Math.floor(intervals.length/2);
  const median = intervals.length%2 ? intervals[mid] : (intervals[mid-1]+intervals[mid])/2;
  return integer(60000/median,40,180,100);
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
  const visual = get<HTMLInputElement>('phone-visual-only');
  const value = (id: string) => get<HTMLInputElement>(id).valueAsNumber;
  const currentSettings = () => normalizeSettings({bpm:value('phone-bpm'),pulse:value('phone-pulse'),gap:value('phone-gap'),count:value('phone-count')});
  const patternNow = () => buildPhonePattern(select.value as PatternName,currentSettings());
  function renderTimeline(){
    const p=patternNow(); const timeline=get<HTMLElement>('phone-timeline'); timeline.replaceChildren();
    p.forEach((ms,i)=>{const segment=document.createElement('span');segment.className=i%2?'phone-gap':'phone-on';segment.style.flexGrow=String(ms);timeline.append(segment);});
    get<HTMLElement>('phone-pattern-summary').textContent=(p.reduce((a,b)=>a+b,0)/1000).toFixed(2)+' s total · '+Math.ceil(p.length/2)+' pulses';
  }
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
    get<HTMLButtonElement>('phone-tap').disabled = select.value !== 'rhythm';
    for (const id of ['phone-pulse', 'phone-gap', 'phone-count']) {
      get<HTMLInputElement>(id).disabled = select.value !== 'custom';
    }
    renderTimeline();
  }
  updateFields();
  let taps:number[]=[];
  select.addEventListener('change', () => { stop(); taps=[]; updateFields(); });
  visual.addEventListener('change',()=>stop());
  get<HTMLButtonElement>('phone-tap').onclick=()=>{
    stop();const now=performance.now();if(taps.length && now-taps[taps.length-1]>2000)taps=[];
    taps=[...taps,now].slice(-7);const bpm=tapTempo(taps);
    get<HTMLElement>('phone-tempo-status').textContent=bpm===undefined?'Keep tapping at a steady pace.':'Tempo set to '+bpm+' BPM';
    if(bpm!==undefined){get<HTMLInputElement>('phone-bpm').value=String(bpm);renderTimeline();}
  };
  for (const id of ['phone-bpm', 'phone-pulse', 'phone-gap', 'phone-count']) {
    get<HTMLInputElement>(id).addEventListener('input', () => {stop();renderTimeline();});
  }
  play.addEventListener('click', () => {
    // Stop other output and revoke peer control before a user-initiated local cue.
    prepareLocal();
    stop();
    const pattern = patternNow();
    const result = requestPhoneVibration(visual.checked ? undefined : vibrate, pattern, !document.hidden);
    if (result === 'hidden') { status.textContent = 'Open this page to play a pattern.'; return; }
    requested = result === 'accepted';
    active = true;
    status.textContent = requested ? 'Vibration requested. Confirm by feeling the phone.' :
      visual.checked ? 'Visual-only practice running.' : 'Visual preview only: browser did not accept vibration.';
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
  const storageKey='pulse-pattern-library-v1';
  let library:SavedPattern[]=[];
  const picker=get<HTMLSelectElement>('phone-library');
  const msg=get<HTMLElement>('phone-library-status');
  try{library=parsePatternLibrary(localStorage.getItem(storageKey)??'[]');}catch{msg.textContent='Saved library unavailable or invalid.';}
  function showLibrary(){picker.replaceChildren(new Option('Choose saved pattern',''),...library.map((p,i)=>new Option(p.name,String(i))));get<HTMLButtonElement>('phone-export').disabled=!library.length;get<HTMLButtonElement>('phone-clear').disabled=!library.length;selection();}
  function selection(){for(const id of ['phone-load','phone-delete'])get<HTMLButtonElement>(id).disabled=picker.value==='';}
  picker.onchange=selection;
  function store(next:SavedPattern[]){try{localStorage.setItem(storageKey,JSON.stringify(next));library=next;showLibrary();msg.textContent='Library saved on this browser.';return true;}catch{msg.textContent='Could not save: local storage unavailable.';return false;}}
  showLibrary();
  get<HTMLButtonElement>('phone-save').onclick=()=>{
    const name=get<HTMLInputElement>('phone-name').value.trim();if(!name||name.length>40){msg.textContent='Enter a name of 1–40 characters.';return;}
    if(library.some(p=>p.name.toLowerCase()===name.toLowerCase())){msg.textContent='Choose a unique name or delete the old pattern.';return;}
    if(library.length>=libraryLimit){msg.textContent='Library full (20 patterns). Delete one first.';return;}
    store([...library,{name,pattern:select.value as PatternName,settings:currentSettings()}]);
  };
  get<HTMLButtonElement>('phone-load').onclick=()=>{const p=picker.value===''?undefined:library[Number(picker.value)];if(!p)return;stop();select.value=p.pattern;for(const [key,val] of Object.entries(p.settings))get<HTMLInputElement>('phone-'+key).value=String(val);get<HTMLInputElement>('phone-name').value=p.name;taps=[];updateFields();msg.textContent='Loaded. Tap Play to start.';};
  get<HTMLButtonElement>('phone-delete').onclick=()=>{if(picker.value!=='')store(library.filter((_,i)=>i!==Number(picker.value)));};
  get<HTMLButtonElement>('phone-clear').onclick=()=>{if(window.confirm('Delete all locally saved patterns?'))store([]);};
  get<HTMLButtonElement>('phone-export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(library,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='pulse-patterns.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  const importer=get<HTMLInputElement>('phone-import');
  importer.onchange=async()=>{const file=importer.files?.[0];importer.value='';if(!file)return;try{if(file.size>32768)throw Error('File too large');const imported=parsePatternLibrary(await file.text());const unique=imported.filter(p=>!library.some(old=>old.name.toLowerCase()===p.name.toLowerCase()));if(library.length+unique.length>libraryLimit)throw Error('Library exceeds 20 patterns');if(store([...library,...unique]))msg.textContent='Imported '+unique.length+' patterns; duplicates skipped.';}catch{msg.textContent='Import rejected. Use a valid Pulse Sync JSON library within the size limit.';}};
  return () => stop();
}
