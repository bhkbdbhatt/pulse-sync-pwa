// Local utilities: no biometric or history data leaves this browser.
const clamp = (n: number, max: number) => Number.isFinite(n) ? Math.min(max, Math.max(0,n)) : 0;
export function heartRate(view: DataView): number | undefined {
  if (view.byteLength < 2) return;
  const wide = (view.getUint8(0) & 1) !== 0;
  if (wide && view.byteLength < 3) return;
  const bpm = wide ? view.getUint16(1,true) : view.getUint8(1);
  return bpm > 0 ? bpm : undefined;
}
export function breathingPhase(seconds: number) {
  const t = ((Math.max(0, Number.isFinite(seconds) ? seconds : 0) % 19));
  return t < 4 ? { label:'Inhale', remaining:4-t, fraction:t/4 }
    : t < 11 ? { label:'Hold', remaining:11-t, fraction:(t-4)/7 }
    : { label:'Exhale', remaining:19-t, fraction:(t-11)/8 };
}
type Entry = { ended: number; seconds: number };
export function parseHistory(raw: string): Entry[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((r): r is Entry => r && typeof r === 'object' &&
      Number.isFinite(r.ended) && r.ended > 0 && r.ended <= 8640000000000000 &&
      Number.isFinite(r.seconds) && r.seconds >= 0 && r.seconds <= 86400)
      .slice(0,50).map(({ended,seconds})=>({ended,seconds}));
  } catch { return []; }
}
type Characteristic = EventTarget & { value?: DataView; startNotifications(): Promise<unknown>; stopNotifications(): Promise<unknown> };
type Gatt = { connected: boolean; connect(): Promise<Gatt>; disconnect(): void; getPrimaryService(s: string): Promise<{getCharacteristic(s: string):Promise<Characteristic>}> };
type Sensor = EventTarget & { gatt?: Gatt };
type Bluetooth = { requestDevice(o: {filters:{services:string[]}[]}): Promise<Sensor> };

export function initProductionTools() {
  const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
  const button = (id: string) => el<HTMLButtonElement>(id);
  const input = (id: string) => el<HTMLInputElement>(id);
  let audio: AudioContext | undefined, audioToken=0;
  let rainGain: GainNode | undefined, toneGain: GainNode | undefined;
  function stopAudio() {
    audioToken++;
    if (audio) void audio.close().catch(()=>{});
    audio=undefined; rainGain=toneGain=undefined;
    el('audio-status').textContent='Audio off.';
    button('audio-play').disabled=false;
  }
  function levels() {
    for (const [id,gain] of [['rain',rainGain],['tone',toneGain]] as const) {
      const v=clamp(input(id+'-volume').valueAsNumber,100);
      el(id+'-value').textContent=v+'%';
      if (gain && audio) gain.gain.setTargetAtTime(v/100*0.12,audio.currentTime,0.03);
    }
  }
  input('rain-volume').oninput=levels; input('tone-volume').oninput=levels;
  button('audio-play').onclick=async()=>{
    stopAudio();
    const token=audioToken;
    button('audio-play').disabled=true;
    try {
      const ctx=audio=new AudioContext();
      await ctx.resume();
      if (token!==audioToken || document.hidden) { if(token===audioToken) stopAudio(); return; }
      const buf=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
      const samples=buf.getChannelData(0);
      for(let i=0;i<samples.length;i++) samples[i]=(Math.random()*2-1)*Math.min(1,i/400,(samples.length-1-i)/400);
      const rain=ctx.createBufferSource(); rain.buffer=buf; rain.loop=true;
      const filter=ctx.createBiquadFilter(); filter.type='lowpass'; filter.frequency.value=1100;
      rainGain=ctx.createGain(); rain.connect(filter).connect(rainGain).connect(ctx.destination);
      const tone=ctx.createOscillator(); tone.type='sine'; tone.frequency.value=220;
      toneGain=ctx.createGain(); tone.connect(toneGain).connect(ctx.destination);
      rainGain.gain.value=toneGain.gain.value=0; levels(); rain.start(); tone.start();
      el('audio-status').textContent='Soundscape playing locally.';
    } catch { if(token===audioToken){stopAudio();el('audio-status').textContent='Audio unavailable in this browser.';} }
  };
  button('audio-stop').onclick=stopAudio;
  const bt=(navigator as Navigator & {bluetooth?: Bluetooth}).bluetooth;
  let sensor:Sensor|undefined, characteristic:Characteristic|undefined, sensorToken=0;
  let freshness:number|undefined;
  function read(event:Event){
    if(event.target!==characteristic) return;
    const view=characteristic?.value;
    const bpm=view?heartRate(view):undefined;
    if(bpm===undefined)return;
    el('bpm-readout').textContent=bpm+' BPM';
    clearTimeout(freshness);
    freshness=window.setTimeout(()=>{el('bpm-readout').textContent='No recent measurement';},10000);
  }
  function disconnect(){
    sensorToken++;
    clearTimeout(freshness);
    characteristic?.removeEventListener('characteristicvaluechanged',read);
    if(characteristic) void characteristic.stopNotifications().catch(()=>{});
    characteristic=undefined;
    const old=sensor; sensor=undefined;
    old?.removeEventListener('gattserverdisconnected',disconnect);
    if(old?.gatt?.connected)old.gatt.disconnect();
    el('bpm-readout').textContent='No measurement';
    el('hr-status').textContent=bt?'No sensor connected.':'Web Bluetooth unavailable in this browser.';
    button('hr-connect').disabled=!bt;
  }
  disconnect();
  button('hr-connect').onclick=async()=>{
    if(!bt)return;
    disconnect(); const token=sensorToken;
    button('hr-connect').disabled=true;
    try {
      const device=await bt.requestDevice({filters:[{services:['heart_rate']}]});
      if(token!==sensorToken)return;
      sensor=device; device.addEventListener('gattserverdisconnected',disconnect);
      const gatt=await device.gatt?.connect();
      if(token!==sensorToken){gatt?.disconnect();return;}
      if(!gatt)throw Error('No GATT');
      const service=await gatt.getPrimaryService('heart_rate');
      const c=await service.getCharacteristic('heart_rate_measurement');
      if(token!==sensorToken)return;
      characteristic=c; c.addEventListener('characteristicvaluechanged',read);
      await c.startNotifications();
      if(token!==sensorToken){void c.stopNotifications().catch(()=>{});return;}
      el('hr-status').textContent='Sensor connected; waiting for readings.';
    }catch{if(token===sensorToken){disconnect();el('hr-status').textContent='Sensor unavailable or connection cancelled.';}}
  };
  button('hr-stop').onclick=disconnect;
  let breath:number|undefined, start=0;
  function stopBreath(){
    clearInterval(breath);breath=undefined;
    el('breath-label').textContent='Ready';
    el<HTMLProgressElement>('breath-progress').value=0;
    el('breath-circle').style.transform='scale(1)';
    button('breath-toggle').textContent='Start breathing timer';
  }
  function updateBreath(){
    const seconds=(performance.now()-start)/1000;
    if(seconds>=76){stopBreath();el('breath-label').textContent='Four cycles complete';return;}
    const p=breathingPhase(seconds);
    el('breath-label').textContent=p.label+' · '+Math.ceil(p.remaining)+'s';
    el<HTMLProgressElement>('breath-progress').value=p.fraction;
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      el('breath-circle').style.transform='scale('+(p.label==='Inhale'?1+0.5*p.fraction:p.label==='Hold'?1.5:1.5-0.5*p.fraction)+')';
  }
  button('breath-toggle').onclick=()=>{if(breath!==undefined)return stopBreath();start=performance.now();breath=window.setInterval(updateBreath,100);button('breath-toggle').textContent='Stop breathing timer';updateBreath();};
  function ambient(){
    const v=clamp(input('ambient-slider').valueAsNumber,100);
    el('ambient-value').textContent=v+'%';
    el('ambient-color').style.background='hsl('+Math.round(220-1.95*v)+',65%,40%)';
  }
  input('ambient-slider').oninput=ambient; ambient();
  const key='pulse-local-history-v1'; let history:Entry[]=[];
  try{history=parseHistory(localStorage.getItem(key)??'[]');}catch{el('history-status').textContent='Local storage unavailable.';}
  function render(){
    const list=el('history-list');list.replaceChildren();
    if(!history.length){list.textContent='No saved sessions.';return;}
    for(const entry of history){const p=document.createElement('p');p.textContent=new Date(entry.ended).toLocaleString()+' · '+Math.floor(entry.seconds/60)+'m '+Math.floor(entry.seconds%60)+'s';list.append(p);}
  }
  function store(next:Entry[]){
    try{localStorage.setItem(key,JSON.stringify(next));history=next;render();el('history-status').textContent='Saved locally.';}
    catch{el('history-status').textContent='Could not save; storage unavailable.';}
  }
  render(); let timer:number|undefined, started=0;
  function elapsed(){return Math.min(86400,Math.floor((performance.now()-started)/1000));}
  function showTime(){const s=elapsed();el('history-clock').textContent=Math.floor(s/60)+'m '+(s%60)+'s';}
  button('history-start').onclick=()=>{started=performance.now();showTime();timer=window.setInterval(showTime,1000);button('history-start').disabled=true;button('history-save').disabled=false;};
  button('history-save').onclick=()=>{if(timer===undefined)return;clearInterval(timer);timer=undefined;store([{ended:Date.now(),seconds:elapsed()},...history].slice(0,50));button('history-start').disabled=false;button('history-save').disabled=true;el('history-clock').textContent='Timer off';};
  button('history-clear').onclick=()=>{try{localStorage.removeItem(key);history=[];render();el('history-status').textContent='History cleared.';}catch{el('history-status').textContent='Could not clear storage.';}};
  function stop(){stopAudio();stopBreath();}
  document.addEventListener('pulse-tab-change',()=>{stop();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();disconnect();}});
  window.addEventListener('pagehide',()=>{stop();disconnect();clearInterval(timer);timer=undefined;});
  return stop;
}
