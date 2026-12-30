import {translate,type CopyKey,type Language} from './spanda-i18n.js';
export const journeySteps=['touch','sound','breath','wisdom','awareness','silence'] as const;
export type JourneyStep=typeof journeySteps[number];
const names=['Sparsha','Nada','Shvasa','Jnana','Sakshi','Mauna'] as const;
const benefits:CopyKey[]=['stepTouch','stepSound','stepBreath','stepWisdom','stepAwareness','stepSilence'];
const allowed=new Set<string>(journeySteps);
export function parseJourneyProgress(raw:string):JourneyStep[]{
 try{if(raw.length>1024)return [];const value:unknown=JSON.parse(raw);if(!Array.isArray(value))return [];return journeySteps.filter(s=>value.includes(s));}catch{return [];}
}
export function nextUnfinished(done:readonly JourneyStep[]):JourneyStep|undefined{return journeySteps.find(s=>!done.includes(s));}
export function changeCompletion(done:readonly JourneyStep[],step:JourneyStep,complete:boolean):JourneyStep[]{return journeySteps.filter(s=>s===step?complete:done.includes(s));}
export function initStepper(shell:HTMLElement,visit:(step:JourneyStep)=>void,stop:()=>void){
 const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
 const button=(id:string)=>el<HTMLButtonElement>(id),key='spanda-stepper-v1';
 let current:JourneyStep='touch',done:JourneyStep[]=[],lang:Language='en',storageFailed=false;
 try{done=parseJourneyProgress(localStorage.getItem(key)??'[]');}catch{storageFailed=true;}
 const t=(k:CopyKey)=>translate(k,lang);
 function save(){try{if(done.length)localStorage.setItem(key,JSON.stringify(done));else localStorage.removeItem(key);storageFailed=false;}catch{storageFailed=true;}}
 function render(){
  const index=journeySteps.indexOf(current),complete=done.includes(current);
  el('stepper-count').textContent=t('stepCompleted')+': '+done.length+' / 6';
  el<HTMLProgressElement>('stepper-progress').value=done.length;
  el('stepper-position').textContent=t('stepOf')+' '+(index+1)+' / 6';
  el('stepper-current-title').textContent=names[index]+' · '+t(current);
  el('stepper-benefit').textContent=t(benefits[index]);
  el('stepper-current-status').hidden=!complete;
  el('stepper-finished').hidden=done.length!==6;
  el('stepper-storage').textContent=storageFailed?t('stepStorage'):'';
  button('stepper-back').disabled=index===0;button('stepper-next').disabled=index===5;
  button('stepper-resume').disabled=!nextUnfinished(done);
  button('stepper-complete').textContent=t(index===5?'stepMarkLast':'stepMark');
  button('stepper-complete').disabled=index===5&&complete;
  button('stepper-undo').hidden=!complete;button('stepper-reset').disabled=!done.length;
  for(const b of shell.querySelectorAll<HTMLButtonElement>('[data-studio]')){
   const s=b.dataset.studio as JourneyStep;const marked=done.includes(s);
   b.dataset.complete=String(marked);
   if(s===current)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
   b.setAttribute('aria-label',names[journeySteps.indexOf(s)]+' · '+t(s)+(marked?' · '+t('stepMarked'):''));
  }
 }
 function navigate(step:JourneyStep){visit(step);el('stepper-current-title').focus();el('stepper-current').scrollIntoView({block:'start',behavior:'instant'});}
 button('stepper-back').onclick=()=>{const i=journeySteps.indexOf(current);if(i>0)navigate(journeySteps[i-1]);};
 button('stepper-next').onclick=()=>{const i=journeySteps.indexOf(current);if(i<5)navigate(journeySteps[i+1]);};
 button('stepper-resume').onclick=()=>{const next=nextUnfinished(done);if(next)navigate(next);};
 button('stepper-complete').onclick=()=>{stop();done=changeCompletion(done,current,true);save();const i=journeySteps.indexOf(current);if(i<5)navigate(journeySteps[i+1]);else{render();el('stepper-current-title').focus();}};
 button('stepper-undo').onclick=()=>{done=changeCompletion(done,current,false);save();render();button('stepper-complete').focus();};
 button('stepper-reset').onclick=()=>{if(!window.confirm(t('stepConfirm')))return;done=[];save();render();button('stepper-resume').focus();};
 return {render(next:Language){lang=next;render();},select(value:string){if(allowed.has(value)){current=value as JourneyStep;render();}}};
}
