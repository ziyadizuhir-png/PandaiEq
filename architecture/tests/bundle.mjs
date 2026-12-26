import {readFileSync} from 'node:fs';
import {vector,checkVector} from '../reference_implementations/bundle.mjs';
import assert from 'node:assert/strict';
const {text,bundle}=vector(readFileSync('benchmarks/Synthetic-v1.txt','utf8'));
const wire=JSON.stringify(bundle);
assert.deepEqual(checkVector(wire,text),bundle);
for(const f of [b=>b.target.rig.fixture='other',b=>b.profile.autoApply=true,b=>b.target.included.push('calibration'),b=>b.profile.theta[0]=1,b=>b.curves[2].db[1]+=1,b=>b.reference.tiltDbOct=0]){
 const bad=JSON.parse(wire);f(bad);
 assert.throws(()=>checkVector(JSON.stringify(bad),text));
}
assert.throws(()=>checkVector(wire,text+'\n'));
console.log('PASS synthetic TargetBundle + 7 negative tests',bundle.curveTextHash);
