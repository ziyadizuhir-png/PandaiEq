import {readFileSync,writeFileSync} from 'node:fs'
import {fit} from '../../src/dsp/optimizer.ts'
import {response,logGrid} from '../../src/dsp/biquad.ts'
import {makeCalibration} from '../../src/domain/calibration.ts'
import {pairedCalibration} from '../../src/dsp/calibration-fit.ts'
import {analyze,rank,controls} from '../../src/dsp/smart-listening.ts'
const models=JSON.parse(readFileSync('models.json')),options={fs:48000,budget:1500,mixed:true,slots:10}
const load=i=>{
 const data=readFileSync(process.argv[2]+'/'+i+'.csv','utf8').trim().split('\n').slice(1).map(line=>line.split(',').map(Number))
 const val=f=>{
 if(f<data[0][0]||f>data.at(-1)[0])return null
 let j=1;while(data[j][0]<f)j++
 const [a,b]=data[j-1],[c,d]=data[j]
 return b+(d-b)*Math.log(f/a)/Math.log(c/a)}
 return f=>val(f)===null?null:val(f)-val(1000)
}
const ref=load(0),rows=['id,model,mode,bands,wrms,max,peak,preamp,pole,feasible,triage,termination,ms,preservation,conflict']
function pref(m,z,f){
 return response(m.shapes.flatMap((k,i)=>k?[{...k,g:z[i]}]:[]),f).map((v,i)=>v+(m.keys[0]==='T'?z[0]*Math.log2(f[i]/1000):0))
}
for(let id=1;id<=12;id++){
 const meas=load(id),h='0'.repeat(64),binding={iemId:String(id),referenceId:'fixture',measurementHash:h,environmentHash:h,referenceHash:h,fit:'synthetic',seal:'ok',fs:48000}
 const obs={lo:5400,center:6000,hi:6650,cut:-2,reseated:false}
 const record=makeCalibration(binding,'synthetic','Peak',[obs,{...obs,reseated:true}])
 if(!record.shape)throw Error('missing calibration')
 for(const [name,m] of Object.entries({base:models.E,...models})){
 const z=name==='base'?m.keys.map(()=>0):m.settings[(id-1)%3]
 const make=n=>{
 const f=logGrid(n,20,19955.54),p=pref(m,z,f)
 return f.map((x,i)=>{
 const a=meas(x),l=meas(x/2**(1/6)),r=meas(x*2**(1/6)),eligible=x>=100&&x<8000&&a!==null&&ref(x)!==null
 const forbidden=eligible&&l!==null&&r!==null&&(l+r)/2-a>=6
 return {f:x,p:p[i],eligible,forbidden,weight:eligible?1:.15,desired:p[i]+(eligible?Math.min(ref(x)-a,forbidden?0:Infinity):0)}
 })}
 const pair=pairedCalibration(make(241),make(8193),options,record,binding)
 for(const mode of ['off','on']){
 const b=pair[mode],m=b.metrics,t=b.headroom
 if(b.filters.length>10||!(t.poleRadius<1))throw Error('physical')
 rows.push([id,name,mode,b.filters.length,m.wrms,m.max,t.peakGainDb,t.preampDb,t.poleRadius,b.feasible,b.triage,b.termination,b.runtimeMs,mode==='on'?pair.preservation.maxDb:'',mode==='on'?pair.preservation.conflict:''].join(','))
 }
 }
}
writeFileSync('peq.csv',rows.join('\n')+'\n')
const fs=48000,centers=[50,300,800,2000,5000,7500,13000],signal=new Float32Array(fs*6*centers.length)
for(let i=0;i<signal.length;i++){
 const freq=centers[Math.floor(i/(fs*6))],t=i/fs
 signal[i]=.1*(Math.sin(2*Math.PI*freq*t)+Math.sin(2*Math.PI*(freq<1000?3500:150)*t))
}
const a=analyze([signal],fs),result=[]
for(const [j,key] of models.H.keys.entries()){
 const z=models.H.keys.map((_,i)=>i===j?(j===0?.5:2):0)
 const make=n=>{const f=logGrid(n);return pref(models.H,z,f).map((p,i)=>({f:f[i],desired:p,p,weight:1,eligible:true,forbidden:false}))}
 const b=fit(make(241),make(8193),options),hz=Array.from(a.hz),v=response(b.filters,hz)
 const scores=centers.map((fc,k)=>{
 const p=Array.from(a.seconds[k*6].power)
 function test(erb){
 const w=p.map((x,i)=>x*(erb?hz[i]/(hz[i]+229):1)),sum=w.reduce((s,x)=>s+x,0),dot=y=>w.reduce((s,x,i)=>s+x*y[i],0)/sum
 const mu=dot(v),energy=dot(v.map(x=>x*x))
 return [Math.sqrt(energy),Math.sqrt(Math.max(0,energy-mu*mu))]}
 return [fc,...test(false),test(true)[1]]})
 result.push({key,triage:b.triage,native:j<6?rank(a,controls[j],[],b.filters,6).selected.map(s=>s.start):null,scores})
}
writeFileSync('smart.json',JSON.stringify({runtime:a.runtimeMs,bytes:a.cacheBytes,result}))
