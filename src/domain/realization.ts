// Quantized response identity, not a claim of perceptual difference or playback.
import {response,quantize,requireThat} from "../dsp/biquad.ts";
import {sha,freeze} from "./fr.ts";
import {targetGrid} from "./target.ts";
import type {Sample} from "./target.ts";
import type {FitResult} from "../dsp/optimizer.ts";
import type {Anchor} from "./environment.ts";
import type {Filter} from "../dsp/biquad.ts";
export type FitContext={iemId:string;measurementHash:string;anchor:Anchor;basisVersion:string;calibrationBinding:string|null;fs:number;requestId:string};
export type RealizedFit=Readonly<FitContext & {identity:string;bankHash:string;bank:Filter[];requested:number[];realized:number[];triage:boolean;feasible:boolean;localResidual:number}>;
export async function captureFit(context:FitContext,fit:FitResult,rows:readonly Sample[]):Promise<RealizedFit>{
 requireThat(rows.length===targetGrid.length&&rows.every((r,i)=>r.f===targetGrid[i]&&Number.isFinite(r.desired))&&fit.filters.length<=10,"Invalid realized fit");
 const bank=fit.filters.map(quantize),bankHash=await sha(JSON.stringify([context.fs,bank]));
 const requested=rows.map(r=>r.desired),realized=response(bank,targetGrid,context.fs);
 const localResidual=Math.max(...requested.map((v,i)=>Math.abs(v-realized[i])));
 const {requestId:_,...semantic}=context;
 return freeze({...context,identity:await sha(JSON.stringify([semantic,bankHash,requested])),bankHash,bank,requested,realized,triage:fit.triage,feasible:fit.feasible,localResidual});
}
function compare(a:RealizedFit,b:RealizedFit,experimental:boolean,owner=false){
 const context=(v:RealizedFit)=>JSON.stringify([v.iemId,v.measurementHash,v.anchor,experimental?null:v.basisVersion,v.calibrationBinding,v.fs]);
 requireThat(context(a)===context(b),"Incompatible fit context");
 const requested=b.requested.map((v,i)=>v-a.requested[i]),realized=b.realized.map((v,i)=>v-a.realized[i]);
 const mean=realized.reduce((s,v)=>s+v,0)/realized.length,centered=realized.map(v=>v-mean);
 const peak=Math.max(...centered.map(Math.abs)),localResidual=Math.max(...requested.map((v,i)=>Math.abs(v-realized[i])));
 const reason=!a.feasible||!b.feasible||!owner&&(!a.triage||!b.triage)?"Fit not eligible":a.bankHash===b.bankHash||peak<=1e-6?"Tiada perubahan EQ terhasil.":null;
 return freeze({a:a.identity,b:b.identity,bankHashes:[a.bankHash,b.bankHash],fs:a.fs,anchor:a.anchor,basisVersion:a.basisVersion,destinationBasis:b.basisVersion,experimental,learningEligible:false as const,requested,realized,centeredPeakDb:peak,localResidual,triage:[a.triage,b.triage],valid:reason===null,reason});
}

export const compareRealized=(a:RealizedFit,b:RealizedFit)=>compare(a,b,false);
export function compareExperimentalBody(a:RealizedFit,b:RealizedFit){
 requireThat((a.basisVersion==="pilot-v1"||a.basisVersion==="tune-seven-v1")&&b.basisVersion==="body-experiment-v1","Only explicit experimental comparison");
 return compare(a,b,true)
}

// An approximation may be listened to experimentally, never qualified.
export const compareOwnerRealized=(a:RealizedFit,b:RealizedFit)=>compare(a,b,false,true);
