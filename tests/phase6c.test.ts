import test from "node:test";
import assert from "node:assert/strict";
import {compareLoop} from "../src/audio/comparison.ts";
import {verifyAudioGate} from "../src/audio/offline.ts";
import {assertPlaybackAllowed} from "../src/audio/native.ts";
test("comparison matches diagnostic RMS with attenuation only",()=>{
 const fs=48000,pcm=Float32Array.from({length:fs},(_,i)=>.3*Math.sin(2*Math.PI*1000*i/fs));
 const p=compareLoop([pcm],fs,0,1,[{kind:"PK",fc:1000,q:1,g:3}]);
 assert.ok(Math.abs(p.matchedDb)<1e-10);assert.ok(p.gain.every(g=>g>0&&g<=1));assert.equal(p.perceptualValidated,false);
 assert.throws(()=>compareLoop([new Float32Array(fs)],fs,0,1,[]));assert.equal(verifyAudioGate().enabled,true);assert.equal(verifyAudioGate().scientificQualificationEnabled,false);assert.doesNotThrow(()=>assertPlaybackAllowed(true))
});
