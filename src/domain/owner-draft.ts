import {aligned,sha,validateMeasurement} from "./fr.ts";
import type {Measurement,RigFamily} from "./fr.ts";
import type {Reference} from "./registry.ts";
import type {Anchor} from "./environment.ts";
export type OwnerDraft={schema:1;family:RigFamily;raw:true;assumption:"owner-declared-compatible";referenceHash:string};
export function ownerDraftEligibility(r:Reference,m:Measurement,d:OwnerDraft|undefined){
 validateMeasurement(m);
 const metaOk=!!d&&d.schema===1&&d.raw===true&&d.assumption==="owner-declared-compatible"&&d.referenceHash===r.curve.hash&&d.family===r.family&&m.rig?.family===r.family&&m.rig.representation==="raw"&&m.rig.baselineHash===null&&m.channel==="linked"&&m.seal!=="leak";
 const denseOk=aligned(m.curve,1000)!==null;
 const eligible=metaOk&&denseOk;
 const reason=eligible?"Owner-declared same-domain draft; not a verified environment":metaOk?"FR terlalu jarang (jurang >1/6 oktaf atau tiada data sekitar 1 kHz) — tidak boleh ditala; graph only":"Unknown/mismatch/compensated or unusable FR; graph only";
 return {eligible,reason};
}
// Scoped to individual FR and item, not a rig/environment equivalence assertion.
export async function ownerDraftAnchor(id:string,r:Reference,m:Measurement,d:OwnerDraft|undefined):Promise<Anchor|null>{
 if(!ownerDraftEligibility(r,m,d).eligible)return null;
 return {environmentHash:await sha(JSON.stringify(["owner-draft-v1",id,m.curve.hash,r.curve.hash])),referenceId:r.id,referenceHash:r.curve.hash}
}
