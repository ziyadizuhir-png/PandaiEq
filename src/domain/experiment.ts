// Research-only seven-control basis. Never passed to ordinary profile restore.
import {response,requireThat} from "../dsp/biquad.ts";
import {target,compose,pilot,targetGrid,renderText,validateControls} from "./target.ts";
import type {Six} from "./target.ts";
import type {Reference,Review} from "./registry.ts";
import type {OwnerDraft} from "./owner-draft.ts";
import type {Measurement} from "./fr.ts";
import type {Anchor} from "./environment.ts";
import {sha,freeze} from "./fr.ts";
export const bodyBasis="body-experiment-v1";
export const bodyControl=freeze({name:"Mid Body",kind:"PK" as const,fc:800,q:1,min:-3,max:3,step:.5,default:0});
export function bodyResponse(g:number,f:readonly number[]){
 requireThat(Number.isFinite(g)&&g>=-3&&g<=3&&Number.isInteger(g*2),"Invalid Mid Body gain");
 return g===0?f.map(()=>0):response([{kind:"PK",fc:800,q:1,g}],f,48000);
}
export function bodyTarget(r:Reference,z:Six,g:number,f:readonly number[]=targetGrid){
 const y=target(r,z,pilot,f),p=bodyResponse(g,f);return freeze(y.map((v,i)=>v+p[i]));
}
export function bodyCompose(r:Reference,m:Measurement,z:Six,g:number,review:Review|undefined,f:readonly number[],ownerDraft?:OwnerDraft){
 const rows=compose(r,m,z,pilot,review,f,ownerDraft),p=bodyResponse(g,f);
 return freeze(rows.map((v,i)=>({...v,p:v.p+p[i],desired:v.desired+p[i]})));
}
export async function bodyProfile(r:Reference,z:Six,g:number,parent:string|null=null,anchor:Anchor|null=null){
 validateControls(z,pilot);
 requireThat(!anchor||(anchor.referenceId===r.id&&anchor.referenceHash===r.curve.hash&&/^[a-f0-9]{64}$/.test(anchor.environmentHash)),"Experimental anchor mismatch");
 const txt=renderText(targetGrid,bodyTarget(r,z,g));
 return freeze({schema:1,kind:"research-only",basisVersion:bodyBasis,id:crypto.randomUUID(),parent,at:new Date().toISOString(),referenceId:r.id,referenceHash:r.curve.hash,rigFamily:r.family,anchor,grid:{version:"log48-v1",points:480},normalization:"reference 1 kHz before preference",controls:[...z,g],targetHash:await sha(txt),autoApply:false,learningEligible:false});
}
export async function restoreBody(raw:any,refs:readonly Reference[]){
 requireThat(raw?.schema===1&&raw.kind==="research-only"&&raw.basisVersion===bodyBasis&&raw.autoApply===false&&raw.learningEligible===false&&typeof raw.id==="string"&&Number.isFinite(Date.parse(raw.at))&&Array.isArray(raw.controls)&&raw.controls.length===7,"Invalid experimental profile");
 const r=refs.find(x=>x.id===raw.referenceId&&x.curve.hash===raw.referenceHash);requireThat(r,"Reference mismatch");
 requireThat(raw.rigFamily===r.family&&raw.grid?.version==="log48-v1"&&raw.grid.points===480&&raw.normalization==="reference 1 kHz before preference"&&(!raw.anchor||(raw.anchor.referenceId===r.id&&raw.anchor.referenceHash===r.curve.hash&&/^[a-f0-9]{64}$/.test(raw.anchor.environmentHash))),"Experimental metadata mismatch");
 const z=raw.controls.slice(0,6) as Six,g=raw.controls[6];
 requireThat(raw.targetHash===await sha(renderText(targetGrid,bodyTarget(r,z,g))),"Experimental target hash mismatch");
 return freeze({...raw,controls:[...z,g],autoApply:false as const,learningEligible:false as const});
}
