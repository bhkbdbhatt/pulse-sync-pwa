import { buildPhonePattern, requestPhoneVibration, tapTempo, type PatternName } from './phone-haptics.js';
import { generateLayer, layerNames, type Layer } from './sound-studio.js';
import { translate, resolveLanguage, type CopyKey, type Language } from './spanda-i18n.js';
import { generateNada, isNadaId, nadaCatalog, nadaMix } from './nada.js';
import { boundedTempo, rhythmSteps, rhythmSchedule, rhythmSample, type Step } from './sparsha.js';
import { resolveShvasaMode, shvasaPaced, shvasaDuration, breathPhase, phaseCue, type BreathPhase } from './shvasa.js';
import { initJnana } from './jnana.js';
import { initSakshi, awarenessPhase } from './sakshi.js';
import { maunaPlan, maunaPhase, maunaGain, maunaCues, type MaunaPlan } from './mauna.js';
import { initPersonalization } from './personalization.js';
import { initCommercial } from './commercial.js';
import { initStepper } from './stepper.js';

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
  let vibrated=false,token=0,accompanimentGain:GainNode|undefined;
  let custom:Step[]=[2,1,0,1,2,1,0,1],taps:number[]=[];
  let rhythmFrame:number|undefined;
  let silencePlan:MaunaPlan|undefined,silenceElapsed=0,silenceCue:CopyKey|undefined,silenceAudioFailed=false;
  let breathFrame:number|undefined,breathState:BreathPhase|undefined,breathCueState:CopyKey|undefined;
  const rhythmFeedback=el('sparsha-feedback');
  let feedback:CopyKey|undefined;
  const motor=typeof navigator.vibrate==='function'?navigator.vibrate.bind(navigator):undefined;
  const t=(key:CopyKey)=>translate(key,lang);
  const renderJnana=initJnana(()=>{if(shell.hidden||document.hidden)return;stop('ready');run(30);});
  const sakshi=initSakshi({visit(studio){shell.querySelector<HTMLButtonElement>('[data-studio='+studio+']')?.click();},changed(){stop('ready');}});
  const personal=initPersonalization({visit(studio,seconds,sound){shell.querySelector<HTMLButtonElement>('[data-studio='+studio+']')?.click();const durationId=studio==='sound'?'nada-duration':studio==='breath'?'shvasa-duration':studio==='awareness'?'sakshi-duration':studio==='silence'?'wellness-duration':undefined;if(durationId&&seconds){select(durationId).value=String(seconds);select(durationId).dispatchEvent(new Event('change'));}if(sound&&studio==='sound'){select('wellness-sound').value=sound;select('wellness-sound').dispatchEvent(new Event('change'));}shell.querySelector<HTMLElement>('[data-panel='+studio+']')?.scrollIntoView({block:'start'});},journey(id){shell.querySelector<HTMLButtonElement>('[data-studio=awareness]')?.click();select('sakshi-journey').value=id;select('sakshi-journey').dispatchEvent(new Event('change'));select('sakshi-journey').focus();}});
  const commercial=initCommercial(studio=>{shell.querySelector<HTMLButtonElement>('[data-studio='+studio+']')?.click();});
  const stepper=initStepper(shell,studio=>shell.querySelector<HTMLButtonElement>('[data-studio='+studio+']')?.click(),()=>stop('ready'));
  function showState(key:CopyKey){state=key;el('wellness-status').textContent=t(key);}
  function describeSound(){const id=select('wellness-sound').value;el('nada-description').textContent=isNadaId(id)?nadaCatalog[id].description[lang]:t('nadaLegacy');input('nada-accompaniment').disabled=id==='tanpura';}
  function localize(){
    document.documentElement.lang=privateShell.hidden?lang:'en';
    for(const node of shell.querySelectorAll<HTMLElement>('[data-i18n]'))node.textContent=t(node.dataset.i18n as CopyKey);
    for(const node of shell.querySelectorAll<HTMLOptGroupElement>('[data-i18n-label]'))node.label=t(node.dataset.i18nLabel as CopyKey);
    for(const node of shell.querySelectorAll<HTMLOptionElement>('[data-nada-name]')){const id=node.dataset.nadaName??'';if(isNadaId(id))node.textContent=nadaCatalog[id].name[lang];}
    for(const node of shell.querySelectorAll<HTMLElement>('[data-i18n-aria]'))node.setAttribute('aria-label',t(node.dataset.i18nAria as CopyKey));
    describeSound();renderRhythm();describeExercise();describeBreath();renderJnana(lang);sakshi.render(lang);describeMauna();personal.render(lang);commercial.render(lang);stepper.render(lang);showState(state);
    if(breathCueState)el('shvasa-cue-status').textContent=t(breathCueState);
    rhythmFeedback.textContent=feedback?t(feedback):'';
  }
  select('spanda-language').value=lang;localize();
  select('spanda-language').onchange=()=>{lang=resolveLanguage(select('spanda-language').value);try{localStorage.setItem('spanda-language',lang);}catch{}localize();};
  function stop(key:CopyKey='stopped'){
    token++;clearInterval(timer);timer=undefined;sakshi.setPhase();
    silencePlan=undefined;silenceElapsed=0;silenceCue=undefined;silenceAudioFailed=false;
    const wasMinimal=shell.classList.contains('mauna-minimal');shell.classList.remove('mauna-minimal');renderMauna();
    if(wasMinimal&&!document.hidden&&!shell.hidden)button('wellness-silence-start').focus();
    if(breathFrame!==undefined)cancelAnimationFrame(breathFrame);breathFrame=undefined;
    breathState=undefined;breathCueState=undefined;
    el('shvasa-cue-status').textContent='';renderBreath();
    if(rhythmFrame!==undefined)cancelAnimationFrame(rhythmFrame);rhythmFrame=undefined;
    for(const b of el('sparsha-steps').querySelectorAll('button'))b.classList.remove('current');
    if(vibrated){try{motor?.(0);}catch{}vibrated=false;}
    const old=context;context=undefined;gain=undefined;accompanimentGain=undefined;if(old)void old.close().catch(()=>{});
    el<HTMLProgressElement>('wellness-progress').value=0;el('wellness-clock').textContent='—';showState(key);
  }
  function run(seconds:number,key:CopyKey='running',onTick?:(elapsed:number)=>void){
    const start=performance.now(),ms=seconds*1000;showState(key);
    function tick(){const elapsed=performance.now()-start;if(elapsed>=ms){stop('completed');return;}
      onTick?.(elapsed/1000);
      el<HTMLProgressElement>('wellness-progress').value=Math.min(1,elapsed/ms);
      el('wellness-clock').textContent=Math.ceil((ms-elapsed)/1000)+' s';
    }
    tick();timer=window.setInterval(tick,100);
  }
  for(const btn of shell.querySelectorAll<HTMLButtonElement>('[data-studio]'))btn.onclick=()=>{
    stop('ready');personal.refresh();if(btn.dataset.studio!=='wisdom')personal.clear();
    for(const p of shell.querySelectorAll<HTMLElement>('[data-panel]'))p.hidden=p.dataset.panel!==btn.dataset.studio;
    for(const b of shell.querySelectorAll<HTMLButtonElement>('[data-studio]'))b.setAttribute('aria-pressed',String(b===btn));
    stepper.select(btn.dataset.studio??'touch');
  };
  button('wellness-touch-start').onclick=()=>{
    if(shell.hidden||document.hidden)return;stop('ready');
    const name=select('wellness-pattern').value;
    const pattern=buildPhonePattern((['test','double','interval'].includes(name)?name:'test') as PatternName,{bpm:100,pulse:120,gap:200,count:4});
    const result=requestPhoneVibration(input('wellness-visual').checked?undefined:motor,pattern,true);
    vibrated=result==='accepted';run(pattern.reduce((a,b)=>a+b,0)/1000,vibrated?'motor':'preview');
  };
  function getRhythm(){return rhythmSteps(select('sparsha-preset').value,custom);}
  function renderRhythm(){
    const grid=el('sparsha-steps'),steps=getRhythm(),editable=select('sparsha-preset').value==='custom';
    const previous=document.activeElement instanceof HTMLElement?document.activeElement.dataset.sparshaIndex:undefined;
    grid.replaceChildren();
    const labels:CopyKey[]=['sparshaRest','sparshaShort','sparshaAccent'];
    for(const [i,s] of steps.entries()){
      const b=document.createElement('button');b.type='button';b.dataset.sparshaIndex=String(i);b.dataset.step=String(s);
      b.textContent=(i+1)+' · '+t(labels[s]);b.disabled=!editable;b.setAttribute('aria-label',t('sparshaBeat')+' '+(i+1)+': '+t(labels[s]));
      b.onclick=()=>{stop('ready');custom[i]=((custom[i]+1)%3) as Step;renderRhythm();};
      grid.append(b);
    }
    if(previous!==undefined&&editable)grid.querySelector<HTMLButtonElement>('[data-sparsha-index="'+previous+'"]')?.focus();
    const schedule=rhythmSchedule(steps,input('sparsha-bpm').valueAsNumber);
    el('sparsha-summary').textContent=steps.length+' × '+schedule.beatMs+' ms · '+(schedule.duration/1000).toFixed(2)+' '+t('sparshaSeconds');
  }
  function setFeedback(key?:CopyKey){feedback=key;rhythmFeedback.textContent=key?t(key):'';}
  function adjustTempo(value:number){stop('ready');input('sparsha-bpm').value=String(boundedTempo(value));renderRhythm();setFeedback('sparshaTempoSet');}
  select('sparsha-preset').onchange=()=>{stop('ready');setFeedback();renderRhythm();};
  input('sparsha-bpm').onchange=()=>adjustTempo(input('sparsha-bpm').valueAsNumber);
  button('sparsha-slower').onclick=()=>adjustTempo(input('sparsha-bpm').valueAsNumber-5);
  button('sparsha-faster').onclick=()=>adjustTempo(input('sparsha-bpm').valueAsNumber+5);
  let pointer:{id:number;x:number;y:number}|undefined,skipClick=false;
  const pad=button('sparsha-tap');
  pad.onpointerdown=e=>{if(!e.isPrimary)return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY};pad.setPointerCapture(e.pointerId);};
  pad.onpointerup=e=>{if(pointer?.id!==e.pointerId)return;const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;pointer=undefined;
    if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy)){skipClick=true;adjustTempo(input('sparsha-bpm').valueAsNumber+(dx>0?5:-5));setTimeout(()=>{skipClick=false;},0);}
  };
  pad.onpointercancel=()=>{pointer=undefined;};
  pad.onclick=()=>{if(skipClick)return;stop('ready');const now=performance.now();if(taps.length&&now-taps[taps.length-1]>2000)taps=[];
    taps=[...taps,now].slice(-7);const bpm=tapTempo(taps);if(bpm===undefined)setFeedback('sparshaTapMore');else adjustTempo(bpm);};
  input('sparsha-audio').onchange=()=>stop('ready');
  button('sparsha-play').onclick=async()=>{
    if(shell.hidden||document.hidden)return;stop('ready');setFeedback();const current=token;
    const steps=getRhythm(),bpm=boundedTempo(input('sparsha-bpm').valueAsNumber),schedule=rhythmSchedule(steps,bpm);
    if(input('sparsha-audio').checked){
      try{
        const ctx=context=new AudioContext();await ctx.resume();
        if(current!==token||shell.hidden||document.hidden){if(current===token)stop();return;}
        const samples=rhythmSample(steps,bpm,ctx.sampleRate);
        const buffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);buffer.getChannelData(0).set(samples);
        const source=ctx.createBufferSource();source.buffer=buffer;const g=ctx.createGain();g.gain.value=.10;source.connect(g).connect(ctx.destination);source.start();
      }catch{if(current===token)stop('audioUnavailable');return;}
    }
    if(current!==token||shell.hidden||document.hidden)return;
    const result=schedule.pattern.length?requestPhoneVibration(input('wellness-visual').checked?undefined:motor,schedule.pattern,true):'preview';
    vibrated=result==='accepted';
    if(!schedule.pattern.length)setFeedback('sparshaAllRest');
    const started=performance.now();
    function frame(now:number){
      if(current!==token)return;
      const i=Math.floor((now-started)/schedule.beatMs);
      for(const b of el('sparsha-steps').querySelectorAll<HTMLButtonElement>('button'))b.classList.toggle('current',Number(b.dataset.sparshaIndex)===i);
      if(now-started<schedule.duration)rhythmFrame=requestAnimationFrame(frame);
    }
    rhythmFrame=requestAnimationFrame(frame);run(schedule.duration/1000,vibrated?'motor':input('sparsha-audio').checked?'running':'preview');
  };
  function describeExercise(){
    const k=select('sparsha-exercise').value;
    el('sparsha-instructions').textContent=t(k==='pause'?'sparshaPauseText':k==='surroundings'?'sparshaSurroundText':'sparshaContactText');
  }
  select('sparsha-exercise').onchange=()=>{stop('ready');describeExercise();};
  button('sparsha-practice').onclick=()=>{if(shell.hidden||document.hidden)return;stop('ready');run(30);};
  input('wellness-visual').onchange=()=>stop('ready');
  select('wellness-pattern').onchange=()=>stop('ready');
  function updateGain(){if(context&&gain){const mix=nadaMix(!!accompanimentGain,select('wellness-sound').value,input('wellness-volume').valueAsNumber);gain.gain.setTargetAtTime(mix.main,context.currentTime,0.04);accompanimentGain?.gain.setTargetAtTime(mix.drone,context.currentTime,0.04);}}
  input('wellness-volume').oninput=updateGain;
  select('wellness-sound').onchange=()=>{stop('ready');describeSound();};
  select('nada-duration').onchange=()=>stop('ready');
  input('nada-accompaniment').onchange=()=>stop('ready');
  button('wellness-sound-start').onclick=async()=>{
    if(shell.hidden||document.hidden)return;stop('ready');const current=token;
    try{
      const ctx=context=new AudioContext();await ctx.resume();
      if(current!==token||shell.hidden||document.hidden){if(current===token)stop();return;}
      const selected=select('wellness-sound').value;
      const samples=isNadaId(selected)?generateNada(selected,ctx.sampleRate):generateLayer(layerNames.includes(selected as Layer)?selected as Layer:'rain',ctx.sampleRate);
      function track(data:Float32Array){
        const buffer=ctx.createBuffer(1,data.length,ctx.sampleRate);buffer.getChannelData(0).set(data);
        const source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;
        const g=ctx.createGain();g.gain.value=0;source.connect(g).connect(ctx.destination);source.start();return g;
      }
      gain=track(samples);
      if(input('nada-accompaniment').checked&&selected!=='tanpura')accompanimentGain=track(generateNada('tanpura',ctx.sampleRate));
      updateGain();run(practiceSeconds(Number(select('nada-duration').value)));
    }catch{if(current===token)stop('audioUnavailable');}
  };
  function renderBreath(){
    const mode=resolveShvasaMode(select('shvasa-mode').value);
    const phase=breathState;
    const key:CopyKey=phase?.kind==='inhale'?'shvasaInhale':phase?.kind==='exhale'?'shvasaExhale':phase?.kind==='hum'?'shvasaHumObserve':phase?.kind==='observe'?'shvasaObserve':'ready';
    const label=el('shvasa-phase');if(label.textContent!==t(key))label.textContent=t(key);
    el<HTMLProgressElement>('shvasa-phase-progress').value=phase?.progress??0;
    const ring=el('shvasa-ring');const scale=phase?.kind==='inhale'?1+phase.progress*.35:phase?.kind==='exhale'?1.35-phase.progress*.35:1;
    ring.style.setProperty('--shvasa-scale',String(scale));ring.dataset.mode=mode;
  }
  function describeBreath(){
    const mode=resolveShvasaMode(select('shvasa-mode').value);
    const key:CopyKey=mode==='equal'?'shvasaEqualText':mode==='longer'?'shvasaLongerText':mode==='humming'?'shvasaHumText':'shvasaNaturalText';
    el('shvasa-instructions').textContent=t(key);
    for(const id of ['shvasa-audio','shvasa-haptic']){const box=input(id);box.disabled=!shvasaPaced(mode);if(box.disabled)box.checked=false;}
    renderBreath();
  }
  select('shvasa-mode').onchange=()=>{stop('ready');describeBreath();};
  select('shvasa-duration').onchange=()=>stop('ready');
  for(const id of ['shvasa-audio','shvasa-haptic'])input(id).onchange=()=>stop('ready');
  button('wellness-breath-start').onclick=async()=>{
    if(shell.hidden||document.hidden)return;stop('ready');const current=token;
    const mode=resolveShvasaMode(select('shvasa-mode').value),seconds=shvasaDuration(Number(select('shvasa-duration').value));
    const sound=shvasaPaced(mode)&&input('shvasa-audio').checked,haptic=shvasaPaced(mode)&&input('shvasa-haptic').checked;
    if(sound){
      try{const ctx=context=new AudioContext();await ctx.resume();
        if(current!==token||shell.hidden||document.hidden){if(current===token)stop();return;}
      }catch{if(current===token)stop('audioUnavailable');return;}
    }
    if(current!==token||shell.hidden||document.hidden)return;
    const started=performance.now();let previous=-1;
    function frame(now:number){
      if(current!==token)return;
      if(shell.hidden||document.hidden){stop();return;}
      const elapsed=now-started;if(elapsed>=seconds*1000){stop('completed');return;}
      const phase=breathPhase(mode,elapsed);breathState=phase;renderBreath();
      if(phase.index!==previous){
        previous=phase.index;
        // Don't replay missed transitions after a stalled frame.
        const cue=phaseCue(phase);
        if(cue&&phase.progress<.12){
          if(sound&&context&&context.state==='running'){
            const ctx=context,osc=ctx.createOscillator(),g=ctx.createGain(),at=ctx.currentTime;
            osc.frequency.value=cue.frequency;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.06,at+.025);
            g.gain.exponentialRampToValueAtTime(.0001,at+.18);osc.connect(g).connect(ctx.destination);osc.start(at);osc.stop(at+.20);
          }
          if(haptic){const result=requestPhoneVibration(motor,[cue.pulse],true);
            vibrated=vibrated||result==='accepted';breathCueState=result==='accepted'?'shvasaCueRequested':'shvasaCueUnavailable';
            el('shvasa-cue-status').textContent=t(breathCueState);
          }
        }
      }
      breathFrame=requestAnimationFrame(frame);
    }
    run(seconds);frame(started);
  };
  button('wellness-awareness-start').onclick=()=>{if(shell.hidden||document.hidden)return;stop('ready');const duration=practiceSeconds(Number(select('sakshi-duration').value));run(duration,'running',elapsed=>sakshi.setPhase(awarenessPhase(elapsed,duration)));};
  function renderMauna(){
    const phase=el('mauna-phase'),key:CopyKey=silencePlan?(maunaPhase(silencePlan,silenceElapsed)==='fade'?'maunaFading':'maunaSilent'):'ready';
    if(phase.textContent!==t(key))phase.textContent=t(key);
    el('mauna-cue-status').textContent=silenceAudioFailed?t('maunaAudioUnavailable'):(silenceCue?t(silenceCue):'');
  }
  function describeMauna(){
    const fade=select('mauna-mode').value==='fade';
    el('mauna-transition').hidden=!fade;
    if(!fade){input('mauna-audio').checked=false;input('mauna-haptic').checked=false;}
    select('mauna-sound').disabled=!input('mauna-audio').checked;
    // Disallow transitions that would consume more than half the session.
    const duration=Number(select('wellness-duration').value);
    for(const o of select('mauna-fade').options)o.disabled=Number(o.value)>duration/2;
    if(select('mauna-fade').selectedOptions[0]?.disabled)select('mauna-fade').value='10';
    renderMauna();
  }
  for(const id of ['mauna-mode','wellness-duration','mauna-fade','mauna-sound'])select(id).onchange=()=>{stop('ready');describeMauna();};
  for(const id of ['mauna-audio','mauna-haptic','mauna-minimal'])input(id).onchange=()=>{stop('ready');describeMauna();};
  button('wellness-silence-start').onclick=async()=>{
    if(shell.hidden||document.hidden)return;stop('ready');const current=token;
    let plan=maunaPlan(select('mauna-mode').value,Number(select('wellness-duration').value),Number(select('mauna-fade').value),input('mauna-audio').checked,input('mauna-haptic').checked);
    let source:AudioBufferSourceNode|undefined,fadeGain:GainNode|undefined;
    if(plan.sound){
      try{
        const ctx=context=new AudioContext();await ctx.resume();
        if(current!==token||shell.hidden||document.hidden){if(current===token)stop();return;}
        const samples=select('mauna-sound').value==='tanpura'?generateNada('tanpura',ctx.sampleRate):generateLayer('rain',ctx.sampleRate);
        const buffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);buffer.getChannelData(0).set(samples);
        source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;
        fadeGain=ctx.createGain();fadeGain.gain.value=0;source.connect(fadeGain).connect(ctx.destination);
      }catch{
        if(current!==token)return;const old=context;context=undefined;if(old)void old.close().catch(()=>{});
        silenceAudioFailed=true;plan=maunaPlan('fade',plan.duration,Number(select('mauna-fade').value),false,plan.tactile);
      }
    }
    if(current!==token||shell.hidden||document.hidden)return;
    silencePlan=plan;silenceElapsed=0;
    if(input('mauna-minimal').checked){shell.classList.add('mauna-minimal');button('wellness-stop').focus();}
    if(source&&fadeGain&&context){
      const at=context.currentTime;
      fadeGain.gain.setValueAtTime(0,at);fadeGain.gain.linearRampToValueAtTime(maunaGain(plan,0),at+.15);
      fadeGain.gain.linearRampToValueAtTime(0,at+plan.fade);source.start(at);source.stop(at+plan.fade);
    }
    const cues=maunaCues(plan);let index=0;
    run(plan.duration,'running',elapsed=>{
      silenceElapsed=elapsed;
      while(index<cues.length&&elapsed>=cues[index].at){
        const cue=cues[index++];
        if(elapsed-cue.at>.35||elapsed>=plan.fade)continue;
        const result=requestPhoneVibration(motor,[cue.pulse],!document.hidden&&!shell.hidden);
        vibrated=vibrated||result==='accepted';silenceCue=result==='accepted'?'maunaCueAccepted':'maunaCueUnavailable';
      }
      if(elapsed>=plan.fade&&plan.fade>0){
        if(vibrated){try{motor?.(0);}catch{}vibrated=false;}
        silenceCue=undefined;
        if(context){const old=context;context=undefined;void old.close().catch(()=>{});}
      }
      renderMauna();
    });
  };
  button('mauna-read').onclick=()=>shell.querySelector<HTMLButtonElement>('[data-studio=wisdom]')?.click();
  button('mauna-return').onclick=()=>{
    if(select('sakshi-journey').value==='ground'){select('sakshi-journey').value='listen';select('sakshi-journey').dispatchEvent(new Event('change'));}
    shell.querySelector<HTMLButtonElement>('[data-studio=awareness]')?.click();select('sakshi-journey').focus();
  };
  button('wellness-stop').onclick=()=>stop();
  button('wellness-reflection-clear').onclick=()=>{el<HTMLTextAreaElement>('wellness-reflection').value='';};
  input('private-consent').onchange=()=>{button('private-enter').disabled=!input('private-consent').checked;};
  button('private-enter').onclick=()=>{
    if(!input('private-consent').checked)return;stop('ready');
    el<HTMLTextAreaElement>('wellness-reflection').value='';personal.clear();commercial.clear();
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
  window.addEventListener('pagehide',()=>{stop();personal.clear();commercial.clear();el<HTMLTextAreaElement>('wellness-reflection').value='';});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!shell.hidden)stop();});
}
