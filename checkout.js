(()=>{let order,nonce,parentOrigin;const button=document.getElementById('open'),status=document.getElementById('status');
function send(kind,payment){if(parentOrigin)parent.postMessage({kind,nonce,payment},parentOrigin);}
addEventListener('message',e=>{if(order||e.source!==parent||e.origin!==location.origin||e.data?.kind!=='checkout')return;
 const o=e.data.order;if(!o||!/^rzp_test_[A-Za-z0-9]+$/.test(o.key)||!/^order_[A-Za-z0-9]+$/.test(o.order_id)||o.amount!==19900||o.currency!=='INR')return;
 order=o;nonce=e.data.nonce;parentOrigin=e.origin;button.disabled=false;
});
button.onclick=()=>{button.disabled=true;const s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';
 s.onerror=()=>{status.textContent='Test checkout unavailable';send('error');};
 s.onload=()=>{try{new Razorpay({key:order.key,order_id:order.order_id,amount:order.amount,currency:'INR',name:'Spanda TEST',description:'Simulated 30-day membership',handler:p=>send('payment',p),modal:{ondismiss:()=>send('dismiss')}}).open();}catch{send('error');}};
 document.head.append(s);
};
})();