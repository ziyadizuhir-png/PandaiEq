// Graph only. Hash identifies a record, never its scientific validity.
import {sha,freeze} from '../../../src/domain/fr.ts'
import type {Reference} from '../../../src/domain/registry.ts'
import {target,targetGrid,pilot,renderText} from '../../../src/domain/target.ts'
import type {Environment,Anchor,Sidecar} from '../schemas/types.ts'
export async function fingerprint(e:Environment){
 const keys=['id','standard','simulator','fixture','pinna','database','procedure','operator',
 'smoothing','level','calibration','transformHistory'] as const
 if(!e||e.schema!==1||!Number.isSafeInteger(e.version)||e.version<1||
 !['711','5128'].includes(e.family)||e.representation!=='raw'||e.baselineHash!==null||
 keys.some(k=>typeof e[k]!=='string'||/^(unknown|n\/a|\?)?$/i.test(e[k].trim())))throw Error('metadata')
 return sha(JSON.stringify([1,e.version,e.family,'raw',...keys.map(k=>e[k].trim())]))
}
export async function check(e:Environment,r:Reference,a:Anchor){
 let h:string
 try{h=await fingerprint(e)}catch{return 'insufficient'}
 if(!r||!a||r.family!==e.family||a.environmentHash!==h||a.referenceId!==r.id||
    a.referenceHash!==r.curve.hash)return 'incompatible'
 if(!Array.isArray(a.bands)||!a.bands.length||a.bands.some((b,i)=>
    !b||!Number.isFinite(b.lo)||!Number.isFinite(b.hi)||b.lo<20||b.hi>20000||
    b.hi<=b.lo||(i>0&&b.lo<a.bands[i-1].hi)||!b.source?.trim()||
    (b.sdDb!==null&&(!Number.isFinite(b.sdDb)||b.sdDb<0))||
    !['none','review'].includes(b.authority)))return 'insufficient'
 return 'experimental' // no approved correspondence registry
}
export async function graph(s:Environment,d:Environment,src:Reference,dst:Reference,
 input:Pick<Sidecar,'source'|'destination'|'revision'|'parent'|'controls'|'format'>,confirm:boolean){
 const {source,destination,revision,parent,controls,format}=structuredClone(input)
 if(confirm!==true||!revision?.trim()||!['tsv','csv'].includes(format)||
    await check(s,src,source)!=='experimental'||await check(d,dst,destination)!=='experimental')
    throw Error('abstain')
 for(const a of [source,destination]){
   let edge=20
   for(const b of a.bands){if(b.lo!==edge)throw Error('gap');edge=b.hi}
   if(edge!==20000)throw Error('partial')
 }
 const text=renderText(targetGrid,target(dst,controls,pilot),format==='csv'?',':'\t')
 const meta:Sidecar={schema:1,revision,parent,source,destination,method:'six-v1',basis:'pilot-v1',
 controls,alignment:'logHz-1000',coverageHz:[20,20000],targetHash:await sha(text),format,
 autoApply:false,calibration:null}
 return freeze({text,meta})
}
