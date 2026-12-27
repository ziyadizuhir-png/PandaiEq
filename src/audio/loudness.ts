// BS.1770-5 Annex 1, mono/stereo only. Engineering measurement, not a
// certified meter or a claim of equal perceived loudness for short excerpts.
import {requireThat} from "../dsp/biquad.ts";
import {supportedRates} from "./native.ts";
export function kWeighting(fs:number){
 requireThat((supportedRates as readonly number[]).includes(fs),"Unsupported loudness rate");
 const k=Math.tan(Math.PI*1681.974450955533/fs),q=.7071752369554196,vh=10**(3.999843853973347/20),vb=vh**.4996667741545416,a=1+k/q+k*k;
 const t=Math.tan(Math.PI*38.13547087602444/fs),r=.5003270373238773,d=1+t/r+t*t;
 return [[(vh+vb*k/q+k*k)/a,2*(k*k-vh)/a,(vh-vb*k/q+k*k)/a,2*(k*k-1)/a,(1-k/q+k*k)/a],[1,-2,1,2*(t*t-1)/d,(1-t/r+t*t)/d]];
}
const lk=(x:number)=>-.691+10*Math.log10(x);
const mean=(x:number[])=>x.reduce((s,v)=>s+v,0)/x.length;
export function measureLoudness(channels:readonly (Float32Array|Float64Array)[],fs:number){
 const coeff=kWeighting(fs),n=channels[0]?.length??0,hop=Math.round(fs*.1),width=4*hop;
 requireThat(channels.length>=1&&channels.length<=2&&channels.every(c=>c.length===n)&&n>=width&&n<=20*fs,"Loudness requires 0.4–20 s mono/stereo");
 // Summed energy over 100 ms hops, four hops per block; no zero padding.
 const slots=new Float64Array(Math.floor(n/hop));
 for(const c of channels){const s=coeff.map(()=>[0,0]);for(let i=0;i<slots.length*hop;i++){
  let v=c[i];requireThat(Number.isFinite(v),"Nonfinite PCM");
  for(let j=0;j<coeff.length;j++){const [b0,b1,b2,a1,a2]=coeff[j],y=b0*v+s[j][0];s[j][0]=b1*v-a1*y+s[j][1];s[j][1]=b2*v-a2*y;v=y}
  slots[Math.floor(i/hop)]+=v*v/width;
 }}
 const blocks=Array.from({length:slots.length-3},(_,i)=>slots[i]+slots[i+1]+slots[i+2]+slots[i+3]);
 const absolute=blocks.filter(x=>lk(x)>-70);
 if(!absolute.length)return {lkfs:null,blocks:blocks.length,gated:0,short:n<3*fs};
 const rel=lk(mean(absolute))-10,kept=absolute.filter(x=>lk(x)>rel);
 return {lkfs:lk(mean(kept)),blocks:blocks.length,gated:kept.length,short:n<3*fs};
}
// Diagnostic 8x windowed-sinc interpolation, limited support and zero extension.
// Not a rigorous bound on the actual DAC reconstruction or BS.1770 true peak.
export function intersampleProxy(c:Float64Array|Float32Array,fs:number){
 requireThat(c.length>0&&c.length<=20*fs&&(supportedRates as readonly number[]).includes(fs),"Proxy extent");
 const half=12,weights=Array.from({length:8},(_,p)=>Array.from({length:half*2},(_,i)=>{
 const x=p/8-(i-half+1),s=x===0?1:Math.sin(Math.PI*x)/(Math.PI*x);
 return Math.abs(x)>=half?0:s*(.5+.5*Math.cos(Math.PI*x/half))
 }));
 let peak=0,samplePeak=0;
 for(let i=0;i<c.length;i++){requireThat(Number.isFinite(c[i]),"Invalid PCM");samplePeak=Math.max(samplePeak,Math.abs(c[i]));for(let p=1;p<8;p++){let y=0;for(let j=0;j<weights[p].length;j++)y+=(c[i+j-half+1]??0)*weights[p][j];peak=Math.max(peak,Math.abs(y))}}
 return {samplePeak,proxyPeak:Math.max(samplePeak,peak),oversampling:8,certified:false as const};
}
