import {analyze,rank} from "../dsp/smart-listening.ts";
import type {Analysis} from "../dsp/smart-listening.ts";
import {compose,ranges,trainingGrid,validationGrid} from "../domain/target.ts";
import {fit} from "../dsp/optimizer.ts";
let cache:Analysis|null=null;
self.onmessage=(e:MessageEvent)=>{
 const {revision,channels,fs,control,duration,domain,bankA,bankB,bracket}=e.data;
 try{
  if(channels)cache=analyze(channels,fs);
  if(!cache||cache.fs!==fs)throw Error("No current PCM analysis");
  let alt=bankB,delta=0;
  if(!alt){
   const k=["Master Tilt","Bass","Warmth","Vocals","Clarity","Air"].indexOf(control);
   if(k<0)throw Error("Calibration preview required");
   const z=domain.controls.slice(),max=ranges[k][1],min=ranges[k][0],step=k===0?.5:2;
   const next=z[k]+step<=max?z[k]+step:Math.max(min,z[k]-step);delta=next-z[k];z[k]=next;
   const d={...domain,controls:z};
   const r=fit(compose(d.ref,d.measurement,z,d.basis,d.review,trainingGrid(),d.ownerDraft),compose(d.ref,d.measurement,z,d.basis,d.review,validationGrid(),d.ownerDraft),{fs,slots:10,mixed:false,budget:6500});
   if(!r.feasible||!r.triage)throw Error("Alternate fit exceeds numerical triage; choose a manual loop");
   alt=r.filters;
  }
  const result=rank(cache,control,bankA,alt,duration,bracket);
  self.postMessage({revision,result,analysisMs:cache.runtimeMs,cacheBytes:cache.cacheBytes,delta})
 }catch(e){self.postMessage({revision,error:String(e)})}
};
