// Local, optional, bounded transitions. No amplitude control or automatic replay.
export const maunaDurations=[30,60,180,300,600] as const;
export function maunaDuration(value:number):number{return (maunaDurations as readonly number[]).includes(value)?value:60;}
export function maunaFadeDuration(session:number,requested:number):number{
 const choice=[10,20,30].includes(requested)?requested:10;
 return Math.min(choice,Math.floor(maunaDuration(session)/2));
}
export type MaunaPlan={duration:number;fade:number;sound:boolean;tactile:boolean};
export function maunaPlan(mode:string,duration:number,fade:number,sound:boolean,tactile:boolean):MaunaPlan{
 const d=maunaDuration(duration),enabled=mode==='fade'&&(sound||tactile);
 return {duration:d,fade:enabled?maunaFadeDuration(d,fade):0,sound:enabled&&sound,tactile:enabled&&tactile};
}
export function maunaPhase(plan:MaunaPlan,elapsed:number):'fade'|'quiet'{
 const t=Number.isFinite(elapsed)?Math.max(0,elapsed):plan.duration;
 return t<plan.fade?'fade':'quiet';
}
export function maunaGain(plan:MaunaPlan,elapsed:number):number{
 if(!plan.sound||!plan.fade||!Number.isFinite(elapsed))return 0;
 return .08*Math.max(0,1-Math.max(0,elapsed)/plan.fade);
}
export function maunaCues(plan:MaunaPlan):{at:number;pulse:number}[]{
 if(!plan.tactile||!plan.fade)return [];
 return [{at:0,pulse:80},{at:plan.fade/3,pulse:50},{at:plan.fade*2/3,pulse:25}];
}
