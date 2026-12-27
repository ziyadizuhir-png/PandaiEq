// WP17 Option B: immutable pilot-v1 evidence, equal device weight.
// No production caller can qualify listening until a trusted runtime gate exists.
import {verifyAudioGate} from "../audio/offline.ts";
import {freeze,sha} from "./fr.ts";
import {initial,pilot,sevenBasis,sevenInitial,sevenRanges,preference,ranges,targetGrid,validateControls} from "./target.ts";
import type {Six,Seven,Controls} from "./target.ts";
import type {Reference} from "./registry.ts";
import type {Anchor} from "./environment.ts";
import {equalAnchor} from "./environment.ts";
import type {RealizedFit} from "./realization.ts";
import {requireThat} from "../dsp/biquad.ts";
const hash=(v:unknown)=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
export type Observation=Readonly<{schema:1;id:string;at:string;profileRevision:string|null;basisVersion:"pilot-v1"|"tune-seven-v1";anchor:Anchor;deviceGroup:string;unitId:string;measurementHash:string;controls:Controls;derived:number[];fitIdentity:string;bankHash:string;calibrationBinding:string|null;excerptHash:string|null;consent:boolean;comparison:null|{trialId:string;vote:"A"|"B"|"tie"|"skip";repeat:boolean};confidence:"unknown"|"low"|"medium"|"high";repeatability:"unknown"|"consistent"|"inconsistent";uncertainty:"unknown";qualified:false;digest:string}>;
export async function draftObservation(ref:Reference,z:Controls,fit:RealizedFit,details:{profileRevision:string|null;deviceGroup:string;unitId:string;excerptHash:string|null;consent:boolean;comparison?:NonNullable<Observation["comparison"]>;confidence?:"low"|"medium"|"high"}):Promise<Observation>{
 const basis=fit.basisVersion===sevenBasis.version?sevenBasis:pilot;validateControls(z,basis);
 requireThat(fit.basisVersion===basis.version&&fit.feasible&&fit.calibrationBinding===null&&fit.anchor.referenceId===ref.id&&fit.anchor.referenceHash===ref.curve.hash,"Only compatible uncalibrated pilot fit");
 requireThat(details.consent===true&&details.unitId===fit.iemId&&details.deviceGroup.trim()&&(!details.comparison||(["A","B"].includes(details.comparison.vote)&&typeof details.comparison.trialId==="string"&&typeof details.comparison.repeat==="boolean"&&!!details.confidence&&hash(details.excerptHash))),"Invalid observation details");
 const v={schema:1 as const,id:crypto.randomUUID(),at:new Date().toISOString(),...details,basisVersion:basis.version as "pilot-v1"|"tune-seven-v1",anchor:fit.anchor,measurementHash:fit.measurementHash,controls:[...z] as unknown as Controls,derived:preference(ref,z,basis,targetGrid),fitIdentity:fit.identity,bankHash:fit.bankHash,calibrationBinding:null,comparison:details.comparison??null,confidence:details.confidence??"unknown" as const,repeatability:"unknown" as const,uncertainty:"unknown" as const,qualified:false as const};
 return freeze({...v,digest:await sha(JSON.stringify(v))});
}
export async function restoreObservation(raw:any,refs:readonly Reference[]):Promise<Observation>{
 requireThat(raw?.schema===1&&typeof raw.id==="string"&&Number.isFinite(Date.parse(raw.at))&&["pilot-v1","tune-seven-v1"].includes(raw.basisVersion)&&raw.qualified===false&&typeof raw.consent==="boolean"&&raw.calibrationBinding===null&&(raw.comparison===null?raw.confidence==="unknown":typeof raw.comparison?.trialId==="string"&&["A","B"].includes(raw.comparison.vote)&&typeof raw.comparison.repeat==="boolean"&&["low","medium","high"].includes(raw.confidence)&&hash(raw.excerptHash))&&raw.repeatability==="unknown"&&raw.uncertainty==="unknown"&&typeof raw.deviceGroup==="string"&&raw.deviceGroup.trim()&&typeof raw.unitId==="string"&&raw.unitId.trim()&&[raw.anchor?.environmentHash,raw.anchor?.referenceHash,raw.measurementHash,raw.fitIdentity,raw.bankHash].every(hash)&&(raw.excerptHash===null||hash(raw.excerptHash))&&(raw.profileRevision===null||typeof raw.profileRevision==="string"),"Invalid or unqualified observation");
 const ref=refs.find(r=>r.id===raw.anchor.referenceId&&r.curve.hash===raw.anchor.referenceHash);requireThat(ref,"Reference mismatch");
 const basis=raw.basisVersion===sevenBasis.version?sevenBasis:pilot;validateControls(raw.controls,basis);
 requireThat(JSON.stringify(preference(ref,raw.controls,basis,targetGrid))===JSON.stringify(raw.derived),"Preference response mismatch");
 const {digest,...data}=raw;requireThat(await sha(JSON.stringify(data))===digest,"Observation integrity mismatch");
 return freeze(raw);
}
// Separate computation contract. Only a future trusted runtime qualification
// path may supply owner evidence. Imported snapshots and manual notes never do.
export type QualifiedSample={id:string;at:string;anchor:Anchor;basisVersion:string;deviceGroup:string;unitId:string;controls:Six;consent:true;qualification:"synthetic"|"runtime-owner";repeatable:boolean;contaminated:boolean};
const med=(a:number[])=>{const b=a.slice().sort((x,y)=>x-y),n=b.length;return (b[(n-1)>>1]+b[n>>1])/2};
const componentMedian=(v:readonly Six[])=>initial.map((_,i)=>med(v.map(z=>z[i]))) as unknown as Six;
const snap=(z:Six)=>z.map((v,i)=>Math.max(ranges[i][0],Math.min(ranges[i][1],Math.round(v*(i===0?10:2))/(i===0?10:2)))) as unknown as Six;
const rms=(a:number[],b:number[])=>Math.sqrt(a.reduce((s,v,i)=>s+(v-b[i])**2,0)/a.length);
export function estimatePreference(ref:Reference,anchor:Anchor,samples:readonly QualifiedSample[],mode:"synthetic"|"runtime-owner"="synthetic"){
 requireThat(ref.id===anchor.referenceId&&ref.curve.hash===anchor.referenceHash,"Reference mismatch");
 const eligible=samples.filter(v=>(mode==="synthetic"||verifyAudioGate().scientificQualificationEnabled)&&v.qualification===mode&&v.basisVersion==="pilot-v1"&&equalAnchor(v.anchor,anchor)&&v.consent===true&&v.repeatable&&!v.contaminated);
 requireThat(new Set(eligible.map(x=>x.id)).size===eligible.length,"Duplicate evidence");
 for(const v of eligible){validateControls(v.controls,pilot);requireThat(v.deviceGroup.trim()&&v.unitId.trim()&&Number.isFinite(Date.parse(v.at)),"Invalid evidence")}
 const groups=new Map<string,QualifiedSample[]>();for(const v of eligible){const list=groups.get(v.deviceGroup)??[];list.push(v);groups.set(v.deviceGroup,list)}
 if(!groups.size)return freeze({status:"insufficient" as const,candidate:null,groups:0,count:0,autoApply:false as const});
 const centers=[...groups].map(([device,records])=>({device,z:componentMedian(records.map(x=>x.controls)),records:records.slice().sort((a,b)=>Date.parse(a.at)-Date.parse(b.at))}));
 const z=snap(componentMedian(centers.map(x=>x.z))),p=preference(ref,z,pilot,targetGrid);
 const dispersion=initial.map((_,i)=>med(centers.map(x=>Math.abs(x.z[i]-z[i]))));
 const byDevice=centers.map(c=>{
  const cp=preference(ref,c.z,pilot,targetGrid),within=c.records.map(v=>rms(preference(ref,v.controls,pilot,targetGrid),cp));
  const others=centers.filter(v=>v!==c),loo=others.length?rms(cp,preference(ref,snap(componentMedian(others.map(x=>x.z))),pilot,targetGrid)):null;
  const half=Math.floor(c.records.length/2),drift=half?rms(preference(ref,componentMedian(c.records.slice(0,half).map(x=>x.controls)),pilot,targetGrid),preference(ref,componentMedian(c.records.slice(half).map(x=>x.controls)),pilot,targetGrid)):null;
  return {device:c.device,n:c.records.length,withinMedianDb:med(within),looDb:loo,driftDb:drift,betweenDb:rms(cp,p)};
 });
 // Descriptive flags only; no deletion or validated universal thresholds.
 const review=byDevice.filter(x=>(x.looDb??0)>1||(x.driftDb??0)>1).map(x=>x.device);
 return freeze({status:"candidate-only" as const,candidate:z,preference:p,groups:groups.size,count:eligible.length,dispersion,byDevice,review,excluded:samples.length-eligible.length,thresholdNote:"1 dB descriptive review flag, not perceptual acceptance",mode,autoApply:false as const,transferValidated:false as const});
}

// Personal-use estimator. Manual, consented observations are usable without
// pretending that listening or cross-rig equivalence has been scientifically qualified.
// Caller supplies the current local measurement bindings, not arbitrary imported anchors.
export type LearningBinding=Readonly<{unitId:string;measurementHash:string;anchor:Anchor}>;
export function estimatePersonalPreference(ref:Reference,anchor:Anchor,observations:readonly Observation[],bindings:readonly LearningBinding[]){
 requireThat(ref.id===anchor.referenceId&&ref.curve.hash===anchor.referenceHash,"Reference mismatch");
 const eligible=observations.filter(o=>o.consent===true&&o.basisVersion===sevenBasis.version&&o.calibrationBinding===null&&equalAnchor(o.anchor,anchor)&&bindings.some(b=>b.unitId===o.unitId&&b.measurementHash===o.measurementHash&&equalAnchor(b.anchor,o.anchor)));
 const units=new Map<string,string>(),seen=new Set<string>(),groups=new Map<string,Observation[]>();
 for(const o of eligible){
  validateControls(o.controls,sevenBasis);
  const group=o.deviceGroup.trim().toLocaleLowerCase();
  requireThat(group&&(!units.has(o.unitId)||units.get(o.unitId)===group),"One device group per IEM");
  units.set(o.unitId,group);
  const key=o.unitId+":"+o.basisVersion+":"+o.controls.map(v=>Object.is(v,-0)?0:v).join(",");if(seen.has(key))continue;seen.add(key);
  const list=groups.get(group)??[];list.push(o);groups.set(group,list)
 }
 if(!groups.size)return freeze({status:"insufficient" as const,candidate:null,groups:0,count:0,autoApply:false as const});
 const centers=[...groups].map(([device,records])=>({device,records:records.slice().sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)),z:sevenInitial.map((_,i)=>med(records.map(o=>o.controls[i])))}));
 const median=(rows:readonly number[][])=>sevenInitial.map((_,i)=>med(rows.map(z=>z[i])));
 const quant=(z:number[])=>z.map((v,i)=>Math.max(sevenRanges[i][0],Math.min(sevenRanges[i][1],Math.round(v*(i===0?10:2))/(i===0?10:2)))) as unknown as Seven;
 const candidate=quant(median(centers.map(c=>c.z))),p=preference(ref,candidate,sevenBasis,targetGrid);
 const curve=(v:number[])=>preference(ref,quant(v),sevenBasis,targetGrid);
 const byDevice=centers.map(c=>{
  const cp=curve(c.z),others=centers.filter(x=>x!==c),half=Math.floor(c.records.length/2);
  return {device:c.device,n:c.records.length,withinMedianDb:med(c.records.map(o=>rms(preference(ref,o.controls,sevenBasis,targetGrid),cp))),betweenDb:rms(cp,p),
   looDb:others.length?rms(cp,curve(median(others.map(x=>x.z)))):null,
   driftDb:half?rms(curve(median(c.records.slice(0,half).map(o=>[...o.controls]))),curve(median(c.records.slice(half).map(o=>[...o.controls])))):null}
 });
 return freeze({status:"personal-candidate" as const,candidate,preference:p,groups:groups.size,count:seen.size,dispersion:sevenInitial.map((_,i)=>med(centers.map(c=>Math.abs(c.z[i]-candidate[i])))),byDevice,review:byDevice.filter(x=>(x.looDb??0)>1||(x.driftDb??0)>1).map(x=>x.device),transferValidated:false as const,autoApply:false as const,qualified:false as const})
}
