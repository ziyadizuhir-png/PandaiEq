import test from "node:test";
import assert from "node:assert/strict";
import {analyze,rank} from "../src/dsp/smart-listening.ts";
const fs=44100;
test("STFT ranks frequency-relevant contrast, reject silence/clipping, diverse excerpts",()=>{
 const n=fs*24,x=new Float32Array(n),r=new Float32Array(n);
 for(let i=0;i<n;i++){
  const t=i/fs;
  // loud narrow-band segment (no comparison band), quieter two-band segment,
  // then clipped section and silence. Opposite stereo phase must retain power.
  x[i]=t<6?.8*Math.sin(2*Math.PI*60*t):t<12?.16*(Math.sin(2*Math.PI*60*t)+Math.sin(2*Math.PI*1000*t)):t<18?1:0;r[i]=-x[i]
 }
 const a=analyze([x,r],fs),v=rank(a,"Bass",[],[{kind:"LS",fc:105,g:3,s:1}],6);
 assert.ok(v.selected.length);assert.ok(v.selected[0].start>=5&&v.selected[0].start<=7);assert.ok(v.rejected.clipped>0&&v.rejected.silence>0);
 assert.ok(v.selected.every((x,i)=>v.selected.slice(0,i).every(y=>y.end<=x.start||x.end<=y.start)));
 assert.equal(rank(a,"Bass",[],[],6).selected.length,0);
 assert.equal(v.perceptualValidated,false);console.log("Smart synthetic",JSON.stringify({analysisMs:a.runtimeMs,cacheBytes:a.cacheBytes,rankMs:v.rankMs,first:v.selected[0]}))
});
test("short/silent track fallback and invalid sample rejection",()=>{
 assert.equal(rank(analyze([new Float32Array(fs*2)],fs),"Master Tilt",[],[],6).selected.length,0);
 const x=new Float32Array(fs);x[100]=NaN;assert.throws(()=>analyze([x],fs));
});
test("all six region masks and calibration L/T/H use actual filter contrast",()=>{
 const tones=[60,300,1600,2000,2400,5000,12000],pcm=Float32Array.from({length:fs*6},(_,i)=>.04*tones.reduce((s,f)=>s+Math.sin(2*Math.PI*f*i/fs),0));
 const a=analyze([pcm],fs);
 const specs=[
 ["Master Tilt",{kind:"LS",fc:1000,g:3,s:1}],
 ["Bass",{kind:"LS",fc:105,g:3,s:1}],
 ["Warmth",{kind:"PK",fc:300,g:3,q:.8}],
 ["Vocals",{kind:"PK",fc:2000,g:3,q:.8}],
 ["Clarity",{kind:"PK",fc:5000,g:3,q:1}],
 ["Air",{kind:"HS",fc:10000,g:3,s:1}],
 ["Calibration check",{kind:"PK",fc:2000,g:-3,q:1}]
 ] as const;
 for(const [control,k] of specs){const v=rank(a,control,[],[k],6,{lo:1600,center:2000,hi:2400});assert.equal(v.selected.length,1,control);assert.ok(v.selected[0].coverage.every(x=>x>=.01))}
});
