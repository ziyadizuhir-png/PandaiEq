import {fit} from "../dsp/optimizer.ts";
import {pairedCalibration} from "../dsp/calibration-fit.ts";
import {compose,trainingGrid,validationGrid} from "../domain/target.ts";
self.onmessage=(e:MessageEvent)=>{
 const {revision,domain,options}=e.data;
 try{
  // Legacy silent design prototype uses pre-composed rows. The MVP sends
  // immutable domain snapshots for off-main-thread composition.
  const rows=domain?compose(domain.ref,domain.measurement,domain.controls,domain.basis,domain.review,trainingGrid()):e.data.rows;
  const dense=domain?compose(domain.ref,domain.measurement,domain.controls,domain.basis,domain.review,validationGrid()):e.data.dense;
  self.postMessage({revision,result:fit(rows,dense,options),calibrationPreview:e.data.calibration?pairedCalibration(rows,dense,options,e.data.calibration.record,e.data.calibration.binding):null})
 }catch(err){self.postMessage({revision,error:err instanceof Error?err.message:String(err)})}
};
