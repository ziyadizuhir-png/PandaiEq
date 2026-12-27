import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {activateOwnerTesting,ownerTestingActive,revokeOwnerTesting,normalizePCM} from "../src/audio/owner.ts";
import {verifyAudioGate} from "../src/audio/offline.ts";
import {loadRegistry,compatibility} from "../src/domain/registry.ts";
import {ownerDraftAnchor,ownerDraftEligibility} from "../src/domain/owner-draft.ts";
import {compose,initial,pilot,targetGrid} from "../src/domain/target.ts";
import {stimulus} from "../src/audio/stimulus.ts";
import {prepareTrial,finishOwnerTrial} from "../src/domain/blind.ts";
import {captureFit} from "../src/domain/realization.ts";
import {fit} from "../src/dsp/optimizer.ts";
import {saveOwnerFeedback,readOwnerFeedback} from "../src/domain/owner-feedback.ts";
const refs=await loadRegistry(p=>readFile(p,"utf8")),r=refs[0];
const m={curve:r.curve,rig:{family:r.family,representation:"raw",fixture:"",calibration:"",baselineHash:null,transformHistory:""},model:"test",source:"local",channel:"linked",seal:"ok",fit:"declared",uncertainty:[]} as const;
const d={schema:1,family:r.family,raw:true,referenceHash:r.curve.hash,assumption:"owner-declared-compatible"} as const;
test("Owner session explicitly activated, nonserializable and revocable; audio available independently of scientific qualification",()=>{
 assert.throws(()=>activateOwnerTesting(false));const s=activateOwnerTesting(true);
 assert(ownerTestingActive(s));assert(!ownerTestingActive({...s}));revokeOwnerTesting(s);assert(!ownerTestingActive(s));assert(verifyAudioGate().enabled&&verifyAudioGate().runtimeChecksRequired&&!verifyAudioGate().scientificQualificationEnabled)
});
test("Owner declared FR draft, per-item identity, no provenance bypass for automatic eligibility",async()=>{
 assert(ownerDraftEligibility(r,m as any,d).eligible);assert(!compatibility(r,m as any).eligible);
 assert(!ownerDraftEligibility(refs[1],m as any,d).eligible);
 assert(!ownerDraftEligibility(r,{...m,seal:"leak"} as any,d).eligible);
 assert(!ownerDraftEligibility(r,{...m,rig:null} as any,d).eligible);
 assert(!ownerDraftEligibility(r,{...m,rig:{...m.rig,representation:"compensated"}} as any,d).eligible);
 assert(!ownerDraftEligibility(r,m as any,{...d,referenceHash:"bad"}).eligible);
 const a=await ownerDraftAnchor("a",r,m as any,d),b=await ownerDraftAnchor("b",r,m as any,d);assert(a&&b&&a.environmentHash!==b.environmentHash);
 const rows=compose(r,m as any,initial,pilot,undefined,targetGrid,d);
 assert(rows.every(x=>Math.abs(x.desired)<1e-8));assert.throws(()=>compose(r,m as any,initial,pilot,undefined,targetGrid))
});
test("Decoded peaks only attenuate, tone cap/ramps/duration at all supported rates",()=>{
 assert.deepEqual(normalizePCM([new Float32Array([0,-2,1])]),{peak:2,scale:.5});assert.throws(()=>normalizePCM([new Float32Array([NaN])]));
 for(const fs of [44100,48000,96000])for(const kind of ["step","warble","sweep"] as const){const p=stimulus(kind,1000,fs,.75,.02);assert.equal(p.pcm.length,Math.round(fs*.75));assert.equal(p.pcm[0],0);assert(Math.abs(p.pcm.at(-1)!)<1e-8);assert(p.pcm.every(v=>Math.abs(v)<=.020001));assert.equal(p.minimumRestSeconds,2)}
});
test("Owner blind vote requires both current checked identities, never joins qualified observation path",async()=>{
 const anchor=(await ownerDraftAnchor("x",r,m as any,d))!,ctx={iemId:"x",measurementHash:r.curve.hash,anchor,basisVersion:"pilot-v1",calibrationBinding:null,fs:48000,requestId:"a"};
 const get=async(z:typeof initial,requestId:string)=>{const rows=compose(r,m as any,z,pilot,undefined,targetGrid,d);return captureFit({...ctx,requestId},fit(rows,rows,{fs:48000,slots:10,mixed:false,budget:6500}),rows)};
 const a=await get(initial,"a"),b=await get([-1,0,1.5,0,0,0],"b");
 const pair=await prepareTrial(a,b,"b".repeat(64),{eligible:true,residual:.05,authorized:false},null,.8,true);
 assert.throws(()=>finishOwnerTrial(pair,"A","low",[a.identity],pair.pair));assert.throws(()=>finishOwnerTrial(pair,"B","high",pair.pair,[a.identity]));
 assert(!finishOwnerTrial(pair,"B","medium",pair.pair,pair.pair).qualified);assert.equal(finishOwnerTrial(pair,"tie","high",pair.pair,pair.pair).selected,null)
});
test("Feedback journal bounded, separate and unqualified",()=>{
 const map=new Map<string,string>(),storage={getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>map.set(k,v)} as Storage;
 const v={schema:1,at:"2026-12-27",feature:"Playback stability",outcome:"Pass",qualified:false,comment:"test",diagnostics:{sampleRate:48000,softwareChecked:true,fitFeasible:true,fitTriage:false,bands:1,rig:"5128",basis:"pilot-v1",comparison:null,state:"muted",volume:.25,physicalOutputValidated:false}} as const;
 saveOwnerFeedback(storage,v);assert.deepEqual(readOwnerFeedback(storage),[v]);assert.throws(()=>saveOwnerFeedback(storage,{...v,qualified:true} as any))
});
test("Calibration local preservation continues joint fit beyond global triage without relaxing it",async()=>{
 const {makeCalibration}=await import("../src/domain/calibration.ts"),{pairedCalibration}=await import("../src/dsp/calibration-fit.ts"),{trainingGrid,validationGrid}=await import("../src/domain/target.ts");
 const anchor=(await ownerDraftAnchor("x",r,m as any,d))!;
 for(const fs of [44100,48000,96000]){
  const bind={iemId:"x",measurementHash:r.curve.hash,environmentHash:anchor.environmentHash,referenceId:r.id,referenceHash:r.curve.hash,fit:"declared",seal:"ok",fs} as const;
  const record=makeCalibration(bind,"baseline","Peak",[{lo:2400,center:3000,hi:3700,cut:-2,reseated:false},{lo:2400,center:3000,hi:3700,cut:-1.5,reseated:true}]);
  const z=[-1,0,1.5,0,0,0] as const;
  const p=pairedCalibration(compose(r,m as any,z,pilot,undefined,trainingGrid(),d),compose(r,m as any,z,pilot,undefined,validationGrid(),d),{fs,slots:10,mixed:false,budget:6500},record,bind);
  assert(p.off.triage&&p.on.triage&&p.on.feasible&&p.on.filters.length<=10&&!p.preservation.conflict&&p.preservation.maxDb<=.5&&p.preservation.cutRetained);
  console.log("Owner calibration synthetic",JSON.stringify({fs,off:p.off.filters.length,on:p.on.filters.length,localResidual:p.preservation.maxDb,centerResidual:p.preservation.centerErrorDb}))
 }
});
