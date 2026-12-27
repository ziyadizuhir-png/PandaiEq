// Phase 7: subjective, offline-only calibration records. No validated listening
// status can be constructed by this module, including from imported JSON.
import {requireThat,response} from "../dsp/biquad.ts";
import type {Filter} from "../dsp/biquad.ts";
import {supportedRates} from "../audio/native.ts";
export type Bracket={lo:number;center:number;hi:number;cut:number;reseated:boolean};
export type SweepMarker={id:string;f:number;kind:string};
export type CalibrationBinding={iemId:string;measurementHash:string;environmentHash:string;referenceId:string;referenceHash:string;fit:string;seal:string;fs:number};
export type CalibrationRecord={schema:1;id:string;at:string;binding:CalibrationBinding;baseline:string;kind:"Peak"|"Dip";observations:Bracket[];shape:Filter|null;confidence:"unknown"|"inconsistent"|"simulated-consistent";musicValidated:false;enabled:false;status:"silent-draft";shoulderErrorOct:number|null};
const validFs=(fs:number)=>(supportedRates as readonly number[]).includes(fs);
export function pairMarkers<T extends SweepMarker>(markers:readonly T[],center:T){
 const byLogDist=(a:T,b:T)=>Math.abs(Math.log2(a.f/center.f))-Math.abs(Math.log2(b.f/center.f));
 const lo=markers.filter(x=>x.kind==="Peak start"&&x.f<center.f).sort(byLogDist)[0]??null;
 const hi=markers.filter(x=>x.kind==="Peak end"&&x.f>center.f).sort(byLogDist)[0]??null;
 return {lo,hi};
}
export function validateBracket(b:Bracket){
 requireThat(b&&[b.lo,b.center,b.hi,b.cut].every(Number.isFinite)&&200<=b.lo&&b.lo<b.center&&b.center<b.hi&&b.hi<=8000&&b.cut>=-3&&b.cut<=0&&Number.isInteger(b.cut*2)&&typeof b.reseated==="boolean","Invalid bracket/cut");
}
export function shoulders(fc:number,q:number,fs:number){
 requireThat(validFs(fs)&&fc>0&&fc<fs/2&&q>=.3&&q<=10,"Invalid digital shoulder inputs");
 const w=2*Math.PI*fc/fs,a=Math.sin(w)/(2*q),c=Math.cos(w);
 // Half gain identity: |cos(w)-cos(w0)|=alpha*sin(w).
 const root=(lo:number,hi:number,lower:boolean)=>{
  for(let i=0;i<55;i++){const m=(lo+hi)/2,d=Math.abs(Math.cos(m)-c)-a*Math.sin(m);if((d>0)===lower)lo=m;else hi=m}
  return (lo+hi)/2*fs/(2*Math.PI)
 };
 return [root(0,w,true),root(w,Math.PI,false)] as const;
}
const median=(a:number[])=>{const v=a.slice().sort((x,y)=>x-y),i=Math.floor(v.length/2);return v.length%2?v[i]:(v[i-1]+v[i])/2};
const logMedian=(a:number[])=>2**median(a.map(Math.log2));
export function estimateShape(obs:readonly Bracket[],kind:"Peak"|"Dip",fs:number){
 requireThat(obs.length>=1&&obs.length<=12&&validFs(fs)&&(kind==="Peak"||kind==="Dip"),"Invalid observations");
 obs.forEach(validateBracket);
 const c=logMedian(obs.map(b=>b.center)),lo=logMedian(obs.map(b=>b.lo)),hi=logMedian(obs.map(b=>b.hi));
 const direction=obs.every(b=>b.cut<0);
 const consistent=obs.length>=2&&obs.some(b=>b.reseated)&&obs.every(a=>obs.every(b=>a.lo<=b.center&&b.center<=a.hi))&&direction;
 const confidence:CalibrationRecord["confidence"]=obs.length<2||!obs.some(b=>b.reseated)?"unknown":consistent?"simulated-consistent":"inconsistent";
 const err=(q:number)=>{const [l,h]=shoulders(c,q,fs);return Math.log2(l/lo)**2+Math.log2(h/hi)**2};
 let a=.3,b=10;for(let i=0;i<45;i++){const x=a+(b-a)/3,y=b-(b-a)/3;if(err(x)<err(y))b=y;else a=x}
 const q=(a+b)/2,cut=kind==="Peak"?Math.max(...obs.map(b=>b.cut)):0;
 const shape:Filter|null=kind==="Peak"&&cut<0?{kind:"PK",fc:c,g:cut,q}:null;
 return {shape,confidence,shoulderErrorOct:shape?Math.sqrt(err(q)/2):null,center:c,bandwidth:hi-lo,madOct:median(obs.map(b=>Math.abs(Math.log2(b.center/c))))};
}
export function equalBinding(a:CalibrationBinding,b:CalibrationBinding){
 return (["iemId","measurementHash","environmentHash","referenceId","referenceHash","fit","seal","fs"] as const).every(k=>a[k]===b[k]);
}
function validBinding(b:CalibrationBinding){
 return b&&[b.iemId,b.referenceId,b.fit].every(v=>typeof v==="string"&&v.trim().length>0)&&[b.measurementHash,b.environmentHash,b.referenceHash].every(v=>/^[a-f0-9]{64}$/.test(v))&&b.seal==="ok"&&validFs(b.fs)
}
export function makeCalibration(binding:CalibrationBinding,baseline:string,kind:"Peak"|"Dip",obs:Bracket[]):CalibrationRecord{
 requireThat(validBinding(binding)&&typeof baseline==="string"&&baseline.length>0&&baseline.length<32768,"Documented IEM/fit/baseline required");
 const estimate=estimateShape(obs,kind,binding.fs);
 return {schema:1,id:crypto.randomUUID(),at:new Date().toISOString(),binding:structuredClone(binding),baseline,kind,observations:structuredClone(obs),shape:estimate.shape,confidence:estimate.confidence,musicValidated:false,enabled:false,status:"silent-draft",shoulderErrorOct:estimate.shoulderErrorOct}
}
export function restoreCalibration(raw:any,binding:CalibrationBinding):CalibrationRecord{
 requireThat(raw?.schema===1&&typeof raw.id==="string"&&raw.id.length<=128&&Number.isFinite(Date.parse(raw.at))&&raw.enabled===false&&raw.musicValidated===false&&raw.status==="silent-draft"&&validBinding(raw.binding)&&equalBinding(raw.binding,binding),"Calibration stale or unsupported");
 requireThat(typeof raw.baseline==="string"&&raw.baseline.length>0&&raw.baseline.length<32768,"Invalid baseline");
 const e=estimateShape(raw.observations,raw.kind,binding.fs);
 requireThat(JSON.stringify(e.shape)===JSON.stringify(raw.shape)&&e.confidence===raw.confidence&&e.shoulderErrorOct===raw.shoulderErrorOct,"Calibration shape/metadata mismatch");
 // Construct known fields, never import activation flags or extra observations.
 return {schema:1,id:raw.id,at:raw.at,binding:structuredClone(binding),baseline:raw.baseline,kind:raw.kind,observations:structuredClone(raw.observations),shape:e.shape,confidence:e.confidence,musicValidated:false,enabled:false,status:"silent-draft",shoulderErrorOct:e.shoulderErrorOct}
}
export function draftCorrection(record:CalibrationRecord,binding:CalibrationBinding,f:readonly number[]){
 const r=restoreCalibration(record,binding);
 return r.shape?response([r.shape],f,binding.fs):f.map(()=>0)
}

// Subjective observations drive a bounded proposed cut, not a measured
// acoustic gain. No escalation on ambiguous results, no boost.
export type GainFeedback="still-strong"|"natural"|"too-much"|"no-difference"|"unsure";
export function refineGain(current:number,feedback:GainFeedback,kind:"Peak"|"Dip"){
 requireThat(Number.isFinite(current)&&current>=-3&&current<=0&&Number.isInteger(current*2),"Invalid gain");
 if(kind==="Dip"||feedback==="no-difference"||feedback==="unsure")return {gain:0,abstain:true};
 if(feedback==="natural")return {gain:current,abstain:false};
 if(feedback==="still-strong")return {gain:Math.max(-3,current-.5),abstain:false};
 if(feedback==="too-much")return {gain:Math.min(0,current+.5),abstain:false};
 throw Error("Invalid feedback");
}
