import {fit,metrics} from "./optimizer.ts";
import type {FitOptions} from "./optimizer.ts";
import type {Sample} from "../domain/target.ts";
import {response,requireThat} from "./biquad.ts";
import {draftCorrection,restoreCalibration} from "../domain/calibration.ts";
import type {CalibrationRecord,CalibrationBinding} from "../domain/calibration.ts";
// Paired offline preview only. No result reaches the active fit/player/export.
export function pairedCalibration(rows:readonly Sample[],dense:readonly Sample[],o:FitOptions,record:CalibrationRecord,binding:CalibrationBinding){
 const r=restoreCalibration(record,binding),off=fit(rows,dense,o),c=draftCorrection(r,binding,rows.map(x=>x.f)),cd=draftCorrection(r,binding,dense.map(x=>x.f));
 requireThat(o.fs===binding.fs,"Calibration rate changed");
 const lo=Math.min(...r.observations.map(x=>x.lo)),hi=Math.max(...r.observations.map(x=>x.hi)),support=(f:number)=>f>=lo&&f<=hi;
 const baseline=response(off.filters,rows.map(x=>x.f),o.fs);
 const onRows=rows.map((x,i)=>({...x,desired:x.desired+c[i]})),onDense=dense.map((x,i)=>({...x,desired:x.desired+cd[i]}));
 // Equal λ=1 pilot support penalty. Original dense target remains the
 // evaluation metric (including forbidden boost check and spill).
 const weighted=onRows.map((x,i)=>{const lambda=support(x.f)?1:0;return {...x,desired:(x.weight*x.desired+lambda*(baseline[i]+c[i]))/(x.weight+lambda),weight:x.weight+lambda}});
 const on=r.shape?fit(weighted,onDense,o):off;
 const a=response(off.filters,dense.map(x=>x.f),o.fs),b=response(on.filters,dense.map(x=>x.f),o.fs);
 let max=0,sum=0,n=0,cutRetained=true;
 dense.forEach((x,i)=>{if(support(x.f)){const e=b[i]-a[i]-cd[i];max=Math.max(max,Math.abs(e));sum+=e*e;n++;if(cd[i]<-.5&&b[i]-a[i]>=0)cutRetained=false}});
 return {off,on,preservation:{maxDb:max,rmsDb:n?Math.sqrt(sum/n):0,cutRetained,conflict:!off.triage||!on.triage||max>.5||!cutRetained,thresholdDb:.5},authorized:false as const};
}
