// Native-domain manual target application, never automatic across environments.
import {equalAnchor} from "./environment.ts";
import type {Anchor,ManualSound} from "./environment.ts";
import {restoreProfile,pilot,isSeven,target,targetGrid,renderText,compose} from "./target.ts";
import type {Reference,Review} from "./registry.ts";
import type {Measurement} from "./fr.ts";
import {sha,freeze} from "./fr.ts";
import {requireThat,quantize,headroom,shelfQ} from "../dsp/biquad.ts";
import type {RealizedFit} from "./realization.ts";
export async function prepareNativeAutoEq(source:ManualSound,destination:Anchor|null,r:Reference,m:Measurement,review:Review|undefined,consent:boolean){
 requireThat(consent===true&&destination&&equalAnchor(source.anchor,destination),"Compatible native target and explicit consent required");
 const p=await restoreProfile(JSON.stringify(source.profile),[r]);
 requireThat(destination.referenceId===r.id&&destination.referenceHash===r.curve.hash&&(JSON.stringify(p.basis)===JSON.stringify(pilot)||isSeven(p.basis)),"Pilot reference identity mismatch");
 const desired=compose(r,m,p.controls,p.basis,review,targetGrid);
 return freeze({profile:p,anchor:destination,desired,measurementHash:m.curve.hash,calibration:null,autoApply:false as const,status:"native manual draft" as const});
}
export async function portableFiles(r:Reference,p:ManualSound["profile"],anchor:Anchor|null){
 const validated=await restoreProfile(JSON.stringify(p),[r]);
 requireThat(!anchor||(anchor.referenceId===r.id&&anchor.referenceHash===r.curve.hash),"Target anchor mismatch");
 const y=target(r,validated.controls,validated.basis),txt=renderText(targetGrid,y),csv=renderText(targetGrid,y,",");
 return freeze({txt,csv,metadata:{schema:3,name:"Manual target",profile:validated,anchor,basisVersion:p.basis.version,grid:{version:"log48-v1",points:480},coverageHz:[20,20000],normalization:"reference 1 kHz before preference",validationStatus:"manual-experimental",targetHash:await sha(txt),csvHash:await sha(csv),autoApply:false as const,calibration:null}});
}
export function diagnosticPEQ(f:RealizedFit){
 requireThat(f.feasible&&f.bank.length<=10,"Current feasible numerical draft required");
 const k=f.bank.map(quantize),gain=headroom(k,f.fs);
 requireThat(gain.poleRadius<1&&gain.preampDb>=-40,"Unsafe draft");
 return freeze({schema:1,status:"diagnostic-only",hardwareValidated:false,fitIdentity:f.identity,bankHash:f.bankHash,fs:f.fs,measurementHash:f.measurementHash,anchor:f.anchor,preampDb:gain.preampDb,filterCount:k.length,filters:k,shelfConvention:"RBJ S; not hardware Q",localResidual:f.localResidual,comparisonGain:null});
}
export function equalizerAPO(f:RealizedFit):string{
 requireThat(f.feasible&&f.bank.length<=10,"Current feasible numerical draft required");
 const k=f.bank.map(quantize),gain=headroom(k,f.fs);
 requireThat(gain.poleRadius<1&&gain.preampDb>=-40,"Unsafe draft");
 const lines=[
  "# Pandai EQ — EXPERIMENTAL draft (not hardware validated)",
  `# Fit: ${f.identity} | fs: ${f.fs} Hz | Filters: ${k.length}/10 | Triage: ${f.triage?"pass":"approximate"}`,
  "# Preamp from combined EQ response (not playback gain); shelves converted from RBJ S to Q via shelfQ(g, S)",
  `Preamp: ${gain.preampDb.toFixed(2)} dB`,
  ...k.map((b,i)=>{
   const q=b.kind==="PK"?b.q:shelfQ(b.g,b.s);
   return `Filter ${i+1}: ON ${b.kind} Fc ${b.fc.toFixed(2)} Hz Gain ${b.g.toFixed(2)} dB Q ${q.toFixed(2)}`;
  })
 ];
 return lines.join("\n")+"\n";
}
