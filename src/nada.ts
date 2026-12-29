// Original timbral studies; not sampled instruments, a specific raga, or a classical performance.
import type { Language } from './spanda-i18n.js';
export const nadaIds = ['tanpura','bansuri','veena','sitar','tabla','temple-bell','monsoon'] as const;
export type NadaId = typeof nadaIds[number];
type LocalText = Record<Language,string>;
type Info = {name:LocalText;description:LocalText};
export const nadaCatalog:Record<NadaId,Info> = {
 tanpura:{name:{en:'Tanpura-inspired drone',hi:'तानपुरा प्रेरित स्वर',gu:'તાનપુરા પ્રેરિત સ્વર'},description:{en:'A repeating plucked tonic and fifth, with gently shimmering harmonics. Notice the steady background rather than following a melody.',hi:'षड्ज और पंचम की दोहराती तार ध्वनि, जिसमें हल्की अनुगूँज है। धुन के बजाय स्थिर पृष्ठभूमि पर ध्यान दें।',gu:'ષડ્જ અને પંચમની પુનરાવર્તિત તારધ્વનિ, હળવા અનુનાદ સાથે. ધૂનને બદલે સ્થિર પૃષ્ઠભૂમિ પર ધ્યાન આપો.'}},
 bansuri:{name:{en:'Bansuri-inspired flute',hi:'बाँसुरी प्रेरित धुन',gu:'વાંસળી પ્રેરિત ધૂન'},description:{en:'A gentle breathy flute-like phrase with soft note transitions. An original melodic study, not a named raga.',hi:'मृदु स्वर परिवर्तन वाली बाँसुरी जैसी धुन। यह मूल स्वर रचना है, किसी निश्चित राग की प्रस्तुति नहीं।',gu:'મૃદુ સ્વર પરિવર્તનવાળી વાંસળી જેવી ધૂન. આ મૂળ સ્વરરચના છે, કોઈ નિશ્ચિત રાગની રજૂઆત નથી.'}},
 veena:{name:{en:'Veena-inspired strings',hi:'वीणा प्रेरित तार',gu:'વીણા પ્રેરિત તાર'},description:{en:'Warm plucked notes with a rounded attack and slowly fading resonance. Listen to the space between notes.',hi:'कोमल आरंभ और धीरे मिटती अनुगूँज वाले तार स्वर। स्वरों के बीच के विराम को सुनें।',gu:'મૃદુ શરૂઆત અને ધીમે ઓસરતા અનુનાદવાળા તારસ્વર. સ્વરો વચ્ચેના વિરામને સાંભળો.'}},
 sitar:{name:{en:'Sitar-inspired strings',hi:'सितार प्रेरित तार',gu:'સિતાર પ્રેરિત તાર'},description:{en:'Bright plucked notes, a brief pitch glide and a shimmering string-like resonance.',hi:'चमकीले तार स्वर, हल्का स्वर खिंचाव और झंकार जैसी अनुगूँज।',gu:'ચમકતા તારસ્વર, હળવું સ્વરખેંચાણ અને ઝણકાર જેવો અનુનાદ.'}},
 tabla:{name:{en:'Tabla-inspired rhythm',hi:'तबला प्रेरित लय',gu:'તબલા પ્રેરિત લય'},description:{en:'An original eight-beat cycle at 80 BPM with contrasting low and high drum-like strokes. Not a formal tala lesson.',hi:'80 बीट प्रति मिनट की मूल आठ-मात्रा लय, गहरे और ऊँचे वाद्य जैसे आघातों के साथ। यह औपचारिक ताल पाठ नहीं।',gu:'80 બીટ પ્રતિ મિનિટની મૂળ આઠ માત્રાની લય, નીચા અને ઊંચા વાદ્ય જેવા નાદ સાથે. આ ઔપચારિક તાલપાઠ નથી.'}},
 'temple-bell':{name:{en:'Temple bell-inspired resonance',hi:'मंदिर घंटी प्रेरित अनुनाद',gu:'મંદિરની ઘંટડી પ્રેરિત અનુનાદ'},description:{en:'Slow bell-like strikes with fading metallic partials. Listen to each decay without attaching a spiritual claim to the sound.',hi:'धीमी घंटी जैसे आघात और मिटती धात्विक अनुगूँज। ध्वनि से आध्यात्मिक फल का दावा किए बिना उसे सुनें।',gu:'ધીમા ઘંટનાદ જેવા આઘાત અને ઓસરતો ધાત્વિક અનુનાદ. આધ્યાત્મિક ફળનો દાવો કર્યા વિના ધ્વનિ સાંભળો.'}},
 monsoon:{name:{en:'Monsoon-inspired ambience',hi:'मानसून प्रेरित वातावरण',gu:'ચોમાસા પ્રેરિત વાતાવરણ'},description:{en:'Layered rain-like noise, gusts and soft low rumbles. A generated atmosphere, not a field recording.',hi:'बारिश जैसी ध्वनि, हवा के झोंके और हल्की गड़गड़ाहट। यह डिजिटल वातावरण है, वास्तविक रिकॉर्डिंग नहीं।',gu:'વરસાદ જેવી ધ્વનિ, પવનના ઝાપટા અને હળવી ગર્જના. આ ડિજિટલ વાતાવરણ છે, વાસ્તવિક રેકોર્ડિંગ નથી.'}}
};
export function isNadaId(value:string):value is NadaId{return (nadaIds as readonly string[]).includes(value);}
export function nadaMix(accompany:boolean,selected:string,volume:number){
 const v=Number.isFinite(volume)?Math.max(0,Math.min(100,volume))/100*0.12:0;
 const add=accompany&&selected!=='tanpura';
 return {main:add?v*0.75:v,drone:add?v*0.25:0};
}
export function generateNada(id:NadaId,rate:number,random=Math.random):Float32Array{
 if(!Number.isFinite(rate)||rate<8000||rate>192000)throw Error('Unsupported sample rate');
 // 6 seconds = 8 beats at 80 BPM. All layers use finite, zero-edged loops.
 const length=Math.round(rate*6),out=new Float32Array(length),tau=2*Math.PI;
 let low=0,mid=0;
 const pluck=(age:number,hz:number,bright:boolean,glide=0)=>{
  if(age<0||age>3)return 0;
  const attack=Math.min(1,age*160);
  const phase=tau*(hz*age+glide*0.12*(1-Math.exp(-age/0.12)));
  let y=0;
  for(let h=1;h<=5;h++)y+=Math.sin(phase*h+0.055*h*Math.sin(tau*3*age))*Math.exp(-age*(0.8+h*(bright?0.55:0.85)))/(h**(bright?0.85:1.5));
  return y*attack*0.34;
 };
 const melody=[261.626,293.665,329.628,392,329.628,293.665,261.626,0];
 for(let i=0;i<length;i++){
  const t=i/rate, beat=Math.floor(t/0.75), age=t-beat*0.75;
  let v=0;
  switch(id){
   case 'tanpura':{
    const notes=[196,261.626,261.626,130.813];
    for(let n=0;n<4;n++){const a=(t-n*1.5+6)%6;v+=pluck(a,notes[n],true)*0.56;}
    break;
   }
   case 'bansuri':{
    const hz=melody[beat]??0, phase=age/0.75;
    if(hz){const env=Math.min(1,age*12,(0.75-age)*8);const angle=tau*hz*age+0.14*Math.sin(tau*5*age);
     v=env*(0.46*Math.sin(angle)+0.08*Math.sin(angle*2)+0.03*Math.sin(angle*3)+0.014*(random()*2-1));}
    break;
   }
   case 'veena':case 'sitar':{
    for(let n=Math.max(0,beat-2);n<=beat;n++){const hz=melody[n];if(hz)v+=pluck(t-n*0.75,hz,id==='sitar',id==='sitar'?10:2);}
    if(id==='sitar')v+=0.045*Math.sin(tau*392*t)*Math.exp(-age*2)*Math.min(1,age*90);
    break;
   }
   case 'tabla':{
    const bass=[1,0,0.6,0,1,0,0.6,0][beat]??0,high=[0.6,1,0.8,1,0.6,0.8,1,0.5][beat]??0;
    const env=Math.min(1,age*250);
    v=env*(bass*0.38*Math.sin(tau*(65*age+3.8*(1-Math.exp(-age*16))))*Math.exp(-age*13)+high*(0.3*Math.sin(tau*220*age)+0.11*Math.sin(tau*440*age)+0.055*Math.sin(tau*660*age))*Math.exp(-age*17));
    break;
   }
   case 'temple-bell':{
    const a=t%3;for(const [freq,amp,decay] of [[330,.27,1.4],[823,.16,2.1],[1091,.09,2.7],[1514,.045,4]])v+=amp*Math.sin(tau*freq*a)*Math.exp(-decay*a)*Math.min(1,a*140);
    break;
   }
   case 'monsoon':{
    const w=random()*2-1;low=0.998*low+0.012*w;mid=0.94*mid+0.12*w;
    const gust=0.72+0.2*Math.sin(tau*t/6);const rumble=Math.sin(Math.PI*t/6)**4;
    v=(w*.14+mid*.7)*gust+low*rumble*1.1;
    break;
   }
  }
  const edge=Math.min(1,i/(rate*.04),(length-1-i)/(rate*.04));
  out[i]=Math.max(-1,Math.min(1,v))*Math.max(0,edge);
 }
 return out;
}
