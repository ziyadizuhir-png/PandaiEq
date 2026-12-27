// Internal listening-session identity; never persisted or imported as production approval.
import {requireThat,coefficients,magnitudePhase,logGrid} from "../dsp/biquad.ts";
import type {Filter} from "../dsp/biquad.ts";
import {candidateGain,nativeFilter,renderNativeOffline,supportedRates,BOUNDED_INPUT_CEILING_DB} from "./native.ts";
import {renderPCM} from "./offline.ts";
import {intersampleProxy} from "./loudness.ts";
const sessions=new WeakSet<OwnerSession>();
export type OwnerSession={readonly id:string;readonly openedAt:string};
export function openListeningSession():OwnerSession{
 const s=Object.freeze({id:crypto.randomUUID(),openedAt:new Date().toISOString()});sessions.add(s);return s
}
export function activateOwnerTesting(consent:boolean):OwnerSession{
 requireThat(consent===true,"Explicit Owner Testing consent required");return openListeningSession()
}
export function revokeOwnerTesting(s:OwnerSession){sessions.delete(s)}
export function ownerTestingActive(s:unknown):s is OwnerSession{return typeof s==="object"&&s!==null&&sessions.has(s as OwnerSession)}
export const OWNER_VOLUME_MAX=1,OWNER_VOLUME_DEFAULT=.5;
export function assertOwnerSession(s:unknown){requireThat(ownerTestingActive(s),"Invalid listening session")}
export function normalizePCM(channels:readonly Float32Array[]){
 let peak=0;
 requireThat(channels.length>=1&&channels.length<=2&&channels.every(c=>c.length===channels[0].length&&c.length>0),"Mono/stereo PCM required");
 for(const c of channels)for(const v of c){requireThat(Number.isFinite(v),"Nonfinite decoded PCM");peak=Math.max(peak,Math.abs(v))}
 return {peak,scale:peak>1?1/peak:1};
}
// Actual-context native frequency response, independent canonical PCM impulse,
// stress with conservative sample bound, and finite-window intersample proxy.
// Fail closed on any discrepancy. This is digital validation, not a DAC/SPL test.
export async function verifyOwnerBank(ctx:BaseAudioContext,bank:readonly Filter[]){
 const fs=ctx.sampleRate;
 requireThat(supportedRates.some(v=>v===fs),"Unsupported actual sample rate");
 const plan=candidateGain(bank,fs);
 requireThat(plan.sampleBound<=10**(BOUNDED_INPUT_CEILING_DB/20)+1e-10&&plan.gain<=1,"Combined bounded-input headroom failed");
 const f=Float32Array.from([...logGrid(150,20,Math.min(20000,fs*.49)),...plan.bank.map(k=>k.fc)]);
 let maxDb=0,maxPhase=0;
 for(const k of plan.bank){
  const n=nativeFilter(ctx,k),m=new Float32Array(f.length),p=new Float32Array(f.length);
  n.getFrequencyResponse(f,m,p);n.disconnect();
  const a=coefficients(k,fs);
  for(let i=0;i<f.length;i++){
   const [db,phase]=magnitudePhase(a,f[i],fs),d=p[i]-phase;
   maxDb=Math.max(maxDb,Math.abs(20*Math.log10(m[i])-db));
   maxPhase=Math.max(maxPhase,Math.abs(Math.atan2(Math.sin(d),Math.cos(d))));
  }
 }
 requireThat(maxDb<=.1&&maxPhase<=.02,"Actual browser native filter equivalence failed");
 const impulse=new Float32Array(4096);impulse[0]=1;
 const {out}=await renderNativeOffline([impulse],plan.bank,fs,"probe");
 const expected=renderPCM(impulse,plan.bank,fs,0).pcm;let maxPCM=0;
 for(let i=0;i<expected.length;i++)maxPCM=Math.max(maxPCM,Math.abs(expected[i]-out.getChannelData(0)[i]));
 requireThat(maxPCM<=1e-4,"Actual browser impulse equivalence failed");
 const stress=Float32Array.from({length:4096},(_,i)=>i===0?1:Math.sign(Math.sin(i*2.399963)));
 const rendered=await renderNativeOffline([stress],plan.bank,fs,"candidate",false);
 const peak=intersampleProxy(rendered.out.getChannelData(0),fs);
 requireThat(peak.samplePeak<=plan.sampleBound+1e-4&&peak.proxyPeak<=.5,"Native sample/intersample stress gate failed");
 return Object.freeze({fs,maxDb,maxPhase,maxPCM,sampleBound:plan.sampleBound,stressPeak:peak.samplePeak,intersampleProxy:peak.proxyPeak,truePeakCertified:false as const,physicalOutputValidated:false as const});
}
