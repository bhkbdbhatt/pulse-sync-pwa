import {translate,type Language,type CopyKey} from './spanda-i18n.js';
export const exercises=['sensory','body','witness','listening','thought','balance'] as const;
export type Exercise=typeof exercises[number];
const titles:Record<Exercise,CopyKey>={sensory:'sakshiSensory',body:'sakshiBody',witness:'sakshiWitness',listening:'sakshiListening',thought:'sakshiThought',balance:'sakshiBalance'};
const texts:Record<Exercise,CopyKey>={sensory:'sakshiSensoryText',body:'sakshiBodyText',witness:'sakshiWitnessText',listening:'sakshiListeningText',thought:'sakshiThoughtText',balance:'sakshiBalanceText'};
export function resolveExercise(s:string):Exercise{return (exercises as readonly string[]).includes(s)?s as Exercise:'sensory';}
export function dailyExercise(date:Date):Exercise{
 // Local calendar date, converted to a UTC day number only to avoid DST irregularity.
 const day=Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000;
 return exercises[Number.isFinite(day)?((Math.floor(day)%exercises.length)+exercises.length)%exercises.length:0];
}
export function awarenessPhase(elapsed:number,duration:number):'settle'|'observe'|'return'{
 const d=Number.isFinite(duration)&&duration>0?duration:60;
 const t=Number.isFinite(elapsed)?Math.max(0,elapsed):0;
 return t<Math.min(5,d*.2)?'settle':t>=d-Math.min(5,d*.2)?'return':'observe';
}
export type JournalEntry={id:string;createdAt:string;text:string};
export const journalLimit=50, textLimit=500;
export function parseJournal(raw:string):JournalEntry[]{
 try{if(raw.length>100000)throw Error();const v=JSON.parse(raw);if(!Array.isArray(v))return [];
 const seen=new Set<string>();const entries:JournalEntry[]=[];
 for(const x of v){if(entries.length>=journalLimit)break;
  if(!x||typeof x.id!=='string'||!/^[a-zA-Z0-9-]{1,64}$/.test(x.id)||seen.has(x.id)||typeof x.createdAt!=='string'||!Number.isFinite(Date.parse(x.createdAt))||typeof x.text!=='string'||!x.text.trim()||x.text.length>textLimit)continue;
  seen.add(x.id);entries.push({id:x.id,createdAt:x.createdAt,text:x.text});
 }return entries;}catch{return [];}
}
export type Studio='touch'|'sound'|'breath'|'wisdom'|'awareness'|'silence';
export const sakshiJourneys={ground:['touch','breath','awareness'],listen:['sound','awareness','silence'],reflect:['wisdom','awareness','silence']} as const;
export type Journey=keyof typeof sakshiJourneys;
const studioLabels:Record<Studio,CopyKey>={touch:'touch',sound:'sound',breath:'breath',wisdom:'wisdom',awareness:'awareness',silence:'silence'};
export function resolveJourney(s:string):Journey{return Object.hasOwn(sakshiJourneys,s)?s as Journey:'ground';}
export function parseJourney(raw:string):string[]{
 try{if(raw.length>1000)return [];const v=JSON.parse(raw);const allowed=Object.entries(sakshiJourneys).flatMap(([id,steps])=>steps.map(s=>id+':'+s));return Array.isArray(v)?[...new Set(v.filter((x):x is string=>typeof x==='string'&&allowed.includes(x)))]:[];}catch{return [];}
}
export function initSakshi(hooks:{visit(s:Studio):void;changed():void}){
 const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
 const input=(id:string)=>el<HTMLInputElement>(id),select=(id:string)=>el<HTMLSelectElement>(id),button=(id:string)=>el<HTMLButtonElement>(id);
 const journalKey='spanda-sakshi-journal-v1',journeyKey='spanda-sakshi-journey-v1';
 let lang:Language='en',entries:JournalEntry[]=[],done:string[]=[],journalStatus:CopyKey|undefined,journeyStatus:CopyKey|undefined,phase:'settle'|'observe'|'return'|undefined;
 try{entries=parseJournal(localStorage.getItem(journalKey)??'[]');}catch{journalStatus='sakshiStorage';}
 try{done=parseJourney(localStorage.getItem(journeyKey)??'[]');}catch{journeyStatus='sakshiStorage';}
 const t=(key:CopyKey)=>translate(key,lang);
 const current=()=>resolveExercise(select('sakshi-exercise').value);
 function renderPhase(){const key=phase==='settle'?'sakshiSettle':phase==='return'?'sakshiReturn':phase==='observe'?texts[current()]:'ready';const p=el('sakshi-phase');if(p.textContent!==t(key))p.textContent=t(key);}
 function renderExercise(){const today=dailyExercise(new Date());el('sakshi-daily-title').textContent=t(titles[today]);el('sakshi-daily-text').textContent=t(texts[today]);el('sakshi-instructions').textContent=t(texts[current()]);renderPhase();}
 function renderJournal(){
  const root=el('sakshi-entries');root.replaceChildren();el('sakshi-journal-status').textContent=journalStatus?t(journalStatus):'';
  button('sakshi-export').disabled=!entries.length;button('sakshi-clear').disabled=!entries.length;
  if(!entries.length){root.textContent=t('sakshiEmpty');return;}
  for(const entry of entries){const card=document.createElement('article');card.className='sakshi-entry';const date=document.createElement('small');date.textContent=new Date(entry.createdAt).toLocaleString(lang==='en'?'en-IN':lang==='hi'?'hi-IN':'gu-IN');
   const p=document.createElement('p');p.textContent=entry.text;const del=document.createElement('button');del.type='button';del.className='spanda-stop';del.textContent=t('sakshiDelete');del.dataset.entryId=entry.id;
   del.onclick=()=>{saveJournal(entries.filter(e=>e.id!==entry.id));button('sakshi-save').focus();};card.append(date,p,del);root.append(card);
  }
 }
 function saveJournal(next:JournalEntry[]){try{if(next.length)localStorage.setItem(journalKey,JSON.stringify(next));else localStorage.removeItem(journalKey);entries=next;journalStatus=undefined;renderJournal();return true;}catch{journalStatus='sakshiStorage';renderJournal();return false;}}
 button('sakshi-save').onclick=()=>{
  const draft=el<HTMLTextAreaElement>('wellness-reflection'),text=draft.value.trim().slice(0,textLimit);
  if(!text){journalStatus='sakshiBlank';renderJournal();return;}
  if(entries.length>=journalLimit){journalStatus='sakshiLimit';renderJournal();return;}
  const id=typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  if(saveJournal([{id,createdAt:new Date().toISOString(),text},...entries])){draft.value='';journalStatus='sakshiSaved';renderJournal();}
 };
 button('sakshi-clear').onclick=()=>{if(window.confirm(t('sakshiConfirm')))saveJournal([]);};
 button('sakshi-export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,entries},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='spanda-journal.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 function renderJourney(){
  const id=resolveJourney(select('sakshi-journey').value),steps=sakshiJourneys[id],root=el('sakshi-journey-steps');
  const previous=document.activeElement instanceof HTMLElement?document.activeElement.dataset.journeyStep:undefined;
  root.replaceChildren();const count=steps.filter(s=>done.includes(id+':'+s)).length;
  el('sakshi-journey-progress').textContent=t('sakshiProgress')+': '+count+' / '+steps.length;
  const bar=el<HTMLProgressElement>('sakshi-journey-bar');bar.max=steps.length;bar.value=count;
  el('sakshi-journey-status').textContent=journeyStatus?t(journeyStatus):'';
  for(const [i,s] of steps.entries()){
   const card=document.createElement('div');card.className='sakshi-journey-step';const label=document.createElement('strong');label.textContent=(i+1)+'. '+t(studioLabels[s]);
   const visit=document.createElement('button');visit.type='button';visit.className='spanda-stop';visit.textContent=t('sakshiVisit');visit.dataset.visitStudio=s;visit.onclick=()=>hooks.visit(s);
   const mark=document.createElement('button');mark.type='button';mark.className='spanda-stop';const k=id+':'+s,complete=done.includes(k);mark.dataset.journeyStep=k;mark.setAttribute('aria-pressed',String(complete));mark.textContent=t(complete?'sakshiUndo':'sakshiDone');mark.onclick=()=>saveJourney(complete?done.filter(x=>x!==k):[...done,k]);
   card.append(label,visit,mark);root.append(card);
  }
  if(previous)[...root.querySelectorAll<HTMLButtonElement>('button')].find(b=>b.dataset.journeyStep===previous)?.focus();
 }
 function saveJourney(next:string[]){try{if(next.length)localStorage.setItem(journeyKey,JSON.stringify(next));else localStorage.removeItem(journeyKey);done=next;journeyStatus=undefined;}catch{journeyStatus='sakshiStorage';}renderJourney();}
 select('sakshi-exercise').onchange=()=>{hooks.changed();renderExercise();};
 select('sakshi-duration').onchange=hooks.changed;
 button('sakshi-use-daily').onclick=()=>{hooks.changed();select('sakshi-exercise').value=dailyExercise(new Date());renderExercise();};
 select('sakshi-journey').onchange=renderJourney;
 button('sakshi-reset-journey').onclick=()=>{if(window.confirm(t('sakshiResetConfirm')))saveJourney([]);};
 return {render(next:Language){lang=next;renderExercise();renderJournal();renderJourney();},setPhase(next?:typeof phase){phase=next;renderPhase();}};
}
