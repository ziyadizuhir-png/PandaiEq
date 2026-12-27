// Shared native graph for offline probes and runtime-checked live playback.
import {coefficients,headroom,quantize,requireThat} from "../dsp/biquad.ts";
import type {Filter} from "../dsp/biquad.ts";
import {verifyAudioGate} from "./offline.ts";

export const supportedRates = [44100,48000,96000] as const;
export function validateNativeBank(bank:readonly Filter[],fs:number){
 requireThat(supportedRates.some(x=>x===fs),"Unsupported sample rate");
 requireThat(bank.length<=10,"Ten-band maximum");
 const q=bank.map(quantize);
 for(const k of q){
  requireThat(k.kind==="PK"||k.s===1,"Native shelf requires S=1");
  coefficients(k,fs);
 }
 return q;
}

// Conservative bounded-input sample gain per biquad. The transposed DF-II
// state is s=[s1,s2]; A=[[-a1,1],[-a2,0]]. Sum finite impulse then bound
// remaining tail in blocks with induced infinity norm ||A^k|| < 1.
// Exact arithmetic bound, inflated for numerical evaluation; not a DAC/SPL guarantee.
function sectionBound(k:Filter,fs:number){
 const b=coefficients(k,fs),n=8192;
 let s1=0,s2=0,total=0;
 for(let i=0;i<n;i++){
  const x=i===0?1:0,y=b[0]*x+s1;
  s1=b[1]*x-b[4]*y+s2;s2=b[2]*x-b[5]*y;
  total+=Math.abs(y);
 }
 let a=1,c=0,d=0,e=1,sum=0;
 const state=Math.max(Math.abs(s1),Math.abs(s2));
 for(let i=1;i<=262144;i++){
  sum+=Math.abs(a)+Math.abs(c);
  [a,c,d,e]=[-b[4]*a+d,-b[4]*c+e,-b[5]*a,-b[5]*c];
  const norm=Math.max(Math.abs(a)+Math.abs(c),Math.abs(d)+Math.abs(e));
  if(norm<.5){
   const v=total+state*sum/(1-norm);
   requireThat(Number.isFinite(v)&&v>0,"Invalid impulse bound");
   return v*1.01+1e-9;
  }
 }
 throw Error("Impulse tail bound not established");
}
export const BOUNDED_INPUT_CEILING_DB = -13;
export function candidateGain(bank:readonly Filter[],fs:number){
 const q=validateNativeBank(bank,fs),h=headroom(q,fs);
 let l1=1;
 for(const k of q)l1*=sectionBound(k,fs);
 requireThat(Number.isFinite(l1)&&l1>0,"Invalid combined bound");
 // -13 dBFS bounded-input sample target plus 1 dB sampled EQ headroom (keeps worst-case
 // 8x alternating-sign intersample proxy < 0.5). Not a true-peak or DAC/SPL certificate.
 const gain=Math.min(1,10**(h.preampDb/20),10**(BOUNDED_INPUT_CEILING_DB/20)/Math.max(1,l1));
 return {bank:q,gain,l1,preampDb:20*Math.log10(gain),nominalPreampDb:h.preampDb,sampleBound:l1*gain,truePeakCertified:false as const,playbackAuthorized:false as const};
}
export function nativeFilter(ctx:BaseAudioContext,k:Filter){
 const [q]=validateNativeBank([k],ctx.sampleRate);
 const n=ctx.createBiquadFilter();n.type=q.kind==="PK"?"peaking":q.kind==="LS"?"lowshelf":"highshelf";
 n.frequency.value=q.fc;n.gain.value=q.g;n.detune.value=0;
 if(q.kind==="PK")n.Q.value=q.q;
 return n;
}
export function createNativeChain(ctx:BaseAudioContext,bank:readonly Filter[],gain:number){
 const q=validateNativeBank(bank,ctx.sampleRate);
 requireThat(Number.isFinite(gain)&&gain>=0&&gain<=1,"Invalid attenuation");
 const input=ctx.createGain(),output=ctx.createGain();
 // Both changes must be explicit; graph starts muted.
 input.gain.value=gain;output.gain.value=0;
 let last:AudioNode=input;
 const filters=q.map(k=>nativeFilter(ctx,k));
 for(const node of filters){last.connect(node);last=node}
 last.connect(output);
 return {input,output,filters,disconnect(){input.disconnect();for(const n of filters)n.disconnect();output.disconnect()}};
}
export function validateLoop(start:number,end:number,length:number,fs:number){
 requireThat([start,end,length,fs].every(Number.isFinite)&&Number.isInteger(length)&&fs>0&&start>=0&&end>start,"Invalid loop");
 const lo=Math.round(start*fs),hi=Math.round(end*fs);
 requireThat(hi<=length&&hi-lo>=Math.ceil(.25*fs),"Loop must be within track and >=250 ms");
 return {lo,hi};
}
// Slice for both A/B conditions with identical sample boundaries. Apply a
// 10 ms linear boundary fade (no overlapping filter banks) for repeated loops.
export function loopSlice(x:Float32Array,lo:number,hi:number,fs:number){
 requireThat(Number.isInteger(lo)&&Number.isInteger(hi)&&lo>=0&&hi<=x.length&&hi-lo>=Math.ceil(.25*fs),"Invalid loop samples");
 const y=x.slice(lo,hi),n=Math.min(Math.round(.01*fs),Math.floor(y.length/2));
 for(let i=0;i<n;i++){const g=i/n;y[i]*=g;y[y.length-1-i]*=g}
 return y;
}
export async function renderNativeOffline(channels:readonly Float32Array[],bank:readonly Filter[],fs:number,mode:"probe"|"candidate"="candidate",fadeEdges=false){
 requireThat(channels.length>=1&&channels.length<=2&&channels[0].length>=2&&channels[0].length<=fs*60*5,"Invalid offline PCM length");
 requireThat(channels.every(c=>c.length===channels[0].length&&c.every(v=>Number.isFinite(v)&&Math.abs(v)<=1)),"Invalid PCM");
 const plan=candidateGain(bank,fs),ctx=new OfflineAudioContext(channels.length,channels[0].length,fs),buffer=ctx.createBuffer(channels.length,channels[0].length,fs);
 channels.forEach((c,i)=>buffer.copyToChannel(c,i));
 const src=ctx.createBufferSource();src.buffer=buffer;
 const chain=createNativeChain(ctx,plan.bank,mode==="probe"?1:plan.gain);
 src.connect(chain.input);chain.output.connect(ctx.destination);
 if(fadeEdges){const end=(buffer.length-1)/fs,fade=Math.min(.02,end/2);chain.output.gain.setValueAtTime(0,0);chain.output.gain.linearRampToValueAtTime(1,fade);chain.output.gain.setValueAtTime(1,end-fade);chain.output.gain.linearRampToValueAtTime(0,end)}else chain.output.gain.setValueAtTime(1,0);
 src.start(0);
 const out=await ctx.startRendering();
 return {out,plan};
}

// EQ request admission only. A compatible reference admits fitting, not output.
// The live player still checks the actual context, quantized bank and playback identity.
export function assertPlaybackAllowed(referenceEligible:boolean){
 requireThat(verifyAudioGate().enabled&&referenceEligible===true,"EQ request requires a compatible reference");
}
