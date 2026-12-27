import {fit} from '../../src/dsp/optimizer.ts'
import {response,logGrid} from '../../src/dsp/biquad.ts'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const data=readFileSync('peq.csv','utf8').trim().split('\n').slice(1)
assert.equal(data.length,288)
for (const line of data){
 const a=line.split(',')
 assert(+a[3]<=10&&+a[8]<1&&+a[5]>=0&& +a[6]+Number(a[7])<=-.999999)
}
let lines=['fc,gain,bands,triage,wrms,requestedCenter,fittedCenter']
for(const fc of [800,7500])for(const g of [.5,1,1.5,2,2.5,3]){
 const make=n=>{const f=logGrid(n);return response([{kind:'PK',fc,q:fc===800?1:1.5,g}],f).map((p,i)=>({f:f[i],desired:p,p,weight:1,eligible:true,forbidden:false}))}
 const b=fit(make(241),make(8193),{fs:48000,budget:1500,mixed:true,slots:10})
 lines.push([fc,g,b.filters.length,b.triage,b.metrics.wrms,g,response(b.filters,[fc])[0]].join(','))
}
writeFileSync('step.csv',lines.join('\n')+'\n')
