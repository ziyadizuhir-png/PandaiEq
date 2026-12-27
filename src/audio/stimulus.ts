// Pure offline stimulus fixture. Never creates any real AudioContext or output.
// Digital cap is a conservative test bound, NOT an acoustic exposure standard.
import {requireThat} from "../dsp/biquad.ts";
import {supportedRates} from "./native.ts";

export function stimulus(kind:"step"|"warble"|"sweep",fc:number,fs:number,seconds:number,cap:number){
 requireThat((kind==="step"||kind==="warble"||kind==="sweep")&&(supportedRates as readonly number[]).includes(fs)&&Number.isFinite(fc)&&fc>=200&&fc<=8000&&seconds>=.05&&seconds<=1&&Number.isFinite(cap)&&cap>0&&cap<=.025,"Invalid offline stimulus");
 const n=Math.round(seconds*fs),fade=Math.round(.02*fs),x=new Float32Array(n);
 let phase=0;
 for(let i=0;i<n;i++){
  const lo=Math.max(200,fc/Math.SQRT2),hi=Math.min(8000,fc*Math.SQRT2);
  const f=kind==="sweep"?lo*(hi/lo)**(i/(n-1)):fc*(kind==="warble"?1+.01*Math.sin(2*Math.PI*4*i/fs):1);
  const ramp=Math.min(1,i/fade,(n-1-i)/fade),env=.5-.5*Math.cos(Math.PI*ramp);
  x[i]=cap*env*Math.sin(phase);phase+=2*Math.PI*f/fs;
 }
 return {pcm:x,fs,cap,minimumRestSeconds:2,playbackAuthorized:false as const};
}

// Compute duration from octave span and speed (oct/s), clamped to [1, 22] s.
export function sweepDuration(lo:number,hi:number,octPerSec=.5){
 requireThat([lo,hi,octPerSec].every(Number.isFinite)&&lo>=200&&hi<=8000&&hi>lo&&octPerSec>=.1&&octPerSec<=2,"Invalid sweep speed/range");
 const octaves=Math.log2(hi/lo);
 return Math.max(1,Math.min(22,Math.round((octaves/octPerSec)*10)/10));
}

// Bounded logarithmic sweep; frequency comes from the same analytic phase
// and audio-clock offset, with a fresh short ramp on each resumed segment.
export function sweepFrequency(lo:number,hi:number,seconds:number,reverse:boolean,t:number){
 const u=Math.max(0,Math.min(1,t/seconds));return reverse?hi*(lo/hi)**u:lo*(hi/lo)**u;
}

export function logSweep(lo:number,hi:number,fs:number,seconds=6,reverse=false,offset=0,cap=.005){
 requireThat([lo,hi,fs,seconds,offset,cap].every(Number.isFinite)&&(supportedRates as readonly number[]).includes(fs)&&lo>=200&&hi<=8000&&hi>lo&&seconds>=1&&seconds<=22&&offset>=0&&offset<seconds-.05&&cap>0&&cap<=.025,"Invalid bounded sweep");
 const n=Math.round((seconds-offset)*fs),x=new Float32Array(n),fade=Math.round(.025*fs),start=reverse?hi:lo,k=Math.log((reverse?lo:hi)/start)/seconds;
 for(let i=0;i<n;i++){const t=offset+i/fs,phase=2*Math.PI*start*Math.expm1(k*t)/k,r=Math.min(1,i/fade,(n-1-i)/fade);x[i]=cap*(.5-.5*Math.cos(Math.PI*r))*Math.sin(phase)}
 return x;
}
