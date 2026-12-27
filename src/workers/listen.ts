import {analyze,rank} from "../dsp/smart-listening.ts";
import type {Analysis,Control} from "../dsp/smart-listening.ts";
import {compose,ranges,sevenRanges,isSeven,trainingGrid,validationGrid} from "../domain/target.ts";
import {fit} from "../dsp/optimizer.ts";
let cache:Analysis|null=null;
self.onmessage=(e:MessageEvent)=>{
 const {revision,channels,fs,control,duration,domain,bankA,bankB,bracket}=e.data;
 try{
  if(channels)cache=analyze(channels,fs);
  if(!cache||cache.fs!==fs)throw Error("No current PCM analysis");
  const rankControl=(control:string)=>{
  let alt=bankB,delta=0;
  if(!alt){
   const seven=isSeven(domain.basis),k=(seven?["Master Tilt","Bass","Warmth","Mid Body","Vocals","Clarity","Air"]:["Master Tilt","Bass","Warmth","Vocals","Clarity","Air"]).indexOf(control),limits=seven?sevenRanges:ranges;
   if(k<0)throw Error("Calibration preview required");
   const z=domain.controls.slice(),max=limits[k][1],min=limits[k][0],step=k===0?.5:2;
   const next=z[k]+step<=max?z[k]+step:Math.max(min,z[k]-step);delta=next-z[k];z[k]=next;
   const d={...domain,controls:z};
   const r=fit(compose(d.ref,d.measurement,z,d.basis,d.review,trainingGrid(),d.ownerDraft),compose(d.ref,d.measurement,z,d.basis,d.review,validationGrid(),d.ownerDraft),{fs,slots:10,mixed:false,budget:6500});
   if(!r.feasible)throw Error("Alternate fit exceeds numerical triage; choose a manual loop");
   alt=r.filters;
  }
  const result=rank(cache,control as Control,bankA,alt,duration,bracket);
  return {result,delta};
  };
  if(e.data.all){
   const batch={};for(const name of ["Master Tilt","Bass","Warmth","Mid Body","Vocals","Clarity","Air"]){try{batch[name]=rankControl(name)}catch(err){batch[name]={error:String(err)}}}
   self.postMessage({revision,batch,analysisMs:cache.runtimeMs,cacheBytes:cache.cacheBytes});
  }else self.postMessage({revision,...rankControl(control),analysisMs:cache.runtimeMs,cacheBytes:cache.cacheBytes});
 }catch(e){self.postMessage({revision,error:String(e)})}
};
