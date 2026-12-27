import type {Reference} from "../domain/registry.ts";
import {equalAnchor} from "../domain/environment.ts";
import type {Anchor,ManualSound} from "../domain/environment.ts";
import {estimatePersonalPreference} from "../domain/preference-learning.ts";
import type {Observation} from "../domain/preference-learning.ts";
import type {Item} from "./library.ts";

export type LearningDomain={anchor:Anchor;reviewed:boolean;label:string;iemCount:number};

export function itemScope(i:Item|undefined,ownerEligible:boolean):Anchor|null{
 return i?.anchor??(ownerEligible?i?.draftAnchor??null:null);
}

/**
 * Lists eligible learning domains from local IEMs.
 * Reviewed matching environments share one environmentHash and aggregate equal-device;
 * item-scoped owner drafts stay isolated per AGENTS.md (no unreviewed pooling).
 */
export function buildLearningDomains(
 items:readonly Item[],
 registry:readonly Reference[],
 ownerEligible:boolean,
):Map<string,LearningDomain>{
 const domains=new Map<string,LearningDomain>();
 for(const i of items){
  const anchor=itemScope(i,ownerEligible);
  if(!anchor)continue;
  const existing=domains.get(anchor.environmentHash);
  if(existing){
   existing.iemCount++;
   continue;
  }
  const fam=registry.find(r=>r.id===i.referenceId)?.family??i.referenceId;
  domains.set(anchor.environmentHash,{
   anchor,
   reviewed:!!i.anchor,
   label:fam+" · "+(i.anchor?"Rig sama (disemak "+anchor.environmentHash.slice(0,8)+")":i.measurement.model+" · draf IEM tunggal"),
   iemCount:1,
  });
 }
 return domains;
}

export function computeLearningResult(
 choice:string,
 items:readonly Item[],
 observations:readonly Observation[],
 registry:readonly Reference[],
 ownerEligible:boolean,
){
 const d=buildLearningDomains(items,registry,ownerEligible).get(choice);
 if(!d)return null;
 const r=registry.find(x=>x.id===d.anchor.referenceId&&x.curve.hash===d.anchor.referenceHash);
 if(!r)return null;
 const bindings=items.flatMap(i=>{
  const a=itemScope(i,ownerEligible);
  return a?[{unitId:i.id,measurementHash:i.measurement.curve.hash,anchor:a}]:[];
 });
 const estimate=estimatePersonalPreference(r,d.anchor,observations,bindings);
 const key=JSON.stringify([d.anchor,observations.map(o=>o.id),estimate.candidate]);
 return {d,r,estimate,key};
}

/**
 * Returns saved My Sound revisions compatible with the given IEM.
 * Never crosses rig families or unverified reference hashes.
 */
export function compatibleSoundsForItem(
 item:Item|undefined,
 revisions:readonly ManualSound[],
 registry:readonly Reference[],
 ownerEligible:boolean,
):ManualSound[]{
 if(!item)return [];
 const refHash=registry.find(r=>r.id===item.referenceId)?.curve.hash;
 const hasScope=!!itemScope(item,ownerEligible);
 return revisions.filter(v=>
  equalAnchor(v.anchor,item.anchor)||
  (ownerEligible&&hasScope&&v.profile.referenceId===item.referenceId&&v.profile.referenceHash===refHash)
 );
}
