// Offline counterfactual only. No compatibility attestation, storage or audio.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {loadRegistry} from '../../../src/domain/registry.ts'
import {fit,metrics} from '../../../src/dsp/optimizer.ts'
import {initial,preference,target,pilot,trainingGrid,validationGrid} from '../../../src/domain/target.ts'
const refs=await loadRegistry(async p=>readFileSync(p,'utf8'))
const dest=refs.find(r=>r.family==='5128')!
const pairs=JSON.parse(readFileSync((process.env.WP16??'/tmp/wp16')+'/peq.json','utf8'))
const train=trainingGrid(), dense=validationGrid()
const six=[-.8,1,.5,-1,1,.5] as const
console.log('model,method,bands,stop,evals,fitOK,fitTriage,fitRMS,destRMS,destMax,worstHz,destDip,spill,peak,preamp,radius,ms,destTriage')
for(const pair of pairs){
 function rows(f:readonly number[],mode:string){
   const z=mode==='A'?initial:six
   const p=preference(dest,z,pilot,f), t=target(dest,z,pilot,f)
   const data=pair[mode==='A'||mode==='B'?'native':mode]
   const index=(x:number)=>Math.log(x/20)/Math.log(pair.f.at(-1)/20)*(data.length-1)
   function at(x:number){
     const u=index(x),i=Math.floor(u)
     assert(i>=0&&i+1<data.length)
     return data[i]+(data[i+1]-data[i])*(u-i)
   }
   return f.map((x,i)=>{
     const eligible=x>=100&&x<8000&&(mode!=='G'||pair.mask[Math.round(index(x))]===1)
     const forbidden=eligible&&(at(x*2**(-1/6))+at(x*2**(1/6)))/2-at(x)>=6
     const d=eligible?t[i]-at(x):p[i]
     return {f:x,desired:forbidden?Math.min(d,p[i]):d,weight:eligible?1:.15,p:p[i],eligible,forbidden}
   })
 }
 const truth=rows(dense,'B')
 for(const m of ['A','B','D','G','mean']){
   const validation=rows(dense,m)
   const a=fit(rows(train,m),validation,{fs:48000,slots:10,mixed:false,budget:6500})
   const b=metrics(a.filters,m==='A'?validation:truth,48000),h=a.headroom
   assert(a.filters.length<=10&&h.poleRadius<1)
   console.log([pair.name,m,a.filters.length,a.termination,a.evaluations,a.feasible,a.triage,a.metrics.wrms,
     b.wrms,b.max,b.maxHz,b.dipViolation,b.spill,h.peakGainDb,h.preampDb,h.poleRadius,a.runtimeMs,
     a.feasible&&b.dipViolation<=1e-8&&b.wrms<=.5&&b.max<=2].map(v=>typeof v==='number'?+v.toFixed(8):v).join(','))
 }
}
console.error('peak RSS KiB',process.resourceUsage().maxRSS)
