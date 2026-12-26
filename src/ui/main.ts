import {loadRegistry} from "../domain/registry.ts";
import {parseFR,aligned} from "../domain/fr.ts";
import type {Measurement,Rig,Curve} from "../domain/fr.ts";
import {initial,pilot,ranges,target,targetGrid,renderText,makeProfile,restoreProfile,inspectTextTarget,compose,trainingGrid,validationGrid} from "../domain/target.ts";
import type {Six,Profile} from "../domain/target.ts";
import {response} from "../dsp/biquad.ts";
import type {FitResult} from "../dsp/optimizer.ts";
import {save,readActive,RevisionGuard} from "../storage/profiles.ts";
import {decodeFile,renderPCM} from "../audio/offline.ts";
const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const input=(id:string)=>el<HTMLInputElement>(id),value=(id:string)=>input(id).value;
const status=(s:string)=>el("status").textContent=s;
let registry=await loadRegistry(async p=>{const r=await fetch("./"+p);if(!r.ok)throw Error("Missing "+p);return r.text()});
let ref=registry[0],z=[...initial] as unknown as Six,basis=pilot,parent:string|null=null,curve:Curve|null=null,viewOnly:Curve|null=null;
let history:{ref:typeof ref;z:Six;basis:typeof basis}[]=[],result:FitResult|null=null,worker:Worker|null=null,measurement:Measurement|undefined,lastRows:ReturnType<typeof compose>|null=null;
const guard=new RevisionGuard<FitResult>();let operation=0;
const names=["Master Tilt","Bass tambahan","Warmth","Vocals","Clarity","Air"];
function invalidate(){operation++;guard.begin();worker?.terminate();worker=null;result=null;lastRows=null;el<HTMLButtonElement>("resultExport").disabled=true;el("result").textContent=""}
function snapshot(){history.push({ref,z:[...z] as unknown as Six,basis});if(history.length>100)history.shift()}
function setControls(){el<HTMLSelectElement>("reference").value=ref.id;names.forEach((_,i)=>{input("z"+i).value=String(z[i]);el("v"+i).textContent=z[i].toFixed(i===0?1:2)+(i===0?" dB/oct":" dB")});graph()}
function graph(){
 const canvas=el<HTMLCanvasElement>("graph"),ctx=canvas.getContext("2d")!;
 const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);
 const t=target(ref,z,basis);
 const m=curve?targetGrid.map(f=>aligned(curve!,f)):null;
 const v=viewOnly?targetGrid.map(f=>aligned(viewOnly!,f)):null;
 const eq=result&&lastRows?response(result.filters,targetGrid,Number(value("fs"))):null;
 const values=[...t,...(m??[]).filter(x=>x!==null),...(v??[]).filter(x=>x!==null),...(eq??[])];
 const lo=Math.min(-15,Math.floor(Math.min(...values)/5)*5),hi=Math.max(15,Math.ceil(Math.max(...values)/5)*5),X=(f:number)=>45+(w-60)*Math.log(f/20)/Math.log(1000),Y=(y:number)=>12+(h-42)*(hi-y)/(hi-lo);
 ctx.font="12px system-ui";ctx.strokeStyle="#2e4137";ctx.fillStyle="#a5bbaf";
 for(let a=lo;a<=hi;a+=5){ctx.beginPath();ctx.moveTo(45,Y(a));ctx.lineTo(w-15,Y(a));ctx.stroke();ctx.fillText(a+" dB",2,Y(a)+4)}
 for(const f of [20,100,1000,10000,20000]){ctx.fillText(f>=1000?(f/1000)+"k":String(f),X(f)-8,h-8)}
 function line(a:readonly (number|null)[],color:string){ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=2;let open=false;a.forEach((y,i)=>{if(y===null){open=false;return}const x=X(targetGrid[i]);if(open)ctx.lineTo(x,Y(y));else ctx.moveTo(x,Y(y));open=true});ctx.stroke()}
 line(t,"#8de5bc");if(m)line(m,"#e1b989");if(v)line(v,"#b5a1e6");if(eq)line(eq,"#89b6fa");
 el("legend").textContent="Hijau: target relatif | Emas: FR | Ungu: target import (view only) | Biru: fitted EQ delta (jika ada)";
}
for(const r of registry){const o=document.createElement("option");o.value=r.id;o.textContent="JM-1 DF "+r.family+" · pilot";el("reference").append(o)}
names.forEach((n,i)=>{const l=document.createElement("label");const row=document.createElement("div");row.className="slider-line";const a=document.createElement("span");a.textContent=n;const out=document.createElement("output");out.id="v"+i;row.append(a,out);const s=document.createElement("input");s.id="z"+i;s.type="range";s.min=String(ranges[i][0]);s.max=String(ranges[i][1]);s.step=i===0?".1":".5";s.addEventListener("input",()=>{snapshot();invalidate();const next=[...z];next[i]=Number(s.value);z=next as unknown as Six;setControls()});l.append(row,s);el("controls").append(l)});
function action(id:string,fn:()=>void|Promise<void>){el(id).addEventListener("click",async()=>{try{await fn()}catch(e){status(String(e instanceof Error?e.message:e))}})}
function download(name:string,text:string){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function resetResult(){invalidate();graph()}
input("reference").onchange=()=>{snapshot();invalidate();ref=registry.find(r=>r.id===value("reference"))!;z=initial;basis=pilot;parent=null;setControls()};
action("reset",()=>{snapshot();invalidate();z=initial;basis=pilot;setControls()});
action("undo",()=>{const h=history.pop();if(h){invalidate();ref=h.ref;z=h.z;basis=h.basis;parent=null;setControls()}});
action("stop",()=>{invalidate();graph();status("Dihentikan. Tiada output audio.")});
action("txt",()=>download("PandaiEQ-"+ref.family+" Target.txt",renderText(targetGrid,target(ref,z,basis))));
action("csv",()=>download("PandaiEQ-"+ref.family+" Target.csv",renderText(targetGrid,target(ref,z,basis),",")));
action("json",async()=>{const p=await makeProfile(ref,z,basis,parent);download("PandaiEQ-profile.json",JSON.stringify(p,null,2))});
async function installProfile(raw:string){const op=operation,p=await restoreProfile(raw,registry);if(op!==operation)throw Error("Import cancelled by newer edit");snapshot();invalidate();ref=registry.find(r=>r.id===p.referenceId)!;z=p.controls;basis=p.basis;parent=p.id;setControls();return p}
input("targetfile").onchange=async()=>{try{const f=input("targetfile").files?.[0];if(!f)return;const op=++operation;if(f.size>4*1024*1024)throw Error("File too large");const text=await f.text();if(op!==operation)return;if(f.name.toLowerCase().endsWith(".json")){await installProfile(text);status("Profile restored, experimental")}else{const v=await inspectTextTarget(text);if(op!==operation)return;viewOnly=v.curve;graph();status(v.reason)}}catch(e){status(String(e))}};
input("fr").onchange=async()=>{try{const f=input("fr").files?.[0];if(!f)return;invalidate();const op=operation;if(f.size>4*1024*1024)throw Error("FR too large");const c=await parseFR(await f.text());if(op!==operation)return;curve=c;measurement=undefined;graph();status(c.hz.length+" titik. Masukkan metadata.")}catch(e){curve=null;measurement=undefined;invalidate();graph();status(String(e))}};
for(const id of ["model","source","rig","fixture","calibration","representation","baseline","transform","fit","seal","evidence","fs","slots","mixed"])input(id).addEventListener("input",()=>{measurement=undefined;resetResult()});
function getMeasurement():Measurement{
 if(!curve)throw Error("Import FR");
 const family=value("rig"),representation=value("representation");
 const rig=family&&representation?{family,representation,fixture:value("fixture"),calibration:value("calibration"),baselineHash:representation==="raw"?null:value("baseline"),transformHistory:value("transform")} as Rig:null;
 return {curve,rig,model:value("model"),source:value("source"),channel:"linked",seal:value("seal") as Measurement["seal"],fit:value("fit"),uncertainty:[]};
}
action("solve",()=>{
 invalidate();const m=getMeasurement();const review=m.rig&&value("evidence").trim()?{referenceId:ref.id,hash:ref.curve.hash,rig:m.rig,note:value("evidence"),personalAttestation:true as const}:undefined;
 const rows=compose(ref,m,z,basis,review,trainingGrid()),dense=compose(ref,m,z,basis,review,validationGrid());
 const rev=guard.begin();measurement=m;worker=new Worker(new URL("../workers/fit.ts",import.meta.url),{type:"module"}); const thisWorker=worker;
 const timeout=setTimeout(()=>{if(worker===thisWorker){invalidate();status("Fit timeout. Tiada preset diterima.")}},30000);
 worker.onmessage=e=>{clearTimeout(timeout);if(worker!==thisWorker||e.data.revision!==guard.current())return;worker.terminate();worker=null;
 if(e.data.error){status(e.data.error);return}if(!guard.commit(rev,e.data.result))return;result=e.data.result;lastRows=dense;
 el("result").textContent=JSON.stringify(result,null,2);el<HTMLButtonElement>("resultExport").disabled=false;graph();status("Draf numerik sahaja. "+result!.reason)};
 worker.onerror=e=>{clearTimeout(timeout);if(worker===thisWorker){invalidate();status("Worker error: "+e.message)}};
 worker.postMessage({revision:rev,rows,dense,options:{fs:Number(value("fs")),slots:Number(value("slots")),mixed:input("mixed").checked,budget:6500}});status("Mengira draf offline…");
});
action("resultExport",()=>{if(result)download("PandaiEQ-diagnostic.json",JSON.stringify({reference:ref.id,controls:z,fs:Number(value("fs")),result,authorized:false},null,2))});
action("save",async()=>{const op=operation,p=await makeProfile(ref,z,basis,parent);if(op!==operation)return;await save({schema:1,profile:p,measurement:measurement??(curve?getMeasurement():undefined),result:result??undefined,notes:value("notes"),sessions:[]});parent=p.id;status("Snapshot disimpan dalam IndexedDB")});
action("restore",async()=>{const r=await readActive() as {schema:1;profile:Profile;notes:string}|null;if(!r)throw Error("Tiada snapshot");await installProfile(JSON.stringify(r.profile));input("notes").value=r.notes??"";status("Profile dan nota dipulihkan. Import semula FR untuk fitting.")});
input("audio").onchange=async()=>{try{const f=input("audio").files?.[0];if(!f)return;const op=operation;const b=await decodeFile(f);if(op!==operation)return;const bank=result&&Number(value("fs"))===b.sampleRate?result.filters:[];const segment=b.getChannelData(0).slice(0,Math.min(b.length,b.sampleRate*2));const r=renderPCM(segment,bank,b.sampleRate);el("audioStatus").textContent="Offline decode "+b.sampleRate+" Hz, "+b.numberOfChannels+" channel. 2s sample peak "+r.samplePeak.toFixed(4)+". No playback, true peak unverified."}catch(e){el("audioStatus").textContent=String(e)}};
setControls();status("Reference registry loaded. Eksperimen tempatan.");
