// Original procedural audio. No recordings, network requests, or autoplay.
export const layerNames = ['rain','tone','ocean','wind','fire','stream','white','pink','brown','bells','drone','birds'] as const;
export type Layer = typeof layerNames[number];
export type Mix = Record<Layer,number>;
const bounded = (n:number) => Number.isFinite(n)?Math.max(0,Math.min(100,n)):0;
export const presets: Record<string,Partial<Mix>> = {
  rainy:{rain:65,brown:12,tone:5}, coast:{ocean:70,wind:18}, woods:{wind:28,stream:40,birds:25},
  hearth:{fire:60,brown:15}, focus:{pink:45,brown:20}, ambient:{drone:45,bells:15,ocean:15}
};
export function mixGains(mix:Mix,master:number,muted=false):Mix {
  const sum=layerNames.reduce((a,k)=>a+bounded(mix[k]),0);
  return Object.fromEntries(layerNames.map(k=>[k,muted?0:bounded(mix[k])/Math.max(100,sum)*bounded(master)/100*0.28])) as Mix;
}
export function timerSeconds(minutes:number):number {
  return [1,5,10,15,30].includes(minutes)?minutes*60:0;
}
export function generateLayer(layer:Layer, sampleRate:number, random= Math.random):Float32Array {
  // Six-second seamless-edged loops. Output is bounded independently of mix.
  const size=Math.round(sampleRate*6), data=new Float32Array(size);
  let brown=0,pink=0,smooth=0,crackle=0;
  for(let i=0;i<size;i++){
    const t=i/sampleRate, w=random()*2-1;
    brown=0.995*brown+0.025*w;
    pink=0.94*pink+0.12*w;
    smooth=0.98*smooth+0.02*w;
    const sine=(hz:number)=>Math.sin(2*Math.PI*hz*t);
    let v=0;
    switch(layer){
      case 'white':v=w*0.55;break;
      case 'pink':v=(pink*1.5+w*0.12);break;
      case 'brown':v=brown*2.2;break;
      case 'rain':v=(pink*0.65+w*0.24)*(0.75+0.25*sine(0.5));break;
      case 'ocean':v=(brown*1.6+pink*0.4)*(0.55+0.45*sine(1/6));break;
      case 'wind':v=(smooth*3+pink*0.45)*(0.6+0.4*sine(1/3));break;
      case 'fire':if(random()<12/sampleRate)crackle=0.45;crackle*=Math.exp(-110/sampleRate);v=brown*0.7+crackle*w;break;
      case 'stream':v=(pink*0.9+w*0.13)*(0.75+0.15*sine(7)+0.1*sine(13));break;
      case 'tone':v=sine(220)*0.35;break;
      case 'drone':v=(sine(110)+0.55*sine(165)+0.25*sine(220))*0.22*(0.8+0.2*sine(1/6));break;
      case 'bells':{const phase=t%2;v=(sine(440)+0.35*sine(660)+0.15*sine(990))*0.35*Math.exp(-3.8*phase)*Math.min(1,phase*50);break;}
      case 'birds':{const phase=t%1.5;const env=phase<0.22?Math.sin(Math.PI*phase/0.22)**2:0;v=0.22*env*Math.sin(2*Math.PI*(1700*phase+600*phase*phase));break;}
    }
    const edge=Math.min(1,i/(sampleRate*0.035),(size-1-i)/(sampleRate*0.035));
    data[i]=Math.max(-1,Math.min(1,v))*Math.max(0,edge);
  }
  return data;
}
export function initSoundStudio():()=>void {
  const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
  const input=(id:string)=>el<HTMLInputElement>(id);
  const button=(id:string)=>el<HTMLButtonElement>(id);
  const select=(id:string)=>el<HTMLSelectElement>(id);
  let ctx:AudioContext|undefined,token=0,muted=false,timer:number|undefined,deadline=0;
  let gains=new Map<Layer,GainNode>();
  const status=el('audio-status'), remaining=el('audio-remaining');
  const getMix=()=>Object.fromEntries(layerNames.map(k=>[k,bounded(input(k+'-volume').valueAsNumber)])) as Mix;
  function update(){
    const mix=getMix(),master=bounded(input('audio-master').valueAsNumber);
    el('audio-master-value').textContent=master+'%';
    const target=mixGains(mix,master,muted);
    for(const k of layerNames){el(k+'-value').textContent=mix[k]+'%';const g=gains.get(k);if(g&&ctx)g.gain.setTargetAtTime(target[k],ctx.currentTime,0.035);}
  }
  function stop(){
    token++;clearInterval(timer);timer=undefined;deadline=0;
    const old=ctx;ctx=undefined;gains.clear();if(old)void old.close().catch(()=>{});
    status.textContent='Audio off.';remaining.textContent='No timer running.';button('audio-play').disabled=false;
  }
  function setTimer(){
    clearInterval(timer);timer=undefined;deadline=0;
    const seconds=timerSeconds(Number(select('audio-timer').value));
    if(!ctx||!seconds){remaining.textContent='No timer running.';return;}
    deadline=performance.now()+seconds*1000;
    function tick(){const left=Math.max(0,Math.ceil((deadline-performance.now())/1000));if(!left){stop();status.textContent='Timer complete. Audio off.';return;}
      remaining.textContent='Auto stop in '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0');}
    tick();timer=window.setInterval(tick,250);
  }
  function applyMix(mix:Partial<Mix>){
    for(const k of layerNames)input(k+'-volume').value=String(bounded(mix[k]??0));update();
  }
  for(const k of layerNames)input(k+'-volume').oninput=()=>{select('audio-preset').value='custom';update();};
  input('audio-master').oninput=update;
  select('audio-preset').onchange=()=>{const p=presets[select('audio-preset').value];if(p)applyMix(p);};
  select('audio-timer').onchange=setTimer;
  button('audio-mute').onclick=()=>{muted=!muted;button('audio-mute').setAttribute('aria-pressed',String(muted));button('audio-mute').textContent=muted?'Unmute':'Mute';update();};
  button('audio-reset').onclick=()=>{select('audio-preset').value='custom';input('audio-master').value='35';applyMix({rain:20,tone:10});};
  button('audio-play').onclick=async()=>{
    stop();const current=token;button('audio-play').disabled=true;
    try{
      const audio=ctx=new AudioContext();await audio.resume();
      if(current!==token||document.hidden){if(current===token)stop();return;}
      const limiter=audio.createDynamicsCompressor();limiter.threshold.value=-18;limiter.ratio.value=8;limiter.connect(audio.destination);
      for(const k of layerNames){
        const samples=generateLayer(k,audio.sampleRate);
        const buf=audio.createBuffer(1,samples.length,audio.sampleRate);buf.getChannelData(0).set(samples);
        const source=audio.createBufferSource();source.buffer=buf;source.loop=true;
        const g=audio.createGain();g.gain.value=0;gains.set(k,g);source.connect(g).connect(limiter);source.start();
      }
      update();setTimer();status.textContent='Soundscape playing locally.';
    }catch{if(current===token){stop();status.textContent='Audio unavailable in this browser.';}}
  };
  button('audio-stop').onclick=stop;
  update();
  return stop;
}
