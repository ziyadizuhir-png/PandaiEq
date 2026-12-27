import {coefficients,requireThat,headroom} from "../dsp/biquad.ts";
import type {Filter} from "../dsp/biquad.ts";
// Independent PCM simulation. No AudioContext destination and no sound emitted.
export function renderPCM(input:Float32Array,bank:readonly Filter[],fs:number,attenuation?:number){
 const p=attenuation??headroom(bank,fs).preampDb;
 requireThat(Number.isFinite(p)&&p<=0&&bank.length<=10&&input.length<=fs*60*5,"Invalid render");
 let y=Float64Array.from(input,x=>{requireThat(Number.isFinite(x)&&Math.abs(x)<=1,"Invalid PCM");return x*10**(p/20)});
 for(const filter of bank){const a=coefficients(filter,fs);let s1=0,s2=0;
  for(let i=0;i<y.length;i++){const x=y[i],v=a[0]*x+s1;s1=a[1]*x-a[4]*v+s2;s2=a[2]*x-a[5]*v;y[i]=v;}
 }
 let peak=0;for(const v of y){requireThat(Number.isFinite(v),"Nonfinite PCM");peak=Math.max(peak,Math.abs(v))}
 return {pcm:y,samplePeak:peak,clipped:peak>1,truePeakCertified:false,playbackAuthorized:false};
}
export async function decodeFile(file:File){
 requireThat(file.size<=128*1024*1024,"File exceeds offline diagnostic limit");
 // Context is not connected to destination; decode only.
 const c=new OfflineAudioContext(2,1,48000);
 const audio=await c.decodeAudioData(await file.arrayBuffer());
 requireThat(audio.length*audio.numberOfChannels*4<=256*1024*1024&&audio.numberOfChannels<=2,"Audio too long or unsupported channels");
 let peak=0;for(let c=0;c<audio.numberOfChannels;c++)for(const x of audio.getChannelData(c)){requireThat(Number.isFinite(x),"Nonfinite decoded PCM");peak=Math.max(peak,Math.abs(x))}
 if(peak>1)for(let c=0;c<audio.numberOfChannels;c++){const x=audio.getChannelData(c);for(let i=0;i<x.length;i++)x[i]/=peak}
 return audio;
}
// Feature availability, not a certificate for a device, a filter bank or a listening trial.
// The actual live player still requires a checked bank, rate and explicit Play/Start.
export function verifyAudioGate(){return {enabled:true,neutralEnabled:true,runtimeChecksRequired:true,scientificQualificationEnabled:false,physicalOutputValidated:false,reason:"Audio available for normal listening. Actual-rate DSP and headroom checks run before output. Physical/acoustic validation is separate."} as const}
