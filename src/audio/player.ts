// Real-time candidate. The normal entry point remains fail-closed.
// CI may test a real AudioContext only with a positively identified silent sink.
import {requireThat} from "../dsp/biquad.ts";
import type {Filter} from "../dsp/biquad.ts";
import type {FitResult} from "../dsp/optimizer.ts";
import {compareLoop,compareFitted} from "./comparison.ts";
import {assertPlaybackAllowed,candidateGain,createNativeChain,loopSlice,supportedRates,validateLoop} from "./native.ts";

type Condition="A"|"B";
type Chain=ReturnType<typeof createNativeChain>;
type Active={source:AudioBufferSourceNode;chain:Chain;start:number;offset:number};
const FADE=.02;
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
 private volume=.25;
 private condition:Condition="B";
 private busy=false;
 private closed=false;
 private reason="Muted";
 private fitIdentity:string|null=null;
 private pair:ReturnType<typeof compareLoop>|ReturnType<typeof compareFitted>|null=null;
 private comparisonBank:Filter[]|null=null;
 private readonly silent:boolean;
 private readonly referenceEligible:boolean;
 private pauseOnHidden=()=>{if(document.hidden)this.stop("Backgrounded")};
 private pageExit=()=>this.stop("Page exit");
 private route=()=>{this.stop("Audio route changed · re-fit required");this.revision=-1;this.fitIdentity=null;this.pair=null};
 private stateChange=()=>{if(this.ctx.state!=="running")this.stop("Audio context interrupted")};
 private constructor(ctx:AudioContext,silent:boolean,referenceEligible=false){
  requireThat(supportedRates.some(x=>x===ctx.sampleRate),"Unsupported actual sample rate");
  this.ctx=ctx;this.silent=silent;this.referenceEligible=referenceEligible;ctx.addEventListener("statechange",this.stateChange);ctx.addEventListener("sinkchange",this.route);
  navigator.mediaDevices?.addEventListener("devicechange",this.route);
  document.addEventListener("visibilitychange",this.pauseOnHidden);window.addEventListener("pagehide",this.pageExit);
 }
 static owner(referenceEligible:boolean){
  // All gates must pass before creating the real default output context.
  // No user checkbox, silent validation or numerical fit can unlock this.
  assertPlaybackAllowed(referenceEligible);
  requireThat(!document.hidden,"Foreground required");
  const ctx=new AudioContext();
  try{return new CandidatePlayer(ctx,false,referenceEligible)}
  catch(e){void ctx.close();throw e}
 }
 static async silentValidation(fs:number){
  requireThat(supportedRates.some(x=>x===fs),"Unsupported sample rate");
  const ctx=new AudioContext({sampleRate:fs,sinkId:{type:"none"}} as AudioContextOptions);
  try{
   requireThat(typeof ctx.sinkId==="object"&&ctx.sinkId.type==="none","Silent audio sink not established");
   requireThat(ctx.sampleRate===fs,"Actual sample rate mismatch");
   return new CandidatePlayer(ctx,true);
  }catch(e){await ctx.close();throw e}
 }
 get sampleRate(){return this.ctx.sampleRate}
 get snapshot(){return {state:this.closed?"closed":this.busy?"transition":this.active?"playing":"muted",position:this.position(),condition:this.condition,volume:this.volume,revision:this.revision,sampleRate:this.sampleRate,reason:this.reason,loop:this.bounds?{...this.bounds}:null,silentSink:this.silent,fitIdentity:this.active?this.fitIdentity:null,levelMatch:this.pair?.method??null}}
 private position(){
  if(!this.active)return this.cursor;
  const t=this.active.offset+Math.max(0,this.ctx.currentTime-this.active.start);
  if(this.bounds&&this.clip){const d=this.clip.duration;return this.bounds.lo/this.sampleRate+((t-this.bounds.lo/this.sampleRate)%d+d)%d}
  return Math.min(this.track?.duration??0,t);
 }
 private detach(){
  const a=this.active;this.active=null;
  if(a){const g=a.chain.output.gain;g.cancelScheduledValues(this.ctx.currentTime);g.setValueAtTime(0,this.ctx.currentTime);a.source.onended=null;try{a.source.stop()}catch{}a.source.disconnect();a.chain.disconnect()}
 }
 stop(reason="STOP"){
  this.generation++;this.busy=false;this.detach();this.cursor=this.bounds?this.bounds.lo/this.sampleRate:0;this.reason=reason;
 }
 invalidateFit(reason="Fit changed · muted"){this.stop(reason);this.revision=-1;this.fitIdentity=null;this.pair=null;this.comparisonBank=null}
 loadBuffer(b:AudioBuffer){
  requireThat(!this.closed&&b.sampleRate===this.sampleRate&&b.length>0&&b.duration<=300&&b.numberOfChannels>=1&&b.numberOfChannels<=2,"Invalid audio buffer/sample rate");
  for(let c=0;c<b.numberOfChannels;c++)requireThat(b.getChannelData(c).every(v=>Number.isFinite(v)&&Math.abs(v)<=1),"PCM outside certified input domain");
  const copy=this.ctx.createBuffer(b.numberOfChannels,b.length,this.sampleRate);
  for(let c=0;c<b.numberOfChannels;c++)copy.copyToChannel(b.getChannelData(c),c);
  this.stop("Loaded, muted");this.track=copy;this.clip=null;this.bounds=null;this.cursor=0;this.bank=[];this.revision=-1;this.fitIdentity=null;this.pair=null;this.comparisonBank=null;this.condition="B";
 }
 async loadFile(f:File){
  requireThat(f.size<=32*1024*1024&&!this.closed,"File exceeds limit");
  this.stop("Decoding, muted");const g=this.generation;
  const buffer=await this.ctx.decodeAudioData(await f.arrayBuffer());
  requireThat(g===this.generation&&!this.closed,"Obsolete decode");
  this.loadBuffer(buffer);
 }
 private startAt(offset:number){
  requireThat(!this.closed&&this.ctx.state==="running"&&this.track,"Cannot start");
  if(this.silent)requireThat(typeof this.ctx.sinkId==="object"&&this.ctx.sinkId.type==="none","Silent sink lost");
  else{assertPlaybackAllowed(this.referenceEligible);requireThat(this.fitIdentity,"No eligible applied fit");if(this.condition==="A")requireThat(this.pair,"Comparison requires validated pair")}
  const source=this.ctx.createBufferSource(),plan=candidateGain(this.condition==="A"?(this.comparisonBank??[]):this.bank,this.sampleRate);
  const chain=createNativeChain(this.ctx,plan.bank,plan.gain);
  source.buffer=this.clip??this.track;source.loop=!!this.clip;source.connect(chain.input);chain.output.connect(this.ctx.destination);
  const offsetInClip=this.bounds?offset-this.bounds.lo/this.sampleRate:offset;
  const now=this.ctx.currentTime;
  chain.output.gain.setValueAtTime(0,now);
  chain.output.gain.linearRampToValueAtTime(this.volume*(this.pair?.gain[this.condition==="A"?0:1]??1),now+FADE);
  const active={source,chain,start:now,offset};this.active=active;
  source.onended=()=>{if(this.active===active){this.cursor=this.track?.duration??0;this.detach();this.reason="Ended, muted"}};
  try{source.start(now,Math.max(0,offsetInClip));this.reason=this.silent?"Silent candidate active":"Applied owner fit"}catch(e){this.stop("Start failed");throw e}
 }
 async play(){
  requireThat(!this.closed&&this.track&&!this.busy,"No ready track");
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
    p.cancelAndHoldAtTime(now);p.linearRampToValueAtTime(0,now+FADE);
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
 async pause(){await this.change(()=>{},false)}
 async setBank(bank:readonly Filter[],fs:number,revision:number){
  requireThat(this.silent,"Owner requires identified fit");
  requireThat(fs===this.sampleRate&&Number.isSafeInteger(revision)&&revision>this.revision,"Stale revision or sample rate mismatch");
  const b=candidateGain(bank,fs).bank;
  await this.change(()=>{this.bank=b;this.revision=revision;this.fitIdentity="silent:"+revision;this.pair=null;this.comparisonBank=null});
 }
 // Only the current immutable fit result at the actual context sample rate.
 async setFittedState(result:FitResult,fs:number,revision:number,identity:string){
  requireThat(fs===this.sampleRate&&Number.isSafeInteger(revision)&&revision>this.revision&&identity.length>0,"Obsolete fit identity/rate");
  requireThat(result.feasible&&result.triage,"Fit failed numerical triage");
  if(!this.silent)assertPlaybackAllowed(this.referenceEligible);
  const bank=candidateGain(result.filters,fs).bank;
  await this.change(()=>{this.bank=bank;this.revision=revision;this.fitIdentity=identity;this.pair=null;this.comparisonBank=null;this.condition="B"});
 }
 async prepareComparison(){
  requireThat(this.track&&this.bounds&&!this.active&&!this.busy,"Pause and select a loop first");
  const channels=Array.from({length:this.track.numberOfChannels},(_,i)=>this.track!.getChannelData(i));
  const pair=compareLoop(channels,this.sampleRate,this.bounds.lo/this.sampleRate,this.bounds.hi/this.sampleRate,this.bank);
  // Diagnostic only. Physical owner A/B remains locked pending validated perceptual method.
  requireThat(this.silent,"Owner level matching not validated");this.pair=pair;return pair;
 }
 async prepareFittedComparison(other:FitResult,identity:string,expected:string){
  requireThat(this.silent&&this.track&&this.bounds&&!this.active&&!this.busy&&this.fitIdentity===expected&&other.triage&&other.feasible&&identity!==expected,"Current silent fitted pair required");
  const bank=candidateGain(other.filters,this.sampleRate).bank;
  const pair=compareFitted(Array.from({length:this.track.numberOfChannels},(_,i)=>this.track!.getChannelData(i)),this.sampleRate,this.bounds.lo/this.sampleRate,this.bounds.hi/this.sampleRate,[bank,this.bank]);
  requireThat(pair.eligible,"Comparison render gate failed");this.comparisonBank=bank;this.pair=pair;return pair
 }
 async setCondition(c:Condition){
  requireThat(c==="A"||c==="B","Invalid comparison");
  if(!this.silent&&c==="A")throw Error("Owner A/B level matching unvalidated");
  if(c!==this.condition)await this.change(()=>{this.condition=c});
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
  await this.change(()=>{this.bounds=bounds;this.clip=clip;this.pair=null;this.comparisonBank=null;this.condition="B";if(this.cursor<bounds.lo/this.sampleRate||this.cursor>=bounds.hi/this.sampleRate)this.cursor=bounds.lo/this.sampleRate});
 }
 async clearLoop(){await this.change(()=>{this.bounds=null;this.clip=null;this.pair=null;this.comparisonBank=null;this.condition="B"})}
 setVolume(v:number){
  requireThat(Number.isFinite(v)&&v>=0&&v<=1&&!this.busy&&!this.closed,"Invalid volume or transition");
  this.volume=v;
  if(this.active){const p=this.active.chain.output.gain,now=this.ctx.currentTime;p.cancelAndHoldAtTime(now);p.linearRampToValueAtTime(v*(this.pair?.gain[this.condition==="A"?0:1]??1),now+FADE)}
 }
 async close(){
  if(this.closed)return;
  this.stop("Closed");this.closed=true;this.track=null;this.clip=null;this.bounds=null;
  this.ctx.removeEventListener("statechange",this.stateChange);this.ctx.removeEventListener("sinkchange",this.route);
  navigator.mediaDevices?.removeEventListener("devicechange",this.route);document.removeEventListener("visibilitychange",this.pauseOnHidden);window.removeEventListener("pagehide",this.pageExit);
  await this.ctx.close();
 }
}
