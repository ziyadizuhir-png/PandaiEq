async () => {
 const {coefficients,magnitudePhase,quantize}=await import('/src/dsp/biquad.js');
 const {renderPCM}=await import('/src/audio/offline.js');
 const {nativeFilter,renderNativeOffline,loopSlice,validateLoop,createNativeChain}=await import('/src/audio/native.js');
 const cases=[],stress=[],transitions=[];
 for(const fs of [44100,48000,96000]){
  const filters=[{kind:'PK',fc:1500,g:3,q:1.2},{kind:'LS',fc:105,g:5,s:1},{kind:'HS',fc:10000,g:-3,s:1}].map(quantize);
  const high=Array.from({length:10},()=>({kind:'PK',fc:1500,g:3,q:1}));
  for(const bank of [...filters.map(f=>[f]),filters,high]){
   const ctx=new OfflineAudioContext(1,128,fs),hz=Float32Array.from({length:241},(_,i)=>20*1000**(i/240)),db=new Float64Array(hz.length),ph=new Float64Array(hz.length);
   for(const f of bank){
    const n=nativeFilter(ctx,f),m=new Float32Array(hz.length),p=new Float32Array(hz.length);
    n.getFrequencyResponse(hz,m,p);
    hz.forEach((x,i)=>{db[i]+=20*Math.log10(m[i]);ph[i]+=p[i]});
   }
   let maxDb=0,maxPhase=0;hz.forEach((x,i)=>{
    const expected=bank.map(f=>magnitudePhase(coefficients(f,fs),x,fs));
    const d=expected.reduce((t,a)=>t+a[0],0),a=expected.reduce((t,a)=>t+a[1],0);
    maxDb=Math.max(maxDb,Math.abs(db[i]-d));maxPhase=Math.max(maxPhase,Math.abs(Math.atan2(Math.sin(ph[i]-a),Math.cos(ph[i]-a))));
   });
   const x=new Float32Array(8192);x[0]=.1;
   const {out}=await renderNativeOffline([x],bank,fs,'probe'),pcm=out.getChannelData(0),oracle=renderPCM(x,bank,fs,0).pcm;
   let pcmError=0;pcm.forEach((v,i)=>pcmError=Math.max(pcmError,Math.abs(v-oracle[i])));
   cases.push({fs,types:bank.map(x=>x.kind),maxDb,maxPhase,pcmError,sos:bank.map(f=>coefficients(f,fs)),hz:[...hz],db:[...db],phase:[...ph],pcm:[...pcm]});
  }
  let seed=1234;const n=8192;
  const signals={silence:new Float32Array(n),impulse:Float32Array.from({length:n},(_,i)=>i===0?1:0),
    noise:Float32Array.from({length:n},()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return 2*seed/4294967296-1}),
    highGain:Float32Array.from({length:n},(_,i)=>Math.cos(2*Math.PI*1500*i/fs)),
    nearNyquist:Float32Array.from({length:n},(_,i)=>Math.sin(2*Math.PI*.48*i+.7))};
  for(const [name,x] of Object.entries(signals)){
   const {out,plan}=await renderNativeOffline([x,Float32Array.from(x,v=>-v)],high,fs,'candidate',true);
   const pcm=out.getChannelData(0),right=out.getChannelData(1);
   let peak=0,stereoError=0;pcm.forEach((v,i)=>{peak=Math.max(peak,Math.abs(v),Math.abs(right[i]));stereoError=Math.max(stereoError,Math.abs(v+right[i]))});
   stress.push({fs,name,peak,stereoError,sampleBound:plan.sampleBound,preamp:plan.preampDb,nominal:plan.nominalPreampDb,pcm:[...pcm]});
  }
  // A/B uses identical slice; offline output fades through zero at boundary.
  const music=Float32Array.from({length:Math.round(fs*.5)},(_,i)=>.7*Math.sin(2*Math.PI*1500*i/fs));
  const {lo,hi}=validateLoop(.1,.4,music.length,fs),slice=loopSlice(music,lo,hi,fs);
  const a=await renderNativeOffline([slice],[],fs,'candidate',true),b=await renderNativeOffline([slice],filters,fs,'candidate',true);
  const x=a.out.getChannelData(0),y=b.out.getChannelData(0);
  const joined=new Float32Array(x.length+y.length+x.length);joined.set(x);joined.set(y,x.length);joined.set(x,x.length+y.length);
  transitions.push({fs,loopFrames:slice.length,aEnd:x.at(-1),bStart:y[0],bEnd:y.at(-1),aStart:x[0],samplePeak:joined.reduce((p,v)=>Math.max(p,Math.abs(v)),0),pcm:[...joined]});
  // Candidate graph with zero default gain must output exact silence until deliberate opening.
  const c=new OfflineAudioContext(1,256,fs),s=c.createConstantSource(),chain=createNativeChain(c,filters,1);
  s.connect(chain.input);chain.output.connect(c.destination);s.start();
  const muted=(await c.startRendering()).getChannelData(0);
  if(muted.some(v=>v!==0))throw Error("Graph not muted by default");
 }
 return {cases,stress,transitions};
}
