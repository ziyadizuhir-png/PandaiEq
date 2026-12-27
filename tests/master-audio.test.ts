import test from "node:test";
import assert from "node:assert/strict";
import {measureLoudness,kWeighting,intersampleProxy} from "../src/audio/loudness.ts";
import {compareFitted} from "../src/audio/comparison.ts";
import {verifyAudioGate} from "../src/audio/offline.ts";
test("K-weighted coefficients at 48k and 997 Hz calibration",()=>{
 const k=kWeighting(48000);assert(Math.abs(k[0][0]-1.53512485958697)<1e-10);assert(Math.abs(k[1][3]+1.99004745483398)<1e-10);
 for(const fs of [44100,48000,96000]){
 const x=Float32Array.from({length:fs*4},(_,i)=>Math.sin(2*Math.PI*997*i/fs));
 const a=measureLoudness([x],fs);const b=measureLoudness([x,x],fs);
 assert.ok(Math.abs(a.lkfs!+3.01)<.06,JSON.stringify({fs,a}));assert.ok(Math.abs(b.lkfs!-a.lkfs!-10*Math.log10(2))<1e-8);
 assert.equal(measureLoudness([new Float32Array(fs)],fs).lkfs,null)
 }
});
test("actual fitted loudness matching, short abstention and proxy status",()=>{
 const fs=48000,x=Float32Array.from({length:fs*3},(_,i)=>.2*(Math.sin(2*Math.PI*997*i/fs)+Math.sin(2*Math.PI*120*i/fs)));
 const v=compareFitted([x],fs,0,3,[[],[{kind:"PK",fc:997,q:1,g:3}]]);
 assert(v.eligible&&v.gain.every(g=>g<=1)&&v.residual<=.1);assert(!v.authorized&&!v.perceptualValidated);
 assert.throws(()=>compareFitted([x],fs,0,1,[[],[]]));
 const peak=intersampleProxy(Float32Array.of(0,1,1,0),fs);assert(peak.proxyPeak>=peak.samplePeak&&!peak.certified);assert(verifyAudioGate().neutralEnabled&&verifyAudioGate().runtimeChecksRequired&&!verifyAudioGate().physicalOutputValidated)
});
