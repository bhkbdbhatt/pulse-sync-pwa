import {lessons,localText,parseStudy} from './jnana.js';
import {parseJourney,sakshiJourneys,type Studio,type Journey} from './sakshi.js';
import {translate,type CopyKey,type Language} from './spanda-i18n.js';
import {isNadaId,nadaCatalog} from './nada.js';
export type Prefs={goal:'balanced'|'calm'|'listen'|'learn';seconds:30|60|180|300;sound:'nature'|'indian'|'quiet'};
export const defaults:Prefs={goal:'balanced',seconds:60,sound:'nature'};
export function parsePrefs(raw:string):Prefs{
 try{if(raw.length>1024)return {...defaults};const v=JSON.parse(raw);return {goal:['balanced','calm','listen','learn'].includes(v?.goal)?v.goal:defaults.goal,seconds:[30,60,180,300].includes(v?.seconds)?v.seconds:60,sound:['nature','indian','quiet'].includes(v?.sound)?v.sound:defaults.sound};}catch{return {...defaults};}
}
const choices:Record<Prefs['goal'],Studio[]>={balanced:['touch','sound','breath','wisdom','awareness','silence'],calm:['breath','silence','awareness'],listen:['sound','touch','awareness'],learn:['wisdom','awareness','silence']};
export function recommendations(p:Prefs,date:Date,done:readonly string[]){
 const n=Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000,day=Number.isFinite(n)?Math.floor(n):0;
 const pool=choices[p.goal].filter(s=>p.sound!=='quiet'||s!=='sound');const studio=pool[((day%pool.length)+pool.length)%pool.length];
 const sounds=p.sound==='indian'?['tanpura','bansuri','veena','monsoon']:['rain','ocean','stream','wind'];
 const sound=p.sound==='quiet'?undefined:sounds[((day%sounds.length)+sounds.length)%sounds.length];
 const journey:Journey=p.goal==='learn'?'reflect':p.goal==='listen'&&p.sound!=='quiet'?'listen':'ground';
 const next=sakshiJourneys[journey].find(s=>!done.includes(journey+':'+s));
 return {studio,sound,journey,next,seconds:p.seconds};
}
const aliases:Record<string,string[]>={samatva:['equanimity','balance','समभाव','समत्व','સમભાવ','સમત્વ'],karma:['karma','action','फल','कर्म','કર્મ','ફળ'],tat:['tat tvam asi','tatvamasi','तत्त्वमसि','तत्वमसि','તત્ત્વમસિ','તત્વમસિ'],aham:['aham brahmasmi','अहं ब्रह्मास्मि','અહં બ્રહ્માસ્મિ'],prajnana:['prajnanam brahma','प्रज्ञानं ब्रह्म','પ્રજ્ઞાનં બ્રહ્મ'],ayam:['ayam atma brahma','अयमात्मा ब्रह्म','અયમાત્મા બ્રહ્મ'],dharana:['dharana','concentration','धारणा','ધારણા'],pratyahara:['pratyahara','प्रत्याहार','પ્રત્યાહાર','sense withdrawal'],nirodha:['nirodha','चित्तवृत्ति','ચિત્તવૃત્તિ'],spanda:['spanda','स्पन्द','स्पंद','સ્પન્દ','સ્પંદ'],ahimsa:['ahimsa','non-harm','अहिंसा','અહિંસા'],ratna:['ratnatraya','three jewels','रत्नत्रय','રત્નત્રય'],sati:['mindfulness','mindful','सजग','સજાગ','sati'],nonhate:['hostility','hatred','द्वेष','દ્વેષ']};
const normalize=(s:string)=>s.normalize('NFKC').toLowerCase().trim();
export function retrieveSources(question:string):string[]{
 const q=normalize(question.slice(0,240));if(!q)return [];
 return lessons.map(l=>{
 const exact=[...aliases[l.id]??[],l.reference,l.term,...l.title].map(normalize).filter(x=>x.length>=3);
 const score=exact.reduce((a,x)=>a+(q.includes(x)?x.length:0),0);return {id:l.id,score};
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,3).map(x=>x.id);
}
export function validatedSources(value:unknown):string[]{return Array.isArray(value)?[...new Set(value.filter((x):x is string=>typeof x==='string'&&lessons.some(l=>l.id===x)))].slice(0,3):[];}
const studioKeys:Record<Studio,CopyKey>={touch:'touch',sound:'sound',breath:'breath',wisdom:'wisdom',awareness:'awareness',silence:'silence'};
const journeyKeys:Record<Journey,CopyKey>={ground:'sakshiGround',listen:'sakshiListenJourney',reflect:'sakshiReflectJourney'};
export function initPersonalization(hooks:{visit(studio:Studio,seconds?:number,sound?:string):void;journey(id:Journey):void}){
 const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
 const select=(id:string)=>el<HTMLSelectElement>(id),btn=(id:string)=>el<HTMLButtonElement>(id);
 const key='spanda-personal-v1';let prefs={...defaults},lang:Language='en',status:CopyKey|undefined,assistantStatus:CopyKey|undefined,answer:string[]=[],pending:AbortController|undefined;
 try{prefs=parsePrefs(localStorage.getItem(key)??'{}');}catch{status='personalStorage';}
 const t=(k:CopyKey)=>translate(k,lang);
 function readProgress(){try{return {study:parseStudy(localStorage.getItem('spanda-jnana-v1')??'{}'),journey:parseJourney(localStorage.getItem('spanda-sakshi-journey-v1')??'[]')};}catch{return {study:{bookmarks:[],studied:[]},journey:[]};}}
 function setControls(){select('personal-goal').value=prefs.goal;select('personal-time').value=String(prefs.seconds);select('personal-sound').value=prefs.sound;}
 function rec(){return recommendations(prefs,new Date(),readProgress().journey);}
 function renderDashboard(){
  const r=rec(),p=readProgress();el('personal-recommendation').textContent=t(studioKeys[r.studio])+' · '+r.seconds+' s';
  el('personal-sound-pick').textContent=r.sound?(isNadaId(r.sound)?nadaCatalog[r.sound].name[lang]:t(('layer_'+r.sound) as CopyKey)):t('personalNoSound');
  btn('personal-apply-sound').disabled=!r.sound;
  el('personal-next').textContent=t(journeyKeys[r.journey])+' · '+(r.next?t(studioKeys[r.next]):t('personalJourneyDone'));
  el('personal-learning').textContent=t('jnanaProgress')+': '+p.study.studied.length+' / '+lessons.length+' · '+t('jnanaSaved')+': '+p.study.bookmarks.length;
  el('personal-journey-count').textContent=t('sakshiProgress')+': '+p.journey.length+' / '+Object.values(sakshiJourneys).reduce((a,b)=>a+b.length,0);
  el('personal-status').textContent=status?t(status):'';
 }
 function renderAnswer(){
  el('assistant-status').textContent=assistantStatus?t(assistantStatus):'';
  const root=el('assistant-results');root.replaceChildren();
  if(assistantStatus&&assistantStatus!=='assistantWaiting'&&!answer.length){const p=document.createElement('p');p.textContent=t('assistantNoMatch');root.append(p);}
  for(const id of answer){const l=lessons.find(x=>x.id===id);if(!l)continue;
   const card=document.createElement('article');card.className='spanda-reading';card.dataset.assistantLesson=id;
   const h=document.createElement('h4');h.textContent=localText(l.title,lang);const p=document.createElement('p');p.textContent=localText(l.summary,lang);
   const a=document.createElement('a');a.href=l.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=l.reference;card.append(h,p,a);root.append(card);
  }
 }
 function cancel(){pending?.abort();pending=undefined;}
 function updateOnline(){btn('assistant-ask-online').disabled=!!pending||!el<HTMLInputElement>('assistant-consent').checked||!el<HTMLInputElement>('assistant-code').value.trim()||!el<HTMLTextAreaElement>('assistant-question').value.trim();}
 function clear(){cancel();answer=[];assistantStatus=undefined;el<HTMLTextAreaElement>('assistant-question').value='';el<HTMLInputElement>('assistant-code').value='';el<HTMLInputElement>('assistant-consent').checked=false;renderAnswer();updateOnline();}
 setControls();
 btn('personal-save').onclick=()=>{prefs=parsePrefs(JSON.stringify({goal:select('personal-goal').value,seconds:Number(select('personal-time').value),sound:select('personal-sound').value}));try{localStorage.setItem(key,JSON.stringify(prefs));status='personalSaved';}catch{status='personalStorage';}renderDashboard();};
 btn('personal-reset').onclick=()=>{prefs={...defaults};setControls();try{localStorage.removeItem(key);status='personalResetDone';}catch{status='personalStorage';}renderDashboard();};
 btn('personal-refresh').onclick=renderDashboard;el<HTMLDetailsElement>('personal-dashboard').ontoggle=renderDashboard;
 btn('personal-open').onclick=()=>{const r=rec();hooks.visit(r.studio,r.seconds);};
 btn('personal-apply-sound').onclick=()=>{const r=rec();if(r.sound)hooks.visit('sound',r.seconds,r.sound);};
 btn('personal-open-journey').onclick=()=>hooks.journey(rec().journey);
 btn('assistant-ask').onclick=()=>{cancel();answer=retrieveSources(el<HTMLTextAreaElement>('assistant-question').value);assistantStatus='assistantOffline';renderAnswer();updateOnline();};
 for(const id of ['assistant-question','assistant-code','assistant-consent'])el<HTMLInputElement>(id).oninput=()=>{if(pending){cancel();answer=[];assistantStatus=undefined;renderAnswer();}updateOnline();};
 btn('assistant-clear').onclick=clear;
 btn('assistant-ask-online').onclick=async()=>{
  const question=el<HTMLTextAreaElement>('assistant-question').value.trim().slice(0,240),code=el<HTMLInputElement>('assistant-code').value;
  if(!question||!code||!el<HTMLInputElement>('assistant-consent').checked)return;
  cancel();const request=new AbortController();pending=request;answer=[];assistantStatus='assistantWaiting';renderAnswer();el<HTMLInputElement>('assistant-consent').checked=false;el<HTMLInputElement>('assistant-code').value='';updateOnline();
  const timeout=setTimeout(()=>request.abort(),10000);
  try{
   const response=await fetch('/.netlify/functions/spanda-guide',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',cache:'no-store',signal:request.signal,body:JSON.stringify({question,language:lang,code})});
   if(!response.ok)throw Error('Unavailable');const data=await response.json();const ids=validatedSources(data?.ids);
   if(!ids.length)throw Error('No supported source');if(pending!==request)return;answer=ids;assistantStatus='assistantOnline';
  }catch{if(pending!==request)return;answer=retrieveSources(question);assistantStatus='assistantFallback';}
  finally{clearTimeout(timeout);if(pending===request){pending=undefined;renderAnswer();updateOnline();}}
 };
 return {render(next:Language){lang=next;renderDashboard();renderAnswer();updateOnline();},refresh:renderDashboard,clear};
}
