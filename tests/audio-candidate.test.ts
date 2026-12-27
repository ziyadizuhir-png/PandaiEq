import {test} from "node:test";
import assert from "node:assert/strict";
import {candidateGain,validateNativeBank,validateLoop,loopSlice,assertPlaybackAllowed,BOUNDED_INPUT_CEILING_DB} from "../src/audio/native.ts";
import {renderPCM} from "../src/audio/offline.ts";
import type {Filter} from "../src/dsp/biquad.ts";
test("candidate bank rejects unsupported rate, slope, and >10 bands",()=>{
 const f:Filter={kind:"PK",fc:1000,g:3,q:1};
 assert.throws(()=>validateNativeBank([f],32000));
 assert.throws(()=>validateNativeBank([{kind:"LS",fc:100,g:3,s:.7}],48000));
 assert.throws(()=>validateNativeBank(Array(11).fill(f),48000));
 assert.doesNotThrow(()=>assertPlaybackAllowed(true));assert.throws(()=>assertPlaybackAllowed(false));
});
test("bounded-input candidate sample gain, high combined gain and noncertification",()=>{
 for(const fs of [44100,48000,96000]){
  const bank:Filter[]=Array.from({length:10},()=>({kind:"PK",fc:1500,g:3,q:1}));
  const plan=candidateGain(bank,fs);
  assert(plan.preampDb<=plan.nominalPreampDb&&plan.sampleBound<=10**(BOUNDED_INPUT_CEILING_DB/20)+1e-12);
  const x=Float32Array.from({length:8192},(_,i)=>Math.cos(i*2*Math.PI*1500/fs));
  const r=renderPCM(x,plan.bank,fs,plan.preampDb);
  assert(r.samplePeak<=plan.sampleBound+1e-6);
  assert.equal(plan.truePeakCertified,false);assert.equal(plan.playbackAuthorized,false);
  const neutral=candidateGain([],fs);
  assert(Math.abs(neutral.preampDb-BOUNDED_INPUT_CEILING_DB)<1e-6);
 }
});
test("loop indices reject invalid range and fade both boundaries",()=>{
 const x=Float32Array.from({length:48000},()=>.8),{lo,hi}=validateLoop(.2,.6,x.length,48000);
 const y=loopSlice(x,lo,hi,48000);assert.equal(y.length,19200);assert.equal(y[0],0);assert.equal(y.at(-1),0);assert.equal(x[lo],x[hi-1]);
 for(const [a,b] of [[.7,.2],[0,.1],[0,2],[-1,1],[NaN,1]])assert.throws(()=>validateLoop(a,b,x.length,48000));
});
