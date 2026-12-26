import {readFileSync} from 'node:fs'
import {loadRegistry} from '../../src/domain/registry.ts'
import {parseFR} from '../../src/domain/fr.ts'
import {target,pilot,initial,compose,trainingGrid,validationGrid} from '../../src/domain/target.ts'
import {fit} from '../../src/dsp/optimizer.ts'
const refs=await loadRegistry(async p=>readFileSync(p,'utf8')),r=refs[0]
const rig={family:r.family,fixture:"synthetic",calibration:"synthetic",representation:"raw",baselineHash:null,transformHistory:"none"} as const
const review={referenceId:r.id,hash:r.curve.hash,rig,note:"synthetic benchmark",personalAttestation:true} as const
const m={curve:r.curve,rig,model:"synthetic identity",source:"reference fixture",channel:"linked",seal:"ok",fit:"synthetic",uncertainty:[]} as const
const rows:any[]=[]
async function bench(name:string,n:number,fn:()=>any){const a=[];for(let i=0;i<n;i++){const start=performance.now();await fn();a.push(performance.now()-start)}a.sort((a,b)=>a-b);rows.push({name,n,p50ms:a[Math.ceil(.5*n)-1],p95ms:a[Math.ceil(.95*n)-1]})}
const z=[-.8,1,.5,-1,1,.5] as const
await bench("parse480",100,()=>parseFR(r.curve.raw));await bench("target480",100,()=>target(r,z,pilot));
await bench("compose+fit synthetic",20,()=>fit(compose(r,m,z,pilot,review,trainingGrid()),compose(r,m,z,pilot,review,validationGrid()),{fs:48000,slots:10,mixed:false,budget:6500}));
console.log(JSON.stringify({node:process.version,platform:process.platform,peakRSSKiB:process.resourceUsage().maxRSS,rows},null,2))
