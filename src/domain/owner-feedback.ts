// Deliberately separate journal, never loaded into the qualified estimator.
export const feedbackFeatures=["Playback stability","EQ changes","A/B preference","Calibration repeatability","Smart Listening usefulness","Six versus seven controls","Cross-IEM preference consistency","Auto EQ result","Bug / usability"] as const;
export type FeedbackFeature=typeof feedbackFeatures[number];
export type OwnerFeedback={schema:1;at:string;feature:FeedbackFeature;outcome:"Pass"|"Fail"|"Unsure";comment:string;qualified:false;diagnostics:{sampleRate:number|null;softwareChecked:boolean;fitFeasible:boolean|null;fitTriage:boolean|null;bands:number|null;rig:string|null;basis:string;comparison:string|null;state:string;volume:number|null;physicalOutputValidated:false};vote?:{vote:string;confidence:string;repeat:boolean;trialId?:string;repeatOf?:string|null;chosen?:"previous"|"current"|"tie"|"skip"}};
export function readOwnerFeedback(storage:Storage):OwnerFeedback[]{
 try{const v=JSON.parse(storage.getItem("pandai-owner-feedback-v1")??"[]");return Array.isArray(v)?v.filter(x=>x?.schema===1&&x.qualified===false&&feedbackFeatures.includes(x.feature)&&["Pass","Fail","Unsure"].includes(x.outcome)&&typeof x.comment==="string").slice(-500):[]}catch{return []}
}
export function saveOwnerFeedback(storage:Storage,entry:OwnerFeedback){
 if(entry.qualified!==false||!feedbackFeatures.includes(entry.feature)||!["Pass","Fail","Unsure"].includes(entry.outcome)||entry.comment.length>1000)throw Error("Invalid experimental feedback");
 const next=[...readOwnerFeedback(storage),entry].slice(-500);storage.setItem("pandai-owner-feedback-v1",JSON.stringify(next));return next
}
