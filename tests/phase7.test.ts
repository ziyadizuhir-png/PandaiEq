import test from "node:test";
import assert from "node:assert/strict";
import {shoulders,estimateShape,makeCalibration,restoreCalibration,draftCorrection} from "../src/domain/calibration.ts";
import {pairedCalibration} from "../src/dsp/calibration-fit.ts";
import {response,logGrid} from "../src/dsp/biquad.ts";
import {stimulus} from "../src/audio/stimulus.ts";
const bind={iemId:"unit-A",measurementHash:"a".repeat(64),environmentHash:"b".repeat(64),referenceId:"pilot",referenceHash:"c".repeat(64),fit:"unit A, tip M, ANC off",seal:"ok",fs:48000};
const [l,h]=shoulders(3000,2,48000),obs=[{lo:l,center:3000,hi:h,cut:-2,reseated:false},{lo:l,center:3000,hi:h,cut:-1.5,reseated:true}];
test("digital shoulder estimate, conservative cut and draft-only consistency",()=>{
 for(const fs of [44100,48000,96000]){
  const [lo,hi]=shoulders(6000,3,fs),k={kind:"PK" as const,fc:6000,q:3,g:-3};
  for(const v of response([k],[lo,hi],fs))assert.ok(Math.abs(v+1.5)<1e-9)
 }
 const e=estimateShape(obs,"Peak",48000);assert.equal(e.confidence,"simulated-consistent");assert.ok(e.shape?.kind==="PK"&&Math.abs(e.shape.q-2)<1e-6);assert.equal(e.shape?.g,-1.5);
 assert.equal(estimateShape(obs,"Dip",48000).shape,null);
 assert.equal(estimateShape([obs[0],{...obs[1],lo:4000,center:5000,hi:6000}],"Peak",48000).confidence,"inconsistent");
 assert.throws(()=>estimateShape([{...obs[0],cut:2}],"Peak",48000))
});
test("strict calibration identity, restore, no activation or transfer",()=>{
 const r=makeCalibration(bind,"baseline","Peak",obs);assert.deepEqual(restoreCalibration(JSON.parse(JSON.stringify(r)),bind),r);
 for(const change of [{iemId:"other"},{fit:"different tip"},{seal:"leak"},{referenceHash:"d".repeat(64)},{environmentHash:"d".repeat(64)},{fs:96000}])assert.throws(()=>restoreCalibration(r,{...bind,...change}));
 assert.throws(()=>restoreCalibration({...r,enabled:true},bind));assert.throws(()=>restoreCalibration({...r,musicValidated:true},bind));assert.ok(draftCorrection(r,bind,[3000])[0]<0)
});
test("paired calibration one joint bank, slider recomposition and preservation diagnostics",()=>{
 const r=makeCalibration(bind,"baseline","Peak",obs),grid=logGrid(241);
 for(const gain of [0,2]){
  const rows=grid.map(f=>({f,weight:1,desired:gain*Math.exp(-(Math.log2(f/1000)**2)),eligible:true,forbidden:false,p:0}));
  const v=pairedCalibration(rows,rows,{fs:48000,slots:10,mixed:false,budget:6500},r,bind);
  assert.ok(v.on.filters.length<=10&&v.off.filters.length<=10);assert.ok(Number.isFinite(v.preservation.maxDb));assert.equal(v.authorized,false)
 }
});
test("offline stepped/warble burst fades, finite cap and no authorization",()=>{
 for(const kind of ["step","warble"] as const){const s=stimulus(kind,6000,48000,.5,.02);assert.equal(s.pcm[0],0);assert.ok(Math.abs(s.pcm.at(-1)!)<1e-12);assert.ok(s.pcm.every(x=>Math.abs(x)<=.02+1e-8));assert.equal(s.minimumRestSeconds,2);assert.equal(s.playbackAuthorized,false)}
 assert.throws(()=>stimulus("step",1000,48000,2,.02));assert.throws(()=>stimulus("step",1000,48000,.5,1))
});
