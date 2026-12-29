// Bounded, local rhythms. Groupings are inspired by tala, not formal performance.
export type Step = 0|1|2;
export const rhythmIds=['teental','keherwa','dadra','rupak','custom'] as const;
export type RhythmId=typeof rhythmIds[number];
const groups:Record<Exclude<RhythmId,'custom'>,readonly Step[]> = {
 teental:[2,1,1,1,2,1,1,1,0,1,1,1,2,1,1,1],
 keherwa:[2,1,1,1,0,1,1,1],
 dadra:[2,1,1,0,1,1],
 rupak:[0,1,1,2,1,2,1]
};
export function boundedTempo(value:number){return Number.isFinite(value)?Math.min(120,Math.max(60,Math.round(value))):80;}
export function rhythmSteps(id:string,custom:readonly Step[]):Step[]{
 if(id==='custom')return Array.from({length:8},(_,i)=>custom[i]===1?1:custom[i]===2?2:0);
 return [...(Object.hasOwn(groups,id)?groups[id as Exclude<RhythmId,'custom'>]:groups.keherwa)];
}
export function rhythmSchedule(steps:readonly Step[],bpm:number){
 const beatMs=Math.round(60000/boundedTempo(bpm));
 const bounded=steps.slice(0,16).map(s=>s===2?2:s===1?1:0);
 const beats=bounded.map((s,i)=>({at:i*beatMs,pulse:s===2?100:s===1?50:0,step:s}));
 const duration=beats.length*beatMs;
 // Alternate on/off durations. A leading zero is allowed for an initial rest.
 const pattern:number[]=[];
 let cursor=0;
 for(const b of beats){if(!b.pulse)continue;
  if(!pattern.length){pattern.push(0,b.at,b.pulse);}
  else{pattern.push(b.at-cursor,b.pulse);}
  cursor=b.at+b.pulse;
 }
 if(pattern.length){if(pattern[1]===0)pattern.splice(0,2);pattern.push(duration-cursor);}
 return {beatMs,beats,duration,pattern};
}
export function rhythmSample(steps:readonly Step[],bpm:number,rate:number):Float32Array{
 if(!Number.isFinite(rate)||rate<8000||rate>192000)throw Error('Invalid sample rate');
 const s=rhythmSchedule(steps,bpm),out=new Float32Array(Math.ceil(rate*s.duration/1000));
 for(const b of s.beats){if(!b.pulse)continue;
  const offset=Math.round(b.at*rate/1000),length=Math.round(b.pulse*rate/1000);
  for(let i=0;i<length&&offset+i<out.length;i++){
   const t=i/rate,env=Math.min(1,i/(rate*.004),(length-1-i)/(rate*.006));
   const hz=b.step===2?180:330;
   out[offset+i]=0.42*Math.sin(2*Math.PI*hz*t)*Math.max(0,env)*Math.exp(-22*t);
  }
 }
 return out;
}
