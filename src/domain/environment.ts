import {sha,freeze,validateRig,sameRig,parseFR} from "./fr.ts";
import type {Rig,Measurement} from "./fr.ts";
import type {Reference,Review} from "./registry.ts";
import {compatibility} from "./registry.ts";
import {restoreProfile,pilot,isSeven,target,targetGrid,renderText} from "./target.ts";
import type {Profile,Six} from "./target.ts";
export type Environment=Readonly<Rig & {schema:1;version:1;standard:string;simulator:string;pinna:string;database:string;procedure:string;operator:string;smoothing:string;level:string}>;
export type Anchor={environmentHash:string;referenceId:string;referenceHash:string};
export type ManualSound={profile:Profile;name:string;anchor:Anchor|null};
export type Observation={id:string;environmentHash:string;referenceHash:string;sessionId:string;controls:Six;consent:false;qualified:false};
const keys=["fixture","calibration","transformHistory","standard","simulator","pinna","database","procedure","operator","smoothing","level"] as const;
export async function fingerprint(e:Environment|null){
 if(!e||e.schema!==1||e.version!==1||!validateRig(e)||e.representation!=="raw"||keys.some(k=>typeof e[k]!=="string"||/^(unknown|n\/a|\?)?$/i.test(e[k].trim())))return null;
 return sha(JSON.stringify([1,e.family,"raw",...keys.map(k=>e[k].trim())]));
}
export async function inspectEnvironment(e:Environment|null,r:Reference,m:Measurement,review:Review|undefined){
 const h=await fingerprint(e);
 if(!h)return {state:"insufficient",anchor:null} as const;
 if(!sameRig(e,m.rig)||e!.family!==r.family)return {state:"incompatible",anchor:null} as const;
 const c=compatibility(r,m,review);
 if(!c.eligible)return {state:"insufficient",anchor:null} as const;
 return {state:"experimental",anchor:{environmentHash:h,referenceId:r.id,referenceHash:r.curve.hash}} as const;
}
export async function restoreMeasurement(m:Measurement){
 if(!m||typeof m.curve?.raw!=="string")throw Error("Missing measurement");
 const c=await parseFR(m.curve.raw);
 if(c.hash!==m.curve.hash)throw Error("Measurement hash mismatch");
 return {...m,curve:c};
}
export const equalAnchor=(a:Anchor|null,b:Anchor|null)=>!!a&&!!b&&a.environmentHash===b.environmentHash&&a.referenceId===b.referenceId&&a.referenceHash===b.referenceHash;
export async function projectSound(source:ManualSound,destination:Anchor,registry:readonly Reference[],consent:boolean){
 if(consent!==true||!source.anchor)throw Error("Experimental consent and source environment required");
 const p=await restoreProfile(JSON.stringify(source.profile),registry);
 if((!isSeven(p.basis)&&JSON.stringify(p.basis)!==JSON.stringify(pilot))||source.anchor.referenceId!==p.referenceId||source.anchor.referenceHash!==p.referenceHash||!/^[a-f0-9]{64}$/.test(source.anchor.environmentHash))throw Error("Source identity mismatch");
 const r=registry.find(x=>x.id===destination.referenceId&&x.curve.hash===destination.referenceHash);
 if(!r||!/^[a-f0-9]{64}$/.test(destination.environmentHash))throw Error("Destination identity mismatch");
 const y=target(r,p.controls,p.basis),txt=renderText(targetGrid,y);
 return freeze({schema:1,method:isSeven(p.basis)?"seven-v1":"six-v1",status:"Experimental target — perceptual equivalence not validated.",sourceRevision:p.id,source:source.anchor,destination,controls:p.controls,basis:p.basis,coverageHz:[20,20000],normalization:"reference 1 kHz before preference",uncertainty:"unknown",autoApply:false,calibration:null,txt,sha256:await sha(txt)});
}
