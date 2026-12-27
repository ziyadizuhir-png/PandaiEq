import {coefficients,magnitudePhase,quantize,headroom,requireThat,response} from "./biquad.ts";
import type {Filter} from "./biquad.ts";
import type {Sample} from "../domain/target.ts";
export type FitConfig={
 minGainDb:number;maxGainDb:number;minQ:number;maxQ:number;minFc:number;maxFc:number;
 dipToleranceDb:number;dipMarginDb:number;triageWrmsDb:number;triageMaxLt8kDb:number;
 regLambda:number;minStep:number;maxRounds:number;maxPreampFloorDb:number;
};
export const DEFAULT_FIT_CONFIG:Readonly<FitConfig>=Object.freeze({
 minGainDb:-12,maxGainDb:6,minQ:.3,maxQ:10,minFc:20,maxFc:18000,
 dipToleranceDb:.5,dipMarginDb:.05,triageWrmsDb:.08,triageMaxLt8kDb:.25,
 regLambda:.025,minStep:.015,maxRounds:24,maxPreampFloorDb:-40,
});
export type FitOptions={fs:number;slots:number;mixed:boolean;budget:number;initialBank?:readonly Filter[];localGoal?:{lo:number;hi:number;expected:readonly number[];thresholdDb:number};config?:Partial<FitConfig>};
export type Metrics={wrms:number;rms:number;max:number;maxHz:number;maxLt8k:number|null;maxUpper:number|null;spill:number|null;dipViolation:number;boundary:number;regions:{lo:number;hi:number}[]};
export const DIP_TOLERANCE_DB=DEFAULT_FIT_CONFIG.dipToleranceDb;
const clamp=(x:number,l:number,h:number)=>Math.max(l,Math.min(h,x));
export function metrics(bank:readonly Filter[],rows:readonly Sample[],fs:number):Metrics{
 const y=response(bank,rows.map(r=>r.f),fs);
 let sw=0,se=0,un=0,n=0,max=0,maxHz=0,lt:number|null=null,up:number|null=null,spill:number|null=null,dip=0;const regions:{lo:number;hi:number}[]=[];let active=false;
 rows.forEach((r,i)=>{const e=y[i]-r.desired,a=Math.abs(e);
  if(r.forbidden)dip=Math.max(dip,y[i]-r.p);
  if(!r.eligible){spill=Math.max(spill??0,a);active=false;return}
  sw+=r.weight;se+=r.weight*e*e;un+=e*e;n++;
  if(a>max){max=a;maxHz=r.f}if(r.f<8000)lt=Math.max(lt??0,a);else up=Math.max(up??0,a);
  if(a>2){if(active)regions.at(-1)!.hi=r.f;else regions.push({lo:r.f,hi:r.f});active=true}else active=false;
 });
 requireThat(n>0&&sw>0,"No evaluated band");
 return {wrms:Math.sqrt(se/sw),rms:Math.sqrt(un/n),max,maxHz,maxLt8k:lt,maxUpper:up,spill,dipViolation:dip,boundary:Math.max(Math.abs(y[0]-rows[0].desired),Math.abs(y.at(-1)!-rows.at(-1)!.desired)),regions};
}
export type FitResult={filters:Filter[];metrics:Metrics;headroom:ReturnType<typeof headroom>;evaluations:number;runtimeMs:number;termination:"tolerance"|"budget"|"identity";feasible:boolean;triage:boolean;status:"draft";reason:string};
// Candidate-atom responses depend only on grid, rate and shape set, so reuse them across refits (slider drags).
const atomCache=new Map<string,number[][]>();
function shapeAtoms(shapes:readonly Filter[],f:readonly number[],fs:number,atom:(k:Filter)=>number[]):number[][]{
 const key=`${fs}|${shapes.length}|${f.length}|${f[0]}|${f.at(-1)}|${f[f.length>>1]}|${shapes[shapes.length-1].fc}`;
 let hit=atomCache.get(key);
 if(!hit){hit=shapes.map(k=>atom(k));if(atomCache.size>=4)atomCache.delete(atomCache.keys().next().value!);atomCache.set(key,hit)}
 return hit;
}
export function fit(rows:readonly Sample[],dense:readonly Sample[],o:FitOptions):FitResult{
 const start=performance.now(),{fs,slots,mixed,budget}=o;
 const cfg:FitConfig={...DEFAULT_FIT_CONFIG,...o.config};
 requireThat(Number.isFinite(fs)&&fs>=44100&&fs<=192000&&Number.isInteger(slots)&&slots>=0&&slots<=10&&Number.isInteger(budget)&&budget>=0&&budget<=100000,"Invalid fit options");
 requireThat(cfg.minGainDb<cfg.maxGainDb&&cfg.minQ>0&&cfg.minQ<cfg.maxQ&&cfg.minFc>=20&&cfg.minFc<cfg.maxFc&&cfg.dipToleranceDb>=0&&cfg.triageWrmsDb>0&&cfg.triageMaxLt8kDb>0,"Invalid fit config");
 const hi=Math.min(cfg.maxFc,fs/2-1);
 for(const a of [rows,dense])requireThat(a.length>=2&&a.some(r=>r.eligible)&&a.every((r,i)=>[r.f,r.desired,r.weight,r.p].every(Number.isFinite)&&r.f>(a[i-1]?.f??0)&&r.f<=fs/2&&r.weight>0),"Invalid fitting rows");
 const f=rows.map(r=>r.f),d=rows.map(r=>r.desired),w=rows.map(r=>r.weight);
 const forb=rows.map(r=>r.forbidden),pref=rows.map(r=>r.p);
 const forbCount=forb.filter(Boolean).length;
 const dipLambda=forbCount>0?Math.max(25,240/forbCount):0;
 const regSq=cfg.regLambda**2;
 let evals=0,termination:FitResult["termination"]="tolerance";
 const atom=(k:Filter)=>{const a=coefficients(k,fs);return f.map(x=>magnitudePhase(a,x,fs)[0])};
 const objective=(y:number[],bank:Filter[])=>{
  let s=0;
  for(let i=0;i<y.length;i++){
   const e=y[i]-d[i];s+=w[i]*e*e;
   if(forb[i]){const over=y[i]-pref[i]-cfg.dipMarginDb;if(over>0)s+=dipLambda*over*over}
  }
  return s+regSq*bank.reduce((sum,k)=>sum+k.g*k.g,0);
 };
 let bank:Filter[]=[],cur=f.map(()=>0);let best:FitResult|null=null,bestGoal=Infinity;
 const goal=o.localGoal,goalRows=goal?dense.map((r,i)=>({r,i})).filter(({r})=>r.f>=goal.lo&&r.f<=goal.hi):[];
 if(goal)requireThat(goalRows.length>0&&goal.expected.length===dense.length&&goal.expected.every(Number.isFinite)&&Number.isFinite(goal.thresholdDb)&&goal.thresholdDb>0,"Invalid local residual goal");
 const goalError=(bank:readonly Filter[])=>goal?Math.max(...response(bank,goalRows.map(({r})=>r.f),fs).map((v,i)=>Math.abs(v-goal.expected[goalRows[i].i]))):0;
 const consider=()=>{
  const q=bank.map(quantize),m=metrics(q,dense,fs),hr=headroom(q,fs);
  const feasible=m.dipViolation<=cfg.dipToleranceDb&&hr.poleRadius<1&&hr.preampDb>=cfg.maxPreampFloorDb;
  const triage=feasible&&m.wrms<=cfg.triageWrmsDb&&(m.maxLt8k??Infinity)<=cfg.triageMaxLt8kDb;
  const v:FitResult={filters:q,metrics:m,headroom:hr,evaluations:evals,runtimeMs:0,termination,feasible,triage,status:"draft",reason:triage?"Numerical triage only; no hardware/audio approval":feasible?"Residual exceeds provisional gate":"Unsafe or forbidden correction"};
  const local=goalError(q),score=(x:FitResult,e:number)=>[x.feasible?0:1,x.triage?0:1,...(goal?[e<=goal.thresholdDb?0:1,e]:[]),x.metrics.maxLt8k??x.metrics.max,x.metrics.wrms,x.filters.length];
  const a=score(v,local),b=best?score(best,bestGoal):null;
  if(!b||a.some((x,i)=>x<b[i]&&a.slice(0,i).every((v,j)=>v===b[j]))){best=v;bestGoal=local}
  return triage&&(!goal||local<=goal.thresholdDb);
 };
 const refine=(stageLimit:number)=>{
  let steps=[Math.log(2)/6,.5,.2];let rounds=0;
  while(evals<stageLimit&&Math.max(...steps)>cfg.minStep&&rounds++<cfg.maxRounds){
   let changed=false;
   for(let j=0;j<bank.length&&evals<stageLimit;j++){
    const old=bank[j],oldA=atom(old);let obj=objective(cur,bank),winner=old,winY=cur;
    for(let axis=0;axis<(old.kind==="PK"?3:2)&&evals<stageLimit;axis++)for(const dir of [-1,1]){
     if(evals>=stageLimit)break;
     const k:Filter={...old};
     if(axis===0)k.fc=clamp(k.fc*Math.exp(dir*steps[0]),cfg.minFc,hi);
     if(axis===1)k.g=clamp(k.g+dir*steps[1],cfg.minGainDb,cfg.maxGainDb);
     if(axis===2&&k.kind==="PK")k.q=clamp(k.q*Math.exp(dir*steps[2]),cfg.minQ,cfg.maxQ);
     if(JSON.stringify(k)===JSON.stringify(old))continue;
     const a=atom(k),v=cur.map((x,i)=>x-oldA[i]+a[i]);const trial=bank.map((b,i)=>i===j?k:b);
     evals++;const next=objective(v,trial);if(next<obj-1e-9){obj=next;winner=k;winY=v}
    }
    if(winner!==old){bank[j]=winner;cur=winY;changed=true}
   }
   if(!changed)steps=steps.map(x=>x/2);
  }
  return evals>=stageLimit||Math.max(...steps)>cfg.minStep?"budget":"tolerance";
 };
 if(rows.every(r=>Math.abs(r.desired)<1e-10)&&dense.every(r=>Math.abs(r.desired)<1e-10))termination="identity";
 if(rows.every(r=>r.forbidden&&r.desired>=r.p)&&dense.every(r=>r.forbidden&&r.desired>=r.p))termination="identity";
 let satisfied=consider();
 if(termination!=="identity"&&slots>0&&budget>0&&!satisfied){
  // Warm-start from previous bank when provided to minimize drift across small slider changes.
  if(o.initialBank?.length){
   const seed=o.initialBank.slice(0,slots).map(k=>({...k})).filter(k=>(mixed||k.kind==="PK")&&k.fc>=cfg.minFc&&k.fc<=hi&&k.g>=cfg.minGainDb&&k.g<=cfg.maxGainDb&&(k.kind!=="PK"||(k.q>=cfg.minQ&&k.q<=cfg.maxQ)));
   if(seed.length){
    bank=seed;cur=response(bank,f,fs);evals++;
    termination=refine(Math.min(budget,evals+Math.max(120,Math.floor(budget/3))));
    satisfied=consider();
   }
  }
 }
 if(termination!=="identity"&&slots>0&&budget>0&&!satisfied){
  // Triage is a residual screen, not evidence of realizing a small adjustment.
  // Even when the empty bank passes, try one bounded greedy refinement.
  const emptyPassed=!goal&&bank.length===0&&(best as unknown as FitResult).triage;
  const shapes:Filter[]=[];for(let i=0;i<55;i++){const fc=25*(Math.min(16000,hi)/25)**(i/54);
   for(const q of [.45,1,3,7])shapes.push({kind:"PK",fc,q,g:1});
   if(mixed)for(const kind of ["LS","HS"] as const)shapes.push({kind,fc,s:1,g:1});
  }
  const atoms=shapeAtoms(shapes,f,fs,atom),used=new Set<number>();
  for(let n=bank.length;n<slots;n++){
   if(evals>=budget){termination="budget";break}
   const residual=d.map((v,i)=>v-cur[i]);
   let idx=-1,val=-Infinity,g=0;atoms.forEach((a,j)=>{if(used.has(j))return;let dot=0,norm=0;for(let i=0;i<a.length;i++){dot+=a[i]*residual[i]*w[i];norm+=a[i]*a[i]*w[i]}const gain=clamp(dot/(norm+regSq),cfg.minGainDb,cfg.maxGainDb);const improvement=2*dot*gain-(norm+regSq)*gain*gain;if(improvement>val){idx=j;val=improvement;g=gain}});
   if(idx<0||val<1e-10)break;
   used.add(idx);bank.push({...shapes[idx],g});cur=response(bank,f,fs);evals++;
   const stageLimit=Math.min(budget,evals+Math.max(80,Math.floor((budget-evals)/(slots-n))));
   termination=refine(stageLimit);
   if(emptyPassed){
    const previous=best as unknown as FitResult;
    const q=bank.map(quantize),m=metrics(q,dense,fs),hr=headroom(q,fs);
    if(m.dipViolation<=cfg.dipToleranceDb&&hr.poleRadius<1&&hr.preampDb>=cfg.maxPreampFloorDb&&m.wrms<=cfg.triageWrmsDb&&(m.maxLt8k??Infinity)<=cfg.triageMaxLt8kDb&&m.wrms<previous.metrics.wrms-1e-6){
      best={filters:q,metrics:m,headroom:hr,evaluations:evals,runtimeMs:0,termination,feasible:true,triage:true,status:"draft",reason:"Numerical triage; small-delta refinement; no hardware/audio approval"};
    }
    break;
   }
   if(consider())break;
  }
 }
 requireThat(best,"No candidate");
 const selected=best as FitResult;
 return {...selected,evaluations:evals,runtimeMs:performance.now()-start,reason:selected.reason+(selected.termination==="budget"?"; refinement incomplete":"")};
}
