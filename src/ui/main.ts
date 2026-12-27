import {loadRegistry,compatibility} from "../domain/registry.ts";
import {parseFR,bandAligned,interp,validateMeasurement,sha} from "../domain/fr.ts";
import type {Measurement,Rig} from "../domain/fr.ts";
import {initial as sixInitial,pilot,sevenInitial as initial,sevenRanges as ranges,sevenBasis,migrateSeven,legacySix,isSeven,isPilot,target,targetGrid,renderText,makeProfile,restoreProfile} from "../domain/target.ts";
import type {Six,Seven,Profile,Basis} from "../domain/target.ts";
import type {FitResult} from "../dsp/optimizer.ts";
import {decodeFile,renderPCM,verifyAudioGate} from "../audio/offline.ts";
import {openListeningSession,ownerTestingActive} from "../audio/owner.ts";
import type {OwnerSession} from "../audio/owner.ts";
import {ownerDraftAnchor,ownerDraftEligibility} from "../domain/owner-draft.ts";
import type {OwnerDraft} from "../domain/owner-draft.ts";
import {readOwnerFeedback,saveOwnerFeedback} from "../domain/owner-feedback.ts";
import type {OwnerFeedback,FeedbackFeature} from "../domain/owner-feedback.ts";
import {assertPlaybackAllowed} from "../audio/native.ts";
import {CandidatePlayer} from "../audio/player.ts";
import {makeCalibration,restoreCalibration,estimateShape,validateBracket,equalBinding,refineGain} from "../domain/calibration.ts";
import type {CalibrationRecord,CalibrationBinding,Bracket} from "../domain/calibration.ts";
import {stimulus} from "../audio/stimulus.ts";
import type {Suggestion,Control} from "../dsp/smart-listening.ts";
import type {pairedCalibration} from "../dsp/calibration-fit.ts";
import {RevisionGuard,readLibrary,writeLibrary,readActive} from "../storage/profiles.ts";
import {response} from "../dsp/biquad.ts";
import {prepareNativeAutoEq,portableFiles,diagnosticPEQ} from "../domain/portable.ts";
import {captureFit,compareRealized,compareExperimentalBody,compareOwnerRealized} from "../domain/realization.ts";
import type {RealizedFit} from "../domain/realization.ts";
import {bodyTarget,bodyProfile,restoreBody,bodyBasis} from "../domain/experiment.ts";
import {draftObservation,restoreObservation,estimatePersonalPreference} from "../domain/preference-learning.ts";
import type {Observation} from "../domain/preference-learning.ts";
import {prepareTrial,finishTrial,finishOwnerTrial} from "../domain/blind.ts";
import type {Trial} from "../domain/blind.ts";
import {fingerprint,inspectEnvironment,equalAnchor,projectSound,restoreMeasurement} from "../domain/environment.ts";
import type {Environment,Anchor,ManualSound} from "../domain/environment.ts";
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const inp=(id:string)=>$<HTMLInputElement>(id), val=(id:string)=>inp(id).value;
const click=(id:string,fn:()=>unknown)=>$(id).addEventListener("click",async()=>{try{await fn()}catch(e){toast(String(e))}});
const set=(id:string,v:string)=>$(id).textContent=v;
let toastTimer=0,toastMsg="";
function hideToast(){clearTimeout(toastTimer);toastTimer=0;toastMsg="";set("toast-text","");$("toast").hidden=true}
function scheduleToast(){clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>{if($("toast").matches(":hover")||$("toast").contains(document.activeElement)){scheduleToast();return}hideToast()},4000)}
function toast(s:string){toastMsg=s;set("toast-text",s);$("toast").hidden=!s;if(s)scheduleToast();else clearTimeout(toastTimer)}
click("toast-close",hideToast);$("toast").addEventListener("pointerleave",()=>{if(toastMsg)scheduleToast()});$("toast").addEventListener("focusout",()=>{if(toastMsg)scheduleToast()});
// Retrieve the owner's already-hosted original repository exports; no reference
// TXT is bundled into the public Pages build. Pin both source and byte identity.
const referenceRoot="references/jm1-df-pilot-v1/";
const originalSource="https://raw.githubusercontent.com/ziyadizuhir-png/PandaiEq/a4f7f2a43e1700e4987510921dad5ab1ff2eb2bd/";
const pilotHashes:Record<string,string>={
 "jm1-df-5128-tilt-n1-b105-p2.txt":"df05797922e17be985ac391f05ee4f4c3e7db83754ec90b05cb163f6d76c3fc3",
 "jm1-df-711-tilt-n1-b105-p2.txt":"532109604ff263459c9c31dd71d08b600af1aabef9d9012d5c9d3104254e174e"
};
const referenceNames=Object.keys(pilotHashes),verifiedReferences=new Map<string,string>();
const referenceKey=(name:string)=>"pandai.reference."+name;
async function acceptReference(name:string,value:string){
 if(!Object.hasOwn(pilotHashes,name)||value.length>100000||await sha(value)!==pilotHashes[name])throw Error("Original reference hash mismatch · "+name);
 verifiedReferences.set(name,value);
 try{localStorage.setItem(referenceKey(name),value)}catch{/* usable for this session; persistent storage may be unavailable */}
 return value
}
async function fetchReference(url:string){
 const r=await fetch(url,{credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error("Reference unavailable");return r.text()
}
async function retrieveReference(name:string){
 try{const local=localStorage.getItem(referenceKey(name));if(local!==null)return await acceptReference(name,local)}catch{/* rejected cache, retry original */}
 try{return await acceptReference(name,await fetchReference("./"+referenceRoot+name))}catch{/* public shell deliberately omits reference bytes */}
 return acceptReference(name,await fetchReference(originalSource+referenceRoot+name))
}
const readReference=async(p:string)=>{
 if(p.endsWith(".txt")){
  const value=verifiedReferences.get(p.split("/").at(-1)!);if(value===undefined)throw Error("Reference unavailable");return value
 }
 return fetchReference("./"+p)
};
async function bootRegistry(){
 const pane=$("reference-setup"),shell=document.querySelector<HTMLElement>(".shell")!;
 pane.hidden=false;shell.hidden=true;set("reference-status","Memuatkan dan menyemak reference JM-1 asal…");
 await Promise.allSettled(referenceNames.map(retrieveReference));
 const finish=async()=>{const r=await loadRegistry(readReference);pane.hidden=true;shell.hidden=false;return r};
 if(verifiedReferences.size===referenceNames.length)return finish();
 const updateSetup=()=>{
  const missing=referenceNames.filter(n=>!verifiedReferences.has(n));
  referenceNames.forEach(n=>{const rig=n.includes("-5128-")?"5128":"711";$("reference-file-"+rig).hidden=!missing.includes(n)});
  set("reference-status","Reference belum tersedia: "+missing.map(n=>n.includes("-5128-")?"5128":"711").join(", ")+". Cuba semula apabila online, atau pilih fail asal yang belum tersedia.");
 };
 updateSetup();$("reference-fallback").hidden=false;
 return new Promise<Awaited<ReturnType<typeof loadRegistry>>>(resolve=>{
  let loading=false;
  const attempt=async(retry:boolean)=>{
   if(loading)return;loading=true;
   try{
    if(retry)await Promise.allSettled(referenceNames.filter(n=>!verifiedReferences.has(n)).map(retrieveReference));
    else for(const n of referenceNames.filter(n=>!verifiedReferences.has(n))){
     const rig=n.includes("-5128-")?"5128":"711",f=inp("local-ref-"+rig).files?.[0];
     if(f&&f.size<=100000)await acceptReference(n,await f.text())
    }
    if(verifiedReferences.size===referenceNames.length)resolve(await finish());else updateSetup()
   }catch(e){updateSetup();set("reference-status","Fail tidak diterima: "+String(e))}
   finally{loading=false}
  };
  click("reference-continue",()=>attempt(false));click("reference-retry",()=>attempt(true));
 })
}
const registration="serviceWorker" in navigator?navigator.serviceWorker.register("./sw.js").catch(()=>null):Promise.resolve(null);
const registry=await bootRegistry();
let ref=registry[0],z:Seven=initial,basis:Basis=sevenBasis,parent:string|null=null;
let current:string|null=null,page="tune",undoStack:{z:Seven;ref:typeof ref;basis:Basis;parent:string|null;current:string|null}[]=[],generation=0;
let learningChoice="",rejectedCandidate="";
type Item={id:string;environment:Environment|null;anchor:Anchor|null;notes:string;measurement:Measurement;review:Parameters<typeof compatibility>[2];referenceId:string;controls:Seven;basis:Basis;parent:string|null;calibrations?:CalibrationRecord[];activeCalibrationId?:string|null;ownerDraft?:OwnerDraft;draftAnchor?:Anchor|null};
let items:Item[]=[],revisions:ManualSound[]=[],libraryRevision:string|null=null,libraryLocked=false,rawCorruptLibrary:any=null,quarantinedRecords:{kind:string;id?:string;error:string;raw:unknown}[]=[],projected:Awaited<ReturnType<typeof projectSound>>|null=null;
let sourceSound:ManualSound|null=null;let importedTarget:Awaited<ReturnType<typeof parseFR>>|null=null;
type BodyRevision=Awaited<ReturnType<typeof bodyProfile>>;
let observations:Observation[]=[],bodyRevisions:BodyRevision[]=[],deletedObservations:Observation[]|null=null;
let currentRealized:RealizedFit|null=null,previousRealized:RealizedFit|null=null;
const fitControlSnapshots=new Map<string,Seven>();
let trial:Trial|null=null,repeatTrial:Trial|null=null,compareWorker:Worker|null=null,compareRevision=0;
let researchWorker:Worker|null=null,researchFit:RealizedFit|null=null,researchGeneration=0;
let bodyGain=0;
const ownerSession:OwnerSession=openListeningSession();
let audioBusy=false,ownerAudioRev=0,playRevision=0,checkingFit=false;
let researchResult:FitResult|null=null,heard=new Set<string>(),heardTimer=0;
function ownerEligible(){return ownerTestingActive(ownerSession)}
function scope(i:Item|undefined){return i?.anchor??(ownerEligible()?i?.draftAnchor??null:null)}
function fitPlayable(){return !liveQueued&&!liveFitting&&!!(result?.feasible&&fitId&&currentRealized&&scope(items.find(i=>i.id===current)))}

let busy=false;
async function persist(nextItems:Item[],nextSounds:ManualSound[],nextObs=observations,nextBody=bodyRevisions,allowReplaceCorrupt=false){
 if(libraryLocked&&!allowReplaceCorrupt)throw Error("Library gagal dimuat (rosak). Eksport salinan mentah dahulu; simpanan disekat supaya data lama tidak hilang.");
 if(busy)throw Error("Save in progress");busy=true;
 const id=crypto.randomUUID();
 const expected=allowReplaceCorrupt&&libraryLocked?(typeof rawCorruptLibrary?.revision==="string"?rawCorruptLibrary.revision:null):libraryRevision;
 try{const data={schema:2,revision:id,items:structuredClone(nextItems),sounds:structuredClone(nextSounds),observations:structuredClone(nextObs),bodyRevisions:structuredClone(nextBody)};await writeLibrary({...data,digest:await sha(JSON.stringify(data))},expected);
 libraryRevision=id;libraryLocked=false;rawCorruptLibrary=null;quarantinedRecords=[];items=nextItems;revisions=nextSounds;observations=nextObs;bodyRevisions=nextBody;
 }finally{busy=false}
}
async function decodeLibrary(raw:any){
 if(raw?.schema!==2||!Array.isArray(raw.items)||!Array.isArray(raw.sounds)||raw.items.length>200||raw.sounds.length>1000)throw Error("Invalid library");
 const ii:Item[]=[],ss:ManualSound[]=[];
 for(const i of raw.items){
  if(!i.id||ii.some(x=>x.id===i.id))throw Error("Duplicate IEM id");
  const m=await restoreMeasurement(i.measurement);validateMeasurement(m);
  const r=registry.find(x=>x.id===i.referenceId);if(!r)throw Error("Unknown reference");
  target(r,i.controls,i.basis);
  if(!isPilot(i.basis)&&!isSeven(i.basis))throw Error("Unsupported basis");
  const c=await inspectEnvironment(i.environment??null,r,m,i.review);
  if(i.anchor&&!equalAnchor(i.anchor,c.anchor))throw Error("Environment identity mismatch");
  if(i.review&&!compatibility(r,m,i.review).eligible)throw Error("Review mismatch");
  const calibrations=(i.calibrations??[]);if(!Array.isArray(calibrations)||calibrations.length>50)throw Error("Invalid calibration drafts");
  const saved=calibrations.map((v:any)=>{if(v.binding?.iemId!==i.id)throw Error("Calibration IEM mismatch");return restoreCalibration(v,v.binding)});
  const draftAnchor=await ownerDraftAnchor(i.id,r,m,i.ownerDraft);
  ii.push({...i,measurement:m,anchor:c.anchor,draftAnchor,controls:migrateSeven(i.controls),basis:sevenBasis,calibrations:saved,activeCalibrationId:saved.some(v=>v.id===i.activeCalibrationId)?i.activeCalibrationId:null});
 }
 for(const v of raw.sounds){
  const p=await restoreProfile(JSON.stringify(v.profile),registry);
  if(typeof v.name!=="string"||!v.name.trim()||ss.some(x=>x.profile.id===p.id)||(!isPilot(p.basis)&&!isSeven(p.basis)))throw Error("Invalid preference");
  // Restored target metadata cannot create a trusted association without a local matching reviewed record.
  if(v.anchor&&(v.anchor.referenceId!==p.referenceId||v.anchor.referenceHash!==p.referenceHash||!ii.some(i=>equalAnchor(v.anchor,i.anchor))))throw Error("Missing or mismatched anchor record");
  ss.push({name:v.name,profile:p,anchor:v.anchor??null});
 }
 const obs=raw.observations??[],bodies=raw.bodyRevisions??[];
 if(!Array.isArray(obs)||obs.length>2000||!Array.isArray(bodies)||bodies.length>200)throw Error("Invalid research records");
 const oo:Observation[]=[],bb:BodyRevision[]=[];
 for(const v of obs){const o=await restoreObservation(v,registry);if(oo.some(x=>x.id===o.id))throw Error("Duplicate observation");oo.push(o)}
 for(const v of bodies){const b=await restoreBody(v,registry);if(bb.some(x=>x.id===b.id))throw Error("Duplicate experimental revision");bb.push(b)}
 return {ii,ss,oo,bb}
}
async function recoverLibrary(raw:any){
 const bad:{kind:string;id?:string;error:string;raw:unknown}[]=[],ii:Item[]=[],ss:ManualSound[]=[],oo:Observation[]=[],bb:BodyRevision[]=[];
 if(Array.isArray(raw?.items)){
  for(const i of raw.items){
   try{
    if(!i?.id||ii.some(x=>x.id===i.id))throw Error("Duplicate IEM id");
    const m=await restoreMeasurement(i.measurement);validateMeasurement(m);
    const r=registry.find(x=>x.id===i.referenceId);if(!r)throw Error("Unknown reference");
    target(r,i.controls,i.basis);
    if(!isPilot(i.basis)&&!isSeven(i.basis))throw Error("Unsupported basis");
    const c=await inspectEnvironment(i.environment??null,r,m,i.review);
    if(i.anchor&&!equalAnchor(i.anchor,c.anchor))throw Error("Environment identity mismatch");
    if(i.review&&!compatibility(r,m,i.review).eligible)throw Error("Review mismatch");
    const calibrations=(i.calibrations??[]);if(!Array.isArray(calibrations)||calibrations.length>50)throw Error("Invalid calibration drafts");
    const saved=calibrations.map((v:any)=>{if(v.binding?.iemId!==i.id)throw Error("Calibration IEM mismatch");return restoreCalibration(v,v.binding)});
    const draftAnchor=await ownerDraftAnchor(i.id,r,m,i.ownerDraft);
    ii.push({...i,measurement:m,anchor:c.anchor,draftAnchor,controls:migrateSeven(i.controls),basis:sevenBasis,calibrations:saved,activeCalibrationId:saved.some(v=>v.id===i.activeCalibrationId)?i.activeCalibrationId:null});
   }catch(e){bad.push({kind:"item",id:typeof i?.id==="string"?i.id:undefined,error:String(e),raw:i})}
  }
 }else if(raw?.items!==undefined){bad.push({kind:"items",error:"Invalid items array",raw:raw.items})}
 if(Array.isArray(raw?.sounds)){
  for(const v of raw.sounds){
   try{
    const p=await restoreProfile(JSON.stringify(v.profile),registry);
    if(typeof v.name!=="string"||!v.name.trim()||ss.some(x=>x.profile.id===p.id)||(!isPilot(p.basis)&&!isSeven(p.basis)))throw Error("Invalid preference");
    if(v.anchor&&(v.anchor.referenceId!==p.referenceId||v.anchor.referenceHash!==p.referenceHash||!ii.some(i=>equalAnchor(v.anchor,i.anchor))))throw Error("Missing or mismatched anchor record");
    ss.push({name:v.name,profile:p,anchor:v.anchor??null});
   }catch(e){bad.push({kind:"sound",id:typeof v?.profile?.id==="string"?v.profile.id:undefined,error:String(e),raw:v})}
  }
 }
 for(const [kind,arr] of [["observation",raw?.observations??[]],["bodyRevision",raw?.bodyRevisions??[]]] as const){
  if(!Array.isArray(arr)){bad.push({kind,error:"Invalid array",raw:arr});continue}
  for(const v of arr){
   try{
    if(kind==="observation"){const o=await restoreObservation(v,registry);if(oo.some(x=>x.id===o.id))throw Error("Duplicate observation");oo.push(o)}
    else{const b=await restoreBody(v,registry);if(bb.some(x=>x.id===b.id))throw Error("Duplicate experimental revision");bb.push(b)}
   }catch(e){bad.push({kind,id:typeof v?.id==="string"?v.id:undefined,error:String(e),raw:v})}
  }
 }
 return {ii,ss,oo,bb,bad}
}

const guard=new RevisionGuard<FitResult>();let worker:Worker|null=null,result:FitResult|null=null,fitTimer=0,debounce=0,autoFitItem:string|null=null;
let liveQueued=false,liveFitting=false,fitControls:Seven|null=null;
let calPaired:ReturnType<typeof pairedCalibration>|null=null;let calHeard=new Set<string>();
let allSmart:Record<string,{result?:{selected:Suggestion[]};error?:string}>={},smartKey="",smartFitId="",smartBatch=false;
let smartWorker:Worker|null=null,smartReady=false,smartBusy=false,smartRev=0,smartTimer=0,smartChoices:Suggestion[]=[],smartAt=0;
let player:CandidatePlayer|null=null, fitFs=48000, fitId:string|null=null, musicFile:File|null=null, decodedAudio:AudioBuffer|null=null;
let calSession:{binding:CalibrationBinding;baseline:string}|null=null,calObs:Bracket[]=[],calKind:"Peak"|"Dip"="Peak",calSelected:string|null=null;
let timer=0,frequency=1000,mode="guided",direction=1,markers:{id:string;f:number;kind:string}[]=[],selected:string|null=null;
let loopMode:"Full Track"|"Smart Loop"|"Manual Loop"="Full Track";
let locked=false,loop=[0,12],suggestion=false,condition="A",blind=false;
const calibrationPages=new Set(["calibration","sweep","markers","refinement","repeatability","calmusic","calresult"]);
const hashSafePages=new Set(["tune","iems","import","sound","export","backup","listen","calibration","settings","feedback","diagnostics","research"]);
function haltCursor(){clearInterval(timer);timer=0;if(player?.snapshot.state==="tone"||player?.sweepPaused)player.stop("Calibration signal stopped");set("sweep-run","Start sweep");set("sweep-status","Stopped · audio muted")}
function go(name:string,syncHash=true,clearToast=true){if(!$(name)?.classList.contains("page"))return;
 const changed=name!==page;
 if(changed&&page==="import")generation++;
 if(changed&&page==="research"&&player?.preparedIdentity===researchFit?.identity)stopOwner("Research audition exited");
 if(changed&&page==="blind-study"){stopOwner("Blind study exited");invalidateTrial()}
 if(calibrationPages.has(page)||calibrationPages.has(name)){stopOwner("Calibration navigation");renderPlayer()}
 if(changed&&clearToast)hideToast();
 haltCursor();page=name;document.querySelectorAll<HTMLElement>(".page").forEach(p=>p.hidden=p.id!==name);
 if(syncHash&&hashSafePages.has(name)&&location.hash!=="#"+name){try{history.replaceState(null,"","#"+name)}catch{}}
 $("dock").hidden=calibrationPages.has(name);$("cal-dock").hidden=!calibrationPages.has(name);
 document.querySelectorAll("nav button").forEach(b=>{if((b as HTMLElement).dataset.go===name)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
 if(name==="markers")renderMarkers();if(name==="calibration")renderCalibrations();if(name==="sound"||name==="tune"||name==="export")render();
 if(name==="feedback")renderFeedback();renderPlayer();if(name==="research")renderBody();if(name==="sound")renderEvidence();if(name==="iems")renderItems();if(name==="diagnostics")renderDiagnostics();
 window.scrollTo(0,0);
 const h=$(name).querySelector("h1");if(h){h.tabIndex=-1;h.focus({preventScroll:true})}
}
document.querySelectorAll<HTMLElement>("[data-go]").forEach(b=>b.onclick=()=>go(b.dataset.go!));
document.querySelector(".wordmark")!.addEventListener("click",e=>{e.preventDefault();go("tune")});
window.addEventListener("hashchange",()=>{const target=location.hash.slice(1);if(hashSafePages.has(target)&&target!==page)go(target,false)});
function applyTheme(t:"dark"|"light"){
 document.documentElement.dataset.theme=t;
 set("theme",t==="light"?"☾":"☼");
 $("theme").setAttribute("aria-label",t==="light"?"Tema gelap":"Tema cerah");
 const meta=document.getElementById("theme-color");if(meta)meta.setAttribute("content",t==="light"?"#f5f4ed":"#111210");
 try{localStorage.setItem("pandai-theme",t)}catch{}
}
try{const savedTheme=localStorage.getItem("pandai-theme");if(savedTheme==="light"||savedTheme==="dark")applyTheme(savedTheme)}catch{}
function toggleTheme(){applyTheme(document.documentElement.dataset.theme==="light"?"dark":"light")}
click("theme",toggleTheme);click("settings-theme",toggleTheme);
function invalidate(keepPlaying=false){if(!keepPlaying){liveQueued=false;liveFitting=false}fitControls=null;if(currentRealized)previousRealized=currentRealized;currentRealized=null;invalidateTrial();invalidateResearch();set("realized-status","Requested response only · no current fit");calHeard.clear();calPaired=null;set("cal-preview-status","Calibration inactive · simulation only");if(!keepPlaying)player?.invalidateFit("Draft changed · muted");fitId=null;generation++;projected=null;sourceSound=null; $("project-graph").replaceChildren();set("project-status",""); $("project-export").setAttribute("disabled","");guard.begin();worker?.terminate();worker=null;clearTimeout(fitTimer);clearTimeout(debounce);debounce=0;result=null;renderSmartButtons();graph("graph");set("tune-status","Target manual · fit belum dikira.");renderDiagnostics()}
function snapshot(){undoStack.push({z,ref,basis,parent,current});if(undoStack.length>100)undoStack.shift()}
const names=["Master Tilt","Bass","Warmth","Mid Body","Vocals","Clarity","Air"],desc=["Overall balance","Tambahan · 105 Hz","Warmth · 300 Hz","Mid Body · 800 Hz","Presence · 2 kHz","Detail · 5 kHz","Upper · 10 kHz"];
const fmt=(n:number,i:number)=>(n>0?"+":"")+n.toFixed(1)+(i===0?" dB/oct":" dB");
function canLiveTune(){return ownerEligible()&&player?.snapshot.state==="playing"&&!player.preparedIdentity?.startsWith("neutral:")&&!player.snapshot.bypass&&page==="tune"}
function queueLiveFit(){
 liveQueued=true;set("tune-status","Live EQ · mengemas kini draf & bunyi…");renderDiagnostics();renderPlayer();
 if(liveFitting||worker||checkingFit||debounce)return;
 debounce=window.setTimeout(()=>{debounce=0;if(!liveQueued)return;liveQueued=false;try{startFit()}catch(e){set("tune-status",String(e));finishLiveFit()}},25)
}
function finishLiveFit(){liveFitting=false;renderDiagnostics();renderPlayer();if(liveQueued&&current&&autoFitItem===current)queueLiveFit()}
function adjust(i:number,v:number,remember=true){
 if(smartBusy&&!smartBatch)invalidateSmart();
 if(val("smart-control")!==names[i]){inp("smart-control").value=names[i];if(Object.keys(allSmart).length)chooseSmart(names[i])}
 if(remember)snapshot();const live=canLiveTune();
 if(!live)invalidate();else{invalidateTrial();calHeard.clear()}
 const next=[...z];next[i]=Math.max(ranges[i][0],Math.min(ranges[i][1],Math.round(v*(i===0?10:2))/(i===0?10:2)));z=next as unknown as Seven;render();
 if(current&&scope(items.find(x=>x.id===current)))autoFitItem=current;
 if(live)queueLiveFit();else scheduleFit()
}

names.forEach((name,i)=>{
 const row=document.createElement("div");row.className="control"+(i===0?" master":"");
 const label=document.createElement("label");label.htmlFor="slider-"+i;label.textContent=name;const sm=document.createElement("small");sm.textContent=desc[i];label.append(sm);
 const track=document.createElement("div");track.className="track";const tick=document.createElement("span");tick.className="tick";track.style.setProperty("--zero-ratio",String((initial[i]-ranges[i][0])/(ranges[i][1]-ranges[i][0])));tick.setAttribute("aria-hidden","true");
 const s=document.createElement("input");s.id="slider-"+i;s.type="range";s.min=String(ranges[i][0]);s.max=String(ranges[i][1]);s.step=i===0?".1":".5";s.setAttribute("aria-label",name);track.append(tick,s);
 const value=document.createElement("button");value.className="value";value.id="value-"+i;value.setAttribute("aria-label",name+" precision adjustment");value.setAttribute("aria-expanded","false");
 const panel=document.createElement("div");panel.className="precision";panel.hidden=true;
 for(const [label,d] of [["−",-1],["Reset",0],["+",1]] as const){const b=document.createElement("button");b.textContent=label;b.setAttribute("aria-label",name+" "+label);b.onclick=()=>adjust(i,d===0?initial[i]:z[i]+d*(i===0?.1:.5));panel.append(b)}
 value.onclick=()=>{panel.hidden=!panel.hidden;value.setAttribute("aria-expanded",String(!panel.hidden))};
 let drag=false;s.addEventListener("pointerdown",()=>{snapshot();drag=true});s.addEventListener("pointerup",()=>drag=false);s.addEventListener("pointercancel",()=>drag=false);s.oninput=()=>adjust(i,Number(s.value),!drag);
 row.append(label,track,value);$("sliders").append(row,panel)
});
click("undo",()=>{const h=undoStack.pop();if(!h)return;const live=canLiveTune()&&h.current===current&&h.ref.id===ref.id;if(!live)invalidate();else{invalidateTrial();calHeard.clear()}if(current!==h.current||ref.id!==h.ref.id){markers=[];selected=null;set("marker-count","0")}({z,ref,basis,parent,current}=h);render();if(current&&scope(items.find(x=>x.id===current)))autoFitItem=current;if(live)queueLiveFit();else scheduleFit()});
click("reset",()=>{snapshot();const live=canLiveTune();if(!live)invalidate();z=initial;basis=sevenBasis;render();if(live)queueLiveFit();else scheduleFit()});
function svgEl(tag:string,a:Record<string,string>){const v=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,x]of Object.entries(a))v.setAttribute(k,x);return v}
function graph(id:string,rr=ref,zz=z,bb=basis,body:number|undefined=undefined){const svg=$(id) as unknown as SVGSVGElement,ht=id==="graph"?($("graph").parentElement!.classList.contains("expanded")?210:108):170;
 svg.setAttribute("viewBox","0 0 360 "+ht);
 svg.replaceChildren();const a=body===undefined?target(rr,zz,bb):bodyTarget(rr,legacySix(zz),body),b=target(rr,body===undefined?initial:legacySix(zz),body===undefined?sevenBasis:pilot);
 const it=items.find(i=>i.id===current),m=id==="graph"&&it?targetGrid.map(f=>bandAligned(it.measurement.curve,f)):null;
 const eq=m&&result?response(result.filters,targetGrid,fitFs):null;
 const corrected=m&&eq?m.map((v,i)=>v===null?null:v+eq[i]):null;
 const imported=id==="sound-graph"&&importedTarget?targetGrid.map(f=>{return interp(importedTarget!,f)}):null;
 const extras=[...(m??[]),...(corrected??[]),...(imported??[])].filter((v):v is number=>v!==null);
 const lo=Math.min(-10,Math.floor(Math.min(...a,...b,...extras)/10)*10),hi=Math.max(20,Math.ceil(Math.max(...a,...b,...extras)/10)*10);
 const X=(f:number)=>32+318*Math.log(f/20)/Math.log(1000),Y=(v:number)=>6+(ht-27)*(hi-v)/(hi-lo);
 for(let v=lo;v<=hi;v+=10){svg.append(svgEl("line",{x1:"32",x2:"350",y1:String(Y(v)),y2:String(Y(v)),stroke:"var(--line)","stroke-width":".7"}));const t=svgEl("text",{x:"0",y:String(Y(v)+3)});t.textContent=v+" dB";svg.append(t)}
 for(const f of [20,100,1000,10000,20000]){const t=svgEl("text",{x:String(X(f)),y:String(ht-4),"text-anchor":f===20000?"end":f===20?"start":"middle"});t.textContent=f>=1000?f/1000+"k":String(f);svg.append(t)}
 for(const [y,color,dash,w]of [[b,"var(--muted)","4 4","1.4"],[a,"var(--accent)","","2.0"]] as const){svg.append(svgEl("polyline",{points:targetGrid.map((f,i)=>X(f)+","+Y(y[i])).join(" "),fill:"none",stroke:color,"stroke-width":w,"stroke-dasharray":dash}))}
 for(const [ys,color,op,w] of [[m,"var(--muted)","0.75","1.2"],[corrected,"#478be0","0.95","1.5"],[imported,"#9b7be0","1","1.4"]] as const){if(!ys)continue;let d="",open=false;ys.forEach((v,i)=>{if(v===null){open=false;return}d+=(open?"L":"M")+X(targetGrid[i])+" "+Y(v)+" ";open=true});svg.append(svgEl("path",{d,fill:"none",stroke:color,"stroke-opacity":op,"stroke-width":w}))}
 svg.setAttribute("aria-label","Reference, native FR, target and fitted corrected curves; source reference normalized at 1 kHz, control delta not renormalized. Export exact numeric data.")
}
function render(){set("current",items.find(x=>x.id===current)?.measurement.model??"Tiada IEM dipilih");set("context","JM-1 DF · "+ref.family+" · Pilot v1"+(items.find(x=>x.id===current)?.anchor?" · reviewed draft":scope(items.find(x=>x.id===current))?" · owner experimental":" · graph only"));set("sound-ref","JM-1 DF · "+ref.family);inp("sound-reference").value=ref.id;set("export-meta",ref.id+" · manual draft · reference aligned at 1 kHz before controls");
 names.forEach((n,i)=>{inp("slider-"+i).value=String(z[i]);inp("slider-"+i).setAttribute("aria-valuetext",fmt(z[i],i));set("value-"+i,fmt(z[i],i))});
 set("sound-values",names.map((n,i)=>n+" "+fmt(z[i],i)).join(" · "));graph("graph");graph("sound-graph");renderRevisions();if(page==="sound")renderEvidence();
 ($("undo") as HTMLButtonElement).disabled=!undoStack.length;($("fit") as HTMLButtonElement).disabled=!scope(items.find(x=>x.id===current));
}
click("expand",()=>{const a=$("graph").parentElement!,v=a.classList.toggle("expanded");$("expand").setAttribute("aria-expanded",String(v));set("expand",v?"Kecilkan":"Besarkan ↗");graph("graph")});
for(const r of registry){const o=document.createElement("option");o.value=r.id;o.textContent="JM-1 DF "+r.family+" · pilot v1";$("reference").append(o);$("sound-reference").append(o.cloneNode(true))}
inp("sound-reference").onchange=()=>{const r=registry.find(x=>x.id===val("sound-reference"))!;if(r.id===ref.id)return;if(!confirm("Switch reference and reset controls? Existing target preserved in saved revisions.")){inp("sound-reference").value=ref.id;return}snapshot();invalidate();ref=r;current=null;markers=[];selected=null;set("marker-count","0");z=initial;basis=sevenBasis;parent=null;render()};
function rigNote(){const r=registry.find(v=>v.id===val("reference"));set("rig-note",val("rig")&&r?.family!==val("rig")?"Tidak serasi. Cross-rig ditangguhkan.":"Pilot: owner-declared raw same-domain draft atau Advanced review.")}
inp("rig").onchange=()=>{const r=registry.find(v=>v.family===val("rig"));if(r)inp("reference").value=r.id;rigNote()};inp("reference").onchange=rigNote;
inp("fr").onchange=()=>{const f=inp("fr").files?.[0];if(f&&!val("model").trim())inp("model").value=f.name.replace(/\.(txt|csv)$/i,"")};
$("import-form").addEventListener("input",()=>{generation++});
$("import-form").addEventListener("submit",async e=>{e.preventDefault();const op=++generation;try{
 const f=inp("fr").files?.[0];if(!f||f.size>4*1024*1024)throw Error("Choose FR ≤4 MB");
 const selectedRef=registry.find(r=>r.id===val("reference"))!;const rig={family:val("rig"),fixture:val("fixture"),calibration:val("cal-ver"),representation:val("repr"),baselineHash:val("repr")==="raw"?null:val("baseline"),transformHistory:val("transform")} as Rig;
 const fields={model:val("model"),source:val("source").trim()||"Local FR (source unspecified)",channel:"linked" as const,seal:val("seal") as Measurement["seal"],fit:val("fit-note"),uncertainty:[]};
 const note=val("evidence"),attest=inp("attest").checked,quick=!!val("rig")&&val("rig")===selectedRef.family&&rig.representation==="raw";
 if(val("units")!=="Hz-dB")throw Error("Confirm Hz / dB units");
 const bytes=await f.arrayBuffer();const curve=await parseFR(new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(bytes));if(op!==generation||page!=="import")return;
 const environment={...rig,schema:1,version:1,...Object.fromEntries(["standard","simulator","pinna","database","procedure","operator","smoothing","level"].map(k=>[k,val("env-"+k)]))} as Environment;
 const measurement:Measurement={curve,rig:val("rig")?rig:null,...fields,...(quick&&fields.seal!=="leak"&&inp("prep-fit-confirm").checked?{seal:"ok" as const,fit:fields.fit.trim()||"Owner explicitly confirmed fit/seal"}:{})},review=attest?{referenceId:selectedRef.id,hash:selectedRef.curve.hash,rig,note,personalAttestation:true as const}:undefined;
 validateMeasurement(measurement);const c=await inspectEnvironment(environment,selectedRef,measurement,review);if(op!==generation||page!=="import")return;
 const id=crypto.randomUUID(),ownerDraft:OwnerDraft|undefined=quick?{schema:1,family:rig.family,raw:true,assumption:"owner-declared-compatible",referenceHash:selectedRef.curve.hash}:undefined;const draftAnchor=await ownerDraftAnchor(id,selectedRef,measurement,ownerDraft);if(op!==generation||page!=="import")return;const item:Item={id,measurement,environment,anchor:c.anchor,ownerDraft,draftAnchor,notes:"",review:c.anchor?review:undefined,referenceId:selectedRef.id,controls:initial,basis:sevenBasis,parent:null};
 await persist([...items,item],revisions);if(op!==generation)return;selectItem(item);($("import-form") as HTMLFormElement).reset();($("import-form").querySelector("details") as HTMLDetailsElement).open=false;rigNote();set("import-status","FR imported · "+c.state);go("tune");toast(c.anchor?"Owner reviewed draft only":draftAnchor?"Owner experimental FR · no verified environment":"Graph only · metadata or compatibility unresolved");if(ownerEligible()&&scope(item)){autoFitItem=current;startFit()}
 }catch(e){set("import-status",String(e))}});
function saveLastIem(id:string|null){try{if(id)localStorage.setItem("pandai-last-iem",id);else localStorage.removeItem("pandai-last-iem")}catch{}}
function selectItem(item:Item){saveLastIem(item.id);inp("device-group").value=item.measurement.model;learningChoice=scope(item)?.environmentHash??"";snapshot();invalidate();invalidateSmart();autoFitItem=null;if(current!==item.id){calSelected=item.activeCalibrationId??null;calSession=null;markers=[];selected=null;set("marker-count","0")}current=item.id;ref=registry.find(r=>r.id===item.referenceId)!;z=item.controls;basis=item.basis;parent=item.parent;render();if(ownerEligible()&&scope(item)){autoFitItem=current;scheduleFit()}}
function makeButton(text:string,fn:()=>unknown,cls=""){const b=document.createElement("button");b.textContent=text;if(cls)b.className=cls;b.onclick=async()=>{try{await fn()}catch(e){toast(String(e))}};return b}
function renderItems(){const box=$("iem-list");box.replaceChildren();
 if(libraryLocked&&rawCorruptLibrary){
  const warn=document.createElement("div");warn.className="record";warn.id="library-recovery";
  const title=document.createElement("strong");title.textContent="Library rosak · mod baca sahaja";
  const info=document.createElement("small");
  const rawCount=Array.isArray(rawCorruptLibrary?.items)?rawCorruptLibrary.items.length:0;
  info.textContent="Simpanan baharu disekat supaya data asal ("+rawCount+" rekod IEM mentah, "+quarantinedRecords.length+" kuarantin) tidak hilang.";
  const exp=makeButton("Export raw library JSON",()=>{download("PandaiEQ-raw-recovery.json",JSON.stringify({raw:rawCorruptLibrary,quarantined:quarantinedRecords},null,2))},"primary record-primary");
  exp.id="export-raw-library";
  warn.append(title,info,exp);box.append(warn);
 }
 if(!items.length){const p=document.createElement("p");p.textContent=libraryLocked?"Tiada profil dipaparkan dalam mod pemulihan. Eksport salinan mentah di atas.":"Tiada profil. Import FR untuk bermula.";box.append(p)}
 for(const i of items){const d=document.createElement("div");d.className="record";const h=document.createElement("strong");h.textContent=i.measurement.model;const p=document.createElement("small");p.textContent=(i.anchor?"Reviewed experimental · ":i.draftAnchor?"Owner draft · ":"Graph only · ")+i.referenceId;
 const acts=document.createElement("div");acts.className="record-actions";
 acts.append(makeButton("Tune",()=>{selectItem(i);go("tune")},"primary record-primary"),makeButton("Rename / notes",async()=>{const n=prompt("IEM name",i.measurement.model);if(!n?.trim())return;const notes=prompt("Notes",i.notes);if(notes===null)return;await persist(items.map(v=>v===i?{...v,measurement:{...v.measurement,model:n},notes}:v),revisions);renderItems()}),
 makeButton("Apply saved My Sound",async()=>{const options=revisions.filter(v=>equalAnchor(v.anchor,i.anchor)||ownerEligible()&&!!scope(i)&&v.profile.referenceId===i.referenceId&&v.profile.referenceHash===registry.find(r=>r.id===i.referenceId)?.curve.hash);if(!options.length){toast("No compatible saved My Sound");return}
 const pick=options.length===1?"1":prompt("Choose a compatible draft by number:\n"+options.map((v,k)=>(k+1)+". "+v.name+" · "+v.profile.at).join("\n"),String(Math.max(0,options.findIndex(x=>x.profile.id===parent))+1));if(pick===null)return;
 const sound=options[Number(pick)-1];if(!sound)throw Error("Invalid target selection");if(!confirm("Apply "+sound.name+" as manual draft? No calibration transfer or automatic playback."))return;const r=registry.find(r=>r.id===i.referenceId)!;const p=equalAnchor(sound.anchor,i.anchor)?(await prepareNativeAutoEq(sound,i.anchor,r,i.measurement,i.review,true)).profile:await restoreProfile(JSON.stringify(sound.profile),[r]);if(!equalAnchor(sound.anchor,i.anchor)&&(!ownerEligible()||!scope(i)))throw Error("Owner draft unavailable");const next={...i,controls:migrateSeven(p.controls),basis:sevenBasis,parent:p.id,activeCalibrationId:null};await persist(items.map(v=>v===i?next:v),revisions);selectItem(next);autoFitItem=current;startFit();go("tune")}),
 makeButton("Delete",async()=>{if(!confirm("Delete IEM and linked environment associations?"))return;await persist(items.filter(v=>v!==i),revisions.map(v=>equalAnchor(v.anchor,i.anchor)&&!items.some(k=>k!==i&&equalAnchor(k.anchor,i.anchor))?{...v,anchor:null}:v));if(current===i.id){current=null;saveLastIem(null);invalidate()}undoStack=[];renderItems()},"danger"));
 d.append(h,p,acts);box.append(d)}
}
function scheduleFit(){
 if(!current||autoFitItem!==current||!scope(items.find(i=>i.id===current)))return;
 clearTimeout(debounce);set("tune-status","Perubahan sasaran · draf sedang menunggu.");
 debounce=window.setTimeout(()=>{try{startFit()}catch(e){invalidate(!!player?.preparedIdentity);set("tune-status",String(e))}},65);
}
function startFit(){
 const item=items.find(i=>i.id===current),anchor=scope(item);if(!item||!anchor)return;
 const live=canLiveTune();invalidate(live);liveFitting=live;liveQueued=false;const submittedControls=[...z] as Seven,rev=guard.begin();
 fitFs=player?.sampleRate??48000;const fs=fitFs;const identity=JSON.stringify([item.id,item.measurement.curve.hash,anchor,ref.curve.hash,z,basis,fs,rev]);
 const w=new Worker(new URL("../workers/fit.ts",import.meta.url),{type:"module"});worker=w;set("tune-status","Mengoptimum draf offline…");
 const fail=(message:string)=>{if(worker!==w)return;invalidate(!!player?.preparedIdentity&&player.snapshot.state==="playing");set("tune-status",message+" · previous checked EQ retained if playing");finishLiveFit()};
 fitTimer=window.setTimeout(()=>fail("Fit timeout · tiada hasil"),30000);
 w.onerror=()=>fail("Worker error · tiada hasil");
 w.onmessage=async e=>{if(worker!==w||e.data.revision!==guard.current())return;if(e.data.error){fail(e.data.error);return}clearTimeout(fitTimer);w.terminate();worker=null;if(!guard.commit(rev,e.data.result))return;const next=e.data.result as FitResult;
 let snapshotFit:RealizedFit;
 try{snapshotFit=await captureFit({iemId:item.id,measurementHash:item.measurement.curve.hash,anchor,basisVersion:basis.version,calibrationBinding:e.data.calibrationActive??null,fs,requestId:identity},next,e.data.exportRows)}
 catch(err){if(guard.current()===rev){invalidate(!!player?.preparedIdentity&&player.snapshot.state==="playing");set("tune-status",String(err));finishLiveFit()}return}
 if(guard.current()!==rev)return;
 result=next;fitId=identity;currentRealized=snapshotFit;fitControls=submittedControls;fitControlSnapshots.set(snapshotFit.identity,submittedControls);if(fitControlSnapshots.size>12)fitControlSnapshots.delete(fitControlSnapshots.keys().next().value!);
 let status="Fitted quantized draft · not applied";
 if(previousRealized){try{const d=ownerEligible()?compareOwnerRealized(previousRealized,snapshotFit):compareRealized(previousRealized,snapshotFit);status=d.reason??("Realized delta "+d.centeredPeakDb.toFixed(2)+" dB · local residual "+d.localResidual.toFixed(2)+" dB · not applied")}catch{}}
 set("realized-status",status);
 set("tune-status","Draf numerik · "+result!.reason);renderDiagnostics();graph("graph");renderSmartButtons();if(e.data.calibrationPreview){calPaired=e.data.calibrationPreview;const p=e.data.calibrationPreview.preservation;set("cal-preview-status","Paired draft: residual "+p.maxDb.toFixed(2)+" dB · "+(p.conflict?"review conflict":e.data.calibrationActive?"Accepted experimental local correction":"numerical candidate · NOT applied"))}if(player&&ownerEligible()&&player.snapshot.state!=="tone"&&page!=="blind-study"&&page!=="research"&&!(player.snapshot.state==="playing"&&player.preparedIdentity?.startsWith("neutral:"))&&!(player.snapshot.state==="playing"&&player.snapshot.bypass)){const active=player,outputRev=ownerAudioRev;checkingFit=true;renderPlayer();try{await active.setFittedState(result!,fs,++playRevision,snapshotFit.identity,()=>guard.current()===rev&&player===active&&ownerEligible()&&outputRev===ownerAudioRev);if(guard.current()===rev&&player===active)set("realized-status",snapshotFit.triage?"Current fit checked · ready":"Approximate fit · residual exceeds triage · not qualified")}catch(e){if(guard.current()===rev&&player===active){set("realized-status","New fit not applied; previous checked bank retained where safe: "+String(e))}}finally{checkingFit=false}renderPlayer()}if(guard.current()===rev){if(liveQueued)set("realized-status","Latest submitted bank checked · newer slider values queued");finishLiveFit()}};
 // Structured clone snapshots; composition and optimization both run off the UI thread.
 const bind=calBinding(),record=item.calibrations?.find(x=>x.id===(item.activeCalibrationId??calSelected));
 const calibration=record&&bind&&equalBinding(record.binding,bind)?{record,binding:bind,active:item.activeCalibrationId===record.id}:null;
 if(item.activeCalibrationId&&!calibration){w.terminate();worker=null;clearTimeout(fitTimer);liveFitting=false;liveQueued=false;set("cal-preview-status","Accepted calibration binding changed · targeted revalidation required");set("tune-status","Fit blocked pending calibration review or explicit Clear calibration");return}
 const prevBank=currentRealized&&currentRealized.iemId===item.id&&currentRealized.measurementHash===item.measurement.curve.hash&&currentRealized.fs===fs?currentRealized.bank:undefined;
 w.postMessage({revision:rev,calibration,domain:{ref,measurement:item.measurement,controls:submittedControls,basis,review:item.review,ownerDraft:item.anchor?undefined:item.ownerDraft},options:{fs,slots:10,mixed:false,budget:6500,...(prevBank?{initialBank:prevBank}:{})}});
}
click("fit",()=>{autoFitItem=current;startFit()});
function renderDiagnostics(){
 ($("generic-peq") as HTMLButtonElement).disabled=liveQueued||liveFitting||!currentRealized?.feasible;
 const sum=$("diag-summary");sum.replaceChildren();
 if(result){
  const stats:[string,string][]=[
   ["Filters",result.filters.length+" / 10"],
   ["WRMS error",result.metrics.wrms.toFixed(3)+" dB"],
   ["Max residual",result.metrics.max.toFixed(3)+" dB"],
   ["Preamp",result.headroom.preampDb.toFixed(2)+" dB"],
   ["Sample rate",fitFs+" Hz"],
   ["Status",result.triage?"Triage pass":result.feasible?"Approximate":"Infeasible"]
  ];
  for(const [k,v] of stats){const card=document.createElement("div");card.className="diag-stat";const sm=document.createElement("small");sm.textContent=k;const st=document.createElement("strong");st.textContent=v;card.append(sm,st);sum.append(card)}
 }
 set("diag",result?JSON.stringify({authorized:false,fs:fitFs,controls:fitControls??z,requestedControls:z,measurementHash:items.find(i=>i.id===current)?.measurement.curve.hash,...result,realized:currentRealized},null,2):"Tiada fit terkini. Neutral playback tersedia; EQ memerlukan FR serasi.");
 for(const id of ["diagnostic-export","diagnostic-export2"])($ (id) as HTMLButtonElement).disabled=!result
}
function download(name:string,t:string){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:"text/plain;charset=utf-8"}));a.download=name;a.click();window.setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
for(const id of ["diagnostic-export","diagnostic-export2"])click(id,()=>{if(result)download("PandaiEQ-diagnostic.json",JSON.stringify({authorized:false,reference:ref.id,referenceHash:ref.curve.hash,measurementHash:items.find(i=>i.id===current)?.measurement.curve.hash,environmentHash:items.find(i=>i.id===current)?.anchor?.environmentHash,fs:fitFs,controls:fitControls??z,requestedControls:z,result,realized:currentRealized},null,2))});
click("txt",()=>download("PandaiEQ-"+ref.family+"-Target.txt",renderText(targetGrid,target(ref,z,basis))));
click("csv",()=>download("PandaiEQ-"+ref.family+"-Target.csv",renderText(targetGrid,target(ref,z,basis),",")));
click("json",async()=>{const op=generation,rr=ref,zz=z,bb=basis,i=items.find(i=>i.id===current),saved=revisions.find(v=>v.profile.id===parent&&JSON.stringify(v.profile.controls)===JSON.stringify(zz)&&v.profile.referenceId===rr.id);const p=saved?.profile??await makeProfile(rr,zz,bb,parent);const f=await portableFiles(rr,p,i?.anchor??saved?.anchor??null);if(op!==generation)return;download("PandaiEQ-profile.json",JSON.stringify({...f.metadata,environment:i?.environment??items.find(x=>equalAnchor(x.anchor,saved?.anchor??null))?.environment??null},null,2))});
click("generic-peq",()=>{if(!currentRealized||liveQueued||liveFitting)throw Error("No current fit");download("PandaiEQ-generic-PEQ-diagnostic.json",JSON.stringify(diagnosticPEQ(currentRealized),null,2))});
click("backup-json",()=>download("PandaiEQ-library.json",JSON.stringify({schema:2,items,sounds:revisions,observations,bodyRevisions},null,2)));
function renderRevisions(){const box=$("revisions");box.replaceChildren();if(!revisions.length){const p=document.createElement("p");p.textContent="Belum ada revision.";box.append(p)}
 for(const v of revisions.slice().reverse()){const p=v.profile,d=document.createElement("div");d.className="record";const h=document.createElement("strong");h.textContent=v.name+" · "+p.rigFamily+" · "+new Date(p.at).toLocaleString();
 d.append(h,makeButton("Restore revision",()=>install(v)),makeButton("Rename",async()=>{const n=prompt("My Sound name",v.name);if(n?.trim()){await persist(items,revisions.map(x=>x===v?{...x,name:n}:x));render()}}),makeButton("Delete",async()=>{if(confirm("Delete preference revision?")){await persist(items,revisions.filter(x=>x!==v));if(parent===p.id)parent=null;render()}}));box.append(d)}
 const sel=$<HTMLSelectElement>("project-dest"),old=sel.value;sel.replaceChildren();for(const i of items.filter(x=>x.anchor)){const o=document.createElement("option");o.value=i.id;o.textContent=i.measurement.model+" · "+i.referenceId;sel.append(o)}sel.value=old||sel.options[0]?.value||"";
}
function install(v:ManualSound){const p=v.profile;snapshot();invalidate();ref=registry.find(r=>r.id===p.referenceId)!;if(!equalAnchor(items.find(x=>x.id===current)?.anchor??null,v.anchor)){current=null;markers=[];selected=null;set("marker-count","0")}z=migrateSeven(p.controls);basis=sevenBasis;parent=p.id;sourceSound=v;render();toast("Manual target revision restored")}
async function saveRevision(asSound:boolean){const op=generation,p=await makeProfile(ref,z,basis,parent);if(op!==generation)return;const item=items.find(i=>i.id===current);
 if(asSound){const n=prompt("My Sound name","My Sound");if(!n?.trim())return;await persist(items,[...revisions,{name:n,profile:p,anchor:item?.anchor??null}]);if(op===generation){parent=p.id;sourceSound=revisions.at(-1)!}}
 else{if(!item)throw Error("Select IEM first");await persist(items.map(i=>i===item?{...i,controls:z,basis,parent:p.id}:i),revisions)}
 if(op===generation)render();toast("Saved locally · experimental")}
click("revision",()=>saveRevision(true));click("saveTune",()=>saveRevision(false));
click("project",async()=>{const v=revisions.find(v=>v.profile.id===parent);const i=items.find(x=>x.id===val("project-dest"));if(!v||!i?.anchor)throw Error("Restore saved reviewed My Sound and select reviewed destination");const op=generation,dest=val("project-dest");const draft=await projectSound(v,i.anchor,registry,inp("project-consent").checked);if(op!==generation||dest!==val("project-dest")||!inp("project-consent").checked)return;projected=draft;graph("project-graph",registry.find(r=>r.id===draft.destination.referenceId)!,migrateSeven(draft.controls),sevenBasis);set("project-status",draft.status+" · "+draft.destination.referenceId);$("project-export").removeAttribute("disabled")});
click("project-export",()=>{if(projected){download("PandaiEQ-experimental-"+projected.destination.referenceId+".json",JSON.stringify(projected,null,2));download("PandaiEQ-experimental-"+projected.destination.referenceId+" Target.txt",projected.txt)}});
inp("restore-file").onchange=async()=>{const f=inp("restore-file").files?.[0];if(!f)return;const op=generation;try{if(f.size>32*1024*1024)throw Error("Backup too large");const raw=await f.text();const v=JSON.parse(raw);if(v.schema===3){const p=await restoreProfile(JSON.stringify(v.profile),registry);if(v.autoApply!==false||(!isPilot(p.basis)&&!isSeven(p.basis))||v.basisVersion!==undefined&&v.basisVersion!==p.basis.version||v.targetHash!==undefined&&v.targetHash!==p.targetHash||v.grid!==undefined&&(v.grid.version!=="log48-v1"||v.grid.points!==480))throw Error("Unsupported profile");if(v.csvHash!==undefined){const f=await portableFiles(registry.find(r=>r.id===p.referenceId)!,p,null);if(v.csvHash!==f.metadata.csvHash||v.normalization!==f.metadata.normalization||v.validationStatus!==f.metadata.validationStatus)throw Error("Target metadata mismatch")}const hash=await fingerprint(v.environment??null);const a=v.anchor&&hash===v.anchor.environmentHash&&v.anchor.referenceId===p.referenceId&&v.anchor.referenceHash===p.referenceHash&&items.some(i=>equalAnchor(i.anchor,v.anchor))?v.anchor:null;if(op!==generation)return;const item={name:"Imported manual preference",profile:p,anchor:a};if(revisions.some(x=>x.profile.id===p.id))throw Error("Revision already exists");await persist(items,[...revisions,item]);install(item)}else if(v.schema===1){const p=await restoreProfile(raw,registry);if(!isPilot(p.basis)&&!isSeven(p.basis))throw Error("Unsupported basis");if(op!==generation)return;const item={name:"Imported legacy",profile:p,anchor:null};await persist(items,[...revisions,item]);install(item)}else{const {ii,ss,oo,bb}=await decodeLibrary(v);if(op!==generation||!confirm("Replace MVP library, including the prior documented owner reviews? Only restore your own trusted backup. No automatic playback or conversion. Legacy snapshots are preserved."))return;await persist(ii,ss,oo,bb,true);deletedObservations=null;current=null;undoStack=[];invalidate();render()}set("restore-status","Restored locally; no automatic apply")}catch(e){set("restore-status",String(e))}};
inp("target-text").onchange=async()=>{const f=inp("target-text").files?.[0];if(!f)return;try{if(f.size>4*1024*1024)throw Error("Target too large");importedTarget=await parseFR(await f.text());set("target-text-status","Imported target · graph only (ungu / purple). No rig inferred.");go("sound")}catch(e){set("target-text-status",String(e))}};
try{const lib=await readLibrary();if(lib){
 const {digest,...data}=lib;
 if(await sha(JSON.stringify(data))!==digest){
  libraryLocked=true;libraryRevision=null;rawCorruptLibrary=lib;
  try{quarantinedRecords=(await recoverLibrary(lib)).bad}catch{quarantinedRecords=[{kind:"library",error:"Library integrity mismatch",raw:lib}]}
  throw Error("Library integrity mismatch");
 }
 try{
  const {ii,ss,oo,bb}=await decodeLibrary(lib);
  items=ii;revisions=ss;observations=oo;bodyRevisions=bb;libraryRevision=typeof lib.revision==="string"?lib.revision:null;
 }catch(decodeErr){
  libraryLocked=true;libraryRevision=null;rawCorruptLibrary=lib;
  const rec=await recoverLibrary(lib);items=rec.ii;revisions=rec.ss;observations=rec.oo;bodyRevisions=rec.bb;quarantinedRecords=rec.bad;
  throw decodeErr;
 }
 try{const lastId=localStorage.getItem("pandai-last-iem"),lastItem=lastId?items.find(x=>x.id===lastId):undefined;if(lastItem){current=lastItem.id;ref=registry.find(r=>r.id===lastItem.referenceId)??ref;z=lastItem.controls;basis=lastItem.basis;parent=lastItem.parent;inp("device-group").value=lastItem.measurement.model;learningChoice=scope(lastItem)?.environmentHash??"";if(ownerEligible()&&scope(lastItem))autoFitItem=current}}catch{}}
 else {const old=await readActive() as {profile:Profile}|null;if(old?.profile){const p=await restoreProfile(JSON.stringify(old.profile),registry);if(isPilot(p.basis)||isSeven(p.basis))await persist([],[{name:"Legacy profile — environment unknown",profile:p,anchor:null}])}}}catch(e){toast("Library not loaded: "+String(e))}
let audioRevision=0,duration=0;
function disabled(id:string,v:boolean){($<HTMLButtonElement>(id)).disabled=v}
function renderPlayer(){
 const on=ownerEligible(),p=player?.snapshot,hasFit=!!player?.preparedIdentity,applied=p?.conditionIdentity;
 const state=p?.state??"muted",active=state==="playing",matching=applied===currentRealized?.identity;
 $("player-sub").dataset.sourceStarts=String(p?.sourceStarts??0);$("player-sub").dataset.appliedIdentity=applied??"";$("player-sub").dataset.appliedLatencyMs=String(p?.appliedLatencyMs??0);
 set("player-sub",page==="blind-study"?(state==="playing"?"Blind · playing":"Blind · muted"):!on?"Audio blocked · offline decode":active?(p?.bypass?"EQ bypass · unmatched":applied?.startsWith("neutral:")?"Neutral diagnostic":matching?"Applied EQ · "+p!.sampleRate+" Hz":applied===researchFit?.identity?"Mid Body · experimental":"Previous / alternative checked EQ"):state==="tone"?"Short test tone":audioBusy||state==="transition"?"Checking / transition…":hasFit?(player?.preparedIdentity?.startsWith("neutral:")?"Neutral checked · muted":"Checked bank · muted"):"Muted · "+(p?.reason==="Muted"?"ready":p?.reason??"ready"));
 set("listen-notice","Mulakan dengan hardware volume rendah. Audio diperiksa pada sample rate sebenar; bukan ukuran SPL.");
 disabled("play-owner",page==="blind-study"||!on||!musicFile||audioBusy||(!active&&(checkingFit||!!worker))||state==="transition"||state==="tone");
 set("play-owner",active?"Ⅱ":"▶");$("play-owner").setAttribute("aria-label",!on?"Playback blocked":active?"Pause":"Play");$("play-owner").title=!on?"Playback blocked":active?"Pause":"Play";
 for(const id of ["owner-seek","owner-loop"])disabled(id,!on||!p||!player?.buffer||audioBusy||state==="transition"||state==="tone");
 disabled("neutral-play",!on||!musicFile||audioBusy||state==="transition"||state==="tone");disabled("use-current-eq",!on||!musicFile||audioBusy||state==="transition"||state==="tone"||!scope(items.find(i=>i.id===current)));
 disabled("eq-bypass",!on||!hasFit||audioBusy||state==="transition"||state==="tone");
 set("eq-bypass",p?.bypass?"Restore EQ · unmatched":"EQ bypass · unmatched");
 const pair=!!player?.matchIdentities&&!audioBusy&&state!=="transition"&&state!=="tone";
 for(const id of ["ab-a","ab-b"])disabled(id,!on||!pair||page==="blind-study");
 for(const c of ["A","B"]){$("ab-"+c.toLowerCase()).setAttribute("aria-pressed",String(pair&&p?.condition===c))}
 disabled("blind",!on||audioBusy);disabled("prepare-ab",!on||!musicFile||audioBusy||liveQueued||liveFitting||checkingFit);disabled("prepare-blind",audioBusy||liveQueued||liveFitting||checkingFit);
 disabled("play-tone",!on||audioBusy||state==="tone"||state==="transition");
 disabled("body-audition",!on||!musicFile||!researchResult?.feasible||audioBusy);
 disabled("body-six",!on||!musicFile||!fitPlayable()||audioBusy);
 inp("owner-volume").disabled=!on||!p||state==="tone"||state==="transition";const pos=p&&player?.buffer?p.position:0;
 if($("owner-position").textContent!==(pos.toFixed(1)+" / "+duration.toFixed(1)+" s"))set("owner-position",pos.toFixed(1)+" / "+duration.toFixed(1)+" s");
 const seek=inp("owner-progress");seek.max=String(duration);if(document.activeElement!==seek)seek.value=String(pos);seek.disabled=!on||!player?.buffer||state==="transition"||audioBusy;
}
function renderFeedback(){
 set("feedback-count",readOwnerFeedback(localStorage).length+" local experimental records");
 set("owner-checks",JSON.stringify({audioEnabled:verifyAudioGate().enabled,neutralEnabled:verifyAudioGate().neutralEnabled,runtimeChecksRequired:true,checkedBankReady:!!player?.preparedIdentity&&!!player?.snapshot.softwareCheck,scientificQualificationEnabled:verifyAudioGate().scientificQualificationEnabled,physicalOutputValidated:false,sampleRate:player?.sampleRate??null,software:player?.snapshot.softwareCheck??null},null,2))
}
function stopOwner(reason="STOP"){ownerAudioRev++;player?.stop(reason);clearTimeout(heardTimer);heard.clear();blindButtons();renderPlayer()}
async function ensurePlayer(withMusic=true){
 if(!ownerEligible())throw Error("Invalid listening session");
 if(withMusic&&!musicFile)throw Error("Import local music first");
 let p=player;if(!p){p=CandidatePlayer.owner(ownerSession!);player=p}
 const rev=ownerAudioRev;
 try{
  await p.arm();if(rev!==ownerAudioRev||player!==p||!ownerEligible())throw Error("Audio preparation interrupted");
  if(withMusic&&!p.buffer){const prevAudio=decodedAudio;await p.loadFile(musicFile!);if(rev!==ownerAudioRev||player!==p)throw Error("Audio load interrupted");decodedAudio=p.buffer;duration=p.buffer!.duration;loop=[Math.min(loop[0],Math.max(0,duration-.25)),Math.min(duration,loop[1]||duration)];if(loop[1]-loop[0]<.25)loop=[0,duration];if(locked&&loopMode!=="Full Track")await p.setLoop(loop[0],loop[1]);loopRender();if(prevAudio?.sampleRate!==p.sampleRate)invalidateSmart(true);set("track-label",musicFile!.name+" · "+duration.toFixed(2)+" s · "+p.sampleRate+" Hz actual context · local only")}
  return p
 }catch(e){if(player===p){p.stop("Audio preparation failed");if(p.snapshot.revision<0&&!p.buffer){player=null;await p.close()}}throw e}
}
async function ownerAction(fn:()=>Promise<void>){if(audioBusy)throw Error("Audio preparation in progress");audioBusy=true;renderPlayer();try{await fn()}finally{audioBusy=false;renderPlayer()}}
async function toggleOwner(){await ownerAction(async()=>{
 if(!ownerEligible()||!musicFile)throw Error("Import local music first");
 if(player?.snapshot.state==="playing"){await player.pause();return}
 const p=await ensurePlayer();
 if(p.preparedIdentity?.startsWith("neutral:")){await p.play();return}
 const playbackRev=ownerAudioRev;
 if(!scope(items.find(i=>i.id===current))){await p.setNeutralState(++playRevision);if(playbackRev===ownerAudioRev&&player===p&&!document.hidden)await p.play();return}
 assertPlaybackAllowed(!!scope(items.find(i=>i.id===current)));
 if(!fitPlayable()||currentRealized!.fs!==p.sampleRate||p.preparedIdentity!==currentRealized!.identity){
  autoFitItem=current;startFit();const requested=guard.current(),deadline=performance.now()+35000;
  while(performance.now()<deadline){
   if(playbackRev!==ownerAudioRev||guard.current()!==requested||player!==p||document.hidden)return;
   if(!checkingFit&&fitPlayable()&&currentRealized!.fs===p.sampleRate&&p.preparedIdentity===currentRealized!.identity)break;
   if(!worker&&!checkingFit&&(!currentRealized||!result?.feasible||$("realized-status").textContent?.startsWith("New fit not applied")))throw Error("EQ fit or audio check failed; use neutral playback or review diagnostics");
   await new Promise(resolve=>setTimeout(resolve,30));
  }
  if(!fitPlayable()||p.preparedIdentity!==currentRealized!.identity||currentRealized!.fs!==p.sampleRate)throw Error("Current EQ not ready; check diagnostics");
 }
 if(playbackRev===ownerAudioRev&&player===p&&!document.hidden)await p.play()
})}
click("play-owner",toggleOwner);
for(const id of ["owner-stop","dock-stop"])click(id,()=>stopOwner());
click("use-current-eq",()=>ownerAction(async()=>{const p=await ensurePlayer();p.stop("Preparing current EQ");if(!scope(items.find(i=>i.id===current)))throw Error("Select compatible native IEM first");autoFitItem=current;startFit();toast("Current EQ fitting · press Play after check")}));
click("neutral-play",()=>ownerAction(async()=>{const rev=ownerAudioRev,p=await ensurePlayer();await p.setNeutralState(++playRevision);if(rev===ownerAudioRev&&player===p)await p.play()}));
click("eq-bypass",()=>ownerAction(async()=>{if(!player)throw Error("Prepare fit first");await player.setBypass(!player.snapshot.bypass);set("ab-status","Bypass · not loudness matched")}));
click("owner-seek",()=>ownerAction(async()=>{if(player)await player.seek(loop[0])}));
inp("owner-progress").onchange=()=>void ownerAction(async()=>{if(player)await player.seek(Number(val("owner-progress")))}).catch(e=>toast(String(e)));
inp("owner-volume").oninput=()=>{const v=Number(val("owner-volume"));set("owner-volume-val",Math.round(v*100)+"%");try{player?.setVolume(v)}catch(e){toast(String(e))}};
click("owner-loop",()=>ownerAction(async()=>{if(!player?.buffer)throw Error("Prepare music first");await player.setLoop(loop[0],loop[1]);loopMode="Manual Loop";locked=true;loopRender(false);set("ab-status","Manual Loop active · prepare matched A/B again")}));
click("clear-loop",()=>ownerAction(async()=>{await player?.clearLoop();loopMode="Full Track";locked=false;loopRender(false);set("ab-status","Full Track Loop active")}));
document.addEventListener("visibilitychange",()=>{if(document.hidden){ownerAudioRev++;clearTimeout(heardTimer);heard.clear()}renderPlayer()});
window.setInterval(()=>{if(ownerEligible()){renderPlayer();if(page==="feedback")renderFeedback();if(page==="blind-study")blindButtons()}},350);
inp("music").onchange=async()=>{const f=inp("music").files?.[0],rev=++audioRevision;stopOwner();invalidateTrial();invalidateSmart(true);const old=player;player=null;void old?.close();musicFile=f??null;decodedAudio=null;renderPlayer();duration=0;loop=[0,0];loopMode="Full Track";locked=false;loopRender();if(!f)return;set("track-label","Decoding locally…");try{const audio=await decodeFile(f);if(rev!==audioRevision)return;decodedAudio=audio;duration=audio.duration;loop=[0,Math.min(12,duration)];const a=renderPCM(audio.getChannelData(0).slice(0,Math.min(audio.length,audio.sampleRate*2)),[],audio.sampleRate);set("track-label",f.name+" · "+duration.toFixed(2)+" s · "+audio.sampleRate+" Hz · diagnostic peak "+a.samplePeak.toFixed(3)+(ownerEligible()?" · ready for explicit playback":" · playback blocked"));set("track-mini",f.name);loopRender()}catch(e){if(rev===audioRevision){musicFile=null;set("track-label",String(e));renderPlayer()}}};
function loopRender(invalidatePair=true){if(invalidatePair)invalidateTrial();for(const id of ["loop-start","loop-end"]){inp(id).max=String(duration);inp(id).step=".01";inp(id).min="0";inp(id).disabled=locked||duration<.25}inp("loop-start").value=String(loop[0]);inp("loop-end").value=String(loop[1]);set("start-val",loop[0].toFixed(2)+" s");set("end-val",loop[1].toFixed(2)+" s");set("loop-mode-label",loopMode+" · "+(player?.snapshot.loop?"excerpt active":"full track unless excerpt applied"));set("loop-status",loop.map(x=>x.toFixed(2)).join("–")+" s · "+(ownerEligible()?"markers · ":"markers only · ")+(locked?"locked":"unlocked"));set("lock-loop",locked?"Unlock markers":"Lock markers");renderSmartButtons()}
function editLoop(){set("ab-status","Markers edited · active loop unchanged until Apply loop")}
inp("loop-start").oninput=()=>{if(!locked){editLoop();loop[0]=Math.max(0,Math.min(Number(val("loop-start")),loop[1]-.25));loopRender()}};inp("loop-end").oninput=()=>{if(!locked){editLoop();loop[1]=Math.min(duration,Math.max(Number(val("loop-end")),loop[0]+.25));loopRender()}};
click("lock-loop",()=>{if(duration>=.25){locked=!locked;if(!locked)editLoop();loopRender()}});
function validOwnerPair(a:RealizedFit,b:RealizedFit){const d=compareOwnerRealized(a,b);if(!d.valid)throw Error(d.reason??"Invalid comparison")}
async function setupPair(other:readonly import("../dsp/biquad.ts").Filter[],identity:string,base:RealizedFit,baseResult:FitResult){
 if(!locked||loop[1]-loop[0]<3||loop[1]-loop[0]>20)throw Error("Lock a 3–20 s music excerpt");
 const rev=ownerAudioRev,p=await ensurePlayer();if(base.fs!==p.sampleRate)throw Error("Fit at actual sample rate first");
 p.stop("Preparing comparison");await p.setFittedState(baseResult,base.fs,++playRevision,base.identity,()=>rev===ownerAudioRev&&ownerEligible()&&player===p);
 await p.setLoop(loop[0],loop[1]);if(loopMode==="Full Track")loopMode="Manual Loop";loopRender(false);const m=await p.prepareOwnerComparison(other,identity,base.identity);
 if(rev!==ownerAudioRev||player!==p)throw Error("Comparison interrupted");
 return m
}
click("prepare-ab",()=>ownerAction(async()=>{
 const b=currentRealized,r=result;if(liveQueued||liveFitting||!b||!r?.feasible)throw Error("Current feasible fit needed");
 const c=val("condition");let label="A original / B current",other:readonly import("../dsp/biquad.ts").Filter[]=[],id="original";
 if(c==="Previous / current"){if(!previousRealized)throw Error("Change a slider and wait for new fit");validOwnerPair(previousRealized,b);other=previousRealized.bank;id=previousRealized.identity;label="A previous / B current"}
 if(c==="Six / Mid Body"){if(!researchFit||!researchResult?.feasible||researchFit.fs!==b.fs)throw Error("Fit Mid Body first");if(researchFit.bankHash===b.bankHash)throw Error("Tiada perubahan EQ terhasil.");other=researchFit.bank;id=researchFit.identity;label="A Mid Body / B six"}
 if(c==="Calibration off / on"){calHeard.clear();if(!calPaired?.on.feasible||calPaired.preservation.conflict)throw Error("Save and preview a feasible paired calibration draft first");other=calPaired.on.filters;id="cal-on:"+b.identity;label="A calibration on / B off"}
 invalidateTrial();const m=await setupPair(other,id,b,r);set("ab-status",label+" · BS.1770-based offline excerpt residual "+m.residual.toFixed(3)+" LU · experimental, not perceptually validated")
}));
for(const c of ["A","B"] as const)click("ab-"+c.toLowerCase(),()=>ownerAction(async()=>{if(!player)throw Error("Prepare comparison");const rev=ownerAudioRev;await player.setCondition(c);if(rev===ownerAudioRev){await player.play();if(val("condition")==="Calibration off / on")calHeard.add(c)}}));
click("accept-calibration",async()=>{
 const i=items.find(x=>x.id===current),r=i?.calibrations?.find(v=>v.id===calSelected),binding=calBinding();
 if(!i||!r||!binding||!equalBinding(binding,r.binding)||!calPaired?.on.feasible||calPaired.preservation.conflict||r.confidence!=="simulated-consistent"||!player?.matchIdentities?.[0].startsWith("cal-on:")||!calHeard.has("A")||!calHeard.has("B"))throw Error("Repeatable bracket, matched calibration ON/OFF and both audition selections required");
 if(!confirm("Accept this local experimental correction after listening? It stays with this IEM and fit only."))return;
 await persist(items.map(x=>x===i?{...x,activeCalibrationId:r.id}:x),revisions);autoFitItem=current;startFit();go("tune");
});
click("blind",()=>stageBlind());set("ab-status","A/B: choose a loop and prepare a checked comparison.");
function renderSmartButtons(){
 ($("suggest") as HTMLButtonElement).disabled=smartBusy||!decodedAudio||!(ownerEligible()?result?.feasible:result?.triage);
 ($("accept-loop") as HTMLButtonElement).disabled=locked||!smartChoices.length;
 ($("smart-next") as HTMLButtonElement).disabled=smartChoices.length<2;
 ($("smart-cancel") as HTMLButtonElement).disabled=!smartBusy;
}
function invalidateSmart(force=false){
 allSmart={};smartKey="";smartFitId="";smartBatch=false;
 smartRev++;clearTimeout(smartTimer);
 if(force||smartBusy){smartWorker?.terminate();smartWorker=null;smartReady=false}
 smartBusy=false;smartChoices=[];smartAt=0;set("smart-metrics","");set("smart-copy","Import music and calculate a current fit. Manual loop always available.");renderSmartButtons();
}
function showSuggestion(){
 const c=smartChoices[smartAt];if(!c)return;
 set("smart-copy",(smartAt+1)+" / "+smartChoices.length+" · "+c.start+"–"+c.end+" s · contrast "+c.contrast.toFixed(2)+" dB · "+c.reason+" · crest "+c.crest.toFixed(1)+" · seam "+c.seam.toFixed(2)+(locked?" · current loop locked":"")+" · "+(ownerEligible()?"local ranking · listening benefit unvalidated":"offline ranking only"));renderSmartButtons()
}
function queueSmart(){
 const audio=decodedAudio,item=items.find(x=>x.id===current),fit=result,identity=fitId;
 if(!audio||!item||!scope(item)||!fit?.feasible||!identity||audio.sampleRate!==fitFs)return;
 const key=[audioRevision,item.id,fitFs,currentRealized?.bankHash??identity].join(":");
 if(smartKey===key&&(smartBusy||Object.keys(allSmart).length))return;
 if(smartBusy)return;
 smartKey=key;smartFitId=identity;smartBatch=true;smartBusy=true;const r=++smartRev;
 const w=smartWorker??new Worker(new URL("../workers/listen.ts",import.meta.url),{type:"module"});smartWorker=w;
 set("smart-copy","Preparing seven control excerpts locally…");renderSmartButtons();
 const fail=()=>{if(smartRev===r){invalidateSmart(true);set("smart-copy","Automatic analysis unavailable · manual loop available")}};
 smartTimer=window.setTimeout(fail,180000);w.onerror=fail;
 w.onmessage=e=>{if(smartRev!==r||w!==smartWorker||audio!==decodedAudio)return;clearTimeout(smartTimer);smartBusy=false;smartBatch=false;if(!e.data.batch){fail();return}
  smartReady=true;allSmart=e.data.batch;const ready=Object.values(allSmart).filter(x=>x.result?.selected.length).length;
  set("smart-metrics",ready+"/7 controls with useful excerpts · STFT "+e.data.analysisMs.toFixed(0)+" ms · fitted snapshot");
  chooseSmart(val("smart-control"));renderSmartButtons()
 };
 const channels=smartReady?undefined:Array.from({length:audio.numberOfChannels},(_,i)=>audio.getChannelData(i).slice());
 w.postMessage({revision:r,channels,fs:fitFs,all:true,duration:12,bankA:fit.filters,domain:{ref,measurement:item.measurement,controls:z,basis,review:item.review,ownerDraft:item.anchor?undefined:item.ownerDraft}},channels?.map(x=>x.buffer)??[]);
}
function chooseSmart(name:string){
 if(name==="Calibration check"){smartChoices=[];smartAt=0;set("smart-copy","Choose a feasible paired calibration draft, then press Find suitable excerpt.");renderSmartButtons();return}
 smartChoices=(smartFitId===fitId?allSmart[name]?.result?.selected:undefined)??[];smartAt=0;
 if(smartChoices.length)showSuggestion();
 else set("smart-copy",smartFitId===fitId&&allSmart[name]?"No useful fitted contrast · manual loop available":smartBatch?"Waiting for automatic analysis · manual loop available":"Fit changed · press Find suitable excerpt for updated ranking.");
 renderSmartButtons()
}
function requestSuggestion(){
 if(smartBusy){set("smart-copy","Automatic analysis in progress · wait or cancel");return}
 const audio=decodedAudio,item=items.find(x=>x.id===current),fit=result,identity=fitId;
 if(!audio||!scope(item)||!fit?.feasible||!identity||audio.sampleRate!==fitFs)throw Error("Current compatible numerical fit and matching-rate music required");
 const control=val("smart-control") as Control,duration=Number(val("smart-duration"));if(control!=="Calibration check"&&duration===12&&smartFitId===identity&&allSmart[control]?.result){chooseSmart(control);return}
 const r=smartRev+1;invalidateSmart();smartRev=r;smartBusy=true;renderSmartButtons();set("smart-copy","Analyzing locally in worker…");
 let bankA=fit.filters,bankB,bracket;
 if(control==="Calibration check"){
  const d=item.calibrations?.find(x=>x.id===calSelected),p=calPaired;
  if(!d||!p||p.preservation.conflict){invalidateSmart();throw Error("Choose a feasible paired calibration draft first; or use manual loop")}
  bankA=p.off.filters;bankB=p.on.filters;bracket=d.observations[0]
 }
 const w=smartWorker??new Worker(new URL("../workers/listen.ts",import.meta.url),{type:"module"});smartWorker=w;
 const reject=(message:string)=>{invalidateSmart(true);set("smart-copy",message+" · manual loop available")};
 smartTimer=window.setTimeout(()=>{if(smartRev===r)reject("Analysis timeout")},60000);
 w.onerror=()=>{if(smartRev===r)reject("Analysis failed")};
 w.onmessage=e=>{if(smartRev!==r||w!==smartWorker||fitId!==identity||audio!==decodedAudio)return;clearTimeout(smartTimer);smartBusy=false;
  if(e.data.error){reject(e.data.error);return}
  smartReady=true;smartChoices=e.data.result.selected;smartAt=0;
  set("smart-metrics","STFT "+e.data.analysisMs.toFixed(0)+" ms · rank "+e.data.result.rankMs.toFixed(0)+" ms · feature cache ~"+Math.round(e.data.cacheBytes/1024)+" KiB · step "+e.data.delta+" (not applied)");
  if(smartChoices.length)showSuggestion();else set("smart-copy","No suitable excerpt for these fitted responses; manual loop available");renderSmartButtons()
 };
 // One copy per channel, ownership transferred. Worker retains only spectral features.
 const channels=smartReady?undefined:Array.from({length:audio.numberOfChannels},(_,i)=>audio.getChannelData(i).slice());
 w.postMessage({revision:r,channels,fs:fitFs,control,duration,bankA,bankB,bracket,domain:{ref,measurement:item.measurement,controls:z,basis,review:item.review,ownerDraft:item.anchor?undefined:item.ownerDraft}},channels?.map(x=>x.buffer)??[]);
}
click("suggest",requestSuggestion);click("smart-cancel",()=>{invalidateSmart(true);set("smart-copy","Cancelled · manual loop available")});
click("smart-next",()=>{if(smartChoices.length){smartAt=(smartAt+1)%smartChoices.length;showSuggestion()}});
click("keep-loop",()=>{invalidateSmart();set("smart-copy","Current loop unchanged")});
click("accept-loop",async()=>{const c=smartChoices[smartAt];if(!locked&&c&&c.end<=duration){loop=[c.start,c.end];loopMode="Smart Loop";locked=true;if(ownerEligible()&&player?.buffer)await ownerAction(async()=>{await player!.setLoop(loop[0],loop[1])});loopRender();showSuggestion();toast(ownerEligible()?"Loop selected · press Play deliberately":"Loop markers locked. No audio.")}});
inp("smart-control").onchange=()=>chooseSmart(val("smart-control"));inp("smart-duration").onchange=()=>{if(Number(val("smart-duration"))===12)chooseSmart(val("smart-control"));else set("smart-copy","Select Find suitable excerpt to rank a different duration")};
function calBinding():CalibrationBinding|null{
 const i=items.find(x=>x.id===current),a=scope(i);if(!i||!a)return null;
 return {iemId:i.id,measurementHash:i.measurement.curve.hash,environmentHash:a.environmentHash,referenceId:ref.id,referenceHash:ref.curve.hash,fit:i.measurement.fit,seal:i.measurement.seal,fs:fitFs}
}
function renderCalibrations(){
 const box=$("cal-saved");box.replaceChildren();const i=items.find(x=>x.id===current),b=calBinding();
 set("cal-context",i?i.measurement.model+" · "+i.measurement.fit:"Pilih IEM jika mahu simpan draf");
 for(const r of i?.calibrations??[]){const d=document.createElement("div");d.className="record";const h=document.createElement("strong");h.textContent=r.kind+" · "+Math.round(r.observations[0].center)+" Hz · "+(b&&equalBinding(b,r.binding)?(ownerEligible()?"experimental calibration draft":"silent draft"):"stale · review");
 const preview=makeButton("Preview paired fit",()=>{if(!b||!equalBinding(b,r.binding))throw Error("Calibration stale");calSelected=r.id;autoFitItem=current;startFit();go("tune")});preview.disabled=!b||!equalBinding(b,r.binding);
 d.append(h,preview,makeButton("Delete draft",async()=>{await persist(items.map(v=>v===i?{...v,calibrations:v.calibrations?.filter(x=>x.id!==r.id),activeCalibrationId:v.activeCalibrationId===r.id?null:v.activeCalibrationId}:v),revisions);if(calSelected===r.id){calSelected=null;invalidate()}renderCalibrations()}));box.append(d)}
}
inp("prep").onchange=()=>($("enter-sweep") as HTMLButtonElement).disabled=!inp("prep").checked;
click("enter-sweep",async()=>{if(!inp("prep").checked)return;const i=items.find(x=>x.id===current);if(i&&ownerEligible()&&i.measurement.seal==="unknown"){if(confirm("Status seal IEM ini masih 'unknown'. Tukar kepada 'ok' untuk persediaan kalibrasi?")){const m={...i.measurement,seal:"ok" as const,fit:i.measurement.fit||"Owner confirmed fit/seal at calibration preparation"};await persist(items.map(v=>v===i?{...v,measurement:m}:v),revisions)}}markers=[];selected=null;set("marker-count","0");calObs=[];const binding=calBinding();calSession=binding&&(ownerEligible()?result?.feasible:result?.triage)&&fitId?{binding,baseline:JSON.stringify([z,basis,fitFs,result.filters])}:null;go("sweep")});
click("clear-cal-preview",async()=>{const i=items.find(x=>x.id===current);if(i?.activeCalibrationId)await persist(items.map(x=>x===i?{...x,activeCalibrationId:null}:x),revisions);calSelected=null;invalidate(!!player?.preparedIdentity&&player.snapshot.state==="playing");scheduleFit()});
function setFreq(f:number){frequency=Math.round(Math.max(200,Math.min(8000,Number.isFinite(f)?f:frequency)));set("frequency",frequency.toLocaleString("en-US"));inp("freq-input").value=String(frequency);inp("freq-range").value=String(Math.round(1000*Math.log(frequency/200)/Math.log(40)));const x=300*Math.log(frequency/200)/Math.log(40);$("freq-line").setAttribute("d","M"+x+" 0V44")}
function setMode(v:string){haltCursor();mode=v;for(const m of ["guided","manual"])$(m).setAttribute("aria-pressed",String(m===v));for(const id of ["reverse","forward","sweep-run"])($(id) as HTMLButtonElement).disabled=v==="manual"}
click("guided",()=>setMode("guided"));click("manual",()=>setMode("manual"));inp("freq-range").oninput=()=>{haltCursor();setFreq(200*40**(Number(val("freq-range"))/1000))};inp("freq-input").onchange=()=>{haltCursor();setFreq(Number(val("freq-input")))};click("freq-minus",()=>{haltCursor();setFreq(frequency/2**(1/48))});click("freq-plus",()=>{haltCursor();setFreq(frequency*2**(1/48))});
async function calibrationPlayer(neutral:boolean){
 const p=await ensurePlayer(false);
 if(!neutral){
  const f=currentRealized,r=result;if(!f||!r?.feasible||f.fs!==p.sampleRate){autoFitItem=current;startFit();throw Error("Fit actual sample rate first · try again after fit")}
  if(p.preparedIdentity!==f.identity)await p.setFittedState(r,f.fs,++playRevision,f.identity,()=>currentRealized===f&&ownerEligible());
 }
 return p
}
click("reverse",()=>{haltCursor();direction=-1});click("forward",()=>{haltCursor();direction=1});
click("sweep-run",()=>ownerAction(async()=>{
 if(mode!=="guided"||!inp("prep").checked)throw Error("Confirm calibration preparation");
 const neutral=val("signal-path")==="neutral";
 if(player?.sweepStatus){const s=player.sweepStatus;setFreq(s.frequency);player.pauseSweep(neutral);clearInterval(timer);timer=0;set("sweep-run","Resume sweep");set("sweep-status","Paused · wait ≥2 s before resume");return}
 const p=await calibrationPlayer(neutral);
 if(p.sweepPaused)await p.resumeSweep();else await p.playSweep(Number(val("sweep-lo")),Number(val("sweep-hi")),direction<0,neutral);
 set("sweep-run","Pause sweep");set("sweep-status",neutral?"Neutral diagnostic":"Current tuned EQ · audible experimental");
 const tick=()=>{const s=p.sweepStatus;if(!s){clearInterval(timer);timer=0;set("sweep-run","Start sweep");set("sweep-status","Sweep ended · rest ≥2 s");return}setFreq(s.frequency)};
 tick();timer=window.setInterval(tick,33)
}));
document.querySelectorAll<HTMLElement>("[data-mark]").forEach(b=>b.onclick=()=>{const active=player?.sweepStatus;if(active)setFreq(active.frequency);const m={id:crypto.randomUUID(),f:frequency,kind:b.dataset.mark!};markers.push(m);selected=m.id;set("marker-count",String(markers.length));set("sweep-status",m.kind+" @ "+frequency+" Hz · unconfirmed")});
function renderMarkers(){const box=$("marker-list");box.replaceChildren();for(const m of markers){const d=document.createElement("div");d.className="record";const h=document.createElement("strong");h.textContent=m.kind+" · "+m.f+" Hz"+(selected===m.id?" · selected":"");d.append(h,makeButton("Select",()=>{selected=m.id;renderMarkers()}),makeButton("Revisit",()=>{selected=m.id;setFreq(m.f);go("sweep")}),makeButton("Remove",()=>{markers=markers.filter(x=>x!==m);if(selected===m.id)selected=null;set("marker-count",String(markers.length));renderMarkers()}));box.append(d)}($("refine") as HTMLButtonElement).disabled=!markers.some(m=>m.id===selected&&(m.kind==="Peak"||m.kind==="Dip"||m.kind==="Peak center"))}
click("refine",()=>{const m=markers.find(x=>x.id===selected);if(!m)return;calObs=[];calKind=m.kind==="Dip"?"Dip":"Peak";inp("center").value=String(m.f);const lo=markers.filter(x=>x.kind==="Peak start"&&x.f<m.f).at(-1),hi=markers.filter(x=>x.kind==="Peak end"&&x.f>m.f).at(-1);inp("lower").value=lo?String(lo.f):"";inp("upper").value=hi?String(hi.f):"";inp("cut").value=m.kind==="Dip"?"0":"-0.5";inp("cut").disabled=m.kind==="Dip";set("cut-value",val("cut")+" dB");go("refinement")});
function smartEstimate(){
 try{const o={lo:Number(val("lower")),center:Number(val("center")),hi:Number(val("upper")),cut:calKind==="Dip"?0:Number(val("cut")),reseated:false},e=estimateShape([o],calKind,fitFs);set("smart-q",e.shape?.kind==="PK"?"Smart Q ≈ "+e.shape.q.toFixed(1)+" · shoulder mismatch "+(e.shoulderErrorOct??0).toFixed(2)+" oct · recheck after reseating":"No cut proposed")}catch{set("smart-q","Mark lower, center and upper frequencies first")}
}
inp("cut").oninput=()=>{set("cut-value",val("cut")+" dB");smartEstimate()};for(const id of ["lower","center","upper"])inp(id).oninput=smartEstimate;
for(const button of document.querySelectorAll<HTMLElement>("[data-gain-feedback]"))button.onclick=()=>{const r=refineGain(Number(val("cut")),button.dataset.gainFeedback as Parameters<typeof refineGain>[1],calKind);inp("cut").value=String(r.gain);set("cut-value",r.gain+" dB");smartEstimate();set("bracket-status",r.abstain?"No correction suggested · uncertain":"Candidate only · audition and repeat before saving")};

click("repeat",()=>{try{const o={lo:Number(val("lower")),center:Number(val("center")),hi:Number(val("upper")),cut:calKind==="Dip"?0:Number(val("cut")),reseated:false};validateBracket(o);calObs=[o];for(const k of ["lo","center","hi"] as const)inp("repeat-"+k).value=String(o[k]);inp("repeat-cut").value=String(o.cut);inp("repeat-cut").disabled=calKind==="Dip";inp("reseat").checked=false;set("bracket-status","Silent draft bracket");go("repeatability")}catch(e){set("bracket-status",String(e))}});
click("compare-brackets",()=>{if(!calObs.length)throw Error("Complete first bracket");const o={lo:Number(val("repeat-lo")),center:Number(val("repeat-center")),hi:Number(val("repeat-hi")),cut:calKind==="Dip"?0:Number(val("repeat-cut")),reseated:inp("reseat").checked};validateBracket(o);calObs=[calObs[0],o];const e=estimateShape(calObs,calKind,fitFs);set("repeat-outcome",(ownerEligible()&&e.confidence==="simulated-consistent"?"Repeatable numeric pattern · owner experimental":e.confidence)+" · "+(e.shape?.kind==="PK"?"Q "+e.shape.q.toFixed(2)+" · "+e.shape.g+" dB draft cut":"no cut")+(ownerEligible()?" · owner observations not scientifically qualified":" · no listening evidence"));go("calmusic")});
click("save-cal-draft",async()=>{const b=calBinding(),i=items.find(x=>x.id===current);if(!b||!i||!calSession||!equalBinding(b,calSession.binding)||calObs.length<2||JSON.stringify([z,basis,fitFs,result?.filters])!==calSession.baseline)throw Error("Select reviewed IEM and complete current baseline fit before calibration; or baseline changed");if((i.calibrations?.length??0)>=50)throw Error("Calibration draft limit");const r=makeCalibration(b,calSession.baseline,calKind,calObs);await persist(items.map(v=>v===i?{...v,calibrations:[...(v.calibrations??[]),r]}:v),revisions);calSession=null;calObs=[];toast(ownerEligible()?"Experimental calibration saved; preview paired fit for audition.":"Silent draft saved. No correction applied.");go("calibration")});
click("play-tone",()=>ownerAction(async()=>{haltCursor();if(!inp("prep").checked)throw Error("Confirm calibration preparation");const neutral=val("signal-path")==="neutral",p=await calibrationPlayer(neutral);await p.playTone(val("stimulus-kind") as "step"|"warble"|"sweep",frequency,neutral);set("stimulus-info","0.75 s "+val("stimulus-kind")+" around "+frequency+" Hz · "+p.sampleRate+" Hz sample rate · automatic stop, ≥2 s rest. No SPL calibration.")}));
click("probe-stimulus",()=>{const p=stimulus(val("stimulus-kind") as "step"|"warble",frequency,fitFs,.5,.02);set("stimulus-info",p.pcm.length+" samples · offline fixture · no output · ≥2 s rest")});

click("bypass",()=>{if(calPaired?.on.feasible){go("listen");toast("Gunakan A/B Calibration off / on untuk bandingkan.")}else toast("Calibration kekal dinyahaktifkan; tiada pembetulan digunakan.")});click("discard-cal",()=>{markers=[];selected=null;calObs=[];calSession=null;set("marker-count","0");go("tune")});
click("stop",()=>{stopOwner();haltCursor();set("sweep-status","STOP · audio muted");toast("Stopped.")});click("cancel-sweep",()=>{haltCursor();go("calibration")});document.addEventListener("visibilitychange",haltCursor);window.addEventListener("blur",haltCursor);
for(const id of ["project-dest","project-consent"])$(id).addEventListener("change",()=>{projected=null;$("project-graph").replaceChildren();$("project-export").setAttribute("disabled","");set("project-status","")});
// Optional guided sequence — all seven controls remain visible.
const guide=["Master Tilt & Bass · overall balance","Warmth, Mid Body & Vocals · midrange","Clarity & Air · upper tone","Review repeated local disturbance · calibration remains inactive","Blind verification · gated"];
let guideAt=0;
function showGuide(){set("guide-step",(guideAt+1)+"/"+guide.length+" · "+guide[guideAt])}
click("guide-back",()=>{guideAt=Math.max(0,guideAt-1);showGuide()});
click("guide-next",()=>{guideAt=Math.min(guide.length-1,guideAt+1);showGuide()});
click("guide-review",()=>{if(guideAt===3)go("calibration");else if(guideAt===4)go("listen");else inp("slider-"+(guideAt*2)).focus()});
function blindButtons(){const p=player?.snapshot,ok=ownerEligible()&&!!trial&&!!player?.matchIdentities&&trial.pair.every(x=>player!.matchIdentities!.includes(x))&&!audioBusy;for(const id of ["study-a","study-b"])disabled(id,!ok);for(const id of ["vote-a","vote-b","vote-tie","study-confidence"])disabled(id,!ok||!trial!.pair.every(x=>heard.has(x)))}
function invalidateTrial(){compareRevision++;compareWorker?.terminate();compareWorker=null;trial=null;repeatTrial=null;clearTimeout(heardTimer);heard.clear();set("blind-state","No current prepared comparison.");blindButtons()}
async function stageBlind(repeat=false){
 const a=previousRealized,b=currentRealized,audio=decodedAudio;if(liveQueued||liveFitting)throw Error("Wait for current fit");if(ownerEligible()&&(!player?.buffer||player.buffer!==audio))throw Error("Prepare actual-rate music and fit before blind comparison");
 if(!a||!b||!audio||!locked||audio.sampleRate!==b.fs)throw Error("Two current same-domain fits, matching-rate music and locked loop required");
 const delta=ownerEligible()?compareOwnerRealized(a,b):compareRealized(a,b);if(!delta.valid)throw Error(delta.reason!);
 const lo=Math.round(loop[0]*audio.sampleRate),hi=Math.round(loop[1]*audio.sampleRate);
 if(hi-lo<3*audio.sampleRate||hi-lo>20*audio.sampleRate)throw Error("Choose locked 3–20 s excerpt");
 const prior=repeat?repeatTrial:null;if(repeat&&!prior)throw Error("Prepare first comparison");
 compareWorker?.terminate();const rev=++compareRevision;trial=null;go("blind-study");set("blind-state","Computing matched offline excerpt…");
 const channels=Array.from({length:audio.numberOfChannels},(_,i)=>audio.getChannelData(i).slice(lo,hi));
 const hashes=await Promise.all(channels.map(async c=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",c.buffer)),v=>v.toString(16).padStart(2,"0")).join("")));
 const excerptHash=await sha(JSON.stringify([audio.sampleRate,lo,hi,hashes]));
 if(rev!==compareRevision||currentRealized!==b)return;
 if(ownerEligible()){
  if(!result?.feasible)throw Error("Current fit required");
  const op=ownerAudioRev;await ownerAction(async()=>{const m=await setupPair(a.bank,a.identity,b,result!);if(rev!==compareRevision||op!==ownerAudioRev||currentRealized!==b)throw Error("Comparison interrupted");
   const v=await prepareTrial(a,b,excerptHash,m,prior?.id??null,undefined,true);if(rev!==compareRevision||op!==ownerAudioRev||currentRealized!==b)throw Error("Comparison obsolete");
   trial=v;repeatTrial=v;heard.clear();set("blind-state","Matched experimental pair ready · play A and B before voting. Response identity hidden.")
  });blindButtons();return
 }
 const w=new Worker(new URL("../workers/compare.ts",import.meta.url),{type:"module"});compareWorker=w;
 w.onerror=()=>{if(compareWorker===w){w.terminate();compareWorker=null;set("blind-state","Comparison worker failed")}};
 w.onmessage=async e=>{if(compareWorker!==w||rev!==compareRevision||currentRealized!==b)return;w.terminate();compareWorker=null;
  if(e.data.error){set("blind-state",e.data.error);return}
  try{const v=await prepareTrial(a,b,excerptHash,e.data.result,prior?.id??null);if(rev!==compareRevision||currentRealized!==b)return;trial=v;repeatTrial=v;set("blind-state","Offline pair prepared · residual "+e.data.result.residual.toFixed(3)+" LU. Identity hidden. Audible test and votes locked.")}
  catch(err){set("blind-state",String(err))}
 };
 w.postMessage({revision:rev,channels,fs:audio.sampleRate,banks:[a.bank,b.bank]},channels.map(c=>c.buffer))
}
click("prepare-blind",async()=>{try{await stageBlind()}catch(e){set("blind-state",String(e));throw e}});click("study-repeat",async()=>{try{await stageBlind(true)}catch(e){set("blind-state",String(e));throw e}});
for(const [label,index] of [["a",0],["b",1]] as const)click("study-"+label,async()=>{
 const t=trial,p=player;if(!t||!p?.matchIdentities||!ownerEligible())throw Error("Prepare matched pair first");
 const id=t.ordered[index],c=p.matchIdentities.indexOf(id);if(c<0)throw Error("Stale trial");
 clearTimeout(heardTimer);await ownerAction(async()=>{await p.setCondition(c===0?"A":"B");if(p.snapshot.state!=="playing")await p.play()});
 if(trial!==t||p!==player)throw Error("Trial changed");
 set("blind-state","Playing "+label.toUpperCase()+" · dengar ≥1 s untuk setiap A & B sebelum mengundi");heardTimer=window.setTimeout(()=>{if(trial===t&&player===p&&p.snapshot.state==="playing"&&p.conditionIdentity===id&&!document.hidden){heard.add(id);blindButtons();set("blind-state",t.pair.every(x=>heard.has(x))?"Kedua-dua A & B telah didengar · pilih undian atau ulang.":"Playing "+label.toUpperCase()+" · dengar pilihan satu lagi ≥1 s untuk buka undian.")}},1000);
});
function recordFeedback(feature:FeedbackFeature,outcome:OwnerFeedback["outcome"],comment:string,vote?:OwnerFeedback["vote"]){
 const p=player?.snapshot;saveOwnerFeedback(localStorage,{schema:1,at:new Date().toISOString(),feature,outcome,comment,qualified:false,diagnostics:{sampleRate:p?.sampleRate??null,softwareChecked:!!p?.softwareCheck,fitFeasible:result?.feasible??null,fitTriage:result?.triage??null,bands:result?.filters.length??null,rig:items.find(x=>x.id===current)?.measurement.rig?.family??null,basis:player?.preparedIdentity===researchFit?.identity?"body-experiment-v1":basis.version,comparison:p?.levelMatch??null,state:p?.state??"muted",volume:p?.volume??null,physicalOutputValidated:false},...(vote?{vote}:{})});renderFeedback()
}
for(const [id,vote] of [["vote-a","A"],["vote-b","B"],["vote-tie","tie"]] as const)click(id,async()=>{
 if(!trial||!ownerEligible()||!player?.matchIdentities)throw Error("No current trial");
 const t=trial,confidence=val("study-confidence") as "low"|"medium"|"high",v=finishOwnerTrial(t,vote,confidence,[...heard],player.matchIdentities);
 const chosen=[previousRealized,currentRealized].find(f=>f?.identity===v.selected),controls=chosen?fitControlSnapshots.get(chosen.identity):undefined,item=items.find(i=>i.id===current);
 recordFeedback("A/B preference","Pass","",{vote:v.vote,confidence:v.confidence,repeat:!!t.repeatOf,trialId:t.id,repeatOf:t.repeatOf,chosen:v.selected===null?"tie":v.selected===t.pair[0]?"previous":"current"});
 stopOwner();trial=null;heard.clear();set("blind-state","Vote saved locally. Prepare hidden repeat or return.");blindButtons();
 if(vote==="tie"||!chosen||!controls||!item||!equalAnchor(scope(item),chosen.anchor)||chosen.iemId!==item.id||chosen.measurementHash!==item.measurement.curve.hash||!chosen.feasible||chosen.calibrationBinding!==null||observations.length>=2000)return;
 // The button's label explains use of A/B choice in personal learning. Scientific qualification remains separate.
 const ctrlKey=(c:readonly number[])=>c.map(v=>Object.is(v,-0)?0:v).join(",");
 if(observations.some(o=>o.unitId===item.id&&o.basisVersion===chosen.basisVersion&&ctrlKey(o.controls)===ctrlKey(controls)))return;
 const op=generation,group=observations.find(o=>o.unitId===item.id&&equalAnchor(o.anchor,chosen.anchor))?.deviceGroup??item.measurement.model;
 try{const o=await draftObservation(ref,controls,chosen,{profileRevision:null,deviceGroup:group,unitId:item.id,excerptHash:t.excerptHash,consent:true,comparison:{trialId:t.id,vote,repeat:!!t.repeatOf},confidence});
 if(op!==generation||items.find(i=>i.id===current)!==item)return;
 await persist(items,revisions,[...observations,o]);renderEvidence();set("blind-state","Vote saved · chosen tuning added to personal learning. Prepare hidden repeat or return.")
 }catch(e){set("blind-state","Vote retained; learning observation not saved: "+String(e));toast("Vote retained; learning observation not saved: "+String(e))}
});
click("study-skip",()=>{if(trial&&ownerEligible())recordFeedback("A/B preference","Unsure","",{vote:"skip",confidence:"low",repeat:!!trial.repeatOf,trialId:trial.id,repeatOf:trial.repeatOf,chosen:"skip"});stopOwner();invalidateTrial();go("listen")});
for(const [button,outcome] of [["feedback-pass","Pass"],["feedback-fail","Fail"],["feedback-unsure","Unsure"]] as const)click(button,()=>{recordFeedback(val("feedback-feature") as FeedbackFeature,outcome,val("feedback-note").trim());inp("feedback-note").value="";toast("Recorded locally · unqualified")});
click("feedback-export",async()=>{let build:unknown=null;try{build=await fetch("./build-info.json").then(r=>r.json())}catch{}download("PandaiEQ-owner-validation.json",JSON.stringify({schema:1,build,exportedAt:new Date().toISOString(),qualified:false,physicalOutputValidated:false,observations:readOwnerFeedback(localStorage)},null,2))});
click("feedback-clear",()=>{if(confirm("Clear local owner feedback?")){localStorage.removeItem("pandai-owner-feedback-v1");renderFeedback()}});

function learningDomains(){
 const domains=new Map<string,{anchor:Anchor;reviewed:boolean;label:string}>();
 for(const i of items){const anchor=scope(i);if(!anchor)continue;
  domains.set(anchor.environmentHash,{anchor,reviewed:!!i.anchor,label:registry.find(r=>r.id===i.referenceId)!.family+" · "+(i.anchor?"Reviewed domain "+anchor.environmentHash.slice(0,8):i.measurement.model+" · local IEM")})
 }
 return domains
}
function learningResult(){
 const d=learningDomains().get(learningChoice);if(!d)return null;
 const r=registry.find(r=>r.id===d.anchor.referenceId&&r.curve.hash===d.anchor.referenceHash);if(!r)return null;
 const bindings=items.flatMap(i=>{const a=scope(i);return a?[{unitId:i.id,measurementHash:i.measurement.curve.hash,anchor:a}]:[]});
 const estimate=estimatePersonalPreference(r,d.anchor,observations,bindings);
 const key=JSON.stringify([d.anchor,observations.map(o=>o.id),estimate.candidate]);return {d,r,estimate,key}
}
function renderEvidence(){
 const domains=learningDomains(),select=inp("learning-domain"),active=scope(items.find(i=>i.id===current));
 if(!domains.has(learningChoice))learningChoice=active?.environmentHash??domains.keys().next().value??"";
 select.replaceChildren();for(const [key,v] of domains){const o=document.createElement("option");o.value=key;o.textContent=v.label;select.append(o)}select.value=learningChoice;
 const item=items.find(i=>i.id===current);if(item&&!val("device-group").trim())inp("device-group").value=item.measurement.model;
 const box=$("observations");box.replaceChildren();
 for(const o of observations.slice().reverse()){
  const row=document.createElement("div");row.className="record";const h=document.createElement("strong");h.textContent=o.deviceGroup+" · "+new Date(o.at).toLocaleString()+" · personal observation";
  row.append(h,makeButton("Delete draft",async()=>{const old=observations;await persist(items,revisions,observations.filter(v=>v!==o));deletedObservations=old;renderEvidence()}));box.append(row)
 }
 $("learning-graph").replaceChildren();disabled("learn-accept",true);disabled("learn-reject",true);
 try{
  const v=learningResult(),e=v?.estimate;
  set("learning-status",observations.length+" draft observations · "+(e?.groups??0)+" contributing IEM groups · "+(e?.count??0)+" usable · 0 scientifically qualified");
  if(!v||!e||e.status!=="personal-candidate"){set("learning-candidate","Simpan tuning IEM dengan fit terkini untuk membina candidate.");return}
  if(v.key===rejectedCandidate){set("learning-candidate","Candidate rejected. Rebuild atau tambah tuning untuk menilai semula.");return}
  set("learning-candidate",names.map((n,i)=>n+" "+fmt(e.candidate[i],i)).join(" · ")+" | "+(e.groups===1?"Satu IEM: local draft; bukan transferable.":"Equal-device median; belum divalidasi pendengaran silang IEM.")+" | "+(e.review.length?"Perlu semak: "+e.review.join(", "):"Dispersion "+e.dispersion.map(x=>x.toFixed(1)).join(" / ")+"; repeatability belum disahkan."));
  graph("learning-graph",v.r,e.candidate,sevenBasis);disabled("learn-accept",false);disabled("learn-reject",false)
 }catch(e){set("learning-status",observations.length+" draft observations · "+String(e));set("learning-candidate","Semak device group.")}
}
inp("learning-domain").onchange=()=>{learningChoice=val("learning-domain");renderEvidence()};
click("observe",async()=>{
 const f=currentRealized,item=items.find(x=>x.id===current),a=scope(item);
 if(!f||!item||!a||!fitPlayable()||!equalAnchor(a,f.anchor)||f.iemId!==item.id||f.measurementHash!==item.measurement.curve.hash||JSON.stringify(fitControls)!==JSON.stringify(z)||!inp("observe-consent").checked)throw Error("Current compatible fit and consent required");
 const group=val("device-group").trim()||item.measurement.model;
 if(observations.some(o=>o.unitId===item.id&&equalAnchor(o.anchor,a)&&o.deviceGroup.trim().toLocaleLowerCase()!==group.toLocaleLowerCase()))throw Error("Use the same device group for this IEM");
 if(observations.some(o=>o.unitId===item.id&&o.fitIdentity===f.identity))throw Error("This fit is already saved");
 if(observations.length>=2000)throw Error("Observation limit");
 const op=generation,o=await draftObservation(ref,z,f,{profileRevision:revisions.some(x=>x.profile.id===parent&&JSON.stringify(x.profile.controls)===JSON.stringify(z))?parent:null,deviceGroup:group,unitId:item.id,excerptHash:null,consent:true});
 if(op!==generation||f!==currentRealized||!fitPlayable()||!inp("observe-consent").checked)return;
 await persist(items,revisions,[...observations,o]);learningChoice=a.environmentHash;inp("observe-consent").checked=false;renderEvidence();toast("Personal observation saved")
});
click("learn-rebuild",()=>{rejectedCandidate="";renderEvidence()});
click("learn-reject",()=>{rejectedCandidate=learningResult()?.key??"";renderEvidence()});
click("learn-accept",async()=>{
 const v=learningResult();if(!v||v.estimate.status!=="personal-candidate"||v.key===rejectedCandidate)throw Error("No personal candidate");
 if(revisions.length>=1000)throw Error("Revision limit");
 const p=await makeProfile(v.r,v.estimate.candidate,sevenBasis,null);
 if(learningResult()?.key!==v.key)throw Error("Candidate changed; review again");
 await persist(items,[...revisions,{name:"Learned candidate · "+v.d.label,profile:p,anchor:v.d.reviewed?v.d.anchor:null}]);renderRevisions();renderEvidence();toast("Learned target saved as a new My Sound revision; manual tuning unchanged")
});
click("learn-reset",async()=>{if(!confirm("Delete all personal observations?"))return;const old=observations;await persist(items,revisions,[]);deletedObservations=old;renderEvidence()});
click("learn-undo",async()=>{if(!deletedObservations)throw Error("No deletion to undo");const merged=[...observations,...deletedObservations.filter(o=>!observations.some(v=>v.id===o.id))];if(merged.length>2000)throw Error("Observation limit");await persist(items,revisions,merged);deletedObservations=null;renderEvidence()});

function invalidateResearch(){researchGeneration++;researchWorker?.terminate();researchWorker=null;researchFit=null;researchResult=null;set("body-status","Experimental target only · fit invalidated.")}
function renderBody(){
 inp("body-slider").value=String(bodyGain);set("body-val",bodyGain.toFixed(1)+" dB");graph("body-graph",ref,z,sevenBasis,bodyGain);
 const box=$("body-revisions");box.replaceChildren();
 for(const v of bodyRevisions.slice().reverse()){
  const row=document.createElement("div");row.className="record";const h=document.createElement("strong");h.textContent=v.referenceId+" · "+v.controls[6]+" dB · "+new Date(v.at).toLocaleString();
  row.append(h,makeButton("Export revision",()=>{const r=registry.find(x=>x.id===v.referenceId&&x.curve.hash===v.referenceHash)!;download("PandaiEQ-Body-"+v.id+".txt",renderText(targetGrid,bodyTarget(r,v.controls.slice(0,6) as unknown as Six,v.controls[6])));download("PandaiEQ-Body-"+v.id+".json",JSON.stringify(v,null,2))}),makeButton("Delete",async()=>{if(confirm("Delete research revision?")){await persist(items,revisions,observations,bodyRevisions.filter(x=>x!==v));renderBody()}}));box.append(row)
 }
}
inp("body-slider").oninput=()=>{if(player?.preparedIdentity===researchFit?.identity)stopOwner("Body draft changed");invalidateResearch();bodyGain=Number(val("body-slider"));renderBody()};
click("body-fit",()=>{
 const i=items.find(x=>x.id===current),a=scope(i);if(!i||!a)throw Error("Declared compatible native IEM required");
 invalidateResearch();const rev=researchGeneration,fs=fitFs,b=bodyGain,w=new Worker(new URL("../workers/fit.ts",import.meta.url),{type:"module"});researchWorker=w;set("body-status","Fitting research draft…");
 w.onerror=()=>{if(researchWorker===w){invalidateResearch();set("body-status","Research worker error")}};
 w.onmessage=async e=>{if(researchWorker!==w||rev!==researchGeneration)return;w.terminate();researchWorker=null;
 if(e.data.error){set("body-status",e.data.error);return}
 try{const v=await captureFit({iemId:i.id,measurementHash:i.measurement.curve.hash,anchor:a,basisVersion:bodyBasis,calibrationBinding:null,fs,requestId:"body:"+rev+":"+b},e.data.result,e.data.exportRows);if(rev!==researchGeneration)return;researchFit=v;researchResult=e.data.result;let delta="";if(currentRealized){try{const d=compareExperimentalBody(currentRealized,v);delta=" · "+(d.reason??("realized delta "+d.centeredPeakDb.toFixed(2)+" dB"))}catch(cmpErr){delta=" · comparison unavailable ("+String(cmpErr instanceof Error?cmpErr.message:cmpErr)+")"}}set("body-status",v.bank.length+"/10 filters · "+e.data.result.metrics.wrms.toFixed(3)+" dB WRMS · "+(v.triage?"numerical draft":"fit needs review")+delta+" · not applied")}catch(err){set("body-status",String(err))}
 };
 w.postMessage({revision:rev,domain:{ref,measurement:i.measurement,controls:legacySix(z),basis:pilot,review:i.review,ownerDraft:i.anchor?undefined:i.ownerDraft,body:b},options:{fs,slots:10,mixed:false,budget:6500}})
});
click("body-audition",()=>ownerAction(async()=>{const r=researchResult,f=researchFit,rev=researchGeneration,aud=ownerAudioRev;if(!r?.feasible||!f)throw Error("Fit Body draft first");const p=await ensurePlayer();if(p.sampleRate!==f.fs){fitFs=p.sampleRate;invalidateResearch();throw Error("Actual rate changed · refit research draft")}await p.setFittedState(r,f.fs,++playRevision,f.identity,()=>rev===researchGeneration&&aud===ownerAudioRev&&ownerEligible());if(aud===ownerAudioRev){await p.play();set("body-status","Applied experimental Mid Body · unqualified")}}));
click("body-six",()=>ownerAction(async()=>{const r=result,f=currentRealized,rev=ownerAudioRev;if(!r?.feasible||!f)throw Error("Fit six-control draft first");const p=await ensurePlayer();if(p.sampleRate!==f.fs){autoFitItem=current;startFit();throw Error("Wait for current actual-rate fit")}await p.setFittedState(r,f.fs,++playRevision,f.identity,()=>f===currentRealized&&rev===ownerAudioRev&&ownerEligible());if(rev===ownerAudioRev)await p.play()}));
click("body-smart",()=>{
 if(!decodedAudio||!(ownerEligible()?researchFit?.feasible:researchFit?.triage)||!(ownerEligible()?currentRealized?.feasible:currentRealized?.triage)||researchFit.fs!==decodedAudio.sampleRate||researchFit.fs!==currentRealized.fs)throw Error("Current six and research fits, matching music required");
 const contrast=compareExperimentalBody(currentRealized,researchFit);if(!contrast.valid)throw Error(contrast.reason!);const rev=researchGeneration,audio=decodedAudio,w=new Worker(new URL("../workers/listen.ts",import.meta.url),{type:"module"});researchWorker?.terminate();researchWorker=w;set("body-status","Analyzing local excerpt…");
 w.onerror=()=>{if(researchWorker===w){invalidateResearch();set("body-status","Analysis error")}};
 w.onmessage=e=>{if(researchWorker!==w||rev!==researchGeneration||audio!==decodedAudio)return;w.terminate();researchWorker=null;const list=e.data.result?.selected;set("body-status",e.data.error??(list?.length?list.map((c:Suggestion)=>c.start+"–"+c.end+" s · "+c.contrast.toFixed(2)+" dB").join("; ")+" · offline only":"No useful excerpt; manual fallback"))};
 const channels=Array.from({length:audio.numberOfChannels},(_,k)=>audio.getChannelData(k).slice());
 w.postMessage({revision:rev,channels,fs:audio.sampleRate,control:"Mid Body",duration:12,bankA:currentRealized.bank,bankB:researchFit.bank},channels.map(c=>c.buffer))
});
click("body-save",async()=>{if(bodyRevisions.length>=200)throw Error("Research revision limit");const op=researchGeneration,v=await bodyProfile(ref,legacySix(z),bodyGain,null,items.find(i=>i.id===current)?.anchor??null);if(op!==researchGeneration)return;await persist(items,revisions,observations,[...bodyRevisions,v]);renderBody()});
click("body-export",async()=>{const op=researchGeneration,v=await bodyProfile(ref,legacySix(z),bodyGain,null,items.find(i=>i.id===current)?.anchor??null);if(op!==researchGeneration)return;download("PandaiEQ-Body-experimental.txt",renderText(targetGrid,bodyTarget(ref,legacySix(z),bodyGain)));download("PandaiEQ-Body-experimental.json",JSON.stringify(v,null,2))});
setFreq(1000);loopRender();render();renderDiagnostics();renderPlayer();const bootHash=location.hash.slice(1);go(hashSafePages.has(bootHash)?bootHash:"tune",false,false);document.documentElement.dataset.ready="true";

void registration.then(reg=>{
 if(!reg)return;
 const notify=()=>{if(reg.waiting&&navigator.serviceWorker.controller)$("update-banner").hidden=false};
 reg.addEventListener("updatefound",()=>{reg.installing?.addEventListener("statechange",notify)});notify();
 click("update-app",()=>{if(player?.snapshot.state==="playing"||player?.snapshot.state==="tone"||audioBusy)throw Error("Stop playback before update");if(reg.waiting){reg.waiting.postMessage({type:"activate-update"});navigator.serviceWorker.addEventListener("controllerchange",()=>location.reload(),{once:true})}})
});
