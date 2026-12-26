// Reference for the portable math subset, not the entire TargetBundle wire validator.
import assert from 'node:assert/strict';
import {grid,delta,db,defs,compose} from '../reference_implementations/target.mjs';
const median=v=>{const a=[...v].sort((a,b)=>a-b);return (a[(a.length-1)>>1]+a[a.length>>1])/2};
function aggregate(obs){
 const groups=Object.groupBy(obs.filter(x=>x.ok&&x.consent&&!x.seeded),t=>t.group);
 const pooled=Object.values(groups).map(rows=>rows[0].z.map((_,j)=>median(rows.map(r=>r.z[j]))));
 assert(pooled.length);
 return pooled[0].map((_,j)=>median(pooled.map(z=>z[j])));
}
const z=[.1,1,.5,-.5,0,0],a={ok:true,group:'A',consent:true,z};
const observations=[a,a,a,{...a,group:'B',z:[.3,3,.5,-.5,0,0]},{...a,group:'C',seeded:true,z:Array(6).fill(3)}];
const theta=aggregate(observations);
assert.deepEqual(theta,[.2,2,.5,-.5,0,0]);
const ref={anchor:'v1',rig:'fixture',value:f=>-Math.log2(f/1000)};
const m={...ref,value:f=>ref.value(f)+db({...defs[2],g:2},f)};
const original={version:1,rig:ref.rig,anchor:ref.anchor,theta,total:grid.map(f=>ref.value(f)+delta(f,theta))};
const restore=bytes=>{
 const t=JSON.parse(bytes);
 assert(t.version===1&&t.anchor===ref.anchor&&t.rig===ref.rig&&t.total.length===grid.length);
 const desired=compose(ref,m,t.theta);
 desired.forEach((v,i)=>{
   assert(Number.isFinite(t.total[i])&&Math.abs(t.total[i]-v.target)<1e-6);
   assert(Math.abs(t.total[i]-m.value(v.f)-v.desired)<1e-6);
 });
 return t;
};
const bytes=JSON.stringify(original);
assert.deepEqual(restore(bytes),original);
for(const bad of [{rig:'unknown'},{anchor:'old'},{version:2},{theta:z},{total:original.total.map(v=>v+2)}]){
 assert.throws(()=>restore(JSON.stringify({...original,...bad})));
}
const off=compose(ref,m,theta),on=compose(ref,m,theta,[{id:'A',kind:'PK',fc:6000,g:-3,q:6}]);
assert.deepEqual(off.map(x=>x.target),on.map(x=>x.target));
assert.notDeepEqual(off.map(x=>x.desired),on.map(x=>x.desired));
console.log('PASS cohort weighting, seed exclusion, synthetic portable math, incompatible versions and calibration isolation');
