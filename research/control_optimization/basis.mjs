import {response,logGrid} from '../../src/dsp/biquad.ts'
import {pilot} from '../../src/domain/target.ts'
const f=logGrid(241), out={}
for(const [key,centres] of Object.entries({B:[80,105,125,150],W:[180,300,375,450],V:[1500,2000,2500,3000,3500],C:[3500,4250,5000,6000],A:[8000,10000,12000,14000],M:[500,650,800,1050,1500],R:[6000,6750,7500,8250,9000],H:[4000]})){
 const kind=key==='B'?'LS':'AH'.includes(key)?'HS':'PK'
 for(const fc of centres)for(const q of kind==='PK'?[.55,.8,1,1.5,2]:[.65,1]){
 const k=kind==='PK'?{kind,fc,q}:{kind,fc,s:q}
 out[[key,fc,q]]={k,y:Array.from({length:73},(_,i)=>response([{...k,g:i/4-6}],f))}
 }}
for(const k of pilot.shapes)if(!Object.values(out).some(o=>JSON.stringify({...o.k,g:0},['kind','fc','q','s','g'])===JSON.stringify(k,['kind','fc','q','s','g'])))throw Error('basis')
console.log(JSON.stringify({f,out}))
