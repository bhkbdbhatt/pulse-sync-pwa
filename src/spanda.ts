import { buildPhonePattern, requestPhoneVibration, type PatternName } from './phone-haptics.js';
import { generateLayer, layerNames, type Layer } from './sound-studio.js';
import { translate, resolveLanguage, type CopyKey, type Language } from './spanda-i18n.js';

export const studioIds=['touch','sound','breath','wisdom','awareness','silence'] as const;
export function practiceSeconds(value:number):number{return [30,60,180,300].includes(value)?value:60;}
export function initSpanda(hooks:{enter():void;exit():void}) {
  const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
  const button=(id:string)=>el<HTMLButtonElement>(id);
  const input=(id:string)=>el<HTMLInputElement>(id);
  const select=(id:string)=>el<HTMLSelectElement>(id);
  const shell=el('wellness-workspace'),privateShell=el('private-workspace');
  let lang:Language='en';
  try{lang=resolveLanguage(localStorage.getItem('spanda-language'));}catch{}
  let state:CopyKey='ready',timer:number|undefined,context:AudioContext|undefined,gain:GainNode|undefined;
  let vibrated=false,token=0;
  const motor=typeof navigator.vibrate==='function'?navigator.vibrate.bind(navigator):undefined;
  const t=(key:CopyKey)=>translate(key,lang);
  function showState(key:CopyKey){state=key;el('wellness-status').textContent=t(key);}
  function localize(){
    document.documentElement.lang=privateShell.hidden?lang:'en';
    for(const node of shell.querySelectorAll<HTMLElement>('[data-i18n]'))node.textContent=t(node.dataset.i18n as CopyKey);
    showState(state);
  }
  select('spanda-language').value=lang;localize();
  select('spanda-language').onchange=()=>{lang=resolveLanguage(select('spanda-language').value);try{localStorage.setItem('spanda-language',lang);}catch{}localize();};
  function stop(key:CopyKey='stopped'){
    token++;clearInterval(timer);timer=undefined;
    if(vibrated){try{motor?.(0);}catch{}vibrated=false;}
    const old=context;context=undefined;gain=undefined;if(old)void old.close().catch(()=>{});
    el<HTMLProgressElement>('wellness-progress').value=0;el('wellness-clock').textContent='—';showState(key);
  }
  function run(seconds:number,key:CopyKey='running'){
    const start=performance.now(),ms=seconds*1000;showState(key);
    function tick(){const elapsed=performance.now()-start;if(elapsed>=ms){stop('completed');return;}
      el<HTMLProgressElement>('wellness-progress').value=Math.min(1,elapsed/ms);
      el('wellness-clock').textContent=Math.ceil((ms-elapsed)/1000)+' s';
    }
    tick();timer=window.setInterval(tick,100);
  }
  for(const btn of shell.querySelectorAll<HTMLButtonElement>('[data-studio]'))btn.onclick=()=>{
    stop('ready');
    for(const p of shell.querySelectorAll<HTMLElement>('[data-panel]'))p.hidden=p.dataset.panel!==btn.dataset.studio;
    for(const b of shell.querySelectorAll<HTMLButtonElement>('[data-studio]'))b.setAttribute('aria-pressed',String(b===btn));
  };
  button('wellness-touch-start').onclick=()=>{
    if(shell.hidden||document.hidden)return;stop('ready');
    const name=select('wellness-pattern').value;
    const pattern=buildPhonePattern((['test','double','interval'].includes(name)?name:'test') as PatternName,{bpm:100,pulse:120,gap:200,count:4});
    const result=requestPhoneVibration(input('wellness-visual').checked?undefined:motor,pattern,true);
    vibrated=result==='accepted';run(pattern.reduce((a,b)=>a+b,0)/1000,vibrated?'motor':'preview');
  };
  input('wellness-visual').onchange=()=>stop('ready');
  select('wellness-pattern').onchange=()=>stop('ready');
  function updateGain(){if(context&&gain)gain.gain.setTargetAtTime(Math.min(100,Math.max(0,input('wellness-volume').valueAsNumber))/100*0.12,context.currentTime,0.04);}
  input('wellness-volume').oninput=updateGain;
  select('wellness-sound').onchange=()=>stop('ready');
  button('wellness-sound-start').onclick=async()=>{
    if(shell.hidden||document.hidden)return;stop('ready');const current=token;
    try{
      const ctx=context=new AudioContext();await ctx.resume();
      if(current!==token||shell.hidden||document.hidden){if(current===token)stop();return;}
      const layer=layerNames.includes(select('wellness-sound').value as Layer)?select('wellness-sound').value as Layer:'rain';
      const samples=generateLayer(layer,ctx.sampleRate);
      const buffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);buffer.getChannelData(0).set(samples);
      const source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;
      gain=ctx.createGain();gain.gain.value=0;source.connect(gain).connect(ctx.destination);updateGain();source.start();run(30);
    }catch{if(current===token)stop('audioUnavailable');}
  };
  for(const id of ['wellness-breath-start','wellness-awareness-start'])button(id).onclick=()=>{stop('ready');run(60);};
  button('wellness-silence-start').onclick=()=>{stop('ready');run(practiceSeconds(Number(select('wellness-duration').value)));};
  button('wellness-stop').onclick=()=>stop();
  button('wellness-reflection-clear').onclick=()=>{el<HTMLTextAreaElement>('wellness-reflection').value='';};
  input('private-consent').onchange=()=>{button('private-enter').disabled=!input('private-consent').checked;};
  button('private-enter').onclick=()=>{
    if(!input('private-consent').checked)return;stop('ready');
    el<HTMLTextAreaElement>('wellness-reflection').value='';
    shell.hidden=true;privateShell.hidden=false;document.documentElement.lang='en';
    hooks.enter();button('private-exit').focus();window.scrollTo(0,0);
  };
  button('private-exit').onclick=()=>{
    hooks.exit();privateShell.hidden=true;shell.hidden=false;
    input('private-consent').checked=false;button('private-enter').disabled=true;localize();
    el('spanda-home').focus();window.scrollTo(0,0);
  };
  el('spanda-home').onclick=e=>{e.preventDefault();shell.querySelector<HTMLButtonElement>('[data-studio=touch]')?.click();};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('pagehide',()=>{stop();el<HTMLTextAreaElement>('wellness-reflection').value='';});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!shell.hidden)stop();});
}
