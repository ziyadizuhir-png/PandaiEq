import {bodyCompose} from "../domain/experiment.ts";
import {fit} from "../dsp/optimizer.ts";
import {pairedCalibration} from "../dsp/calibration-fit.ts";
import {compose,trainingGrid,validationGrid,targetGrid} from "../domain/target.ts";
self.onmessage=(e:MessageEvent)=>{
 const {revision,domain,options}=e.data;
 try{
  // Legacy silent design prototype uses pre-composed rows. The MVP sends
  // immutable domain snapshots for off-main-thread composition.
  const composeDomain=(f:readonly number[])=>domain.body===undefined?compose(domain.ref,domain.measurement,domain.controls,domain.basis,domain.review,f,domain.ownerDraft):bodyCompose(domain.ref,domain.measurement,domain.controls,domain.body,domain.review,f,domain.ownerDraft);
  const rows=domain?composeDomain(trainingGrid()):e.data.rows;
  const dense=domain?composeDomain(validationGrid()):e.data.dense;
  const result=fit(rows,dense,options);
  self.postMessage({revision,result,exportRows:domain?composeDomain(targetGrid):null,calibrationPreview:e.data.calibration?pairedCalibration(rows,dense,options,e.data.calibration.record,e.data.calibration.binding,result):null})
 }catch(err){self.postMessage({revision,error:err instanceof Error?err.message:String(err)})}
};
