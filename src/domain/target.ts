import {response,requireThat,logGrid} from "../dsp/biquad.ts";
import type {Filter} from "../dsp/biquad.ts";
import {aligned,bandOffset,interp,freeze,parseFR,sha} from "./fr.ts";
import type {Curve,Measurement} from "./fr.ts";
import {ownerDraftEligibility} from "./owner-draft.ts";
import type {OwnerDraft} from "./owner-draft.ts";
import {compatibility} from "./registry.ts";
import type {Reference,Review} from "./registry.ts";
export type Six=readonly [number,number,number,number,number,number]; // absolute tilt, additive gain for others
export type Seven=readonly [number,number,number,number,number,number,number];
export type Controls=Six|Seven;
export type Basis={version:string;shapes:readonly Filter[]};
export const initial:Six=Object.freeze([-1,0,0,0,0,0]);
export const ranges=freeze([[-2,0],[-6,12],[-3,3],[-4,4],[-4,4],[-4,4]]);
export const pilot:Basis=freeze({version:"pilot-v1",shapes:[{kind:"LS",fc:105,g:0,s:1},{kind:"PK",fc:300,g:0,q:.8},{kind:"PK",fc:2000,g:0,q:.8},{kind:"PK",fc:5000,g:0,q:1},{kind:"HS",fc:10000,g:0,s:1}]});
export const sevenBasis:Basis=freeze({version:"tune-seven-v1",shapes:[...pilot.shapes.slice(0,2),{kind:"PK",fc:800,g:0,q:1},...pilot.shapes.slice(2)]});
export const sevenRanges=freeze([...ranges.slice(0,3),[-3,3],...ranges.slice(3)]);
export const sevenInitial:Seven=Object.freeze([-1,0,0,0,0,0,0]);
export function legacySix(z:Controls):Six{return z.length===6?z:[z[0],z[1],z[2],z[4],z[5],z[6]]}
export function migrateSeven(z:Controls):Seven{return z.length===7?z:[z[0],z[1],z[2],0,z[3],z[4],z[5]]}
export function isSeven(b:Basis){return JSON.stringify(b)===JSON.stringify(sevenBasis)}
export function isPilot(b:Basis){return JSON.stringify(b)===JSON.stringify(pilot)}
export function validateControls(z:Controls,b:Basis){
 if(b?.version===sevenBasis.version){
  requireThat(isSeven(b)&&Array.isArray(z)&&z.length===7&&z.every((v,i)=>Number.isFinite(v)&&v>=sevenRanges[i][0]&&v<=sevenRanges[i][1]),"Invalid seven-control values/basis");return
 }
 requireThat(Array.isArray(z)&&z.length===6&&z.every((v,i)=>Number.isFinite(v)&&v>=ranges[i][0]&&v<=ranges[i][1]),"Invalid control values");
 requireThat(typeof b.version==="string"&&!!b.version.trim()&&Array.isArray(b.shapes)&&b.shapes.length===5&&b.shapes.every((x,i)=>x.kind===pilot.shapes[i].kind&&x.g===0),"Invalid basis");
 response(b.shapes,[1000],48000);
}
export const TARGET_TUNING=freeze({
 referenceFs:48000,
 alignLoHz:500,alignHiHz:2000,
 smoothStartHz:7000,smoothSpanHz:2000,
 weightDropHz:8000,taperStartHz:16000,taperSpanHz:3000,
 rig711MinHz:100,rig711FadeStartHz:40,rig711FadeSpanHz:60,
 dipDetectThresholdDb:6,
});
export function preference(r:Reference,z:Controls,b:Basis,f:readonly number[],fs:number=TARGET_TUNING.referenceFs){
 validateControls(z,b);if(isSeven(b)){
  const base=preference(r,legacySix(z),pilot,f,fs);
  if(z[3]===0)return base;
  const body=response([{kind:"PK",fc:800,q:1,g:z[3]}],f,fs);return base.map((v,i)=>v+body[i]);
 }
 const bank=b.shapes.map((x,i)=>({...x,g:z[i+1]}));
 return response(bank,f,fs).map((v,i)=>v+(z[0]-r.tilt)*Math.log2(f[i]/1000));
}
export const targetGrid=freeze([...Array.from({length:479},(_,i)=>20*2**(i/48)),20000]);
export function target(r:Reference,z:Controls,b:Basis=pilot,f:readonly number[]=targetGrid){
 const p=preference(r,z,b,f);return freeze(f.map((x,i)=>{const a=aligned(r.curve,x);requireThat(a!==null,"Reference coverage gap");return a+p[i]}));
}
export type CalibrationDraft={key:string;measurementHash:string;referenceId:string;fit:string;filter:Filter;validated:false}; // deliberately not enabled this phase
// Manual target controls are THE preference layer, not an additional global delta.
// Calibration is a separate, inactive layer until residual listening validation.
export function responseLayers(r:Reference,z:Controls,b:Basis,f:readonly number[],fs:number=TARGET_TUNING.referenceFs){
 validateControls(z,b);
 const reference=f.map(x=>{const a=aligned(r.curve,x);requireThat(a!==null,"Reference coverage gap");return a});
 const tilt=f.map(x=>(z[0]-r.tilt)*Math.log2(x/1000));
 const controls=b.shapes.map((k,i)=>response([{...k,g:z[i+1]}],f,fs));
 const personalPreference=isSeven(b)?responseLayers(r,legacySix(z),pilot,f,fs).personalPreference.map((v,i)=>v+(z[3]===0?0:controls[2][i])):tilt.map((v,i)=>v+controls.reduce((sum,c)=>sum+c[i],0));
 return freeze({reference,tilt,controls,personalPreference,calibration:f.map(()=>0),globalTransferActive:false});
}
const smoothstep=(t:number)=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x)};
// 1/3-octave smoothing for residual deviation (m - r) above 7 kHz so coupler peaks
// are softened without disturbing exact identity (m === r -> 0 dB everywhere).
function smoothDeviationThirdOct(m:Curve,r:Curve,f:number,mOff:number,rOff:number):number|null{
 let sum=0,count=0;
 for(let i=-4;i<=4;i++){const x=f*2**(i/24),mv=interp(m,x),rv=interp(r,x);if(mv!==null&&rv!==null){sum+=(mv-mOff)-(rv-rOff);count++}}
 return count?sum/count:null;
}
export type Sample={f:number;desired:number;weight:number;eligible:boolean;forbidden:boolean;p:number};
export function compose(r:Reference,m:Measurement,z:Controls,b:Basis,review:Review|undefined,f:readonly number[],ownerDraft?:OwnerDraft){
 const check=compatibility(r,m,review);requireThat(check.eligible||(ownerDraftEligibility(r,m,ownerDraft).eligible),check.reason);
 const layers=responseLayers(r,z,b,f),p=layers.personalPreference;
 const refBand=bandOffset(r.curve,TARGET_TUNING.alignLoHz,TARGET_TUNING.alignHiHz),measBand=bandOffset(m.curve,TARGET_TUNING.alignLoHz,TARGET_TUNING.alignHiHz);
 requireThat(refBand!==null&&measBand!==null,"Missing alignment band");
 const rows:Sample[]=f.map((x,i)=>{
  const rawM=interp(m.curve,x),rawR=interp(r.curve,x);
  requireThat(rawR!==null,"Reference coverage gap");
  const devRaw=rawM===null?null:(rawM-measBand!)-(rawR-refBand!);
  let dev=devRaw;
  // Blend smoothly into 1/3-octave smoothed deviation across 7-9 kHz.
  if(devRaw!==null&&x>TARGET_TUNING.smoothStartHz){const sm=smoothDeviationThirdOct(m.curve,r.curve,x,measBand!,refBand!);if(sm!==null){const t=smoothstep((x-TARGET_TUNING.smoothStartHz)/TARGET_TUNING.smoothSpanHz);dev=devRaw*(1-t)+sm*t}}
  const u=m.uncertainty.find(v=>x>=v.lo&&x<=v.hi);
  const valid=dev!==null&&x<=TARGET_TUNING.taperStartHz&&(r.family!=="711"||x>=TARGET_TUNING.rig711MinHz)&&u?.usable!==false;
  const l=aligned(m.curve,x/2**(1/6)),h=aligned(m.curve,x*2**(1/6)),cur=aligned(m.curve,x);
  const dip=valid&&x<TARGET_TUNING.weightDropHz&&l!==null&&h!==null&&cur!==null&&(l+h)/2-cur>=TARGET_TUNING.dipDetectThresholdDb;
  const rawDesired=(dev!==null?p[i]-dev:p[i])+layers.calibration[i];
  // Smoothly taper off residual correction above 16 kHz (no step jump at band edges).
  let desired=rawDesired;
  if(dev!==null&&x>TARGET_TUNING.taperStartHz){const fade=1-smoothstep((x-TARGET_TUNING.taperStartHz)/TARGET_TUNING.taperSpanHz);desired=p[i]+(rawDesired-p[i])*fade}
  let wBase=1;
  if(x>TARGET_TUNING.weightDropHz)wBase=1-0.65*smoothstep(Math.log2(x/TARGET_TUNING.weightDropHz));
  if(x>TARGET_TUNING.taperStartHz)wBase=0.35-0.2*smoothstep((x-TARGET_TUNING.taperStartHz)/TARGET_TUNING.taperSpanHz);
  if(r.family==="711"&&x<TARGET_TUNING.rig711MinHz)wBase=0.15+0.85*smoothstep((x-TARGET_TUNING.rig711FadeStartHz)/TARGET_TUNING.rig711FadeSpanHz);
  const weight=valid?(u?.sdDb==null?wBase:wBase/(1+u.sdDb**2)):.15;
  return {f:x,desired:dip?Math.min(desired,p[i]):desired,weight,eligible:valid,forbidden:!!dip,p:p[i]};
 });
 requireThat(rows.some(x=>x.eligible),"No reliable overlap");
 return freeze(rows);
}
export function renderText(f:readonly number[],y:readonly number[],sep="\t"){
 requireThat(f.length===y.length&&f.length>=2&&f.every((v,i)=>Number.isFinite(v)&&v>(f[i-1]??0))&&y.every(Number.isFinite),"Invalid target");
 return f.map((x,i)=>x.toFixed(9)+sep+y[i].toFixed(8)).join("\n")+"\n";
}
export type Profile={schema:1;id:string;parent:string|null;at:string;referenceId:string;referenceHash:string;rigFamily:string;basis:Basis;controls:Controls;confidence:"manual-experimental";autoApply:false;targetHash:string};
export async function makeProfile(r:Reference,z:Controls,b:Basis=pilot,parent:string|null=null):Promise<Profile>{
 const txt=renderText(targetGrid,target(r,z,b));return freeze({schema:1,id:crypto.randomUUID(),parent,at:new Date().toISOString(),referenceId:r.id,referenceHash:r.curve.hash,rigFamily:r.family,basis:structuredClone(b),controls:[...z] as unknown as Controls,confidence:"manual-experimental",autoApply:false,targetHash:await sha(txt)});
}
export async function restoreProfile(raw:string,registry:readonly Reference[]):Promise<Profile>{
 requireThat(raw.length<=1024*1024,"Profile too large");
 const v=JSON.parse(raw);
 const fields=["schema","id","parent","at","referenceId","referenceHash","rigFamily","basis","controls","confidence","autoApply","targetHash"];
 requireThat(v&&typeof v==="object"&&Object.keys(v).length===fields.length&&fields.every(k=>Object.hasOwn(v,k))&&v.schema===1&&typeof v.id==="string"&&typeof v.at==="string"&&Number.isFinite(Date.parse(v.at))&&(v.parent===null||typeof v.parent==="string")&&v.autoApply===false&&v.confidence==="manual-experimental","Unsupported profile");
 const r=registry.find(x=>x.id===v.referenceId&&x.curve.hash===v.referenceHash&&x.family===v.rigFamily);requireThat(r,"Reference mismatch");
 requireThat(Object.keys(v.basis).length===2&&v.basis.shapes.every((k:Filter)=>Object.keys(k).length===4),"Unexpected basis fields");
 validateControls(v.controls,v.basis);
 requireThat(await sha(renderText(targetGrid,target(r,v.controls,v.basis)))===v.targetHash,"Target hash mismatch");
 return freeze(v) as Profile;
}
export async function inspectTextTarget(text:string){return {curve:await parseFR(text),eligible:false,reason:"Plain text has no reference provenance; graph only"}}
export const trainingGrid=()=>logGrid(241),validationGrid=()=>logGrid(8193);
