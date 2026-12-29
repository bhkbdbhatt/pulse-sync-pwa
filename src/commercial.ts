import {translate,type CopyKey,type Language} from './spanda-i18n.js';
type Studio='touch'|'sound'|'breath'|'wisdom'|'awareness'|'silence';
type Journey={title:Record<Language,string>;steps:Studio[]};
type Account={active:boolean;expires_at:string|null;analytics:boolean;manager:boolean;aggregate:{accounts:number;visits:number}|null;journeys:Journey[]};
type Checkout={key:string;order_id:string;amount:number;currency:string};
type Payment={razorpay_order_id:string;razorpay_payment_id:string;razorpay_signature:string};
type RazorpayConstructor=new (options:Record<string,unknown>)=>{open():void};
export function initCommercial(visit:(s:Studio)=>void){
 const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
 const input=(id:string)=>el<HTMLInputElement>(id),btn=(id:string)=>el<HTMLButtonElement>(id);
 let lang:Language='en',token='',configured=false,checkout=false,account:Account|undefined,state:CopyKey='commerceStatus',generation=0,busy=false;
 const t=(k:CopyKey)=>translate(k,lang);
 async function api(action:string,data:Record<string,unknown>={},auth=token){
  const res=await fetch('/.netlify/functions/spanda-commerce',{method:'POST',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{})},body:JSON.stringify({action,...data}),signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Error('Unavailable');return await res.json();
 }
 function render(){
  el('commerce-status').textContent=t(state);el('commerce-auth').hidden=!configured||!!token;el('commerce-account').hidden=!token;
  const a=account;el('commerce-membership').textContent=a?.active&&a.expires_at?t('commerceActive')+' '+new Date(a.expires_at).toLocaleDateString(lang==='gu'?'gu-IN':lang==='hi'?'hi-IN':'en-IN'):t('commerceInactive');
  btn('commerce-buy').disabled=!token||!checkout||busy;btn('commerce-recover').disabled=!checkout||busy;
  el('commerce-locked').hidden=!!a?.active;el('commerce-analytics-state').textContent=t(a?.analytics?'commerceAnalyticsOn':'commerceAnalyticsOff');
  btn('commerce-record').disabled=!a?.analytics||busy;btn('commerce-optin').disabled=!!a?.analytics||busy;btn('commerce-optout').disabled=busy;
  el('commerce-manager').hidden=!a?.manager;el('commerce-aggregate').textContent=a?.aggregate?t('commerceAggregate')+': '+a.aggregate.accounts+' / '+a.aggregate.visits:t('commerceSuppressed');
  const root=el('commerce-journeys');root.replaceChildren();
  for(const j of a?.active?a.journeys:[]){const card=document.createElement('article');card.className='commerce-journey';const h=document.createElement('h4');h.textContent=j.title[lang];card.append(h);for(const s of j.steps){const b=document.createElement('button');b.type='button';b.className='spanda-stop';b.textContent=t(s);b.onclick=()=>visit(s);card.append(b);}root.append(card);}
 }
 function clear(){generation++;token='';account=undefined;busy=false;input('commerce-password').value='';input('commerce-email').value='';input('commerce-org').value='';input('commerce-inquiry-consent').checked=false;state=configured?'commerceReady':'commerceStatus';render();}
 async function execute(fn:(g:number)=>Promise<void>){if(busy)return;busy=true;const g=generation;render();try{await fn(g);}catch{if(g===generation)state='commerceError';}finally{if(g===generation){busy=false;render();}}}
 async function refresh(g:number){const a=await api('account');if(g===generation)account=a;}
 btn('commerce-check').onclick=()=>void execute(async g=>{const c=await api('config',{},'');if(g!==generation)return;configured=c.auth===true;checkout=c.checkout===true;state=configured?'commerceReady':'commerceStatus';});
 function authenticate(action:string){void execute(async g=>{const email=input('commerce-email').value.trim(),password=input('commerce-password').value;input('commerce-password').value='';const a=await api(action,{email,password},'');if(g!==generation)return;if(typeof a.token==='string'&&a.token){token=a.token;state='commerceSignedIn';await refresh(g);}else state='commerceVerifyEmail';});}
 btn('commerce-login').onclick=()=>authenticate('login');btn('commerce-register').onclick=()=>authenticate('signup');
 btn('commerce-logout').onclick=()=>{const old=token;clear();if(old)void api('logout',{},old).catch(()=>{});};
 btn('commerce-refresh').onclick=()=>void execute(refresh);
 btn('commerce-recover').onclick=()=>void execute(async g=>{await api('recover');await refresh(g);if(g===generation)state=account?.active?'commerceVerified':'commercePending';});
 btn('commerce-optin').onclick=()=>void execute(async g=>{await api('consent',{enabled:true});await refresh(g);});
 btn('commerce-optout').onclick=()=>void execute(async g=>{await api('consent',{enabled:false});await refresh(g);});
 btn('commerce-record').onclick=()=>void execute(async g=>{await api('event');await refresh(g);});
 btn('commerce-inquiry').onclick=()=>void execute(async g=>{if(!input('commerce-inquiry-consent').checked)throw Error('Consent required');await api('inquiry',{name:input('commerce-org').value.trim(),kind:el<HTMLSelectElement>('commerce-type').value,consent:true});if(g===generation){state='commerceInquirySaved';input('commerce-org').value='';input('commerce-inquiry-consent').checked=false;}});
 async function loadCheckout(){
  const w=window as unknown as {Razorpay?:RazorpayConstructor};
  if(w.Razorpay)return w.Razorpay;
  await new Promise<void>((resolve,reject)=>{const s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';s.onload=()=>resolve();s.onerror=()=>reject(Error('Checkout unavailable'));document.head.append(s);});
  if(!w.Razorpay)throw Error('Checkout unavailable');return w.Razorpay;
 }
 btn('commerce-buy').onclick=()=>void execute(async g=>{
  if(!checkout||!token)return;
  const C=await loadCheckout();if(g!==generation)return;const order:Checkout=await api('order');
  if(g!==generation)return;if(!order.key.startsWith('rzp_test_')||order.amount!==19900||order.currency!=='INR')throw Error('Unexpected checkout');
  const instance=new C({key:order.key,order_id:order.order_id,amount:order.amount,currency:order.currency,name:'Spanda TEST',description:'30-day test membership — no real charge',handler:(payment:Payment)=>{if(g!==generation)return;void execute(async gg=>{await api('verify',{order_id:payment.razorpay_order_id,payment_id:payment.razorpay_payment_id,signature:payment.razorpay_signature});await refresh(gg);if(gg===generation)state=account?.active?'commerceVerified':'commercePending';});},modal:{ondismiss:()=>{if(g===generation){state='commercePending';render();}}}});instance.open();state='commercePending';
 });
 return {render(next:Language){lang=next;render();},clear};
}
