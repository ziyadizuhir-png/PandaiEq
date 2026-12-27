import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadRegistry} from '../src/domain/registry.ts';
import {target,targetGrid,pilot,sevenBasis,migrateSeven,makeProfile,restoreProfile,renderText} from '../src/domain/target.ts';
import {logSweep,sweepFrequency} from '../src/audio/stimulus.ts';
import {parseFR} from '../src/domain/fr.ts';
import {portableFiles} from '../src/domain/portable.ts';
const refs=await loadRegistry(p=>readFile(p,'utf8'));
test('seven default migration preserves all 480 points and original target hash',async()=>{
 for(const r of refs){
  const old=[-1.3,2,-.5,1,-2,.5] as const,z=migrateSeven(old);
  assert.deepEqual(z,[-1.3,2,-.5,0,1,-2,.5]);
  assert.deepEqual(target(r,z,sevenBasis),target(r,old,pilot));
  const p=await makeProfile(r,old,pilot),q=await makeProfile(r,z,sevenBasis,p.id);
  assert.equal(p.targetHash,q.targetHash);assert.deepEqual(await restoreProfile(JSON.stringify(q),refs),q);
  assert.equal((await portableFiles(r,q,null)).txt,renderText(targetGrid,target(r,old,pilot)));
  const body=[...z];body[3]=1.5;assert.ok(Math.abs(target(r,body,sevenBasis,[800])[0]-target(r,z,sevenBasis,[800])[0]-1.5)<1e-8);
 }
});
test('sweep PCM ramps, bounds, reverse and resumed audio-clock phase',()=>{
 for(const fs of [44100,48000,96000])for(const reverse of [false,true]){
  const x=logSweep(200,8000,fs,6,reverse),y=logSweep(200,8000,fs,6,reverse,2);
  assert.equal(x.length,6*fs);assert.equal(y.length,4*fs);assert.ok(Math.abs(x[0])<1e-10&&Math.abs(x.at(-1)!)<1e-10);
  let peak=0;for(const v of x)peak=Math.max(peak,Math.abs(v));assert.ok(peak<=.005000001);
  assert.equal(sweepFrequency(200,8000,6,reverse,0),reverse?8000:200);
  assert.ok(Math.abs(sweepFrequency(200,8000,6,reverse,3)-Math.sqrt(200*8000))<1e-8);
  assert.ok(Math.abs(x[3*fs]-y[fs])<1e-7);
 }
 assert.throws(()=>logSweep(20,20000,48000));
});
test('FR comments and strict numeric data',async()=>{
 const fr=await parseFR('* UsyTrace export\nFrequency, SPL\n20,90\n1000,91\n20000,89\n');
 assert.deepEqual(fr.hz,[20,1000,20000]);await assert.rejects(()=>parseFR('*comment\n20,90\n20,91'));
});
import {estimateShape,refineGain} from '../src/domain/calibration.ts';
test('conservative feedback and coupled digital Q bracket',()=>{
 assert.equal(refineGain(-.5,'still-strong','Peak').gain,-1);
 assert.equal(refineGain(-3,'still-strong','Peak').gain,-3);
 assert.equal(refineGain(-.5,'too-much','Peak').gain,0);
 assert.equal(refineGain(-2,'unsure','Peak').abstain,true);
 assert.equal(refineGain(-2,'natural','Dip').gain,0);
 const o=[{lo:2400,center:3000,hi:3700,cut:-1,reseated:false},{lo:2450,center:3000,hi:3750,cut:-.5,reseated:true}];
 const e=estimateShape(o,'Peak',48000);assert.equal(e.shape?.g,-.5);assert.ok(e.shape?.kind==='PK'&&e.shape.q>=.3&&e.shape.q<=10);assert.equal(estimateShape(o,'Dip',48000).shape,null);
});
