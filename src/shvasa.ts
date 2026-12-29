// Gentle awareness only; no breath holds, forced breathing or breath measurement.
export const shvasaModes=['natural','equal','longer','humming'] as const;
export type ShvasaMode=typeof shvasaModes[number];
export function resolveShvasaMode(value:string):ShvasaMode{return (shvasaModes as readonly string[]).includes(value)?value as ShvasaMode:'natural';}
export function shvasaPaced(mode:ShvasaMode):boolean{return mode==='equal'||mode==='longer';}
export function shvasaDuration(value:number):number{return [30,60,180,300].includes(value)?value:60;}
export type BreathPhase={kind:'observe'|'hum'|'inhale'|'exhale';index:number;progress:number};
export function breathPhase(mode:ShvasaMode,elapsedMs:number):BreathPhase{
 const elapsed=Number.isFinite(elapsedMs)?Math.max(0,elapsedMs):0;
 if(!shvasaPaced(mode))return {kind:mode==='humming'?'hum':'observe',index:0,progress:0};
 const inhale=4000,exhale=mode==='longer'?5000:4000,cycle=inhale+exhale;
 const turn=Math.floor(elapsed/cycle),offset=elapsed%cycle;
 return offset<inhale?{kind:'inhale',index:turn*2,progress:offset/inhale}:{kind:'exhale',index:turn*2+1,progress:(offset-inhale)/exhale};
}
export function phaseCue(phase:BreathPhase):{pulse:number;frequency:number}|undefined{
 if(phase.kind==='inhale')return {pulse:50,frequency:330};
 if(phase.kind==='exhale')return {pulse:80,frequency:220};
}
