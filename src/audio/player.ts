// Real-time playback. Runtime checks fail closed; no separate activation mode.
// CI may test a real AudioContext only with a positively identified silent sink.
import {requireThat} from "../dsp/biquad.ts";
import type {Filter} from "../dsp/biquad.ts";
import type {FitResult} from "../dsp/optimizer.ts";
import {compareLoop,compareFitted} from "./comparison.ts";
import {candidateGain,createNativeChain,loopSlice,supportedRates,validateLoop} from "./native.ts";

import {assertOwnerSession,ownerTestingActive,verifyOwnerBank,normalizePCM,OWNER_VOLUME_MAX,OWNER_VOLUME_DEFAULT} from "./owner.ts";
import type {OwnerSession} from "./owner.ts";
import {verifyAudioGate} from "./offline.ts";
import {stimulus,logSweep,sweepFrequency,sweepDuration} from "./stimulus.ts";
type Condition="A"|"B";
type Chain=ReturnType<typeof createNativeChain>;
type Active={source:AudioBufferSourceNode;chain:Chain;start:number;offset:number};
const FADE=.02;
export function holdGain(p:Pick<AudioParam,"cancelScheduledValues"|"setValueAtTime"|"value">&{cancelAndHoldAtTime?:(t:number)=>AudioParam},now:number){
 if(typeof p.cancelAndHoldAtTime==="function")p.cancelAndHoldAtTime(now);
 else{p.cancelScheduledValues(now);p.setValueAtTime(p.value,now)}
}
function hasSilentSink(ctx:AudioContext){
 const s=(ctx as AudioContext & {sinkId?:unknown}).sinkId;
 return typeof s==="object"&&s!==null&&(s as {type?:unknown}).type==="none";
}
export class CandidatePlayer{
 private ctx:AudioContext;
 private track:AudioBuffer|null=null;
 private clip:AudioBuffer|null=null;
 private bounds:{lo:number;hi:number}|null=null;
 private active:Active|null=null;
 private cursor=0;
 private generation=0;
 private revision=-1;
 private bank:Filter[]=[];
 private volume=OWNER_VOLUME_DEFAULT;
 private condition:Condition="B";
 private busy=false;
 private swap:Promise<void>=Promise.resolve();
 private pendingChain:Chain|null=null;
 private starts=0;
 private appliedLatencyMs=0;
 private closed=false;
 private reason="Muted";
 private fitIdentity:string|null=null;
 private pair:ReturnType<typeof compareLoop>|ReturnType<typeof compareFitted>|null=null;
 private comparisonBank:Filter[]|null=null;
 private readonly silent:boolean;
 private readonly session:OwnerSession|null;
 private checked:Awaited<ReturnType<typeof verifyOwnerBank>>|null=null;
 private bypass=false;
 private pairIdentities:readonly [string,string]|null=null;
 private tone:{source:AudioBufferSourceNode;chain:Chain;start:number;duration:number;offset:number;sweep:{lo:number;hi:number;seconds:number;reverse:boolean}|null}|null=null;
 private pausedSweep:{lo:number;hi:number;seconds:number;reverse:boolean;offset:number;neutral:boolean}|null=null;
 private restUntil=0;
 private decodedScale=1;
 private sweepVolume=.75;
 private manualTone:{osc:OscillatorNode;chain:ReturnType<typeof createNativeChain>;neutral:boolean;freq:number}|null=null;
 private contextEpoch=0;
 private authorized(){if(this.session){requireThat(verifyAudioGate().enabled,"Audio unavailable");assertOwnerSession(this.session)}}
 private get ownerMode(){return this.session!==null}
 get buffer(){return this.track}
 get preparedIdentity(){return this.fitIdentity}
 get matchIdentities(){return this.pairIdentities}
 get conditionIdentity(){return this.active?(this.condition==="A"?(this.pairIdentities?.[0]??"bypass"):(this.pairIdentities?.[1]??this.fitIdentity)):null}
 get comparison(){return this.pair}

 private pauseOnHidden=()=>{if(document.hidden)this.stop("Backgrounded")};
 private pageExit=()=>this.stop("Page exit");
 private route=()=>{this.contextEpoch++;this.checked=null;this.invalidateFit("Audio route changed · re-fit required")};
 private stateChange=()=>{if(this.ctx.state!=="running"){this.contextEpoch++;this.invalidateFit("Audio context interrupted · re-fit required")}};
 private constructor(ctx:AudioContext,silent:boolean,session:OwnerSession|null=null){
  requireThat(supportedRates.some(x=>x===ctx.sampleRate),"Unsupported actual sample rate");
  this.ctx=ctx;this.silent=silent;this.session=session;ctx.addEventListener("statechange",this.stateChange);ctx.addEventListener("sinkchange",this.route);
  navigator.mediaDevices?.addEventListener("devicechange",this.route);
  document.addEventListener("visibilitychange",this.pauseOnHidden);window.addEventListener("pagehide",this.pageExit);
 }
 static owner(session:OwnerSession){
  requireThat(verifyAudioGate().enabled,"Audio unavailable");assertOwnerSession(session);
  requireThat(!document.hidden,"Foreground required");
  let ctx:AudioContext;
  try{ctx=new AudioContext({sampleRate:48000})}catch{ctx=new AudioContext()}
  try{return new CandidatePlayer(ctx,false,session)}
  catch(e){void ctx.close();throw e}
 }
 // Same owner code path for CI, positively identified silent destination.
 static async ownerSilentValidation(session:OwnerSession,fs:number){
  assertOwnerSession(session);
  const ctx=new AudioContext({sampleRate:fs,sinkId:{type:"none"}} as AudioContextOptions);
  try{requireThat(hasSilentSink(ctx)&&ctx.sampleRate===fs,"Silent validation sink unavailable");return new CandidatePlayer(ctx,true,session)}
  catch(e){await ctx.close();throw e}
 }
 async arm(){
  this.authorized();requireThat(!this.closed&&!document.hidden,"Foreground required");
  if(this.checked&&this.ctx.state==="running")return this.checked;
  const g=this.generation;
  await this.ctx.resume();requireThat(g===this.generation&&this.ctx.state==="running","Audio context did not resume");
  const epoch=this.contextEpoch,checked=await verifyOwnerBank(this.ctx,[]);
  requireThat(g===this.generation&&epoch===this.contextEpoch&&!this.closed&&!document.hidden,"Obsolete audio check");
  this.authorized();this.checked=checked;return checked
 }
 static async silentValidation(fs:number){
  requireThat(supportedRates.some(x=>x===fs),"Unsupported sample rate");
  const ctx=new AudioContext({sampleRate:fs,sinkId:{type:"none"}} as AudioContextOptions);
  try{
   requireThat(hasSilentSink(ctx),"Silent audio sink not established");
   requireThat(ctx.sampleRate===fs,"Actual sample rate mismatch");
   return new CandidatePlayer(ctx,true);
  }catch(e){await ctx.close();throw e}
 }
 get sampleRate(){return this.ctx.sampleRate}
 get snapshot(){return {sourceStarts:this.starts,appliedLatencyMs:this.appliedLatencyMs,state:this.closed?"closed":this.busy?"transition":this.tone?"tone":this.active?"playing":"muted",position:this.position(),condition:this.condition,volume:this.volume,revision:this.revision,sampleRate:this.sampleRate,reason:this.reason,loop:this.bounds?{...this.bounds}:null,silentSink:this.silent,fitIdentity:this.active?this.fitIdentity:null,levelMatch:this.pair?.method??null,conditionIdentity:this.conditionIdentity,softwareCheck:this.checked,decodedScale:this.decodedScale,bypass:this.bypass,ownerTesting:this.ownerMode,physicalOutputValidated:false}}
 private position(){
  if(!this.active)return this.cursor;
  const t=this.active.offset+Math.max(0,this.ctx.currentTime-this.active.start);
  if(this.bounds&&this.clip){const d=this.clip.duration;return this.bounds.lo/this.sampleRate+((t-this.bounds.lo/this.sampleRate)%d+d)%d}
  const d=this.track?.duration??0;return d>0?t%d:0;
 }
 private detach(){
  const a=this.active;this.active=null;
  if(this.pendingChain){this.pendingChain.output.gain.value=0;this.pendingChain.disconnect();this.pendingChain=null}
  if(a){const g=a.chain.output.gain;g.cancelScheduledValues(this.ctx.currentTime);g.setValueAtTime(0,this.ctx.currentTime);a.source.onended=null;try{a.source.stop()}catch{}a.source.disconnect();a.chain.disconnect()}
 }
 stop(reason="STOP"){
  this.generation++;this.busy=false;this.detach();this.pausedSweep=null;this.stopManualTone();
  if(this.tone){const t=this.tone;this.tone=null;t.chain.output.gain.cancelScheduledValues(this.ctx.currentTime);t.chain.output.gain.setValueAtTime(0,this.ctx.currentTime);t.source.onended=null;try{t.source.stop()}catch{}t.source.disconnect();t.chain.disconnect();this.restUntil=performance.now()+2000}this.cursor=this.bounds?this.bounds.lo/this.sampleRate:0;this.reason=reason;
 }
 invalidateFit(reason="Fit changed · muted"){this.stop(reason);this.revision=-1;this.fitIdentity=null;this.pair=null;this.comparisonBank=null;this.pairIdentities=null;this.bypass=false;this.condition="B"}
 loadBuffer(b:AudioBuffer){
  requireThat(!this.closed&&b.sampleRate===this.sampleRate&&b.length>0&&b.length*b.numberOfChannels*4<=256*1024*1024&&b.numberOfChannels>=1&&b.numberOfChannels<=2,"Invalid audio buffer/sample rate");
  const norm=normalizePCM(Array.from({length:b.numberOfChannels},(_,i)=>b.getChannelData(i)));
  this.decodedScale=norm.scale;
  const copy=this.ctx.createBuffer(b.numberOfChannels,b.length,this.sampleRate);
  for(let c=0;c<b.numberOfChannels;c++){
   copy.copyToChannel(norm.scale===1?b.getChannelData(c):b.getChannelData(c).map(v=>v*norm.scale),c);
   const x=copy.getChannelData(c),n=Math.min(Math.round(.01*this.sampleRate),Math.floor(x.length/2));
   for(let i=0;i<n;i++){x[i]*=i/n;x[x.length-1-i]*=i/n}
  }
  this.stop("Loaded, muted");this.track=copy;this.clip=null;this.bounds=null;this.cursor=0;this.bank=[];this.revision=-1;this.fitIdentity=null;this.pair=null;this.comparisonBank=null;this.pairIdentities=null;this.bypass=false;this.condition="B";
 }
 async loadFile(f:File){
  requireThat(f.size<=128*1024*1024&&!this.closed,"File exceeds limit");
  this.stop("Decoding, muted");const g=this.generation;
  const buffer=await this.ctx.decodeAudioData(await f.arrayBuffer());
  requireThat(g===this.generation&&!this.closed,"Obsolete decode");
  this.loadBuffer(buffer);
 }
 private startAt(offset:number){
  requireThat(!this.closed&&this.ctx.state==="running"&&this.track,"Cannot start");
  if(this.silent)requireThat(hasSilentSink(this.ctx),"Silent sink lost");
  if(this.ownerMode){this.authorized();requireThat(this.checked&&this.fitIdentity&&!document.hidden&&!this.tone,"No current checked owner fit");if(this.condition==="A")requireThat(this.pair||this.bypass,"Comparison requires checked pair or explicit bypass")}
  const source=this.ctx.createBufferSource(),plan=candidateGain(this.condition==="A"?(this.comparisonBank??[]):this.bank,this.sampleRate);
  const chain=createNativeChain(this.ctx,plan.bank,plan.gain);
  source.buffer=this.clip??this.track;source.loop=true;source.connect(chain.input);chain.output.connect(this.ctx.destination);
  const offsetInClip=this.bounds?offset-this.bounds.lo/this.sampleRate:offset;
  const now=this.ctx.currentTime;
  chain.output.gain.setValueAtTime(0,now);
  chain.output.gain.linearRampToValueAtTime(this.volume*(this.pair?.gain[this.condition==="A"?0:1]??1),now+FADE);
  const active={source,chain,start:now,offset};this.active=active;
  source.onended=()=>{if(this.active===active){this.cursor=this.track?.duration??0;this.detach();this.reason="Ended, muted"}};
  try{source.start(now,Math.max(0,offsetInClip));this.starts++;this.reason=this.silent?"Silent candidate active":"EQ active"}catch(e){this.stop("Start failed");throw e}
 }
 async play(){
  this.authorized();requireThat(!this.closed&&this.track&&!this.busy&&!this.tone,"No ready track");
  if(this.active)return;
  requireThat(this.revision>=0,"No validated candidate revision");
  const g=++this.generation;
  try{await this.ctx.resume();requireThat(g===this.generation&&this.ctx.state==="running"&&!document.hidden,"Interrupted start");
   if(this.cursor>=this.track.duration)this.cursor=this.bounds?this.bounds.lo/this.sampleRate:0;
   this.startAt(this.cursor)
  }catch(e){if(g===this.generation)this.stop("Play failed");throw e}
 }
 private async change(apply:()=>void,resume=true){
  requireThat(!this.closed,"Player closed");
  if(this.busy){this.stop("Concurrent transition; stopped");throw Error("Transition busy")}
  const g=++this.generation,wasPlaying=!!this.active;
  this.busy=true;
  try{
   if(this.active){
    const p=this.active.chain.output.gain,now=this.ctx.currentTime;
    holdGain(p,now);p.linearRampToValueAtTime(0,now+FADE);
    // Wait for the actual audio clock, not merely elapsed wall time.
    const deadline=performance.now()+1000;
    while(this.ctx.currentTime<now+FADE&&g===this.generation&&this.ctx.state==="running"&&performance.now()<deadline)await new Promise(r=>setTimeout(r,5));
    requireThat(g===this.generation&&this.ctx.state==="running"&&this.ctx.currentTime>=now+FADE,"Transition interrupted");
    this.cursor=this.position();this.detach();
   }
   requireThat(g===this.generation,"Obsolete transition");
   apply();this.reason="Muted";
   if(wasPlaying&&resume&&this.track&&this.cursor<this.track.duration)this.startAt(this.cursor);
  }catch(e){if(g===this.generation)this.stop("Transition failed");throw e}
  finally{if(g===this.generation)this.busy=false}
 }
 // Serialize output-bank swaps. The source and its playback clock never change.
 // Both checked banks have bounded input gain; complementary linear weights
 // keep the sum <= 1 (including comparison attenuation).
 private live(bank:readonly Filter[],match:number,apply:()=>void,current=()=>true){
  const epoch=this.generation,request=performance.now();
  const run=async()=>{
   requireThat(epoch===this.generation&&current()&&!this.closed&&!this.busy,"Obsolete DSP transition");
   const a=this.active;if(!a){apply();return}
   const plan=candidateGain(bank,this.sampleRate),next=createNativeChain(this.ctx,plan.bank,plan.gain);
   this.pendingChain=next;a.source.connect(next.input);next.output.connect(this.ctx.destination);
   const old=a.chain;
   const wait=async(t:number)=>{
    const deadline=performance.now()+1000;
    while(this.ctx.currentTime<t&&epoch===this.generation&&this.ctx.state==="running"&&performance.now()<deadline)await new Promise(r=>setTimeout(r,4));
    requireThat(epoch===this.generation&&this.active===a&&this.ctx.state==="running"&&this.ctx.currentTime>=t,"Interrupted DSP transition");
   };
   try{
    await wait(this.ctx.currentTime+.025);
    requireThat(current(),"Obsolete DSP transition");
    const now=this.ctx.currentTime,end=now+.035;
    holdGain(old.output.gain,now);old.output.gain.linearRampToValueAtTime(0,end);
    next.output.gain.setValueAtTime(0,now);next.output.gain.linearRampToValueAtTime(this.volume*match,end);
    await wait(end);
    // Finish an already-started safe transition atomically. A newly queued
    // revision then supersedes it; a stale request never starts a new fade.
    a.source.disconnect(old.input);old.disconnect();a.chain=next;this.pendingChain=null;apply();
    if(this.active===a){const g=a.chain.output.gain,t=this.ctx.currentTime,matchGain=this.pair?.gain[this.condition==="A"?0:1]??1,want=this.volume*matchGain;if(Math.abs(g.value-want)>1e-6){holdGain(g,t);g.linearRampToValueAtTime(want,t+FADE)}}
    this.appliedLatencyMs=performance.now()-request;
   }catch(e){
    if(this.pendingChain===next){try{a.source.disconnect(next.input)}catch{}next.disconnect();this.pendingChain=null}
    if(epoch===this.generation&&this.active===a&&old.output.gain.value<.000001)this.stop("DSP transition interrupted");
    throw e;
   }
  };
  const task=this.swap.then(run);this.swap=task.catch(()=>{});return task;
 }
 async pause(){await this.change(()=>{},false)}
 async setBank(bank:readonly Filter[],fs:number,revision:number){
  requireThat(this.silent&&!this.ownerMode,"Owner requires identified fit");
  requireThat(fs===this.sampleRate&&Number.isSafeInteger(revision)&&revision>this.revision,"Stale revision or sample rate mismatch");
  const b=candidateGain(bank,fs).bank;
  await this.live(b,1,()=>{this.bank=b;this.revision=revision;this.fitIdentity="silent:"+revision;this.pair=null;this.comparisonBank=null});
 }
 // Only the current immutable fit result at the actual context sample rate.
 async setFittedState(result:FitResult,fs:number,revision:number,identity:string,current=()=>true){
  requireThat(fs===this.sampleRate&&Number.isSafeInteger(revision)&&revision>this.revision&&identity.length>0,"Obsolete fit identity/rate");
  requireThat(result.feasible&&(this.ownerMode||result.triage),"Fit failed feasibility/triage");
  const bank=candidateGain(result.filters,fs).bank;
  const g=this.generation,epoch=this.contextEpoch;
  let checked=this.checked;
  if(this.ownerMode){
   this.authorized();requireThat(!this.tone&&result.metrics.dipViolation<=1e-8,"Unsafe correction");
   checked=await verifyOwnerBank(this.ctx,bank);
   requireThat(g===this.generation&&epoch===this.contextEpoch&&current()&&!this.closed,"Obsolete checked fit");
  }
  await this.live(bank,1,()=>{this.authorized();this.bank=bank;this.checked=checked;this.revision=revision;this.fitIdentity=identity;this.pair=null;this.comparisonBank=null;this.pairIdentities=null;this.bypass=false;this.condition="B"},()=>current()&&revision>this.revision);
 }
 async setNeutralState(revision:number){
  this.authorized();requireThat(this.ownerMode&&Number.isSafeInteger(revision)&&revision>this.revision&&!this.tone,"Current owner session required");
  const g=this.generation,checked=await verifyOwnerBank(this.ctx,[]);
  requireThat(g===this.generation,"Neutral check interrupted");
  await this.change(()=>{this.checked=checked;this.bank=[];this.revision=revision;this.fitIdentity="neutral:"+revision;this.pair=null;this.pairIdentities=null;this.comparisonBank=null;this.condition="B";this.bypass=false},false)
 }
 async prepareOwnerComparison(other:readonly Filter[],identity:string,expected:string){
  this.authorized();requireThat(this.ownerMode&&this.track&&this.bounds&&!this.active&&!this.busy&&!this.tone&&this.fitIdentity===expected&&identity!==expected,"Pause and select current checked fit and loop");
  const g=this.generation,epoch=this.contextEpoch,bank=candidateGain(other,this.sampleRate).bank,fs=this.sampleRate;
  requireThat(JSON.stringify(bank)!==JSON.stringify(this.bank),"Tiada perubahan EQ terhasil.")
  await verifyOwnerBank(this.ctx,bank);
  requireThat(g===this.generation&&epoch===this.contextEpoch&&this.fitIdentity===expected,"Obsolete comparison");
  const channels=Array.from({length:this.track.numberOfChannels},(_,i)=>this.track!.getChannelData(i).slice(this.bounds!.lo,this.bounds!.hi));
  const pair=await new Promise<ReturnType<typeof compareFitted>>((resolve,reject)=>{
   const w=new Worker(new URL("../workers/compare.ts",import.meta.url),{type:"module"});
   const end=(err?:unknown,v?:ReturnType<typeof compareFitted>)=>{clearTimeout(timeout);w.terminate();err?reject(err):resolve(v!)};
   const timeout=setTimeout(()=>end(Error("Comparison timed out")),30000);
   w.onerror=()=>end(Error("Comparison worker failed"));
   w.onmessage=e=>e.data.error?end(Error(e.data.error)):end(undefined,e.data.result);
   w.postMessage({revision:g,channels,fs,banks:[bank,this.bank]},channels.map(c=>c.buffer))
  });
  requireThat(g===this.generation&&epoch===this.contextEpoch&&this.fitIdentity===expected&&pair.eligible&&pair.gain.every(x=>Number.isFinite(x)&&x>=0&&x<=1),"Comparison render or identity gate failed");
  this.authorized();this.comparisonBank=bank;this.pair=pair;this.pairIdentities=[identity,expected];this.bypass=false;this.condition="B";return pair
 }
 async setBypass(on:boolean){
  this.authorized();requireThat(this.ownerMode&&this.checked&&this.fitIdentity&&!this.tone,"Current owner fit required");
  await this.live(on?[]:this.bank,1,()=>{this.comparisonBank=null;this.pair=null;this.pairIdentities=null;this.bypass=on;this.condition=on?"A":"B"});
 }
 setSweepVolume(v:number){
  requireThat(Number.isFinite(v)&&v>=0&&v<=OWNER_VOLUME_MAX,"Invalid sweep volume");
  this.sweepVolume=v;
  const now=this.ctx.currentTime;
  if(this.tone){const p=this.tone.chain.output.gain;holdGain(p,now);p.linearRampToValueAtTime(v,now+.02)}
  if(this.manualTone){const p=this.manualTone.chain.output.gain;holdGain(p,now);p.linearRampToValueAtTime(v*.02,now+.02)}
 }
 private async testSignal(pcm:Float32Array,neutral:boolean,sweep:{lo:number;hi:number;seconds:number;reverse:boolean}|null=null,offset=0){
  this.authorized();requireThat(this.ownerMode&&!this.closed&&!this.tone&&performance.now()>=this.restUntil&&!document.hidden,"Wait at least two seconds between tone bursts");
  requireThat(neutral||(!this.bypass&&this.checked&&this.fitIdentity&&!this.fitIdentity.startsWith("neutral:")),"Current checked tuned EQ required; explicit neutral mode available");
  const bank=neutral?[]:this.bank.slice();this.stop("Tone preparation");const g=this.generation,epoch=this.contextEpoch;
  await this.ctx.resume();const checked=await verifyOwnerBank(this.ctx,bank);
  requireThat(g===this.generation&&epoch===this.contextEpoch&&this.ctx.state==="running"&&!document.hidden,"Tone check interrupted");
  this.authorized();const plan=candidateGain(bank,this.sampleRate),buffer=this.ctx.createBuffer(1,pcm.length,this.sampleRate);
  buffer.copyToChannel(pcm,0);const source=this.ctx.createBufferSource(),chain=createNativeChain(this.ctx,plan.bank,plan.gain);
  source.buffer=buffer;source.connect(chain.input);chain.output.connect(this.ctx.destination);
  const now=this.ctx.currentTime,t={source,chain,start:now,duration:buffer.duration,offset,sweep};this.tone=t;
  chain.output.gain.setValueAtTime(0,now);chain.output.gain.linearRampToValueAtTime(Math.min(this.sweepVolume,OWNER_VOLUME_MAX),now+.02);
  source.onended=()=>{if(this.tone===t){this.tone=null;chain.output.gain.value=0;source.disconnect();chain.disconnect();this.restUntil=performance.now()+2000;this.reason="Tone ended · rest"}};
  try{source.start(now);this.reason=neutral?"Neutral diagnostic signal":"Residual signal through tuned EQ";return checked}catch(err){this.stop("Tone start failed");throw err}
 }
 async playTone(kind:"step"|"warble"|"sweep",fc:number,neutral=false){
  return this.testSignal(stimulus(kind,fc,this.sampleRate,.75,.02).pcm,neutral);
 }
 async playSweep(lo:number,hi:number,reverse:boolean,neutral=false,offset=0,octPerSec=.5,fixedSeconds?:number){
  const seconds=fixedSeconds??sweepDuration(lo,hi,octPerSec),pcm=logSweep(lo,hi,this.sampleRate,seconds,reverse,offset,.02);
  this.pausedSweep=null;return this.testSignal(pcm,neutral,{lo,hi,seconds,reverse},offset);
 }
 async setManualTone(fc:number,neutral=false){
  this.authorized();
  requireThat(this.ownerMode&&!this.closed&&!document.hidden&&Number.isFinite(fc)&&fc>=200&&fc<=8000,"Invalid manual tone");
  if(this.manualTone&&this.manualTone.neutral===neutral){
   const now=this.ctx.currentTime;
   this.manualTone.freq=fc;
   this.manualTone.osc.frequency.setTargetAtTime(fc,now,.01);
   return;
  }
  requireThat(neutral||(!this.bypass&&this.checked&&this.fitIdentity&&!this.fitIdentity.startsWith("neutral:")),"Current checked tuned EQ required; explicit neutral mode available");
  this.stopManualTone();
  const bank=neutral?[]:this.bank.slice();const g=this.generation,epoch=this.contextEpoch;
  await this.ctx.resume();await verifyOwnerBank(this.ctx,bank);
  if(g!==this.generation||epoch!==this.contextEpoch||this.closed||document.hidden)return;
  const plan=candidateGain(bank,this.sampleRate);
  const osc=this.ctx.createOscillator(),chain=createNativeChain(this.ctx,plan.bank,plan.gain);
  osc.type="sine";osc.frequency.setValueAtTime(fc,this.ctx.currentTime);
  osc.connect(chain.input);chain.output.connect(this.ctx.destination);
  const now=this.ctx.currentTime;
  chain.output.gain.setValueAtTime(0,now);
  chain.output.gain.linearRampToValueAtTime(Math.min(this.sweepVolume,OWNER_VOLUME_MAX)*.02,now+.02);
  osc.start(now);
  this.manualTone={osc,chain,neutral,freq:fc};
 }
 stopManualTone(){
  const m=this.manualTone;if(!m)return;this.manualTone=null;
  const now=this.ctx.currentTime;
  try{m.chain.output.gain.cancelScheduledValues(now);m.chain.output.gain.setValueAtTime(0,now);m.osc.stop(now+.01)}catch{}
  try{m.osc.disconnect();m.chain.disconnect()}catch{}
 }
 get sweepStatus(){
  const t=this.tone;if(!t?.sweep)return null;
  const elapsed=Math.min(t.duration,Math.max(0,this.ctx.currentTime-t.start))+t.offset;
  return {frequency:sweepFrequency(t.sweep.lo,t.sweep.hi,t.sweep.seconds,t.sweep.reverse,elapsed),elapsed,...t.sweep};
 }
 pauseSweep(neutral:boolean){const s=this.sweepStatus;if(!s)return;this.stop("Sweep paused · rest");this.pausedSweep={lo:s.lo,hi:s.hi,seconds:s.seconds,reverse:s.reverse,offset:s.elapsed,neutral}}
 async resumeSweep(){const s=this.pausedSweep;requireThat(s&&s.offset<s.seconds-.05,"No resumable sweep");await this.playSweep(s.lo,s.hi,s.reverse,s.neutral,s.offset,.5,s.seconds)}
 get sweepPaused(){return !!this.pausedSweep}
 async prepareComparison(){
  requireThat(this.track&&this.bounds&&!this.active&&!this.busy,"Pause and select a loop first");
  const channels=Array.from({length:this.track.numberOfChannels},(_,i)=>this.track!.getChannelData(i));
  const pair=compareLoop(channels,this.sampleRate,this.bounds.lo/this.sampleRate,this.bounds.hi/this.sampleRate,this.bank);
  // Diagnostic-only path; ordinary listening uses checked matched comparison.
  requireThat(this.silent&&!this.ownerMode,"Use owner matched comparison");this.pair=pair;return pair;
 }
 async prepareFittedComparison(other:FitResult,identity:string,expected:string){
  requireThat(this.silent&&!this.ownerMode&&this.track&&this.bounds&&!this.active&&!this.busy&&this.fitIdentity===expected&&other.triage&&other.feasible&&identity!==expected,"Current silent fitted pair required");
  const bank=candidateGain(other.filters,this.sampleRate).bank;
  const pair=compareFitted(Array.from({length:this.track.numberOfChannels},(_,i)=>this.track!.getChannelData(i)),this.sampleRate,this.bounds.lo/this.sampleRate,this.bounds.hi/this.sampleRate,[bank,this.bank]);
  requireThat(pair.eligible,"Comparison render gate failed");this.comparisonBank=bank;this.pair=pair;return pair
 }
 async setCondition(c:Condition){
  requireThat(c==="A"||c==="B","Invalid comparison");
  if(this.ownerMode){this.authorized();requireThat(this.pair&&this.pairIdentities&&!this.tone,"Prepare matched experimental pair first")}
  if(c!==this.condition)await this.live(c==="A"?(this.comparisonBank??[]):this.bank,this.pair?.gain[c==="A"?0:1]??1,()=>{this.condition=c});
 }
 async seek(seconds:number){
  requireThat(this.track&&Number.isFinite(seconds)&&seconds>=0&&seconds<=this.track.duration,"Invalid seek");
  if(this.bounds)requireThat(seconds>=this.bounds.lo/this.sampleRate&&seconds<this.bounds.hi/this.sampleRate,"Seek outside loop");
  await this.change(()=>{this.cursor=seconds});
 }
 async setLoop(start:number,end:number){
  requireThat(this.track,"No track");
  const bounds=validateLoop(start,end,this.track.length,this.sampleRate);
  const clip=this.ctx.createBuffer(this.track.numberOfChannels,bounds.hi-bounds.lo,this.sampleRate);
  for(let c=0;c<clip.numberOfChannels;c++)clip.copyToChannel(loopSlice(this.track.getChannelData(c),bounds.lo,bounds.hi,this.sampleRate),c);
  await this.change(()=>{this.bounds=bounds;this.clip=clip;this.pair=null;this.comparisonBank=null;this.pairIdentities=null;this.bypass=false;this.condition="B";if(this.cursor<bounds.lo/this.sampleRate||this.cursor>=bounds.hi/this.sampleRate)this.cursor=bounds.lo/this.sampleRate});
 }
 async clearLoop(){await this.change(()=>{this.bounds=null;this.clip=null;this.pair=null;this.comparisonBank=null;this.pairIdentities=null;this.bypass=false;this.condition="B"})}
 setVolume(v:number){
  requireThat(Number.isFinite(v)&&v>=0&&v<=(this.ownerMode?OWNER_VOLUME_MAX:1)&&!this.busy&&!this.tone&&!this.closed,"Invalid volume or transition");
  this.volume=v;
  if(this.active&&!this.pendingChain){const p=this.active.chain.output.gain,now=this.ctx.currentTime;holdGain(p,now);p.linearRampToValueAtTime(v*(this.pair?.gain[this.condition==="A"?0:1]??1),now+FADE)}
 }
 async close(){
  if(this.closed)return;
  this.stop("Closed");this.closed=true;this.track=null;this.clip=null;this.bounds=null;
  this.ctx.removeEventListener("statechange",this.stateChange);this.ctx.removeEventListener("sinkchange",this.route);
  navigator.mediaDevices?.removeEventListener("devicechange",this.route);document.removeEventListener("visibilitychange",this.pauseOnHidden);window.removeEventListener("pagehide",this.pageExit);
  await this.ctx.close();
 }
}
