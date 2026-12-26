// Port of architecture/reference_implementations/target.mjs, extending RBJ-1.
export type Filter = {kind:"PK";fc:number;g:number;q:number}|{kind:"LS"|"HS";fc:number;g:number;s:number};
export type SOS = readonly [number,number,number,number,number,number];
export function requireThat(ok:unknown,message:string):asserts ok {if(!ok)throw new Error(message)}
export function coefficients(k:Filter,fs:number):SOS {
  const {fc,g}=k;
  requireThat([fc,g,fs].every(Number.isFinite)&&fs>=8000&&fc>0&&fc<fs/2,"Invalid filter frequency/gain/sample rate");
  requireThat(Math.abs(g)<=60,"Excessive gain");
  const A=10**(g/40),w=2*Math.PI*fc/fs,c=Math.cos(w);
  let b:number[];
  if(k.kind==="PK"){
    requireThat(Number.isFinite(k.q)&&k.q>0&&!('s' in k),"Invalid peak Q");
    const h=Math.sin(w)/(2*k.q);
    b=[1+h*A,-2*c,1-h*A,1+h/A,-2*c,1-h/A];
  }else{
    requireThat(["LS","HS"].includes(k.kind)&&Number.isFinite(k.s)&&k.s>0&&k.s<=1&&!('q' in k),"Invalid shelf S");
    const t=k.kind==="LS"?1:-1,u=A+1,v=A-1;
    const d=Math.sqrt(A)*Math.sin(w)*Math.sqrt((A+1/A)*(1/k.s-1)+2);
    b=[A*(u-t*v*c+d),2*t*A*(v-t*u*c),A*(u-t*v*c-d),u+t*v*c+d,-2*t*(v+t*u*c),u+t*v*c-d];
  }
  const a=b.map(x=>x/b[3]) as unknown as SOS;
  requireThat(a.every(Number.isFinite)&&Math.abs(a[5])<1&&1+a[4]+a[5]>0&&1-a[4]+a[5]>0,"Unstable coefficients");
  return a;
}
export function radius(a:SOS):number {
  const d=a[4]*a[4]-4*a[5];
  return d<0?Math.sqrt(a[5]):Math.max(Math.abs((-a[4]+Math.sqrt(d))/2),Math.abs((-a[4]-Math.sqrt(d))/2));
}
export function magnitudePhase(a:SOS,f:number,fs:number):[number,number] {
  requireThat(Number.isFinite(f)&&f>=0&&f<=fs/2,"Frequency outside Nyquist");
  const w=2*Math.PI*f/fs,c=Math.cos(w),s=Math.sin(w);
  const nr=(a[0]+a[2])*c+a[1],ni=(a[0]-a[2])*s;
  const dr=(a[3]+a[5])*c+a[4],di=(a[3]-a[5])*s;
  return [20*Math.log10(Math.hypot(nr,ni)/Math.hypot(dr,di)),Math.atan2(ni,nr)-Math.atan2(di,dr)];
}
export function response(bank:readonly Filter[],freq:readonly number[],fs=48000):number[]{
  requireThat(bank.length<=10,"Ten-band maximum");
  const a=bank.map(k=>coefficients(k,fs));
  return freq.map(f=>a.reduce((v,k)=>v+magnitudePhase(k,f,fs)[0],0));
}
export function phaseDelay(bank:readonly Filter[],freq:readonly number[],fs:number){
  requireThat(bank.length<=10&&freq.length>=2&&freq.every((v,i)=>i===0||v>freq[i-1]),"Ordered phase grid required");
  const a=bank.map(k=>coefficients(k,fs));
  const phase=freq.map(f=>a.reduce((v,k)=>v+magnitudePhase(k,f,fs)[1],0));
  for(let i=1;i<phase.length;i++)phase[i]-=2*Math.PI*Math.round((phase[i]-phase[i-1])/(2*Math.PI));
  return {phase,delaySeconds:freq.map((_,i)=>{const l=Math.max(i-1,0),h=Math.min(i+1,freq.length-1);return -(phase[h]-phase[l])/(2*Math.PI*(freq[h]-freq[l]))})};
}
export function shelfQ(g:number,s:number){return 1/Math.sqrt((10**(g/40)+10**(-g/40))*(1/s-1)+2)}
export function quantize(k:Filter):Filter{
  const tick=(v:number)=>Math.sign(v)*Math.round(Math.abs(v)*100)/100;
  return k.kind==="PK"?{kind:k.kind,fc:tick(k.fc),g:tick(k.g),q:tick(k.q)}:{kind:k.kind,fc:tick(k.fc),g:tick(k.g),s:tick(k.s)};
}
export const logGrid=(n:number,lo=20,hi=20000)=>Array.from({length:n},(_,i)=>i===n-1?hi:lo*(hi/lo)**(i/(n-1)));
export function headroom(bank:readonly Filter[],fs:number){
  // Include endpoints and centers. Refine around sampled maxima (sampled bound, not a proof).
  const f=[0,...logGrid(4097,Math.min(1,fs/2/4097),fs/2),...bank.map(b=>b.fc)].sort((a,b)=>a-b);
  const y=response(bank,f,fs);
  let peak=Math.max(0,...y); let radiusMax=0;
  for(let i=1;i+1<f.length;i++)if(y[i]>y[i-1]&&y[i]>=y[i+1]){
    let l=f[i-1],h=f[i+1];
    for(let j=0;j<22;j++){const u=l+(h-l)/3,v=h-(h-l)/3,[a,b]=response(bank,[u,v],fs);peak=Math.max(peak,a,b);if(a<b)l=u;else h=v}
  }
  for(const k of bank)radiusMax=Math.max(radiusMax,radius(coefficients(k,fs)));
  return {peakGainDb:peak,preampDb:Math.floor((-peak-1)*100)/100,poleRadius:radiusMax,certifiedTruePeak:false};
}
