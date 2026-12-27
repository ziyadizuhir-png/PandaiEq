// Offline diagnostic energy match, not BS.1770 or perceptual level matching.
// Both temporary gains only attenuate; never export them with PEQ.
import {requireThat} from "../dsp/biquad.ts";
import type {Filter} from "../dsp/biquad.ts";
import {candidateGain,loopSlice,validateLoop} from "./native.ts";
import {renderPCM} from "./offline.ts";
export function compareLoop(channels:readonly Float32Array[],fs:number,start:number,end:number,bank:readonly Filter[]){
 requireThat(channels.length>=1&&channels.length<=2&&channels.every(c=>c.length===channels[0].length),"Invalid channels");
 const {lo,hi}=validateLoop(start,end,channels[0].length,fs);
 requireThat(hi-lo<=20*fs,"Comparison diagnostic limited to 20 seconds");
 const plans=[candidateGain([],fs),candidateGain(bank,fs)];
 const energy=plans.map(plan=>{
  let sum=0;
  for(const c of channels){
   const p=renderPCM(loopSlice(c,lo,hi,fs),plan.bank,fs,plan.preampDb);
   requireThat(!p.clipped,"Comparison PCM clipped");
   for(const x of p.pcm)sum+=x*x;
  }
  return sum/(channels.length*(hi-lo))
 });
 requireThat(energy.every(e=>Number.isFinite(e)&&e>1e-12),"Insufficient signal for comparison");
 const quieter=Math.min(...energy),gain=energy.map(e=>Math.sqrt(quieter/e));
 return {gain,energy,lo,hi,matchedDb:10*Math.log10(energy[0]*gain[0]**2/(energy[1]*gain[1]**2)),method:"RMS diagnostic only",perceptualValidated:false as const};
}

// Compare arbitrary fitted banks over the identical PCM excerpt, including
// candidate input attenuation and loop fades. Recheck after attenuation
// because absolute gating can change. Never amplify to achieve matching.
import {measureLoudness,intersampleProxy} from "./loudness.ts";
export function compareFitted(channels:readonly Float32Array[],fs:number,start:number,end:number,banks:readonly [readonly Filter[],readonly Filter[]]){
 requireThat(channels.length>=1&&channels.length<=2&&channels.every(c=>c.length===channels[0].length),"Invalid channels");
 const {lo,hi}=validateLoop(start,end,channels[0].length,fs);
 requireThat(hi-lo>=fs*3&&hi-lo<=fs*20,"Use a 3–20 s excerpt for loudness comparison");
 const rendered=banks.map(bank=>{const plan=candidateGain(bank,fs);return channels.map(c=>{
 const p=renderPCM(loopSlice(c,lo,hi,fs),plan.bank,fs,plan.preampDb);requireThat(!p.clipped,"Comparison PCM clipped");return p.pcm
 })});
 const measured=rendered.map(c=>measureLoudness(c,fs));requireThat(measured.every(m=>m.lkfs!==null),"Insufficient gated signal");
 const quieter=Math.min(...measured.map(m=>m.lkfs!)),gain=measured.map(m=>10**((quieter-m.lkfs!)/20));
 const matched=rendered.map((c,i)=>measureLoudness(c.map(x=>x.map(v=>v*gain[i])),fs));
 const residual=matched.every(m=>m.lkfs!==null)?Math.abs(matched[0].lkfs!-matched[1].lkfs!):Infinity;
 const peaks=rendered.map((c,i)=>c.map(x=>intersampleProxy(x.map(v=>v*gain[i]),fs)));
 // 0.1 LU engineering matching tolerance; proxy peak guard is conservative
 // for this render only. Neither is permission to open a physical output.
 return {method:"BS.1770-5-based offline excerpt",gain,lo,hi,measured,matched,residual,peaks,eligible:residual<=.1&&peaks.every(c=>c.every(p=>p.proxyPeak<=.5)),perceptualValidated:false as const,authorized:false as const};
}
