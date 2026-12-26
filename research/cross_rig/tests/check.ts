import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadRegistry} from '../../../src/domain/registry.ts'
import {target,initial,ranges,pilot,targetGrid,makeProfile,restoreProfile,inspectTextTarget} from '../../../src/domain/target.ts'
import {check,fingerprint,graph} from '../reference_implementations/project.ts'
const refs=await loadRegistry(async p=>readFileSync(p,'utf8'))
const [a,b]=['711','5128'].map(k=>refs.find(r=>r.family===k)!)
const [s,d]=refs.slice().reverse().map(r=>({schema:1,version:1,family:r.family,fixture:'test',id:r.family,
 calibration:'mock',representation:'raw',baselineHash:null,transformHistory:'none',standard:'mock',
 simulator:'mock',pinna:'mock',database:'test',procedure:'test',operator:'test',smoothing:'none',level:'test'} as const))
const [source,destination]=await Promise.all([a,b].map(async (r,i)=>({environmentHash:await fingerprint(i?d:s),
 referenceId:r.id,referenceHash:r.curve.hash,bands:[{lo:20,hi:20000,sdDb:null,authority:'none' as const,source:'fixture'}]})))
assert.equal(await check({...s,fixture:'other'},a,source),'incompatible')
assert.equal(await check({...s,operator:'unknown'},a,source),'insufficient')
assert.equal(await check(s,b,source),'incompatible')
const opts={revision:'test',parent:null,source,destination,format:'tsv',controls:initial} as const
await assert.rejects(graph(s,d,a,b,opts,false))
await assert.rejects(graph(s,d,a,b,{...opts,destination:{...destination,bands:[]}},true))
let max=0,count=0
const [x,y]=[target(a,initial),target(b,initial)]
const t=performance.now()
for(const [i,[lo,hi]] of ranges.entries()){
 const step=i===0?.1:.5
 for(let j=0;j<=Math.round((hi-lo)/step);j++){
  const z=initial.map((v,k)=>i===k?+(lo+j*step).toFixed(2):v) as unknown as typeof initial
  const l=target(a,z,pilot),r=target(b,z,pilot)
  max=Math.max(max,...targetGrid.map((_,k)=>Math.abs((l[k]-x[k])-(r[k]-y[k]))))
  count++
 }
}
assert(max<1e-10)
console.log({count,max,ms:performance.now()-t})
for(const format of ['tsv','csv'] as const){
 const controls=[-.8,1,.5,-1,1,.5] as const
 const out=await graph(s,d,a,b,{...opts,format,controls},true)
 const restored=await inspectTextTarget(out.text)
 assert(!restored.eligible&&!out.meta.autoApply&&out.meta.targetHash===restored.curve.hash)
 const p=await makeProfile(b,controls)
 assert.deepEqual(await restoreProfile(JSON.stringify(p),refs),p)
}
console.log('graph and profile tests passed')
