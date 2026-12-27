import {fit} from "./optimizer.ts";
import type {FitOptions,FitResult} from "./optimizer.ts";
import type {Sample} from "../domain/target.ts";
import {response,requireThat} from "./biquad.ts";
import {draftCorrection,restoreCalibration} from "../domain/calibration.ts";
import type {CalibrationRecord,CalibrationBinding} from "../domain/calibration.ts";
// Paired offline preview only. No result reaches the active fit/player/export.
export function pairedCalibration(rows:readonly Sample[],dense:readonly Sample[],o:FitOptions,record:CalibrationRecord,binding:CalibrationBinding,base?:FitResult){
 const r=restoreCalibration(record,binding),off=base??fit(rows,dense,o),c=draftCorrection(r,binding,rows.map(x=>x.f)),cd=draftCorrection(r,binding,dense.map(x=>x.f));
 requireThat(o.fs===binding.fs,"Calibration rate changed");
 const lo=Math.min(...r.observations.map(x=>x.lo)),hi=Math.max(...r.observations.map(x=>x.hi)),support=(f:number)=>f>=lo&&f<=hi;
 const baseline=response(off.filters,rows.map(x=>x.f),o.fs);
 const onRows=rows.map((x,i)=>({...x,desired:x.desired+c[i]})),onDense=dense.map((x,i)=>({...x,desired:x.desired+cd[i]}));
 // Equal λ=1 pilot support penalty. Original dense target remains the
 // evaluation metric (including forbidden boost check and spill).
 const weighted=onRows.map((x,i)=>{const lambda=support(x.f)?1:0;return {...x,desired:(x.weight*x.desired+lambda*(baseline[i]+c[i]))/(x.weight+lambda),weight:x.weight+lambda}});
 const localExpected=response(off.filters,dense.map(x=>x.f),o.fs).map((v,i)=>v+cd[i]);
 // Continue joint bounded refinement if global triage passed but the local
 // constraint is not realized. Existing feasibility and global triage stay unchanged.
 const on=r.shape?fit(weighted,onDense,{...o,localGoal:{lo,hi,expected:localExpected,thresholdDb:.5}}):off;
 const a=response(off.filters,dense.map(x=>x.f),o.fs),b=response(on.filters,dense.map(x=>x.f),o.fs);
 let max=0,sum=0,n=0,cutRetained=true,minDeltaDb=0,minHz=r.observations[0].center;
 dense.forEach((x,i)=>{if(r.shape&&x.f>=lo/2**(1/6)&&x.f<=hi*2**(1/6)&&b[i]-a[i]<minDeltaDb){minDeltaDb=b[i]-a[i];minHz=x.f}if(support(x.f)){const e=b[i]-a[i]-cd[i];max=Math.max(max,Math.abs(e));sum+=e*e;n++;if(cd[i]<-.5&&b[i]-a[i]>=0)cutRetained=false}});
 const center=r.shape?.fc??r.observations[0].center,centerErrorDb=response(on.filters,[center],o.fs)[0]-response(off.filters,[center],o.fs)[0]-draftCorrection(r,binding,[center])[0];
 return {off,on,preservation:{maxDb:max,rmsDb:n?Math.sqrt(sum/n):0,centerErrorDb,minDeltaDb,minHz,cutRetained,conflict:!off.triage||!on.triage||max>.5||Math.abs(centerErrorDb)>.5||!cutRetained||!!r.shape&&!support(minHz),thresholdDb:.5},authorized:false as const};
}
