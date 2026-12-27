import {bodyCompose} from "../domain/experiment.ts";
import {fit} from "../dsp/optimizer.ts";
import {draftCorrection} from "../domain/calibration.ts";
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
  let result=fit(rows,dense,options),exportRows=domain?composeDomain(targetGrid):null;
  const c=e.data.calibration,calibrationPreview=c?pairedCalibration(rows,dense,options,c.record,c.binding,result):null;
  let calibrationActive=null;
  if(c?.active){if(!calibrationPreview||calibrationPreview.preservation.conflict||!calibrationPreview.on.feasible)throw Error("Accepted calibration conflict · targeted review required; do not drop correction silently");
   result=calibrationPreview.on;const delta=draftCorrection(c.record,c.binding,targetGrid);
   exportRows=exportRows.map((r,i)=>({...r,desired:r.desired+delta[i]}));calibrationActive=c.record.id
  }
  self.postMessage({revision,result,exportRows,calibrationPreview,calibrationActive})
 }catch(err){self.postMessage({revision,error:err instanceof Error?err.message:String(err)})}
};
