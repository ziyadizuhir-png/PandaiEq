// Blind identity mapping is kept out of the view. No synthetic playback vote.
import {verifyAudioGate} from "../audio/offline.ts";
import {compareRealized} from "./realization.ts";
import type {RealizedFit} from "./realization.ts";
import {freeze,sha} from "./fr.ts";
import {requireThat} from "../dsp/biquad.ts";
export type Vote="A"|"B"|"tie"|"skip";
export type Trial=Readonly<{id:string;pair:readonly [string,string];ordered:readonly [string,string];excerptHash:string;matchHash:string;repeatOf:string|null;createdAt:string}>;
export async function prepareTrial(a:RealizedFit,b:RealizedFit,excerptHash:string,match: {eligible:boolean;residual:number;authorized:false},repeatOf:string|null=null,random=crypto.getRandomValues(new Uint32Array(1))[0]/2**32):Promise<Trial>{
 const delta=compareRealized(a,b);
 requireThat(delta.valid,delta.reason??"Invalid fit pair");
 requireThat(/^[a-f0-9]{64}$/.test(excerptHash)&&match.eligible&&Number.isFinite(match.residual)&&match.residual<=.1&&random>=0&&random<1,"Comparison alignment unresolved");
 const pair=[a.identity,b.identity] as const,ordered=random<.5?pair:[pair[1],pair[0]] as const;
 return freeze({id:crypto.randomUUID(),pair,ordered,excerptHash,matchHash:await sha(JSON.stringify(match)),repeatOf,createdAt:new Date().toISOString()});
}
export function finishTrial(t:Trial,vote:Vote,confidence:"low"|"medium"|"high",runtime:{mode?:"synthetic"|"owner";eligible:boolean;trialId:string;excerptHash:string;matchHash:string;heard:readonly string[];currentPair:readonly string[]}){
 requireThat(["A","B","tie","skip"].includes(vote)&&["low","medium","high"].includes(confidence),"Invalid vote");
 if(vote==="skip")return freeze({trialId:t.id,vote,selected:null,qualified:false as const});
 requireThat((runtime.mode==="synthetic"||verifyAudioGate().enabled)&&runtime.eligible&&runtime.trialId===t.id&&runtime.excerptHash===t.excerptHash&&runtime.matchHash===t.matchHash&&t.pair.every(x=>runtime.currentPair.includes(x)&&runtime.heard.includes(x)),"Blind listening gates or identity unresolved");
 return freeze({trialId:t.id,vote,selected:vote==="tie"?null:t.ordered[vote==="A"?0:1],confidence,repeatOf:t.repeatOf,qualification:runtime.mode==="synthetic"?"synthetic":"runtime-owner",qualified:runtime.mode!=="synthetic"});
}
