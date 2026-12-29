import {createHmac,timingSafeEqual,randomUUID} from 'node:crypto';
const amount=19900,currency='INR';
const json=(status,data)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const journeys=[{title:{en:'Quiet attention journey',hi:'शांत ध्यान यात्रा',gu:'શાંત ધ્યાન યાત્રા'},steps:['breath','awareness','silence']},{title:{en:'Sound to reflection journey',hi:'ध्वनि से चिंतन यात्रा',gu:'ધ્વનિથી ચિંતન યાત્રા'},steps:['sound','wisdom','awareness','silence']}];
const validId=(value,prefix)=>typeof value==='string'&&new RegExp('^'+prefix+'_[A-Za-z0-9]{1,64}$').test(value);
export function verifySignature(order,payment,signature,secret){
 if(!validId(order,'order')||!validId(payment,'pay')||typeof signature!=='string'||!/^[a-f0-9]{64}$/i.test(signature)||!secret)return false;
 const expected=createHmac('sha256',secret).update(order+'|'+payment).digest();
 return timingSafeEqual(expected,Buffer.from(signature,'hex'));
}
export function verifiedPayment(order,payment,id){
 return !!order&&!!payment&&order.id===id&&order.status==='paid'&&order.amount===amount&&order.amount_paid===amount&&order.currency===currency&&payment.order_id===id&&payment.status==='captured'&&payment.amount===amount&&payment.currency===currency&&payment.amount_refunded===0;
}
export function config(env){
 const auth=env.SPANDA_COMMERCIAL_ENABLED==='true'&&/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(env.SPANDA_SUPABASE_URL||'')&&!!env.SPANDA_SUPABASE_ANON_KEY&&!!env.SPANDA_SUPABASE_SERVICE_ROLE;
 const checkout=auth&&env.SPANDA_TEST_CHECKOUT_ENABLED==='true'&&/^rzp_test_[A-Za-z0-9]+$/.test(env.SPANDA_RAZORPAY_KEY_ID||'')&&!!env.SPANDA_RAZORPAY_KEY_SECRET;
 return {auth,checkout};
}
async function body(request){
 const reader=request.body?.getReader();if(!reader)throw Error('body');let n=0,s='';const d=new TextDecoder();
 for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>8192){await reader.cancel();throw Error('size');}s+=d.decode(value,{stream:true});}
 return JSON.parse(s+d.decode());
}
export async function handleCommerce(request,env=process.env,send=fetch){
 if(request.method!=='POST')return json(405,{error:'method'});
 const c=config(env);let data;try{data=await body(request);}catch{return json(400,{error:'invalid'});}
 if(data?.action==='config')return json(200,c);
 if(!c.auth)return json(503,{error:'disabled'});
 const base=env.SPANDA_SUPABASE_URL.replace(/\/$/,'');
 async function call(url,headers,method='GET',payload){
  const r=await send(url,{method,headers:{...headers,'Content-Type':'application/json'},...(payload!==undefined?{body:JSON.stringify(payload)}:{}),signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Error('upstream');if(r.status===204)return null;const txt=await r.text();return txt?JSON.parse(txt):null;
 }
 const anon={apikey:env.SPANDA_SUPABASE_ANON_KEY},service={apikey:env.SPANDA_SUPABASE_SERVICE_ROLE,Authorization:'Bearer '+env.SPANDA_SUPABASE_SERVICE_ROLE};
 const rpc=(name,args)=>call(base+'/rest/v1/rpc/'+name,service,'POST',args);
 const razor=(path,method='GET',payload)=>call('https://api.razorpay.com/v1/'+path,{Authorization:'Basic '+Buffer.from(env.SPANDA_RAZORPAY_KEY_ID+':'+env.SPANDA_RAZORPAY_KEY_SECRET).toString('base64')},method,payload);
 try{
  if(['login','signup'].includes(data.action)){
   if(typeof data.email!=='string'||data.email.length>254||!/^\S+@\S+\.\S+$/.test(data.email)||typeof data.password!=='string'||data.password.length<12||data.password.length>128)return json(400,{error:'invalid'});
   const r=await call(base+'/auth/v1/'+(data.action==='login'?'token?grant_type=password':'signup'),anon,'POST',{email:data.email,password:data.password});
   return json(200,{token:typeof r?.access_token==='string'?r.access_token:null});
  }
  const token=request.headers.get('authorization');if(!token?.startsWith('Bearer ')||token.length>8192)return json(401,{error:'auth'});
  let u;try{u=await call(base+'/auth/v1/user',{...anon,Authorization:token});}catch{return json(401,{error:'auth'});}
  if(!u?.id||!/^[0-9a-f-]{36}$/i.test(u.id)||!u.email_confirmed_at)return json(403,{error:'unverified'});
  const uid=u.id,org=typeof u.app_metadata?.spanda_org==='string'&&/^[0-9a-f-]{36}$/i.test(u.app_metadata.spanda_org)?u.app_metadata.spanda_org:null;
  const manager=!!org&&u.app_metadata?.spanda_role==='manager';
  if(data.action==='delete_account'){
   if(data.confirm!=='DELETE TEST ACCOUNT'||typeof data.password!=='string'||data.password.length<12||data.password.length>128)return json(400,{error:'confirmation'});
   const fresh=await call(base+'/auth/v1/token?grant_type=password',anon,'POST',{email:u.email,password:data.password});
   if(fresh?.user?.id!==uid)return json(403,{error:'reauthentication'});
   await call(base+'/auth/v1/admin/users/'+uid,service,'DELETE');
   return json(200,{ok:true});
  }
  if(data.action==='logout'){await call(base+'/auth/v1/logout',{...anon,Authorization:token},'POST');return json(200,{ok:true});}
  if(data.action==='account'){
   const a=await rpc('spanda_account',{p_uid:uid});const active=a?.active===true;
   const aggregate=manager?await rpc('spanda_aggregate',{p_org:org}):null;
   return json(200,{active,expires_at:a?.expires_at??null,analytics:a?.analytics===true,manager,aggregate,journeys:active?journeys:[]});
  }
  if(data.action==='consent'&&typeof data.enabled==='boolean'){await rpc('spanda_consent',{p_uid:uid,p_enabled:data.enabled,p_org:org});return json(200,{ok:true});}
  if(data.action==='event'){await rpc('spanda_visit',{p_uid:uid,p_org:org});return json(200,{ok:true});}
  if(data.action==='inquiry'){
   if(data.consent!==true||!['studio','corporate'].includes(data.kind)||typeof data.name!=='string'||!data.name.trim()||data.name.length>100)return json(400,{error:'invalid'});
   await rpc('spanda_inquiry',{p_uid:uid,p_name:data.name.trim(),p_kind:data.kind});return json(200,{ok:true});
  }
  if(!c.checkout)return json(503,{error:'test checkout disabled'});
  if(data.action==='order'){
   // Reserve quota before calling provider. A new order is always server-priced.
   const receipt='sp_'+randomUUID().replaceAll('-','');
   await rpc('spanda_reserve',{p_uid:uid,p_receipt:receipt});
   const o=await razor('orders','POST',{amount,currency,receipt,partial_payment:false});
   if(!validId(o.id,'order')||o.amount!==amount||o.currency!==currency)throw Error('order');
   await rpc('spanda_attach_order',{p_uid:uid,p_receipt:receipt,p_order:o.id});
   return json(200,{key:env.SPANDA_RAZORPAY_KEY_ID,order_id:o.id,amount,currency});
  }
  async function reconcile(oid,pid){
   if(!validId(oid,'order')||!validId(pid,'pay'))return false;
   const owned=await rpc('spanda_owns_order',{p_uid:uid,p_order:oid});if(owned!==true)return false;
   const [o,p]=await Promise.all([razor('orders/'+oid),razor('payments/'+pid)]);
   if(p?.id!==pid||!verifiedPayment(o,p,oid))return false;
   await rpc('spanda_grant',{p_uid:uid,p_order:oid,p_payment:pid});return true;
  }
  if(data.action==='verify'){
   if(!verifySignature(data.order_id,data.payment_id,data.signature,env.SPANDA_RAZORPAY_KEY_SECRET))return json(400,{error:'signature'});
   return await reconcile(data.order_id,data.payment_id)?json(200,{verified:true}):json(409,{error:'not captured or not owned'});
  }
  if(data.action==='recover'){
   const pending=await rpc('spanda_pending',{p_uid:uid});
   let count=0;for(const oid of Array.isArray(pending)?pending.slice(0,5):[]){if(!validId(oid,'order'))continue;const list=await razor('orders/'+oid+'/payments');for(const p of list.items??[]){if(p.status==='captured'&&await reconcile(oid,p.id)){count++;break;}}}
   return json(200,{verified:count});
  }
  return json(400,{error:'unknown'});
 }catch{return json(409,{error:'request rejected'});}
}
export default request=>handleCommerce(request);
