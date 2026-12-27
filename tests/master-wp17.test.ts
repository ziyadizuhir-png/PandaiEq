import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {fit} from "../src/dsp/optimizer.ts";
import {response,logGrid} from "../src/dsp/biquad.ts";
import {loadRegistry} from "../src/domain/registry.ts";
import {compose,initial,pilot,sevenBasis,sevenInitial,target,targetGrid,trainingGrid,validationGrid,makeProfile,restoreProfile} from "../src/domain/target.ts";
import {bodyCompose,bodyTarget,bodyProfile,restoreBody} from "../src/domain/experiment.ts";
import {captureFit,compareRealized} from "../src/domain/realization.ts";
import {draftObservation,restoreObservation,estimatePreference,estimatePersonalPreference} from "../src/domain/preference-learning.ts";
import {prepareTrial,finishTrial} from "../src/domain/blind.ts";
import type {Filter} from "../src/dsp/biquad.ts";
import type {Six,Seven} from "../src/domain/target.ts";
import type {QualifiedSample} from "../src/domain/preference-learning.ts";
const refs=await loadRegistry(p=>readFile(p,"utf8")),r=refs[0];
const rig={family:"5128",fixture:"synthetic",calibration:"test",representation:"raw",baselineHash:null,transformHistory:"raw"} as const;
const m={curve:r.curve,rig,model:"synthetic",source:"fixture",channel:"linked",seal:"ok",fit:"test",uncertainty:[]} as const;
const review={referenceId:r.id,hash:r.curve.hash,rig,note:"synthetic",personalAttestation:true as const},anchor={environmentHash:"a".repeat(64),referenceId:r.id,referenceHash:r.curve.hash};
const o={fs:48000,slots:10,mixed:false,budget:6500};
const rows=(k:Filter,f:readonly number[])=>response([k],f,o.fs).map((desired,i)=>({f:f[i],desired,p:0,eligible:true,forbidden:false,weight:1}));
test("WP17 isolated early-triage 800 and 7500 Hz, no forced unsafe filter",()=>{
 for(const [fc,g,q] of [[800,1.5,1],[7500,2,1.5]]){
  const k={kind:"PK",fc,g,q} as const,a=rows(k,trainingGrid()),b=rows(k,validationGrid());
  const empty=fit(a,b,{...o,slots:0}),v=fit(a,b,o);
  assert(!empty.triage);assert(v.filters.length>0&&v.filters.length<=10&&v.triage&&v.feasible&&v.metrics.wrms<empty.metrics.wrms);
  console.log("WP17 early triage",JSON.stringify({fc,emptyWrms:empty.metrics.wrms,wrms:v.metrics.wrms,peakResidual:v.metrics.max,filters:v.filters.length,runtimeMs:v.runtimeMs,preamp:v.headroom.preampDb}));
  const forbidden=a.map(x=>({...x,forbidden:true})),forbiddenDense=b.map(x=>({...x,forbidden:true}));
  assert.equal(fit(forbidden,forbiddenDense,o).filters.length,0);
 }
});
test("six controls and Body: quantized fit delta tracked, zero bank abstention, production unchanged",async()=>{
 const ctx={iemId:"test",measurementHash:r.curve.hash,anchor,basisVersion:pilot.version,calibrationBinding:null,fs:48000,requestId:"base"};
 const get=async(z:Six,requestId:string)=>{const a=compose(r,m as any,z,pilot,review,trainingGrid()),b=compose(r,m as any,z,pilot,review,validationGrid()),v=fit(a,b,o);return captureFit({...ctx,requestId},v,compose(r,m as any,z,pilot,review,targetGrid))};
 const a=await get(initial,"base");assert.equal(a.bank.length,0);
 for(let i=0;i<6;i++){const z=initial.map((x,j)=>x+(j===i?(i===0?.1:.5):0)) as unknown as Six,b=await get(z,"step"+i),d=compareRealized(a,b);assert(b.bank.length<=10);console.log("Pilot step",JSON.stringify({i,filters:b.bank.length,triage:b.triage,realized:d.centeredPeakDb,reason:d.reason}));assert(d.valid||d.reason==="Tiada perubahan EQ terhasil."||d.reason==="Fit not eligible")}
 assert.equal(compareRealized(a,a).reason,"Tiada perubahan EQ terhasil.");
 assert.throws(()=>compareRealized(a,{...a,fs:44100}));
 const body=fit(bodyCompose(r,m as any,initial,1.5,review,trainingGrid()),bodyCompose(r,m as any,initial,1.5,review,validationGrid()),o);assert(body.filters.length>0&&body.filters.length<=10);
 const p=await bodyProfile(r,initial,0);assert.deepEqual(bodyTarget(r,initial,0),target(r,initial));assert.equal(targetGrid.length,480);
 assert.deepEqual(await restoreBody(p,refs),p);await assert.rejects(restoreBody({...p,controls:[...initial,2]},refs));await assert.rejects(restoreProfile(JSON.stringify(p),refs));
 const legacy=await makeProfile(r,initial,pilot);assert.deepEqual(await restoreProfile(JSON.stringify(legacy),refs),legacy);
});
test("observation and blind pair: stale/same fit, restore tampering and audible gate",async()=>{
 const ctx={iemId:"test",measurementHash:r.curve.hash,anchor,basisVersion:pilot.version,calibrationBinding:null,fs:48000,requestId:"base"};
 async function get(z:Six,id:string){return captureFit({...ctx,requestId:id},fit(compose(r,m as any,z,pilot,review,trainingGrid()),compose(r,m as any,z,pilot,review,validationGrid()),o),compose(r,m as any,z,pilot,review,targetGrid))}
 const a=await get(initial,"a"),z=[-1,0,1.5,0,0,0] as const,b=await get(z,"b");
 const obs=await draftObservation(r,z,b,{profileRevision:null,deviceGroup:"model A",unitId:"test",excerptHash:null,consent:true});assert(!obs.qualified);assert.deepEqual(await restoreObservation(obs,refs),obs);
 await assert.rejects(restoreObservation({...obs,qualified:true},refs));await assert.rejects(restoreObservation({...obs,controls:initial},refs));
 const match={eligible:true,residual:.05,authorized:false as const};await assert.rejects(prepareTrial(a,a,"c".repeat(64),match));
 const t=await prepareTrial(a,b,"c".repeat(64),match,null,.2),repeat=await prepareTrial(a,b,"c".repeat(64),match,t.id,.8);assert.equal(t.ordered[0],repeat.ordered[1]);
 const e={mode:"synthetic" as const,eligible:false,trialId:t.id,excerptHash:t.excerptHash,matchHash:t.matchHash,heard:t.pair,currentPair:t.pair};
 assert.throws(()=>finishTrial(t,"A","high",e));assert(!finishTrial(t,"skip","low",e).qualified);
 assert.throws(()=>finishTrial(t,"B","high",{...e,eligible:true,heard:[a.identity]}));
 // Audio availability must not qualify otherwise identical unverified human evidence.
 assert.throws(()=>finishTrial(t,"A","high",{...e,mode:"owner",eligible:true}));
 // Synthetic lifecycle only, not a human observation.
 assert.equal(finishTrial(t,"tie","high",{...e,eligible:true}).selected,null);
});
test("robust equal device contributions, strata, holdout, drift and abstention (synthetic only)",()=>{
 let n=0;const s=(group:string,bass:number,extra:Partial<QualifiedSample>={}):QualifiedSample=>({id:String(++n),at:new Date(1700000000000+n*1000).toISOString(),anchor,basisVersion:"pilot-v1",deviceGroup:group,unitId:group+"-unit",controls:[-1,bass,0,0,0,0],consent:true,qualification:"synthetic",repeatable:true,contaminated:false,...extra});
 const many=[...Array.from({length:20},()=>s("A",6)),s("B",1),s("B",1),s("C",2),s("C",2),s("D",12,{contaminated:true}),s("X",12,{anchor:{...anchor,environmentHash:"b".repeat(64)}}),s("Body",12,{basisVersion:"body-experiment-v1"})];
 const v=estimatePreference(r,anchor,many);assert.equal(v.candidate?.[1],2);assert.equal(v.groups,3);assert.equal(v.count,24);assert.equal(v.autoApply,false);
 assert.equal(estimatePreference(r,anchor,many,"runtime-owner").candidate,null);
 assert.equal(estimatePreference(r,anchor,[s("A",2,{qualification:"runtime-owner"})],"runtime-owner").candidate,null);
 const single=estimatePreference(r,anchor,[s("S",2)]);assert.equal(single.groups,1);assert.equal(single.status,"candidate-only");
 const drift=estimatePreference(r,anchor,[s("A",0),s("A",6),s("B",0),s("B",0)]);assert(drift.status==="candidate-only"&&drift.byDevice[0].driftDb!>0);
 console.log("Synthetic learning",JSON.stringify({groups:v.groups,qualified:v.count,dispersion:v.status==="candidate-only"?v.dispersion:null,byDevice:v.status==="candidate-only"?v.byDevice:null}));
});
test("native Auto EQ and portable metadata, explicit draft review and separate preamp",async()=>{
 const {prepareNativeAutoEq,portableFiles,diagnosticPEQ}=await import("../src/domain/portable.ts");
 const z=[-1,1,0,0,0,0] as const,p=await makeProfile(r,z),sound={profile:p,name:"owner draft",anchor};
 const files=await portableFiles(r,p,anchor);assert.equal(files.metadata.targetHash,p.targetHash);assert.equal(files.txt.trim().split("\n").length,480);assert.equal(files.csv.trim().split("\n").length,480);
 const a=await prepareNativeAutoEq(sound,anchor,r,m as any,review,true);assert(!a.autoApply&&a.calibration===null);
 await assert.rejects(prepareNativeAutoEq(sound,{...anchor,environmentHash:"b".repeat(64)},r,m as any,review,true));
 await assert.rejects(prepareNativeAutoEq(sound,anchor,r,m as any,review,false));
 const v=fit(compose(r,m as any,z,pilot,review,trainingGrid()),compose(r,m as any,z,pilot,review,validationGrid()),o);
 const snapshot=await captureFit({iemId:"new",measurementHash:m.curve.hash,anchor,basisVersion:"pilot-v1",calibrationBinding:null,fs:48000,requestId:"new"},v,a.desired);
 const d=diagnosticPEQ(snapshot);assert(d.filterCount<=10&&d.comparisonGain===null&&!d.hardwareValidated&&d.preampDb<=0);
});
test("Body=0 parity on both native references and nonidentity correction realization",async()=>{
 const {parseFR}=await import("../src/domain/fr.ts"),{renderText}=await import("../src/domain/target.ts"),{compareExperimentalBody}=await import("../src/domain/realization.ts");
 for(const ref of refs) assert.deepEqual(bodyTarget(ref,[-.6,2,-1,.5,1,-.5],0),target(ref,[-.6,2,-1,.5,1,-.5]));
 const curve=await parseFR(renderText(r.curve.hz,r.curve.db.map((v,i)=>v+response([{kind:"PK",fc:1100,q:1,g:2}], [r.curve.hz[i]])[0])));
 const measured={...m,curve};
 const ctx={iemId:"nonidentity",measurementHash:curve.hash,anchor,basisVersion:"pilot-v1",calibrationBinding:null,fs:48000,requestId:"native"};
 const get=async(z:Six,g?:number)=>{
  const make=(f:readonly number[])=>g===undefined?compose(r,measured as any,z,pilot,review,f):bodyCompose(r,measured as any,z,g,review,f);
  return captureFit({...ctx,basisVersion:g===undefined?"pilot-v1":"body-experiment-v1"},fit(make(trainingGrid()),make(validationGrid()),o),make(targetGrid))
 };
 const a=await get(initial),b=await get([-1,0,.5,0,0,0]),c=await get(initial,1.5);
 assert(a.bank.length>0&&b.bank.length<=10&&c.bank.length<=10);
 const d=compareRealized(a,b),e=compareExperimentalBody(a,c);assert(e.experimental&&!e.learningEligible);assert.throws(()=>compareRealized(a,c));
 const s7=await captureFit({...ctx,basisVersion:sevenBasis.version,requestId:"seven"},fit(compose(r,measured as any,sevenInitial,sevenBasis,review,trainingGrid()),compose(r,measured as any,sevenInitial,sevenBasis,review,validationGrid()),o),compose(r,measured as any,sevenInitial,sevenBasis,review,targetGrid));
 const e7=compareExperimentalBody(s7,c);assert(e7.experimental&&!e7.learningEligible&&e7.valid);assert.throws(()=>compareRealized(s7,c));
 console.log("Nonidentity comparison",JSON.stringify({deltaDb:d.centeredPeakDb,valid:d.valid,bodyDeltaDb:e.centeredPeakDb,bodyValid:e.valid,sevenBodyDeltaDb:e7.centeredPeakDb}));
});

test("Seven-control personal learning: equal device weighting, isolation, deduplication, binding and restored candidate",async()=>{
 const build=async(unitId:string,body:number,idx:number,domain=anchor)=>{
  const z=[-1,0,0,body,0,0,0] as Seven,mm={...m,model:unitId};
  const f=await captureFit({iemId:unitId,measurementHash:r.curve.hash,anchor:domain,basisVersion:sevenBasis.version,calibrationBinding:null,fs:48000,requestId:String(idx)},fit(compose(r,mm as any,z,sevenBasis,review,trainingGrid()),compose(r,mm as any,z,sevenBasis,review,validationGrid()),o),compose(r,mm as any,z,sevenBasis,review,targetGrid));
  return draftObservation(r,z,f,{profileRevision:null,unitId,deviceGroup:unitId,excerptHash:null,consent:true})
 };
 const a=await build("A",3,1),b=await build("B",0,2),c=await build("C",1,3),other=await build("D",3,4,{...anchor,environmentHash:"b".repeat(64)});
 const extra=await build("A",2,5),dup=await build("A",3,6),obs=[a,b,c,other,extra,dup,a];
 const bindings=[a,b,c,other].map(o=>({unitId:o.unitId,measurementHash:o.measurementHash,anchor:o.anchor}));
 const v=estimatePersonalPreference(r,anchor,obs,bindings);
 assert.equal(v.candidate?.[3],1);assert.equal(v.groups,3);assert.equal(v.count,4);assert.equal(v.autoApply,false);
 assert.equal(estimatePersonalPreference(r,anchor,obs,[]).candidate,null);
 assert.equal(estimatePersonalPreference(r,anchor,[other],bindings).candidate,null);
 assert.deepEqual(await restoreObservation(a,refs),a);
 assert.throws(()=>estimatePersonalPreference(r,anchor,[a,{...extra,deviceGroup:"different"}],bindings));
 assert.equal((await makeProfile(r,v.candidate!,sevenBasis)).targetHash.length,64);
});
