// Pure offline stimulus fixture. Never creates any real AudioContext or output.
// Digital cap is a conservative test bound, NOT an acoustic exposure standard.
import {requireThat} from "../dsp/biquad.ts";
export function stimulus(kind:"step"|"warble"|"sweep",fc:number,fs:number,seconds:number,cap:number){
 requireThat((kind==="step"||kind==="warble"||kind==="sweep")&&[44100,48000,96000].includes(fs)&&Number.isFinite(fc)&&fc>=200&&fc<=8000&&seconds>=.05&&seconds<=1&&Number.isFinite(cap)&&cap>0&&cap<=.025,"Invalid offline stimulus");
 const n=Math.round(seconds*fs),fade=Math.round(.02*fs),x=new Float32Array(n);
 let phase=0;
 for(let i=0;i<n;i++){
  const lo=Math.max(200,fc/Math.SQRT2),hi=Math.min(8000,fc*Math.SQRT2);
  const f=kind==="sweep"?lo*(hi/lo)**(i/(n-1)):fc*(kind==="warble"?1+.01*Math.sin(2*Math.PI*4*i/fs):1);
  const ramp=Math.min(1,i/fade,(n-1-i)/fade),env=.5-.5*Math.cos(Math.PI*ramp);
  x[i]=cap*env*Math.sin(phase);phase+=2*Math.PI*f/fs;
 }
 return {pcm:x,fs,cap,minimumRestSeconds:2,playbackAuthorized:false as const}
}
