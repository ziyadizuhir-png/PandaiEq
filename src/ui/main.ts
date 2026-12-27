import {loadRegistry,compatibility} from "../domain/registry.ts";
import {parseFR,aligned,interp,validateMeasurement,sha} from "../domain/fr.ts";
import type {Measurement,Rig} from "../domain/fr.ts";
import {initial,pilot,ranges,target,targetGrid,renderText,makeProfile,restoreProfile} from "../domain/target.ts";
import type {Six,Profile,Basis} from "../domain/target.ts";
import type {FitResult} from "../dsp/optimizer.ts";
import {verifyAudioGate,decodeFile,renderPCM} from "../audio/offline.ts";
import {CandidatePlayer} from "../audio/player.ts";
import {makeCalibration,restoreCalibration,estimateShape,validateBracket,equalBinding} from "../domain/calibration.ts";
import type {CalibrationRecord,CalibrationBinding,Bracket} from "../domain/calibration.ts";
import {stimulus} from "../audio/stimulus.ts";
import type {Suggestion,Control} from "../dsp/smart-listening.ts";
import type {pairedCalibration} from "../dsp/calibration-fit.ts";
import {RevisionGuard,readLibrary,writeLibrary,readActive} from "../storage/profiles.ts";
import {response} from "../dsp/biquad.ts";
import {prepareNativeAutoEq,portableFiles,diagnosticPEQ} from "../domain/portable.ts";
import {captureFit,compareRealized,compareExperimentalBody} from "../domain/realization.ts";
import type {RealizedFit} from "../domain/realization.ts";
import {bodyTarget,bodyProfile,restoreBody,bodyBasis} from "../domain/experiment.ts";
import {draftObservation,restoreObservation} from "../domain/preference-learning.ts";
import type {Observation} from "../domain/preference-learning.ts";
import {prepareTrial,finishTrial} from "../domain/blind.ts";
import type {Trial} from "../domain/blind.ts";
import {fingerprint,inspectEnvironment,equalAnchor,projectSound,restoreMeasurement} from "../domain/environment.ts";
import type {Environment,Anchor,ManualSound} from "../domain/environment.ts";
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const inp=(id:string)=>$<HTMLInputElement>(id), val=(id:string)=>inp(id).value;
const click=(id:string,fn:()=>unknown)=>$(id).addEventListener("click",async()=>{try{await fn()}catch(e){toast(String(e))}});
const set=(id:string,v:string)=>$(id).textContent=v;
let toastTimer=0;function toast(s:string){set("toast",s);clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>set("toast",""),4500)}
const registry=await loadRegistry(async p=>{const r=await fetch("./"+p);if(!r.ok)throw Error("Registry unavailable");return r.text()});
let ref=registry[0],z:Six=initial,basis:Basis=pilot,parent:string|null=null;
let current:string|null=null,page="tune",history:{z:Six;ref:typeof ref;basis:Basis;parent:string|null;current:string|null}[]=[],generation=0;
type Item={id:string;environment:Environment|null;anchor:Anchor|null;notes:string;measurement:Measurement;review:Parameters<typeof compatibility>[2];referenceId:string;controls:Six;basis:Basis;parent:string|null;calibrations?:CalibrationRecord[]};
let items:Item[]=[],revisions:ManualSound[]=[],libraryRevision:string|null=null,projected:Awaited<ReturnType<typeof projectSound>>|null=null;
let sourceSound:ManualSound|null=null;let importedTarget:Awaited<ReturnType<typeof parseFR>>|null=null;
type BodyRevision=Awaited<ReturnType<typeof bodyProfile>>;
let observations:Observation[]=[],bodyRevisions:BodyRevision[]=[],deletedObservations:Observation[]|null=null;
let currentRealized:RealizedFit|null=null,previousRealized:RealizedFit|null=null;
let trial:Trial|null=null,repeatTrial:Trial|null=null,compareWorker:Worker|null=null,compareRevision=0;
let researchWorker:Worker|null=null,researchFit:RealizedFit|null=null,researchGeneration=0;
let bodyGain=0;
let busy=false;
async function persist(nextItems:Item[],nextSounds:ManualSound[],nextObs=observations,nextBody=bodyRevisions){
 if(busy)throw Error("Save in progress");busy=true;
 const id=crypto.randomUUID();
 try{const data={schema:2,revision:id,items:structuredClone(nextItems),sounds:structuredClone(nextSounds),observations:structuredClone(nextObs),bodyRevisions:structuredClone(nextBody)};await writeLibrary({...data,digest:await sha(JSON.stringify(data))},libraryRevision);
 libraryRevision=id;items=nextItems;revisions=nextSounds;observations=nextObs;bodyRevisions=nextBody;
 }finally{busy=false}
}
async function decodeLibrary(raw:any){
 if(raw?.schema!==2||!Array.isArray(raw.items)||!Array.isArray(raw.sounds)||raw.items.length>200||raw.sounds.length>1000)throw Error("Invalid library");
 const ii:Item[]=[],ss:ManualSound[]=[];
 for(const i of raw.items){
  if(!i.id||ii.some(x=>x.id===i.id))throw Error("Duplicate IEM id");
  const m=await restoreMeasurement(i.measurement);validateMeasurement(m);
  const r=registry.find(x=>x.id===i.referenceId);if(!r)throw Error("Unknown reference");
  target(r,i.controls,pilot);
  if(JSON.stringify(i.basis)!==JSON.stringify(pilot))throw Error("Unsupported basis");
  const c=await inspectEnvironment(i.environment??null,r,m,i.review);
  if(i.anchor&&!equalAnchor(i.anchor,c.anchor))throw Error("Environment identity mismatch");
  if(i.review&&!compatibility(r,m,i.review).eligible)throw Error("Review mismatch");
  const calibrations=(i.calibrations??[]);if(!Array.isArray(calibrations)||calibrations.length>50)throw Error("Invalid calibration drafts");
  const saved=calibrations.map((v:any)=>{if(v.binding?.iemId!==i.id)throw Error("Calibration IEM mismatch");return restoreCalibration(v,v.binding)});
  ii.push({...i,measurement:m,anchor:c.anchor,basis:pilot,calibrations:saved});
 }
 for(const v of raw.sounds){
  const p=await restoreProfile(JSON.stringify(v.profile),registry);
  if(typeof v.name!=="string"||!v.name.trim()||ss.some(x=>x.profile.id===p.id)||JSON.stringify(p.basis)!==JSON.stringify(pilot))throw Error("Invalid preference");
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

const guard=new RevisionGuard<FitResult>();let worker:Worker|null=null,result:FitResult|null=null,fitTimer=0,debounce=0,autoFitItem:string|null=null;
let calPaired:ReturnType<typeof pairedCalibration>|null=null;
let smartWorker:Worker|null=null,smartReady=false,smartBusy=false,smartRev=0,smartTimer=0,smartChoices:Suggestion[]=[],smartAt=0;
let player:CandidatePlayer|null=null, fitFs=48000, fitId:string|null=null, musicFile:File|null=null, decodedAudio:AudioBuffer|null=null;
let calSession:{binding:CalibrationBinding;baseline:string}|null=null,calObs:Bracket[]=[],calKind:"Peak"|"Dip"="Peak",calSelected:string|null=null;
let timer=0,frequency=1000,mode="guided",direction=1,markers:{id:string;f:number;kind:string}[]=[],selected:string|null=null;
let locked=false,loop=[0,12],suggestion=false,condition="A",blind=false;
const calibrationPages=new Set(["calibration","sweep","markers","refinement","repeatability","calmusic","calresult"]);
function haltCursor(){clearInterval(timer);timer=0;set("sweep-run","Start cursor");set("sweep-status","Paused · tiada audio")}
function go(name:string){if(!$(name)?.classList.contains("page"))return;
 if(page==="import"&&name!==page)generation++;
 haltCursor();page=name;document.querySelectorAll<HTMLElement>(".page").forEach(p=>p.hidden=p.id!==name);
 $("dock").hidden=calibrationPages.has(name);$("cal-dock").hidden=!calibrationPages.has(name);
 document.querySelectorAll("nav button").forEach(b=>{if((b as HTMLElement).dataset.go===name)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
 if(name==="markers")renderMarkers();if(name==="calibration")renderCalibrations();if(name==="sound"||name==="tune"||name==="export")render();
 if(name==="research")renderBody();if(name==="sound")renderEvidence();if(name==="iems")renderItems();if(name==="diagnostics")renderDiagnostics();
 window.scrollTo(0,0);
 const h=$(name).querySelector("h1");if(h){h.tabIndex=-1;h.focus({preventScroll:true})}
}
document.querySelectorAll<HTMLElement>("[data-go]").forEach(b=>b.onclick=()=>go(b.dataset.go!));
document.querySelector(".wordmark")!.addEventListener("click",e=>{e.preventDefault();go("tune")});
function toggleTheme(){document.documentElement.dataset.theme=document.documentElement.dataset.theme==="light"?"dark":"light";$("theme").setAttribute("aria-label",document.documentElement.dataset.theme==="light"?"Tema gelap":"Tema cerah")}
click("theme",toggleTheme);click("settings-theme",toggleTheme);
function invalidate(){if(currentRealized)previousRealized=currentRealized;currentRealized=null;invalidateTrial();invalidateResearch();set("realized-status","Requested response only · no current fit");invalidateSmart();calPaired=null;set("cal-preview-status","Calibration inactive · simulation only");player?.invalidateFit("Draft changed · muted");fitId=null;generation++;projected=null;sourceSound=null; $("project-graph").replaceChildren();set("project-status",""); $("project-export").setAttribute("disabled","");guard.begin();worker?.terminate();worker=null;clearTimeout(fitTimer);clearTimeout(debounce);result=null;renderSmartButtons();graph("graph");set("tune-status","Target manual · fit belum dikira.");renderDiagnostics()}
function snapshot(){history.push({z,ref,basis,parent,current});if(history.length>100)history.shift()}
const names=["Master Tilt","Bass","Warmth","Vocals","Clarity","Air"],desc=["Overall balance","Tambahan · 105 Hz","Body · 300 Hz","Presence · 2 kHz","Detail · 5 kHz","Upper · 10 kHz"];
const fmt=(n:number,i:number)=>(n>0?"+":"")+n.toFixed(1)+(i===0?" dB/oct":" dB");
function adjust(i:number,v:number,remember=true){if(remember)snapshot();invalidate();const next=[...z];next[i]=Math.max(ranges[i][0],Math.min(ranges[i][1],Math.round(v*(i===0?10:2))/(i===0?10:2)));z=next as unknown as Six;render();scheduleFit()}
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
click("undo",()=>{const h=history.pop();if(!h)return;invalidate();if(current!==h.current||ref.id!==h.ref.id){markers=[];selected=null;set("marker-count","0")}({z,ref,basis,parent,current}=h);render();scheduleFit()});
click("reset",()=>{snapshot();invalidate();z=initial;basis=pilot;render();scheduleFit()});
function svgEl(tag:string,a:Record<string,string>){const v=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,x]of Object.entries(a))v.setAttribute(k,x);return v}
function graph(id:string,rr=ref,zz=z,bb=basis,body:number|undefined=undefined){const svg=$(id) as unknown as SVGSVGElement,ht=id==="graph"?($("graph").parentElement!.classList.contains("expanded")?210:108):170;
 svg.setAttribute("viewBox","0 0 360 "+ht);
 svg.replaceChildren();const a=body===undefined?target(rr,zz,bb):bodyTarget(rr,zz,body),b=target(rr,body===undefined?initial:zz,pilot);
 const it=items.find(i=>i.id===current),m=id==="graph"&&it?targetGrid.map(f=>aligned(it.measurement.curve,f)):null;
 const eq=m&&result?response(result.filters,targetGrid,fitFs):null;
 const corrected=m&&eq?m.map((v,i)=>v===null?null:v+eq[i]):null;
 const imported=id==="sound-graph"&&importedTarget?targetGrid.map(f=>{return interp(importedTarget!,f)}):null;
 const extras=[...(m??[]),...(corrected??[]),...(imported??[])].filter((v):v is number=>v!==null);
 const lo=Math.min(-10,Math.floor(Math.min(...a,...b,...extras)/10)*10),hi=Math.max(20,Math.ceil(Math.max(...a,...b,...extras)/10)*10);
 const X=(f:number)=>32+318*Math.log(f/20)/Math.log(1000),Y=(v:number)=>6+(ht-27)*(hi-v)/(hi-lo);
 for(let v=lo;v<=hi;v+=10){svg.append(svgEl("line",{x1:"32",x2:"350",y1:String(Y(v)),y2:String(Y(v)),stroke:"var(--line)","stroke-width":".7"}));const t=svgEl("text",{x:"0",y:String(Y(v)+3)});t.textContent=v+" dB";svg.append(t)}
 for(const f of [20,100,1000,10000,20000]){const t=svgEl("text",{x:String(X(f)),y:String(ht-4),"text-anchor":f===20000?"end":f===20?"start":"middle"});t.textContent=f>=1000?f/1000+"k":String(f);svg.append(t)}
 for(const [y,color,dash]of [[b,"var(--muted)","4 4"],[a,"var(--accent)",""]] as const){svg.append(svgEl("polyline",{points:targetGrid.map((f,i)=>X(f)+","+Y(y[i])).join(" "),fill:"none",stroke:color,"stroke-width":"1.6","stroke-dasharray":dash}))}
 for(const [ys,color] of [[m,"var(--ink)"],[corrected,"#478be0"],[imported,"#9b7be0"]] as const){if(!ys)continue;let d="",open=false;ys.forEach((v,i)=>{if(v===null){open=false;return}d+=(open?"L":"M")+X(targetGrid[i])+" "+Y(v)+" ";open=true});svg.append(svgEl("path",{d,fill:"none",stroke:color,"stroke-width":"1.3"}))}
 svg.setAttribute("aria-label","Reference, native FR, target and fitted corrected curves; source reference normalized at 1 kHz, control delta not renormalized. Export exact numeric data.")
}
function render(){set("current",items.find(x=>x.id===current)?.measurement.model??"Tiada IEM dipilih");set("context","JM-1 DF · "+ref.family+" · Pilot v1"+(items.find(x=>x.id===current)?.anchor?" · reviewed draft":" · graph only"));set("sound-ref","JM-1 DF · "+ref.family);inp("sound-reference").value=ref.id;set("export-meta",ref.id+" · manual draft · reference aligned at 1 kHz before controls");
 names.forEach((n,i)=>{inp("slider-"+i).value=String(z[i]);inp("slider-"+i).setAttribute("aria-valuetext",fmt(z[i],i));set("value-"+i,fmt(z[i],i))});
 set("sound-values",names.map((n,i)=>n+" "+fmt(z[i],i)).join(" · "));graph("graph");graph("sound-graph");renderRevisions();if(page==="sound")renderEvidence();
 ($("undo") as HTMLButtonElement).disabled=!history.length;($("fit") as HTMLButtonElement).disabled=!items.find(x=>x.id===current)?.anchor;
}
click("expand",()=>{const a=$("graph").parentElement!,v=a.classList.toggle("expanded");$("expand").setAttribute("aria-expanded",String(v));set("expand",v?"Kecilkan":"Besarkan ↗");graph("graph")});
for(const r of registry){const o=document.createElement("option");o.value=r.id;o.textContent="JM-1 DF "+r.family+" · pilot v1";$("reference").append(o);$("sound-reference").append(o.cloneNode(true))}
inp("sound-reference").onchange=()=>{const r=registry.find(x=>x.id===val("sound-reference"))!;if(r.id===ref.id)return;if(!confirm("Switch reference and reset controls? Existing target preserved in saved revisions.")){inp("sound-reference").value=ref.id;return}snapshot();invalidate();ref=r;current=null;markers=[];selected=null;set("marker-count","0");z=initial;basis=pilot;parent=null;render()};
function rigNote(){const r=registry.find(v=>v.id===val("reference"));set("rig-note",val("rig")&&r?.family!==val("rig")?"Tidak serasi. Cross-rig ditangguhkan.":"Pilot: provenance belum lengkap; owner-attested offline draft sahaja.")}
inp("rig").onchange=()=>{const r=registry.find(v=>v.family===val("rig"));if(r)inp("reference").value=r.id;rigNote()};inp("reference").onchange=rigNote;
$("import-form").addEventListener("input",()=>{generation++});
$("import-form").addEventListener("submit",async e=>{e.preventDefault();const op=++generation;try{
 const f=inp("fr").files?.[0];if(!f||f.size>4*1024*1024)throw Error("Choose FR ≤4 MB");
 const selectedRef=registry.find(r=>r.id===val("reference"))!;const rig={family:val("rig"),fixture:val("fixture"),calibration:val("cal-ver"),representation:val("repr"),baselineHash:val("repr")==="raw"?null:val("baseline"),transformHistory:val("transform")} as Rig;
 const fields={model:val("model"),source:val("source"),channel:"linked" as const,seal:val("seal") as Measurement["seal"],fit:val("fit-note"),uncertainty:[]};
 const note=val("evidence"),attest=inp("attest").checked;
 if(val("units")!=="Hz-dB")throw Error("Confirm Hz / dB units");
 const bytes=await f.arrayBuffer();const curve=await parseFR(new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(bytes));if(op!==generation||page!=="import")return;
 const environment={...rig,schema:1,version:1,...Object.fromEntries(["standard","simulator","pinna","database","procedure","operator","smoothing","level"].map(k=>[k,val("env-"+k)]))} as Environment;
 const measurement:Measurement={curve,rig:val("rig")?rig:null,...fields},review=attest?{referenceId:selectedRef.id,hash:selectedRef.curve.hash,rig,note,personalAttestation:true as const}:undefined;
 validateMeasurement(measurement);const c=await inspectEnvironment(environment,selectedRef,measurement,review);if(op!==generation||page!=="import")return;
 const same=ref.id===selectedRef.id;const item:Item={id:crypto.randomUUID(),measurement,environment,anchor:c.anchor,notes:"",review:c.anchor?review:undefined,referenceId:selectedRef.id,controls:initial,basis:pilot,parent:null};
 await persist([...items,item],revisions);if(op!==generation)return;selectItem(item);($("import-form") as HTMLFormElement).reset();($("import-form").querySelector("details") as HTMLDetailsElement).open=false;rigNote();set("import-status","FR imported · "+c.state);go("tune");toast(c.anchor?"Owner reviewed draft only":"Graph only · metadata or compatibility unresolved")
 }catch(e){set("import-status",String(e))}});
function selectItem(item:Item){snapshot();invalidate();autoFitItem=null;if(current!==item.id){markers=[];selected=null;set("marker-count","0")}current=item.id;ref=registry.find(r=>r.id===item.referenceId)!;z=item.controls;basis=item.basis;parent=item.parent;render()}
function makeButton(text:string,fn:()=>unknown){const b=document.createElement("button");b.textContent=text;b.onclick=async()=>{try{await fn()}catch(e){toast(String(e))}};return b}
function renderItems(){const box=$("iem-list");box.replaceChildren();if(!items.length){const p=document.createElement("p");p.textContent="Tiada profil. Import FR untuk bermula.";box.append(p)}
 for(const i of items){const d=document.createElement("div");d.className="record";const h=document.createElement("strong");h.textContent=i.measurement.model;const p=document.createElement("small");p.textContent=(i.anchor?"Reviewed experimental · ":"Graph only · ")+i.referenceId;
 d.append(h,p,makeButton("Tune",()=>{selectItem(i);go("tune")}),makeButton("Rename / notes",async()=>{const n=prompt("IEM name",i.measurement.model);if(!n?.trim())return;const notes=prompt("Notes",i.notes);if(notes===null)return;await persist(items.map(v=>v===i?{...v,measurement:{...v.measurement,model:n},notes}:v),revisions);renderItems()}),
 makeButton("Apply saved My Sound",async()=>{const options=revisions.filter(v=>equalAnchor(v.anchor,i.anchor));if(!options.length){toast("No compatible saved My Sound");return}
 const pick=options.length===1?"1":prompt("Choose a compatible draft by number:\n"+options.map((v,k)=>(k+1)+". "+v.name+" · "+v.profile.at).join("\n"),String(Math.max(0,options.findIndex(x=>x.profile.id===parent))+1));if(pick===null)return;
 const sound=options[Number(pick)-1];if(!sound)throw Error("Invalid target selection");if(!confirm("Apply "+sound.name+" as manual draft? No calibration transfer or playback."))return;const native=await prepareNativeAutoEq(sound,i.anchor,registry.find(r=>r.id===i.referenceId)!,i.measurement,i.review,true);const next={...i,controls:native.profile.controls,basis:pilot,parent:native.profile.id};await persist(items.map(v=>v===i?next:v),revisions);selectItem(next);autoFitItem=current;startFit();go("tune")}),
 makeButton("Delete",async()=>{if(!confirm("Delete IEM and linked environment associations?"))return;await persist(items.filter(v=>v!==i),revisions.map(v=>equalAnchor(v.anchor,i.anchor)&&!items.some(k=>k!==i&&equalAnchor(k.anchor,i.anchor))?{...v,anchor:null}:v));if(current===i.id){current=null;invalidate()}history=[];renderItems()}));box.append(d)}
}
function scheduleFit(){
 if(!current||autoFitItem!==current||!items.find(i=>i.id===current)?.anchor)return;
 clearTimeout(debounce);set("tune-status","Perubahan sasaran · draf sedang menunggu.");
 debounce=window.setTimeout(()=>{try{startFit()}catch(e){invalidate();set("tune-status",String(e))}},180);
}
function startFit(){
 const item=items.find(i=>i.id===current);if(!item?.anchor)return;
 invalidate();const rev=guard.begin();
 fitFs=player?.sampleRate??48000;const fs=fitFs;const identity=JSON.stringify([item.id,item.measurement.curve.hash,item.anchor,ref.curve.hash,z,basis,fs,rev]);
 const w=new Worker(new URL("../workers/fit.ts",import.meta.url),{type:"module"});worker=w;set("tune-status","Mengoptimum draf offline…");
 const fail=(message:string)=>{if(worker!==w)return;invalidate();set("tune-status",message)};
 fitTimer=window.setTimeout(()=>fail("Fit timeout · tiada hasil"),30000);
 w.onerror=()=>fail("Worker error · tiada hasil");
 w.onmessage=async e=>{if(worker!==w||e.data.revision!==guard.current())return;if(e.data.error){fail(e.data.error);return}clearTimeout(fitTimer);w.terminate();worker=null;if(!guard.commit(rev,e.data.result))return;const next=e.data.result as FitResult;
 let snapshotFit:RealizedFit;
 try{snapshotFit=await captureFit({iemId:item.id,measurementHash:item.measurement.curve.hash,anchor:item.anchor!,basisVersion:basis.version,calibrationBinding:null,fs,requestId:identity},next,e.data.exportRows)}
 catch(err){if(guard.current()===rev){invalidate();set("tune-status",String(err))}return}
 if(guard.current()!==rev)return;
 result=next;fitId=identity;currentRealized=snapshotFit;
 let status="Fitted quantized draft · not applied";
 if(previousRealized){try{const d=compareRealized(previousRealized,snapshotFit);status=d.reason??("Realized delta "+d.centeredPeakDb.toFixed(2)+" dB · local residual "+d.localResidual.toFixed(2)+" dB · not applied")}catch{}}
 set("realized-status",status);
 set("tune-status","Draf numerik · "+result!.reason);renderDiagnostics();graph("graph");renderSmartButtons();if(e.data.calibrationPreview){calPaired=e.data.calibrationPreview;const p=e.data.calibrationPreview.preservation;set("cal-preview-status","Paired draft: residual "+p.maxDb.toFixed(2)+" dB · "+(p.conflict?"review conflict":"numerical candidate")+" · NOT applied")}if(player){const active=player;try{await active.setFittedState(result!,fs,rev,identity);if(guard.current()!==rev||player!==active)active.stop("Stale fit")}catch(e){active.stop(String(e))}renderPlayer()}};
 // Structured clone snapshots; composition and optimization both run off the UI thread.
 const bind=calBinding(),record=item.calibrations?.find(x=>x.id===calSelected);
 const calibration=record&&bind&&equalBinding(record.binding,bind)?{record,binding:bind}:null;
 w.postMessage({revision:rev,calibration,domain:{ref,measurement:item.measurement,controls:z,basis,review:item.review},options:{fs,slots:10,mixed:false,budget:6500}});
}
click("fit",()=>{autoFitItem=current;startFit()});
function renderDiagnostics(){($("generic-peq") as HTMLButtonElement).disabled=!currentRealized?.triage||!currentRealized?.feasible;set("diag",result?JSON.stringify({authorized:false,fs:fitFs,controls:z,measurementHash:items.find(i=>i.id===current)?.measurement.curve.hash,...result,realized:currentRealized},null,2):"Tiada fit terkini. Playback dan hardware export blocked.");for(const id of ["diagnostic-export","diagnostic-export2"])($ (id) as HTMLButtonElement).disabled=!result}
function download(name:string,t:string){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:"text/plain;charset=utf-8"}));a.download=name;a.click();window.setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
for(const id of ["diagnostic-export","diagnostic-export2"])click(id,()=>{if(result)download("PandaiEQ-diagnostic.json",JSON.stringify({authorized:false,reference:ref.id,referenceHash:ref.curve.hash,measurementHash:items.find(i=>i.id===current)?.measurement.curve.hash,environmentHash:items.find(i=>i.id===current)?.anchor?.environmentHash,fs:fitFs,controls:z,result,realized:currentRealized},null,2))});
click("txt",()=>download("PandaiEQ-"+ref.family+"-Target.txt",renderText(targetGrid,target(ref,z,basis))));
click("csv",()=>download("PandaiEQ-"+ref.family+"-Target.csv",renderText(targetGrid,target(ref,z,basis),",")));
click("json",async()=>{const op=generation,rr=ref,zz=z,bb=basis,i=items.find(i=>i.id===current),saved=revisions.find(v=>v.profile.id===parent&&JSON.stringify(v.profile.controls)===JSON.stringify(zz)&&v.profile.referenceId===rr.id);const p=saved?.profile??await makeProfile(rr,zz,bb,parent);const f=await portableFiles(rr,p,i?.anchor??saved?.anchor??null);if(op!==generation)return;download("PandaiEQ-profile.json",JSON.stringify({...f.metadata,environment:i?.environment??items.find(x=>equalAnchor(x.anchor,saved?.anchor??null))?.environment??null},null,2))});
click("generic-peq",()=>{if(!currentRealized)throw Error("No current fit");download("PandaiEQ-generic-PEQ-diagnostic.json",JSON.stringify(diagnosticPEQ(currentRealized),null,2))});
click("backup-json",()=>download("PandaiEQ-library.json",JSON.stringify({schema:2,items,sounds:revisions,observations,bodyRevisions},null,2)));
function renderRevisions(){const box=$("revisions");box.replaceChildren();if(!revisions.length){const p=document.createElement("p");p.textContent="Belum ada revision.";box.append(p)}
 for(const v of revisions.slice().reverse()){const p=v.profile,d=document.createElement("div");d.className="record";const h=document.createElement("strong");h.textContent=v.name+" · "+p.rigFamily+" · "+new Date(p.at).toLocaleString();
 d.append(h,makeButton("Restore revision",()=>install(v)),makeButton("Rename",async()=>{const n=prompt("My Sound name",v.name);if(n?.trim()){await persist(items,revisions.map(x=>x===v?{...x,name:n}:x));render()}}),makeButton("Delete",async()=>{if(confirm("Delete preference revision?")){await persist(items,revisions.filter(x=>x!==v));if(parent===p.id)parent=null;render()}}));box.append(d)}
 const sel=$<HTMLSelectElement>("project-dest"),old=sel.value;sel.replaceChildren();for(const i of items.filter(x=>x.anchor)){const o=document.createElement("option");o.value=i.id;o.textContent=i.measurement.model+" · "+i.referenceId;sel.append(o)}sel.value=old||sel.options[0]?.value||"";
}
function install(v:ManualSound){const p=v.profile;snapshot();invalidate();ref=registry.find(r=>r.id===p.referenceId)!;if(!equalAnchor(items.find(x=>x.id===current)?.anchor??null,v.anchor)){current=null;markers=[];selected=null;set("marker-count","0")}z=p.controls;basis=p.basis;parent=p.id;sourceSound=v;render();toast("Manual target revision restored")}
async function saveRevision(asSound:boolean){const op=generation,p=await makeProfile(ref,z,basis,parent);if(op!==generation)return;const item=items.find(i=>i.id===current);
 if(asSound){const n=prompt("My Sound name","My Sound");if(!n?.trim())return;await persist(items,[...revisions,{name:n,profile:p,anchor:item?.anchor??null}]);if(op===generation){parent=p.id;sourceSound=revisions.at(-1)!}}
 else{if(!item)throw Error("Select IEM first");await persist(items.map(i=>i===item?{...i,controls:z,basis,parent:p.id}:i),revisions)}
 if(op===generation)render();toast("Saved locally · experimental")}
click("revision",()=>saveRevision(true));click("saveTune",()=>saveRevision(false));
click("project",async()=>{const v=revisions.find(v=>v.profile.id===parent);const i=items.find(x=>x.id===val("project-dest"));if(!v||!i?.anchor)throw Error("Restore saved reviewed My Sound and select reviewed destination");const op=generation,dest=val("project-dest");const draft=await projectSound(v,i.anchor,registry,inp("project-consent").checked);if(op!==generation||dest!==val("project-dest")||!inp("project-consent").checked)return;projected=draft;graph("project-graph",registry.find(r=>r.id===draft.destination.referenceId)!,draft.controls,pilot);set("project-status",draft.status+" · "+draft.destination.referenceId);$("project-export").removeAttribute("disabled")});
click("project-export",()=>{if(projected){download("PandaiEQ-experimental-"+projected.destination.referenceId+".json",JSON.stringify(projected,null,2));download("PandaiEQ-experimental-"+projected.destination.referenceId+" Target.txt",projected.txt)}});
inp("restore-file").onchange=async()=>{const f=inp("restore-file").files?.[0];if(!f)return;const op=generation;try{if(f.size>32*1024*1024)throw Error("Backup too large");const raw=await f.text();const v=JSON.parse(raw);if(v.schema===3){const p=await restoreProfile(JSON.stringify(v.profile),registry);if(v.autoApply!==false||JSON.stringify(p.basis)!==JSON.stringify(pilot)||v.basisVersion!==undefined&&v.basisVersion!==p.basis.version||v.targetHash!==undefined&&v.targetHash!==p.targetHash||v.grid!==undefined&&(v.grid.version!=="log48-v1"||v.grid.points!==480))throw Error("Unsupported profile");if(v.csvHash!==undefined){const f=await portableFiles(registry.find(r=>r.id===p.referenceId)!,p,null);if(v.csvHash!==f.metadata.csvHash||v.normalization!==f.metadata.normalization||v.validationStatus!==f.metadata.validationStatus)throw Error("Target metadata mismatch")}const hash=await fingerprint(v.environment??null);const a=v.anchor&&hash===v.anchor.environmentHash&&v.anchor.referenceId===p.referenceId&&v.anchor.referenceHash===p.referenceHash&&items.some(i=>equalAnchor(i.anchor,v.anchor))?v.anchor:null;if(op!==generation)return;const item={name:"Imported manual preference",profile:p,anchor:a};if(revisions.some(x=>x.profile.id===p.id))throw Error("Revision already exists");await persist(items,[...revisions,item]);install(item)}else if(v.schema===1){const p=await restoreProfile(raw,registry);if(JSON.stringify(p.basis)!==JSON.stringify(pilot))throw Error("Unsupported basis");if(op!==generation)return;const item={name:"Imported legacy",profile:p,anchor:null};await persist(items,[...revisions,item]);install(item)}else{const {ii,ss,oo,bb}=await decodeLibrary(v);if(op!==generation||!confirm("Replace MVP library, including the prior documented owner reviews? Only restore your own trusted backup. No automatic playback or conversion. Legacy snapshots are preserved."))return;await persist(ii,ss,oo,bb);deletedObservations=null;current=null;history=[];invalidate();render()}set("restore-status","Restored locally; no automatic apply")}catch(e){set("restore-status",String(e))}};
inp("target-text").onchange=async()=>{const f=inp("target-text").files?.[0];if(!f)return;try{if(f.size>4*1024*1024)throw Error("Target too large");importedTarget=await parseFR(await f.text());set("target-text-status","Imported target · graph only (ungu / purple). No rig inferred.");go("sound")}catch(e){set("target-text-status",String(e))}};
try{const lib=await readLibrary();if(lib){const {digest,...data}=lib;if(await sha(JSON.stringify(data))!==digest)throw Error("Library integrity mismatch");const {ii,ss,oo,bb}=await decodeLibrary(lib);items=ii;revisions=ss;observations=oo;bodyRevisions=bb;libraryRevision=lib.revision;}
 else {const old=await readActive() as {profile:Profile}|null;if(old?.profile){const p=await restoreProfile(JSON.stringify(old.profile),registry);if(JSON.stringify(p.basis)===JSON.stringify(pilot))await persist([],[{name:"Legacy profile — environment unknown",profile:p,anchor:null}])}}}catch(e){toast("Library not loaded: "+String(e))}
let audioRevision=0,duration=0;
function ownerEligible(){return verifyAudioGate().enabled&&ref.autoCorrectionEligible===true&&!!items.find(x=>x.id===current)?.anchor}
function renderPlayer(){
 const p=player?.snapshot;
 set("player-sub",!ownerEligible()?"Audio blocked · offline decode":p?.state==="playing"&&p.fitIdentity===fitId?"Applied EQ · "+p.sampleRate+" Hz":"Muted · "+(p?.reason??"ready"));
 ($("play-owner") as HTMLButtonElement).disabled=!ownerEligible()||!musicFile;
 set("play-owner",p?.state==="playing"?"Ⅱ":"▶");$("play-owner").setAttribute("aria-label",ownerEligible()?(p?.state==="playing"?"Pause":"Play"):"Playback blocked");
 for(const id of ["owner-seek","owner-loop"])($ (id) as HTMLButtonElement).disabled=!ownerEligible()||!p;
}
async function toggleOwner(){
 if(!ownerEligible()||!musicFile)throw Error("Owner audio blocked");
 if(!player){
  const p=CandidatePlayer.owner(ref.autoCorrectionEligible===true);player=p;
  try{await p.loadFile(musicFile);if(player!==p)throw Error("Obsolete owner load");autoFitItem=current;startFit();renderPlayer();toast("Actual sample rate fit pending. Press Play again when ready.");return}
  catch(e){await p.close();if(player===p)player=null;throw e}
 }
 if(player.snapshot.state==="playing")await player.pause();
 else{
  if(!result?.triage||!fitId)throw Error("Wait for current eligible fit");
  await player.play();
 }
 renderPlayer()
}
click("play-owner",toggleOwner);for(const id of ["owner-stop","dock-stop"])click(id,()=>{player?.stop();renderPlayer()});
click("owner-seek",async()=>{if(!player||!ownerEligible())throw Error("Playback blocked");await player.seek(Number(val("loop-start")));renderPlayer()});
click("owner-loop",async()=>{if(!player||!ownerEligible())throw Error("Playback blocked");await player.setLoop(loop[0],loop[1]);renderPlayer()});
document.addEventListener("visibilitychange",renderPlayer);
inp("music").onchange=async()=>{const f=inp("music").files?.[0],rev=++audioRevision;invalidateTrial();invalidateSmart(true);const old=player;player=null;void old?.close();musicFile=f??null;decodedAudio=null;renderPlayer();duration=0;loop=[0,0];locked=false;loopRender();if(!f)return;set("track-label","Decoding locally…");try{const audio=await decodeFile(f);if(rev!==audioRevision)return;decodedAudio=audio;duration=audio.duration;loop=[0,Math.min(12,duration)];const a=renderPCM(audio.getChannelData(0).slice(0,Math.min(audio.length,audio.sampleRate*2)),[],audio.sampleRate);set("track-label",f.name+" · "+duration.toFixed(2)+" s · "+audio.sampleRate+" Hz · diagnostic peak "+a.samplePeak.toFixed(3)+" · playback blocked");set("track-mini",f.name);loopRender()}catch(e){if(rev===audioRevision)set("track-label",String(e))}};
function loopRender(){invalidateTrial();for(const id of ["loop-start","loop-end"]){inp(id).max=String(duration);inp(id).step=".01";inp(id).min="0";inp(id).disabled=locked||duration<.25}inp("loop-start").value=String(loop[0]);inp("loop-end").value=String(loop[1]);set("start-val",loop[0].toFixed(2)+" s");set("end-val",loop[1].toFixed(2)+" s");set("loop-status",loop.map(x=>x.toFixed(2)).join("–")+" s · markers only · "+(locked?"locked":"unlocked"));set("lock-loop",locked?"Unlock markers":"Lock markers");renderSmartButtons()}
inp("loop-start").oninput=()=>{if(!locked){loop[0]=Math.max(0,Math.min(Number(val("loop-start")),loop[1]-.25));loopRender()}};inp("loop-end").oninput=()=>{if(!locked){loop[1]=Math.min(duration,Math.max(Number(val("loop-end")),loop[0]+.25));loopRender()}};
click("lock-loop",()=>{if(duration>=.25){locked=!locked;loopRender()}});
for(const id of ["ab-a","ab-b","blind"])$(""+id).setAttribute("disabled","");
set("ab-status","A/B blocked until validated playback.");
function renderSmartButtons(){
 ($("suggest") as HTMLButtonElement).disabled=smartBusy||!decodedAudio||!result?.triage;
 ($("accept-loop") as HTMLButtonElement).disabled=locked||!smartChoices.length;
 ($("smart-next") as HTMLButtonElement).disabled=smartChoices.length<2;
 ($("smart-cancel") as HTMLButtonElement).disabled=!smartBusy;
}
function invalidateSmart(force=false){
 smartRev++;clearTimeout(smartTimer);
 if(force||smartBusy){smartWorker?.terminate();smartWorker=null;smartReady=false}
 smartBusy=false;smartChoices=[];smartAt=0;set("smart-metrics","");set("smart-copy","Import music and calculate a current fit. Manual loop always available.");renderSmartButtons();
}
function showSuggestion(){
 const c=smartChoices[smartAt];if(!c)return;
 set("smart-copy",(smartAt+1)+" / "+smartChoices.length+" · "+c.start+"–"+c.end+" s · contrast "+c.contrast.toFixed(2)+" dB · "+c.reason+" · crest "+c.crest.toFixed(1)+" · seam "+c.seam.toFixed(2)+(locked?" · current loop locked":"")+" · offline ranking only");renderSmartButtons()
}
function requestSuggestion(){
 const audio=decodedAudio,item=items.find(x=>x.id===current),fit=result,identity=fitId;
 if(!audio||!item?.anchor||!fit?.triage||!identity||audio.sampleRate!==fitFs)throw Error("Current compatible numerical fit and matching-rate music required");
 const control=val("smart-control") as Control,duration=Number(val("smart-duration"));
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
 w.postMessage({revision:r,channels,fs:fitFs,control,duration,bankA,bankB,bracket,domain:{ref,measurement:item.measurement,controls:z,basis,review:item.review}},channels?.map(x=>x.buffer)??[]);
}
click("suggest",requestSuggestion);click("smart-cancel",()=>{invalidateSmart(true);set("smart-copy","Cancelled · manual loop available")});
click("smart-next",()=>{if(smartChoices.length){smartAt=(smartAt+1)%smartChoices.length;showSuggestion()}});
click("keep-loop",()=>{invalidateSmart();set("smart-copy","Current loop unchanged")});
click("accept-loop",()=>{const c=smartChoices[smartAt];if(!locked&&c&&c.end<=duration){loop=[c.start,c.end];locked=true;loopRender();showSuggestion();toast("Loop markers locked. No audio.")}});
for(const id of ["smart-control","smart-duration"])inp(id).onchange=()=>invalidateSmart();
function calBinding():CalibrationBinding|null{
 const i=items.find(x=>x.id===current);if(!i?.anchor)return null;
 return {iemId:i.id,measurementHash:i.measurement.curve.hash,environmentHash:i.anchor.environmentHash,referenceId:ref.id,referenceHash:ref.curve.hash,fit:i.measurement.fit,seal:i.measurement.seal,fs:fitFs}
}
function renderCalibrations(){
 const box=$("cal-saved");box.replaceChildren();const i=items.find(x=>x.id===current),b=calBinding();
 set("cal-context",i?i.measurement.model+" · "+i.measurement.fit:"Pilih IEM jika mahu simpan draf");
 for(const r of i?.calibrations??[]){const d=document.createElement("div");d.className="record";const h=document.createElement("strong");h.textContent=r.kind+" · "+Math.round(r.observations[0].center)+" Hz · "+(b&&equalBinding(b,r.binding)?"silent draft":"stale · review");
 const preview=makeButton("Preview paired fit",()=>{if(!b||!equalBinding(b,r.binding))throw Error("Calibration stale");calSelected=r.id;autoFitItem=current;startFit();go("tune")});preview.disabled=!b||!equalBinding(b,r.binding);
 d.append(h,preview,makeButton("Delete draft",async()=>{await persist(items.map(v=>v===i?{...v,calibrations:v.calibrations?.filter(x=>x.id!==r.id)}:v),revisions);if(calSelected===r.id){calSelected=null;invalidate()}renderCalibrations()}));box.append(d)}
}
inp("prep").onchange=()=>($("enter-sweep") as HTMLButtonElement).disabled=!inp("prep").checked;
click("enter-sweep",()=>{if(!inp("prep").checked)return;markers=[];selected=null;set("marker-count","0");calObs=[];const binding=calBinding();calSession=binding&&result?.triage&&fitId?{binding,baseline:JSON.stringify([z,basis,fitFs,result.filters])}:null;go("sweep")});
click("clear-cal-preview",()=>{calSelected=null;invalidate();scheduleFit()});
function setFreq(f:number){frequency=Math.round(Math.max(200,Math.min(8000,Number.isFinite(f)?f:frequency)));set("frequency",frequency.toLocaleString("en-US"));inp("freq-input").value=String(frequency);inp("freq-range").value=String(Math.round(1000*Math.log(frequency/200)/Math.log(40)));const x=300*Math.log(frequency/200)/Math.log(40);$("freq-line").setAttribute("d","M"+x+" 0V44")}
function setMode(v:string){haltCursor();mode=v;for(const m of ["guided","manual"])$(m).setAttribute("aria-pressed",String(m===v));for(const id of ["reverse","forward","sweep-run"])($(id) as HTMLButtonElement).disabled=v==="manual"}
click("guided",()=>setMode("guided"));click("manual",()=>setMode("manual"));inp("freq-range").oninput=()=>{haltCursor();setFreq(200*40**(Number(val("freq-range"))/1000))};inp("freq-input").onchange=()=>{haltCursor();setFreq(Number(val("freq-input")))};click("freq-minus",()=>{haltCursor();setFreq(frequency/2**(1/48))});click("freq-plus",()=>{haltCursor();setFreq(frequency*2**(1/48))});
click("reverse",()=>{direction=-1});click("forward",()=>{direction=1});click("sweep-run",()=>{if(mode!=="guided")return;if(timer){haltCursor();return}set("sweep-run","Pause cursor");set("sweep-status","Cursor bergerak · tiada audio");timer=window.setInterval(()=>{setFreq(frequency*2**(direction/24));if(frequency===200||frequency===8000)haltCursor()},100)});
document.querySelectorAll<HTMLElement>("[data-mark]").forEach(b=>b.onclick=()=>{haltCursor();const m={id:crypto.randomUUID(),f:frequency,kind:b.dataset.mark!};markers.push(m);selected=m.id;set("marker-count",String(markers.length));set("sweep-status",m.kind+" @ "+frequency+" Hz · unconfirmed")});
function renderMarkers(){const box=$("marker-list");box.replaceChildren();for(const m of markers){const d=document.createElement("div");d.className="record";const h=document.createElement("strong");h.textContent=m.kind+" · "+m.f+" Hz"+(selected===m.id?" · selected":"");d.append(h,makeButton("Select",()=>{selected=m.id;renderMarkers()}),makeButton("Revisit",()=>{selected=m.id;setFreq(m.f);go("sweep")}),makeButton("Remove",()=>{markers=markers.filter(x=>x!==m);if(selected===m.id)selected=null;set("marker-count",String(markers.length));renderMarkers()}));box.append(d)}($("refine") as HTMLButtonElement).disabled=!markers.some(m=>m.id===selected&&(m.kind==="Peak"||m.kind==="Dip"))}
click("refine",()=>{const m=markers.find(x=>x.id===selected);if(!m)return;calObs=[];calKind=m.kind==="Dip"?"Dip":"Peak";inp("center").value=String(m.f);inp("lower").value="";inp("upper").value="";inp("cut").value="0";inp("cut").disabled=m.kind!=="Peak";set("cut-value","0 dB");go("refinement")});
inp("cut").oninput=()=>set("cut-value",val("cut")+" dB");
click("repeat",()=>{try{const o={lo:Number(val("lower")),center:Number(val("center")),hi:Number(val("upper")),cut:calKind==="Dip"?0:Number(val("cut")),reseated:false};validateBracket(o);calObs=[o];for(const k of ["lo","center","hi"] as const)inp("repeat-"+k).value=String(o[k]);inp("repeat-cut").value=String(o.cut);inp("repeat-cut").disabled=calKind==="Dip";inp("reseat").checked=false;set("bracket-status","Silent draft bracket");go("repeatability")}catch(e){set("bracket-status",String(e))}});
click("compare-brackets",()=>{if(!calObs.length)throw Error("Complete first bracket");const o={lo:Number(val("repeat-lo")),center:Number(val("repeat-center")),hi:Number(val("repeat-hi")),cut:calKind==="Dip"?0:Number(val("repeat-cut")),reseated:inp("reseat").checked};validateBracket(o);calObs=[calObs[0],o];const e=estimateShape(calObs,calKind,fitFs);set("repeat-outcome",e.confidence+" · "+(e.shape?.kind==="PK"?"Q "+e.shape.q.toFixed(2)+" · "+e.shape.g+" dB draft cut":"no cut")+" · no listening evidence");go("calmusic")});
click("save-cal-draft",async()=>{const b=calBinding(),i=items.find(x=>x.id===current);if(!b||!i||!calSession||!equalBinding(b,calSession.binding)||calObs.length<2||JSON.stringify([z,basis,fitFs,result?.filters])!==calSession.baseline)throw Error("Select reviewed IEM and complete current baseline fit before calibration; or baseline changed");if((i.calibrations?.length??0)>=50)throw Error("Calibration draft limit");const r=makeCalibration(b,calSession.baseline,calKind,calObs);await persist(items.map(v=>v===i?{...v,calibrations:[...(v.calibrations??[]),r]}:v),revisions);calSession=null;calObs=[];toast("Silent draft saved. No correction applied.");go("calibration")});
click("probe-stimulus",()=>{const p=stimulus(val("stimulus-kind") as "step"|"warble",frequency,fitFs,.5,.02);set("stimulus-info",p.pcm.length+" samples · offline fixture · no output · ≥2 s rest")});

click("bypass",()=>{toast("Calibration remains bypassed; no correction applied.")});click("discard-cal",()=>{markers=[];selected=null;calObs=[];calSession=null;set("marker-count","0");go("tune")});
click("stop",()=>{player?.stop();haltCursor();set("sweep-status","STOP · simulasi dihentikan");toast("Stopped. No audio emitted.")});click("cancel-sweep",()=>{haltCursor();go("calibration")});document.addEventListener("visibilitychange",haltCursor);window.addEventListener("blur",haltCursor);
for(const id of ["project-dest","project-consent"])$(id).addEventListener("change",()=>{projected=null;$("project-graph").replaceChildren();$("project-export").setAttribute("disabled","");set("project-status","")});
// Optional guided sequence — all six controls remain visible.
const guide=["Master Tilt & Bass · overall balance","Warmth & Vocals · midrange","Clarity & Air · upper tone","Review repeated local disturbance · calibration remains inactive","Blind verification · gated"];
let guideAt=0;
function showGuide(){set("guide-step",(guideAt+1)+"/"+guide.length+" · "+guide[guideAt])}
click("guide-back",()=>{guideAt=Math.max(0,guideAt-1);showGuide()});
click("guide-next",()=>{guideAt=Math.min(guide.length-1,guideAt+1);showGuide()});
click("guide-review",()=>{if(guideAt===3)go("calibration");else if(guideAt===4)go("listen");else inp("slider-"+(guideAt*2)).focus()});
function invalidateTrial(){compareRevision++;compareWorker?.terminate();compareWorker=null;trial=null;repeatTrial=null;set("blind-state","No current prepared comparison.")}
async function stageBlind(repeat=false){
 const a=previousRealized,b=currentRealized,audio=decodedAudio;
 if(!a||!b||!audio||!locked||audio.sampleRate!==b.fs)throw Error("Two current same-domain fits, matching-rate music and locked loop required");
 const delta=compareRealized(a,b);if(!delta.valid)throw Error(delta.reason!);
 const lo=Math.round(loop[0]*audio.sampleRate),hi=Math.round(loop[1]*audio.sampleRate);
 if(hi-lo<3*audio.sampleRate||hi-lo>20*audio.sampleRate)throw Error("Choose locked 3–20 s excerpt");
 const prior=repeat?repeatTrial:null;if(repeat&&!prior)throw Error("Prepare first comparison");
 compareWorker?.terminate();const rev=++compareRevision;trial=null;go("blind-study");set("blind-state","Computing matched offline excerpt…");
 const channels=Array.from({length:audio.numberOfChannels},(_,i)=>audio.getChannelData(i).slice(lo,hi));
 const hashes=await Promise.all(channels.map(async c=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",c.buffer)),v=>v.toString(16).padStart(2,"0")).join("")));
 const excerptHash=await sha(JSON.stringify([audio.sampleRate,lo,hi,hashes]));
 if(rev!==compareRevision||currentRealized!==b)return;
 const w=new Worker(new URL("../workers/compare.ts",import.meta.url),{type:"module"});compareWorker=w;
 w.onerror=()=>{if(compareWorker===w){w.terminate();compareWorker=null;set("blind-state","Comparison worker failed")}};
 w.onmessage=async e=>{if(compareWorker!==w||rev!==compareRevision||currentRealized!==b)return;w.terminate();compareWorker=null;
  if(e.data.error){set("blind-state",e.data.error);return}
  try{const v=await prepareTrial(a,b,excerptHash,e.data.result,prior?.id??null);if(rev!==compareRevision||currentRealized!==b)return;trial=v;repeatTrial=v;set("blind-state","Offline pair prepared · residual "+e.data.result.residual.toFixed(3)+" LU. Identity hidden. Audible test and votes locked.")}
  catch(err){set("blind-state",String(err))}
 };
 w.postMessage({revision:rev,channels,fs:audio.sampleRate,banks:[a.bank,b.bank]},channels.map(c=>c.buffer))
}
click("prepare-blind",()=>stageBlind());click("study-repeat",()=>stageBlind(true));click("study-skip",()=>{if(trial)finishTrial(trial,"skip","low",{eligible:false,trialId:"",excerptHash:"",matchHash:"",heard:[],currentPair:[]});invalidateTrial();go("listen")});
function renderEvidence(){
 set("learning-status",observations.length+" draft observations · 0 qualified · 0 contributing IEMs · repeatability / uncertainty unknown. Learned candidate unavailable until listening gates pass. No automatic application.");
 const box=$("observations");box.replaceChildren();
 for(const o of observations.slice().reverse()){
  const row=document.createElement("div");row.className="record";const h=document.createElement("strong");h.textContent=o.deviceGroup+" · "+new Date(o.at).toLocaleString()+" · unqualified";
  row.append(h,makeButton("Delete draft",async()=>{const old=observations;await persist(items,revisions,observations.filter(v=>v!==o));deletedObservations=old;renderEvidence()}));box.append(row)
 }
}
click("observe",async()=>{
 const f=currentRealized,item=items.find(x=>x.id===current);
 if(!f||!item?.anchor||!inp("observe-consent").checked||!val("device-group").trim())throw Error("Current fit, device group and consent required");
 if(observations.length>=2000)throw Error("Observation limit");
 const op=generation,o=await draftObservation(ref,z,f,{profileRevision:revisions.some(x=>x.profile.id===parent&&JSON.stringify(x.profile.controls)===JSON.stringify(z))?parent:null,deviceGroup:val("device-group").trim(),unitId:item.id,excerptHash:null,consent:true});
 if(op!==generation||f!==currentRealized)throw Error("Stale observation");
 await persist(items,revisions,[...observations,o]);inp("observe-consent").checked=false;renderEvidence();toast("Draft saved · not qualified")
});
click("learn-rebuild",renderEvidence);click("learn-reset",async()=>{if(!confirm("Delete all unqualified observation drafts?"))return;const old=observations;await persist(items,revisions,[]);deletedObservations=old;renderEvidence()});
click("learn-undo",async()=>{if(!deletedObservations)throw Error("No deletion to undo");const merged=[...observations,...deletedObservations.filter(o=>!observations.some(v=>v.id===o.id))];await persist(items,revisions,merged);deletedObservations=null;renderEvidence()});
function invalidateResearch(){researchGeneration++;researchWorker?.terminate();researchWorker=null;researchFit=null;set("body-status","Experimental target only · fit invalidated.")}
function renderBody(){
 inp("body-slider").value=String(bodyGain);set("body-val",bodyGain.toFixed(1)+" dB");graph("body-graph",ref,z,pilot,bodyGain);
 const box=$("body-revisions");box.replaceChildren();
 for(const v of bodyRevisions.slice().reverse()){
  const row=document.createElement("div");row.className="record";const h=document.createElement("strong");h.textContent=v.referenceId+" · "+v.controls[6]+" dB · "+new Date(v.at).toLocaleString();
  row.append(h,makeButton("Export revision",()=>{const r=registry.find(x=>x.id===v.referenceId&&x.curve.hash===v.referenceHash)!;download("PandaiEQ-Body-"+v.id+".txt",renderText(targetGrid,bodyTarget(r,v.controls.slice(0,6) as unknown as Six,v.controls[6])));download("PandaiEQ-Body-"+v.id+".json",JSON.stringify(v,null,2))}),makeButton("Delete",async()=>{if(confirm("Delete research revision?")){await persist(items,revisions,observations,bodyRevisions.filter(x=>x!==v));renderBody()}}));box.append(row)
 }
}
inp("body-slider").oninput=()=>{invalidateResearch();bodyGain=Number(val("body-slider"));renderBody()};
click("body-fit",()=>{
 const i=items.find(x=>x.id===current);if(!i?.anchor)throw Error("Reviewed native IEM required");
 invalidateResearch();const rev=researchGeneration,fs=fitFs,b=bodyGain,w=new Worker(new URL("../workers/fit.ts",import.meta.url),{type:"module"});researchWorker=w;set("body-status","Fitting research draft…");
 w.onerror=()=>{if(researchWorker===w){invalidateResearch();set("body-status","Research worker error")}};
 w.onmessage=async e=>{if(researchWorker!==w||rev!==researchGeneration)return;w.terminate();researchWorker=null;
 if(e.data.error){set("body-status",e.data.error);return}
 try{const v=await captureFit({iemId:i.id,measurementHash:i.measurement.curve.hash,anchor:i.anchor!,basisVersion:bodyBasis,calibrationBinding:null,fs,requestId:"body:"+rev+":"+b},e.data.result,e.data.exportRows);if(rev!==researchGeneration)return;researchFit=v;let delta="";if(currentRealized){try{const d=compareExperimentalBody(currentRealized,v);delta=" · "+(d.reason??("realized delta "+d.centeredPeakDb.toFixed(2)+" dB"))}catch{}}set("body-status",v.bank.length+"/10 filters · "+e.data.result.metrics.wrms.toFixed(3)+" dB WRMS · "+(v.triage?"numerical draft":"fit needs review")+delta+" · not applied")}catch(err){set("body-status",String(err))}
 };
 w.postMessage({revision:rev,domain:{ref,measurement:i.measurement,controls:z,basis:pilot,review:i.review,body:b},options:{fs,slots:10,mixed:false,budget:6500}})
});
click("body-smart",()=>{
 if(!decodedAudio||!researchFit?.triage||!currentRealized?.triage||researchFit.fs!==decodedAudio.sampleRate||researchFit.fs!==currentRealized.fs)throw Error("Current six and research fits, matching music required");
 const contrast=compareExperimentalBody(currentRealized,researchFit);if(!contrast.valid)throw Error(contrast.reason!);const rev=researchGeneration,audio=decodedAudio,w=new Worker(new URL("../workers/listen.ts",import.meta.url),{type:"module"});researchWorker?.terminate();researchWorker=w;set("body-status","Analyzing local excerpt…");
 w.onerror=()=>{if(researchWorker===w){invalidateResearch();set("body-status","Analysis error")}};
 w.onmessage=e=>{if(researchWorker!==w||rev!==researchGeneration||audio!==decodedAudio)return;w.terminate();researchWorker=null;const list=e.data.result?.selected;set("body-status",e.data.error??(list?.length?list.map((c:Suggestion)=>c.start+"–"+c.end+" s · "+c.contrast.toFixed(2)+" dB").join("; ")+" · offline only":"No useful excerpt; manual fallback"))};
 const channels=Array.from({length:audio.numberOfChannels},(_,k)=>audio.getChannelData(k).slice());
 w.postMessage({revision:rev,channels,fs:audio.sampleRate,control:"Mid Body",duration:12,bankA:currentRealized.bank,bankB:researchFit.bank},channels.map(c=>c.buffer))
});
click("body-save",async()=>{if(bodyRevisions.length>=200)throw Error("Research revision limit");const op=researchGeneration,v=await bodyProfile(ref,z,bodyGain,null,items.find(i=>i.id===current)?.anchor??null);if(op!==researchGeneration)return;await persist(items,revisions,observations,[...bodyRevisions,v]);renderBody()});
click("body-export",async()=>{const op=researchGeneration,v=await bodyProfile(ref,z,bodyGain,null,items.find(i=>i.id===current)?.anchor??null);if(op!==researchGeneration)return;download("PandaiEQ-Body-experimental.txt",renderText(targetGrid,bodyTarget(ref,z,bodyGain)));download("PandaiEQ-Body-experimental.json",JSON.stringify(v,null,2))});
setFreq(1000);loopRender();render();renderDiagnostics();renderPlayer();go("tune");document.documentElement.dataset.ready="true";

if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(e=>toast("Offline cache unavailable: "+String(e)));
