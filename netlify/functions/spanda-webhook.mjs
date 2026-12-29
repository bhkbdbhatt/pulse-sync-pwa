import {createHmac,timingSafeEqual} from 'node:crypto';
import {config,verifiedPayment} from './spanda-commerce.mjs';
const reply=(status,data)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export function validWebhook(raw,sig,secret){
 if(!secret||typeof sig!=='string'||!/^[0-9a-f]{64}$/i.test(sig))return false;
 return timingSafeEqual(createHmac('sha256',secret).update(raw).digest(),Buffer.from(sig,'hex'));
}
const valid=(s,p)=>typeof s==='string'&&new RegExp('^'+p+'_[A-Za-z0-9]{1,64}$').test(s);
export async function handleWebhook(request,env=process.env,send=fetch){
 if(request.method!=='POST')return reply(405,{error:'method'});
 if(!config(env).checkout||!env.SPANDA_TEST_WEBHOOK_SECRET||env.SPANDA_TEST_WEBHOOK_ENABLED!=='true')return reply(503,{error:'disabled'});
 try{
  const reader=request.body?.getReader();if(!reader)return reply(400,{error:'body'});let total=0;const chunks=[];
  for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>65536){await reader.cancel();return reply(413,{error:'size'});}chunks.push(Buffer.from(value));}
  const raw=Buffer.concat(chunks);if(!validWebhook(raw,request.headers.get('x-razorpay-signature'),env.SPANDA_TEST_WEBHOOK_SECRET))return reply(401,{error:'signature'});
  const event=JSON.parse(raw.toString('utf8'));
  if(!['payment.captured','order.paid','refund.processed'].includes(event.event))return reply(200,{ignored:true});
  const refund=event.event==='refund.processed',entity=event.payload?.payment?.entity,refundId=event.payload?.refund?.entity?.id;
  const pid=refund?event.payload?.refund?.entity?.payment_id:entity?.id;
  if(!valid(pid,'pay')||(refund&&!valid(refundId,'rfnd')))return reply(400,{error:'identifier'});
  const service={apikey:env.SPANDA_SUPABASE_SERVICE_ROLE,Authorization:'Bearer '+env.SPANDA_SUPABASE_SERVICE_ROLE,'Content-Type':'application/json'};
  const razorAuth={Authorization:'Basic '+Buffer.from(env.SPANDA_RAZORPAY_KEY_ID+':'+env.SPANDA_RAZORPAY_KEY_SECRET).toString('base64')};
  async function call(url,headers,payload){const r=await send(url,{headers,method:payload===undefined?'GET':'POST',...(payload===undefined?{}:{body:JSON.stringify(payload)}),signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('upstream');const text=await r.text();return text?JSON.parse(text):null;}
  const rpc=(n,p)=>call(env.SPANDA_SUPABASE_URL.replace(/\/$/,'')+'/rest/v1/rpc/'+n,service,p);
  const get=p=>call('https://api.razorpay.com/v1/'+p,razorAuth);
  const payment=await get('payments/'+pid);
  if(payment?.id!==pid||!valid(payment.order_id,'order')||payment.currency!=='INR'||payment.amount!==19900)return reply(400,{error:'payment'});
  const oid=payment.order_id,uid=await rpc('spanda_order_owner',{p_order:oid});
  if(!uid)return reply(200,{ignored:true});
  if(refund){
   const r=await get('refunds/'+refundId);
   if(r?.id!==refundId||r.payment_id!==pid||r.status!=='processed'||!(r.amount>0)||!(payment.amount_refunded>0))return reply(409,{error:'refund not confirmed'});
   await rpc('spanda_revoke_refund',{p_uid:uid,p_order:oid,p_payment:pid});
  }else if(payment.amount_refunded>0){
   await rpc('spanda_revoke_refund',{p_uid:uid,p_order:oid,p_payment:pid});
  }else{
   const order=await get('orders/'+oid);
   if(!verifiedPayment(order,payment,oid))return reply(409,{error:'not captured'});
   await rpc('spanda_grant',{p_uid:uid,p_order:oid,p_payment:pid});
  }
  return reply(200,{ok:true});
 }catch{return reply(503,{error:'retry'});}
}
export default request=>handleWebhook(request);
