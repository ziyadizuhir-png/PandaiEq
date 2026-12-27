// Blind identity mapping is kept out of the view. No synthetic playback vote.
import {verifyAudioGate} from "../audio/offline.ts";
import {compareRealized,compareOwnerRealized} from "./realization.ts";
import type {RealizedFit} from "./realization.ts";
import {freeze,sha} from "./fr.ts";
import {requireThat} from "../dsp/biquad.ts";
export type Vote="A"|"B"|"tie"|"skip";
export type Trial=Readonly<{id:string;pair:readonly [string,string];ordered:readonly [string,string];excerptHash:string;matchHash:string;repeatOf:string|null;createdAt:string}>;
export async function prepareTrial(a:RealizedFit,b:RealizedFit,excerptHash:string,match: {eligible:boolean;residual:number;authorized:false},repeatOf:string|null=null,random=crypto.getRandomValues(new Uint32Array(1))[0]/2**32,ownerExperimental=false):Promise<Trial>{
 const delta=ownerExperimental?compareOwnerRealized(a,b):compareRealized(a,b);
 requireThat(delta.valid,delta.reason??"Invalid fit pair");
 requireThat(/^[a-f0-9]{64}$/.test(excerptHash)&&match.eligible&&Number.isFinite(match.residual)&&match.residual<=.1&&random>=0&&random<1,"Comparison alignment unresolved");
 const pair=[a.identity,b.identity] as const,ordered=random<.5?pair:[pair[1],pair[0]] as const;
 return freeze({id:crypto.randomUUID(),pair,ordered,excerptHash,matchHash:await sha(JSON.stringify(match)),repeatOf,createdAt:new Date().toISOString()});
}
export function finishTrial(t:Trial,vote:Vote,confidence:"low"|"medium"|"high",runtime:{mode?:"synthetic"|"owner";eligible:boolean;trialId:string;excerptHash:string;matchHash:string;heard:readonly string[];currentPair:readonly string[]}){
 requireThat(["A","B","tie","skip"].includes(vote)&&["low","medium","high"].includes(confidence),"Invalid vote");
 if(vote==="skip")return freeze({trialId:t.id,vote,selected:null,qualified:false as const});
 requireThat((runtime.mode==="synthetic"||verifyAudioGate().scientificQualificationEnabled)&&runtime.eligible&&runtime.trialId===t.id&&runtime.excerptHash===t.excerptHash&&runtime.matchHash===t.matchHash&&t.pair.every(x=>runtime.currentPair.includes(x)&&runtime.heard.includes(x)),"Blind listening gates or identity unresolved");
 return freeze({trialId:t.id,vote,selected:vote==="tie"?null:t.ordered[vote==="A"?0:1],confidence,repeatOf:t.repeatOf,qualification:runtime.mode==="synthetic"?"synthetic":"runtime-owner",qualified:runtime.mode!=="synthetic"});
}

// Owner audition cannot qualify a vote or enter the learning estimator.
export function finishOwnerTrial(t:Trial,vote:Vote,confidence:"low"|"medium"|"high",heard:readonly string[],currentPair:readonly string[]){
 requireThat(["A","B","tie","skip"].includes(vote)&&["low","medium","high"].includes(confidence),"Invalid owner vote");
 requireThat(vote==="skip"||t.pair.every(x=>currentPair.includes(x)&&heard.includes(x)),"Listen to both checked conditions first");
 return freeze({trialId:t.id,vote,selected:vote==="A"||vote==="B"?t.ordered[vote==="A"?0:1]:null,confidence,repeatOf:t.repeatOf,qualification:"owner-experimental",qualified:false as const});
}
