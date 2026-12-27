import {compatibility} from "../domain/registry.ts";
import type {Reference} from "../domain/registry.ts";
import {validateMeasurement} from "../domain/fr.ts";
import type {Measurement} from "../domain/fr.ts";
import {sevenBasis,migrateSeven,isSeven,isPilot,target,restoreProfile} from "../domain/target.ts";
import type {Seven,Basis} from "../domain/target.ts";
import {ownerDraftAnchor} from "../domain/owner-draft.ts";
import type {OwnerDraft} from "../domain/owner-draft.ts";
import {restoreCalibration} from "../domain/calibration.ts";
import type {CalibrationRecord} from "../domain/calibration.ts";
import {bodyProfile,restoreBody} from "../domain/experiment.ts";
import {restoreObservation} from "../domain/preference-learning.ts";
import type {Observation} from "../domain/preference-learning.ts";
import {inspectEnvironment,equalAnchor,restoreMeasurement} from "../domain/environment.ts";
import type {Environment,Anchor,ManualSound} from "../domain/environment.ts";

export type Item={
 id:string;
 environment:Environment|null;
 anchor:Anchor|null;
 notes:string;
 measurement:Measurement;
 review:Parameters<typeof compatibility>[2];
 referenceId:string;
 controls:Seven;
 basis:Basis;
 parent:string|null;
 calibrations?:CalibrationRecord[];
 activeCalibrationId?:string|null;
 ownerDraft?:OwnerDraft;
 draftAnchor?:Anchor|null;
};
export type BodyRevision=Awaited<ReturnType<typeof bodyProfile>>;
export type QuarantinedRecord={kind:string;id?:string;error:string;raw:unknown};

export async function decodeLibrary(raw:any,registry:readonly Reference[]){
 if(raw?.schema!==2||!Array.isArray(raw.items)||!Array.isArray(raw.sounds)||raw.items.length>200||raw.sounds.length>1000)throw Error("Invalid library");
 const ii:Item[]=[],ss:ManualSound[]=[];
 for(const i of raw.items){
  if(!i.id||ii.some(x=>x.id===i.id))throw Error("Duplicate IEM id");
  const m=await restoreMeasurement(i.measurement);validateMeasurement(m);
  const r=registry.find(x=>x.id===i.referenceId);if(!r)throw Error("Unknown reference");
  target(r,i.controls,i.basis);
  if(!isPilot(i.basis)&&!isSeven(i.basis))throw Error("Unsupported basis");
  const c=await inspectEnvironment(i.environment??null,r,m,i.review);
  if(i.anchor&&!equalAnchor(i.anchor,c.anchor))throw Error("Environment identity mismatch");
  if(i.review&&!compatibility(r,m,i.review).eligible)throw Error("Review mismatch");
  const calibrations=(i.calibrations??[]);if(!Array.isArray(calibrations)||calibrations.length>50)throw Error("Invalid calibration drafts");
  const saved=calibrations.map((v:any)=>{if(v.binding?.iemId!==i.id)throw Error("Calibration IEM mismatch");return restoreCalibration(v,v.binding)});
  const draftAnchor=await ownerDraftAnchor(i.id,r,m,i.ownerDraft);
  ii.push({...i,measurement:m,anchor:c.anchor,draftAnchor,controls:migrateSeven(i.controls),basis:sevenBasis,calibrations:saved,activeCalibrationId:saved.some(v=>v.id===i.activeCalibrationId)?i.activeCalibrationId:null});
 }
 for(const v of raw.sounds){
  const p=await restoreProfile(JSON.stringify(v.profile),registry);
  if(typeof v.name!=="string"||!v.name.trim()||ss.some(x=>x.profile.id===p.id)||(!isPilot(p.basis)&&!isSeven(p.basis)))throw Error("Invalid preference");
  // Restored target metadata cannot create a trusted association without a local matching reviewed record.
  if(v.anchor&&(v.anchor.referenceId!==p.referenceId||v.anchor.referenceHash!==p.referenceHash||!ii.some(i=>equalAnchor(v.anchor,i.anchor))))throw Error("Missing or mismatched anchor record");
  ss.push({name:v.name,profile:p,anchor:v.anchor??null});
 }
 const obs=raw.observations??[],bodies=raw.bodyRevisions??[];
 if(!Array.isArray(obs)||obs.length>2000||!Array.isArray(bodies)||bodies.length>200)throw Error("Invalid research records");
 const oo:Observation[]=[],bb:BodyRevision[]=[];
 for(const v of obs){const o=await restoreObservation(v,registry);if(oo.some(x=>x.id===o.id))throw Error("Duplicate observation");oo.push(o)}
 for(const v of bodies){const b=await restoreBody(v,registry);if(bb.some(x=>x.id===b.id))throw Error("Duplicate experimental revision");bb.push(b)}
 return {ii,ss,oo,bb};
}

export async function recoverLibrary(raw:any,registry:readonly Reference[]){
 const bad:QuarantinedRecord[]=[],ii:Item[]=[],ss:ManualSound[]=[],oo:Observation[]=[],bb:BodyRevision[]=[];
 if(Array.isArray(raw?.items)){
  for(const i of raw.items){
   try{
    if(!i?.id||ii.some(x=>x.id===i.id))throw Error("Duplicate IEM id");
    const m=await restoreMeasurement(i.measurement);validateMeasurement(m);
    const r=registry.find(x=>x.id===i.referenceId);if(!r)throw Error("Unknown reference");
    target(r,i.controls,i.basis);
    if(!isPilot(i.basis)&&!isSeven(i.basis))throw Error("Unsupported basis");
    const c=await inspectEnvironment(i.environment??null,r,m,i.review);
    if(i.anchor&&!equalAnchor(i.anchor,c.anchor))throw Error("Environment identity mismatch");
    if(i.review&&!compatibility(r,m,i.review).eligible)throw Error("Review mismatch");
    const calibrations=(i.calibrations??[]);if(!Array.isArray(calibrations)||calibrations.length>50)throw Error("Invalid calibration drafts");
    const saved=calibrations.map((v:any)=>{if(v.binding?.iemId!==i.id)throw Error("Calibration IEM mismatch");return restoreCalibration(v,v.binding)});
    const draftAnchor=await ownerDraftAnchor(i.id,r,m,i.ownerDraft);
    ii.push({...i,measurement:m,anchor:c.anchor,draftAnchor,controls:migrateSeven(i.controls),basis:sevenBasis,calibrations:saved,activeCalibrationId:saved.some(v=>v.id===i.activeCalibrationId)?i.activeCalibrationId:null});
   }catch(e){bad.push({kind:"item",id:typeof i?.id==="string"?i.id:undefined,error:String(e),raw:i})}
  }
 }else if(raw?.items!==undefined){bad.push({kind:"items",error:"Invalid items array",raw:raw.items})}
 if(Array.isArray(raw?.sounds)){
  for(const v of raw.sounds){
   try{
    const p=await restoreProfile(JSON.stringify(v.profile),registry);
    if(typeof v.name!=="string"||!v.name.trim()||ss.some(x=>x.profile.id===p.id)||(!isPilot(p.basis)&&!isSeven(p.basis)))throw Error("Invalid preference");
    if(v.anchor&&(v.anchor.referenceId!==p.referenceId||v.anchor.referenceHash!==p.referenceHash||!ii.some(i=>equalAnchor(v.anchor,i.anchor))))throw Error("Missing or mismatched anchor record");
    ss.push({name:v.name,profile:p,anchor:v.anchor??null});
   }catch(e){bad.push({kind:"sound",id:typeof v?.profile?.id==="string"?v.profile.id:undefined,error:String(e),raw:v})}
  }
 }
 for(const [kind,arr] of [["observation",raw?.observations??[]],["bodyRevision",raw?.bodyRevisions??[]]] as const){
  if(!Array.isArray(arr)){bad.push({kind,error:"Invalid array",raw:arr});continue}
  for(const v of arr){
   try{
    if(kind==="observation"){const o=await restoreObservation(v,registry);if(oo.some(x=>x.id===o.id))throw Error("Duplicate observation");oo.push(o)}
    else{const b=await restoreBody(v,registry);if(bb.some(x=>x.id===b.id))throw Error("Duplicate experimental revision");bb.push(b)}
   }catch(e){bad.push({kind,id:typeof v?.id==="string"?v.id:undefined,error:String(e),raw:v})}
  }
 }
 return {ii,ss,oo,bb,bad};
}
