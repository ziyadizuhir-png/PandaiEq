// STFT ranker following architecture/11. No perceptual masking or vocalist classifier.
import {requireThat,response} from "./biquad.ts";
import type {Filter} from "./biquad.ts";
import {shoulders} from "../domain/calibration.ts";
export const FFT=4096,HOP=1024,PIPELINE="hann4096-hop1024-contained-v1";
export const controls=["Master Tilt","Bass","Warmth","Vocals","Clarity","Air","Calibration check","Mid Body"] as const;
export type Control=typeof controls[number];
type Second={power:Float32Array;rms:number;peak:number;clipped:boolean};
type Window={start:number;duration:number;seam:number;crest:number};
export type Analysis={fs:number;hz:Float64Array;seconds:Second[];windows:Window[];runtimeMs:number;cacheBytes:number};
export type Suggestion={start:number;end:number;duration:number;contrast:number;medianContrast:number;coverage:number[];seam:number;crest:number;control:Control;reason:string};
const median=(a:number[])=>{const b=a.slice().sort((x,y)=>x-y);return b.length%2?b[b.length>>1]:(b[b.length/2-1]+b[b.length/2])/2};
export function analyze(channels:readonly Float32Array[],fs:number):Analysis{
 const started=performance.now();
 requireThat([44100,48000,96000].includes(fs)&&channels.length>=1&&channels.length<=2&&channels[0].length*channels.length*4<=256*1024*1024&&channels.every(x=>x.length===channels[0].length),"Invalid PCM/rate");
 const length=channels[0].length,seconds=Math.floor(length/fs),last=Math.min(FFT/2,Math.floor(20000*FFT/fs)),first=Math.max(1,Math.ceil(20*FFT/fs));
 const hz=Float64Array.from({length:last-first+1},(_,i)=>(i+first)*fs/FFT);
 const rev=new Uint16Array(FFT),cos=new Float64Array(FFT/2),sin=new Float64Array(FFT/2),hann=new Float64Array(FFT);
 for(let i=0;i<FFT;i++){let x=i,y=0;for(let j=0;j<12;j++){y=y*2+(x&1);x>>=1}rev[i]=y;hann[i]=.5-.5*Math.cos(2*Math.PI*i/FFT);if(i<FFT/2){cos[i]=Math.cos(-2*Math.PI*i/FFT);sin[i]=Math.sin(-2*Math.PI*i/FFT)}}
 const re=new Float64Array(FFT),im=new Float64Array(FFT),out:Second[]=[];
 for(let sec=0;sec<seconds;sec++){
  const lo=sec*fs,hi=lo+fs,p=new Float32Array(hz.length);let sum=0,peak=0,frames=0;
  for(const c of channels)for(let i=lo;i<hi;i++){const x=c[i];requireThat(Number.isFinite(x),"Invalid PCM sample");sum+=x*x;peak=Math.max(peak,Math.abs(x))}
  // Keep the global hop lattice, use only complete frames inside each second.
  // No padded frames or energy from outside a candidate.
  for(let start=Math.ceil(lo/HOP)*HOP;start+FFT<=hi;start+=HOP){
   frames++;
   for(const c of channels){
    for(let j=0;j<FFT;j++){re[rev[j]]=c[start+j]*hann[j];im[rev[j]]=0}
    for(let size=2;size<=FFT;size*=2){const half=size/2,stride=FFT/size;
     for(let k=0;k<FFT;k+=size)for(let j=0;j<half;j++){const a=k+j,b=a+half,t=j*stride,r=re[b]*cos[t]-im[b]*sin[t],i=re[b]*sin[t]+im[b]*cos[t];re[b]=re[a]-r;im[b]=im[a]-i;re[a]+=r;im[a]+=i}
    }
    for(let k=first;k<=last;k++)p[k-first]+=(k===FFT/2?1:2)*(re[k]**2+im[k]**2)/(FFT*FFT)
   }
  }
  for(let i=0;i<p.length;i++)p[i]/=Math.max(1,frames);
  out.push({power:p,rms:Math.sqrt(sum/(fs*channels.length)),peak,clipped:peak>=1});
 }
 const windows:Window[]=[],edge=Math.round(.02*fs);
 for(const duration of [6,12,20])for(let start=0;start+duration<=seconds;start++){
  const slices=out.slice(start,start+duration),rms=Math.sqrt(slices.reduce((s,v)=>s+v.rms**2,0)/duration),peak=Math.max(...slices.map(v=>v.peak));
  let e=0,norm=0;
  for(const c of channels)for(let i=0;i<edge;i++){const a=c[start*fs+i],b=c[(start+duration)*fs-edge+i];e+=(a-b)**2;norm+=a*a+b*b}
  windows.push({start,duration,seam:norm>0?Math.sqrt(e/norm):0,crest:rms>0?peak/rms:0});
 }
 return {fs,hz,seconds:out,windows,runtimeMs:performance.now()-started,cacheBytes:hz.byteLength+out.reduce((s,x)=>s+x.power.byteLength+24,0)+windows.length*32};
}
function regionMasks(control:Control,hz:Float64Array,fs:number,bracket?:{lo:number;center:number;hi:number}){
 let pred:((f:number)=>boolean)[];
 if(control==="Master Tilt")pred=[f=>f<1000,f=>f>=1000];
 else if(control==="Bass")pred=[f=>f<=105,f=>f>105];
 else if(control==="Air")pred=[f=>f>=10000,f=>f<10000];
 else if(control==="Calibration check"){
  requireThat(bracket&&bracket.lo<bracket.center&&bracket.center<bracket.hi,"Calibration bracket required");
  const v=[bracket.lo,bracket.center,bracket.hi];
  pred=v.map((c,i)=>f=>f>=Math.max(c/2**(1/12),i?Math.sqrt(v[i-1]*c):0)&&f<Math.min(c*2**(1/12),i<2?Math.sqrt(c*v[i+1]):Infinity))
 }else{
  requireThat(["Warmth","Vocals","Clarity","Mid Body"].includes(control),"Unknown control");
  const fc=control==="Warmth"?300:control==="Vocals"?2000:control==="Mid Body"?800:5000,[l,h]=shoulders(fc,control==="Clarity"||control==="Mid Body"?1:.8,fs);
  pred=[f=>f>=l&&f<=h,f=>f<l||f>h];
 }
 return pred.map(f=>Uint8Array.from(hz,x=>f(x)?1:0));
}
function contrast(p:Float32Array,h:readonly number[],masks:Uint8Array[]){
 let total=0,dot=0;const coverage=masks.map(()=>0);
 for(let i=0;i<p.length;i++){total+=p[i];dot+=p[i]*h[i];masks.forEach((m,k)=>{if(m[i])coverage[k]+=p[i]})}
 if(total<=0)return {v:0,coverage:coverage.map(()=>0)};
 const mu=dot/total;let variance=0;for(let i=0;i<p.length;i++)variance+=p[i]*(h[i]-mu)**2;
 return {v:Math.sqrt(Math.max(0,variance/total)),coverage:coverage.map(x=>x/total)};
}
export function rank(a:Analysis,control:Control,bankA:readonly Filter[],bankB:readonly Filter[],duration=12,bracket?:{lo:number;center:number;hi:number}){
 requireThat([6,12,20].includes(duration),"Invalid loop duration");
 const started=performance.now(),f=Array.from(a.hz),ra=response(bankA,f,a.fs),rb=response(bankB,f,a.fs),h=ra.map((v,i)=>rb[i]-v),masks=regionMasks(control,a.hz,a.fs,bracket);
 const sub=a.seconds.map(s=>contrast(s.power,h,masks)),all:Suggestion[]=[];
 let rejected={silence:0,clipped:0,coverage:0,contrast:0};
 for(const w of a.windows){if(w.duration!==duration)continue;
  const slices=a.seconds.slice(w.start,w.start+w.duration);
  if(slices.some(s=>s.clipped)){rejected.clipped++;continue}
  if(slices.filter(s=>s.rms>=1e-4).length<Math.ceil(duration/2)){rejected.silence++;continue}
  const mean=new Float32Array(a.hz.length);
  for(const s of slices)for(let i=0;i<mean.length;i++)mean[i]+=s.power[i];
  const m=contrast(mean,h,masks);
  if(m.coverage.some(c=>c<.01)){rejected.coverage++;continue}
  const v=median(sub.slice(w.start,w.start+w.duration).map(s=>s.v));
  if(m.v<=1e-6||v<=1e-6){rejected.contrast++;continue}
  all.push({start:w.start,end:w.start+w.duration,duration,contrast:m.v,medianContrast:v,coverage:m.coverage,seam:w.seam,crest:w.crest,control,reason:control==="Vocals"?"2 kHz energy and fitted spectral contrast; not vocal detection":"Band coverage and fitted spectral contrast"});
 }
 all.sort((x,y)=>y.medianContrast-x.medianContrast||y.contrast-x.contrast||x.seam-y.seam||x.start-y.start);
 const selected:Suggestion[]=[];for(const w of all){if(selected.every(x=>x.end<=w.start||w.end<=x.start))selected.push(w);if(selected.length===3)break}
 return {selected,rejected,rankMs:performance.now()-started,method:PIPELINE,perceptualValidated:false as const};
}
