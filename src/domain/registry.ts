import {parseFR,freeze,validateRig,sameRig,validateMeasurement,bandOffset} from "./fr.ts";
import type {Curve,Rig,Measurement,RigFamily} from "./fr.ts";
import {requireThat} from "../dsp/biquad.ts";
export type Reference={id:string;revision:1;curve:Curve;family:RigFamily;tilt:number;includedBass:{fc:number;gain:number;slope:null};rights:string;source:string;autoCorrectionEligible:false};
export type Review={referenceId:string;hash:string;rig:Rig;note:string;personalAttestation:true};
export async function loadRegistry(read:(path:string)=>Promise<string>):Promise<readonly Reference[]>{
 const root="references/jm1-df-pilot-v1/",m=JSON.parse(await read(root+"manifest.json"));
 requireThat(m.schemaVersion===1&&m.tiltAlreadyIncludedDbPerOctave===-1&&m.bassAlreadyIncluded.fcHz===105&&m.bassAlreadyIncluded.gainDb===2&&m.curves.length===2,"Unknown reference manifest");
 const out:Reference[]=[];
 for(const row of m.curves){
   const family=row.rigDeclared==="B&K 5128"?"5128":row.rigDeclared==="711-type"?"711":null;
   requireThat(family&&row.id==="jm1-df-pilot-v1-"+family&&row.path==="jm1-df-"+family+"-tilt-n1-b105-p2.txt"&&row.autoCorrectionEligible===false,"Unexpected reference");
   const curve=await parseFR(await read(root+row.path));
   requireThat(curve.hash===row.sha256&&curve.hz.length===480&&curve.hz[0]===20&&curve.hz.at(-1)===row.sourceCoverageHz[1],"Registry hash/coverage mismatch");
   out.push(freeze({id:row.id,revision:1,curve,family,tilt:-1,includedBass:{fc:105,gain:2,slope:null},rights:row.rights,source:m.source,autoCorrectionEligible:false}));
 }
 requireThat(new Set(out.map(x=>x.family)).size===2,"Duplicate reference rig");
 return freeze(out);
}
export function compatibility(r:Reference,m:Measurement,review?:Review){
 validateMeasurement(m);
 if(!validateRig(m.rig)||m.rig.family!==r.family)return {eligible:false,reason:"Unknown/incompatible measurement rig"};
 if(m.channel!=="linked"||m.seal!=="ok"||!m.fit.trim())return {eligible:false,reason:"Linked measurement and documented fit/seal required"};
 if(bandOffset(m.curve,500,2000)===null)return {eligible:false,reason:"Missing alignment band"};
 // Registry source is unverified. Only explicitly reviewed, personal offline DRAFT calculations.
 if(!review||review.personalAttestation!==true||review.referenceId!==r.id||review.hash!==r.curve.hash||!review.note.trim()||!sameRig(review.rig,m.rig))return {eligible:false,reason:"Reference provenance unresolved; manual matched-domain evidence required"};
 return {eligible:true,reason:"Owner-attested domain; experimental offline only, not verified auto-correction"};
}
