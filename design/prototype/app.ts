import {loadRegistry,compatibility} from "../../src/domain/registry.ts";
import {parseFR} from "../../src/domain/fr.ts";
import type {Measurement,Rig} from "../../src/domain/fr.ts";
import {initial,pilot,ranges,target,targetGrid,renderText,makeProfile,restoreProfile,compose,trainingGrid,validationGrid} from "../../src/domain/target.ts";
import type {Six,Profile,Basis} from "../../src/domain/target.ts";
import type {FitResult} from "../../src/dsp/optimizer.ts";
const prototypeAudioEnabled=false; // historical silent prototype, independent of live app
import {RevisionGuard,save} from "../../src/storage/profiles.ts";
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const inp=(id:string)=>$<HTMLInputElement>(id), val=(id:string)=>inp(id).value;
const click=(id:string,fn:()=>unknown)=>$(id).addEventListener("click",async()=>{try{await fn()}catch(e){toast(String(e))}});
const set=(id:string,v:string)=>$(id).textContent=v;
let toastTimer=0;function toast(s:string){set("toast",s);clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>set("toast",""),4500)}
const registry=await loadRegistry(async p=>{const r=await fetch("../../"+p);if(!r.ok)throw Error("Registry unavailable");return r.text()});
let ref=registry[0],z:Six=initial,basis:Basis=pilot,parent:string|null=null;
let current:string|null=null,page="tune",history:{z:Six;ref:typeof ref;basis:Basis;parent:string|null;current:string|null}[]=[],generation=0;
type Item={id:string;measurement:Measurement;review:Parameters<typeof compatibility>[2];referenceId:string;controls:Six;basis:Basis;parent:string|null};
let items:Item[]=[],revisions:Profile[]=[];
const guard=new RevisionGuard<FitResult>();let worker:Worker|null=null,result:FitResult|null=null,fitTimer=0;
let timer=0,frequency=1000,mode="guided",direction=1,markers:{id:string;f:number;kind:string}[]=[],selected:string|null=null;
let locked=false,loop=[0,12],suggestion=false,condition="A",blind=false;
const calibrationPages=new Set(["calibration","sweep","markers","refinement","repeatability","calmusic","calresult"]);
function haltCursor(){clearInterval(timer);timer=0;set("sweep-run","Start cursor");set("sweep-status","Paused · tiada audio")}
function go(name:string){if(!$(name)?.classList.contains("page"))return;
 if(page==="import"&&name!==page)generation++;
 haltCursor();page=name;document.querySelectorAll<HTMLElement>(".page").forEach(p=>p.hidden=p.id!==name);
 $("dock").hidden=calibrationPages.has(name);$("cal-dock").hidden=!calibrationPages.has(name);
 document.querySelectorAll("nav button").forEach(b=>{if((b as HTMLElement).dataset.go===name)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
 if(name==="markers")renderMarkers();if(name==="sound"||name==="tune"||name==="export")render();
 if(name==="iems")renderItems();if(name==="diagnostics")renderDiagnostics();
 window.scrollTo(0,0);
 const h=$(name).querySelector("h1");if(h){h.tabIndex=-1;h.focus({preventScroll:true})}
}
document.querySelectorAll<HTMLElement>("[data-go]").forEach(b=>b.onclick=()=>go(b.dataset.go!));
document.querySelector(".wordmark")!.addEventListener("click",e=>{e.preventDefault();go("tune")});
function toggleTheme(){document.documentElement.dataset.theme=document.documentElement.dataset.theme==="light"?"dark":"light";$("theme").setAttribute("aria-label",document.documentElement.dataset.theme==="light"?"Tema gelap":"Tema cerah")}
click("theme",toggleTheme);click("settings-theme",toggleTheme);
function invalidate(){generation++;guard.begin();worker?.terminate();worker=null;clearTimeout(fitTimer);result=null;set("tune-status","Target manual · fit belum dikira.");renderDiagnostics()}
function snapshot(){history.push({z,ref,basis,parent,current});if(history.length>100)history.shift()}
const names=["Master Tilt","Bass","Warmth","Vocals","Clarity","Air"],desc=["Overall balance","Tambahan · 105 Hz","Body · 300 Hz","Presence · 2 kHz","Detail · 5 kHz","Upper · 10 kHz"];
const fmt=(n:number,i:number)=>(n>0?"+":"")+n.toFixed(1)+(i===0?" dB/oct":" dB");
function adjust(i:number,v:number,remember=true){if(remember)snapshot();invalidate();const next=[...z];next[i]=Math.max(ranges[i][0],Math.min(ranges[i][1],Math.round(v*(i===0?10:2))/(i===0?10:2)));z=next as unknown as Six;render()}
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
click("undo",()=>{const h=history.pop();if(!h)return;invalidate();if(current!==h.current||ref.id!==h.ref.id){markers=[];selected=null;set("marker-count","0")}({z,ref,basis,parent,current}=h);render()});
click("reset",()=>{snapshot();invalidate();z=initial;basis=pilot;render()});
function svgEl(tag:string,a:Record<string,string>){const v=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,x]of Object.entries(a))v.setAttribute(k,x);return v}
function graph(id:string){const svg=$(id) as unknown as SVGSVGElement,ht=id==="graph"?($("graph").parentElement!.classList.contains("expanded")?210:108):170;
 svg.setAttribute("viewBox","0 0 360 "+ht);
 svg.replaceChildren();const a=target(ref,z,basis),b=target(ref,initial,pilot);const lo=Math.min(-10,Math.floor(Math.min(...a,...b)/10)*10),hi=Math.max(20,Math.ceil(Math.max(...a,...b)/10)*10);
 const X=(f:number)=>32+318*Math.log(f/20)/Math.log(1000),Y=(v:number)=>6+(ht-27)*(hi-v)/(hi-lo);
 for(let v=lo;v<=hi;v+=10){svg.append(svgEl("line",{x1:"32",x2:"350",y1:String(Y(v)),y2:String(Y(v)),stroke:"var(--line)","stroke-width":".7"}));const t=svgEl("text",{x:"0",y:String(Y(v)+3)});t.textContent=v+" dB";svg.append(t)}
 for(const f of [20,100,1000,10000,20000]){const t=svgEl("text",{x:String(X(f)),y:String(ht-4),"text-anchor":f===20000?"end":f===20?"start":"middle"});t.textContent=f>=1000?f/1000+"k":String(f);svg.append(t)}
 for(const [y,color,dash]of [[b,"var(--muted)","4 4"],[a,"var(--accent)",""]] as const){svg.append(svgEl("polyline",{points:targetGrid.map((f,i)=>X(f)+","+Y(y[i])).join(" "),fill:"none",stroke:color,"stroke-width":"1.6","stroke-dasharray":dash}))}
 svg.setAttribute("aria-label","Reference and manual target curves; source reference normalized at 1 kHz, control delta not renormalized. Export exact numeric data.")
}
function render(){set("current",items.find(x=>x.id===current)?.measurement.model??"Tiada IEM dipilih");set("context","JM-1 DF · "+ref.family+" · Pilot v1");set("sound-ref","JM-1 DF · "+ref.family);inp("sound-reference").value=ref.id;set("export-meta",ref.id+" · manual draft · reference aligned at 1 kHz before controls");
 names.forEach((n,i)=>{inp("slider-"+i).value=String(z[i]);inp("slider-"+i).setAttribute("aria-valuetext",fmt(z[i],i));set("value-"+i,fmt(z[i],i))});
 set("sound-values",names.map((n,i)=>n+" "+fmt(z[i],i)).join(" · "));graph("graph");graph("sound-graph");renderRevisions();
 ($("undo") as HTMLButtonElement).disabled=!history.length;($("fit") as HTMLButtonElement).disabled=!current;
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
 if(rig.family!==selectedRef.family)throw Error("Rig mismatch; cross-rig blocked");
 const curve=await parseFR(await f.text());if(op!==generation||page!=="import")return;
 const measurement:Measurement={curve,rig,...fields},review=attest?{referenceId:selectedRef.id,hash:selectedRef.curve.hash,rig,note,personalAttestation:true as const}:undefined;
 const c=compatibility(selectedRef,measurement,review);if(!c.eligible)throw Error(c.reason);
 const same=ref.id===selectedRef.id;const item:Item={id:crypto.randomUUID(),measurement,review,referenceId:selectedRef.id,controls:same?z:initial,basis:same?basis:pilot,parent:same?parent:null};
 items.push(item);selectItem(item);set("import-status","FR imported · experimental draft");go("tune");toast(c.reason)
 }catch(e){set("import-status",String(e))}});
function selectItem(item:Item){snapshot();invalidate();if(current!==item.id){markers=[];selected=null;set("marker-count","0")}current=item.id;ref=registry.find(r=>r.id===item.referenceId)!;z=item.controls;basis=item.basis;parent=item.parent;render()}
function makeButton(text:string,fn:()=>void){const b=document.createElement("button");b.textContent=text;b.onclick=fn;return b}
function renderItems(){const box=$("iem-list");box.replaceChildren();if(!items.length){const p=document.createElement("p");p.textContent="Tiada profil dalam sesi ini. Import FR untuk bermula.";box.append(p)}
 for(const i of items){const d=document.createElement("div");d.className="record";const h=document.createElement("strong");h.textContent=i.measurement.model;const p=document.createElement("small");p.textContent=i.measurement.rig?.family+" · "+i.referenceId+" · Calibration off";d.append(h,p,makeButton("Tune",()=>{selectItem(i);go("tune")}),makeButton("Apply current target (draf)",()=>{if(ref.id!==i.referenceId){toast("Target rig/reference tidak serasi");return}if(!confirm("Apply manual target as experimental draft?"))return;i.controls=z;i.basis=basis;i.parent=parent;selectItem(i);go("tune")}),makeButton("Delete",()=>{if(!confirm("Delete session IEM?"))return;items=items.filter(v=>v!==i);if(current===i.id){current=null;invalidate()}renderItems()}));box.append(d)}
}
click("fit",()=>{const item=items.find(i=>i.id===current);if(!item)return;invalidate();
 const rows=compose(ref,item.measurement,z,basis,item.review,trainingGrid()),dense=compose(ref,item.measurement,z,basis,item.review,validationGrid()),rev=guard.begin();
 const w=new Worker(new URL("../../src/workers/fit.ts",import.meta.url),{type:"module"});worker=w;set("tune-status","Mengoptimum draf offline…");
 const fail=(message:string)=>{if(worker!==w)return;invalidate();set("tune-status",message)};
 fitTimer=window.setTimeout(()=>fail("Fit timeout · tiada hasil"),30000);
 w.onerror=()=>fail("Worker error · tiada hasil");
 w.onmessage=e=>{if(worker!==w||e.data.revision!==guard.current())return;if(e.data.error){fail(e.data.error);return}clearTimeout(fitTimer);w.terminate();worker=null;if(!guard.commit(rev,e.data.result))return;result=e.data.result;set("tune-status","Draf numerik · "+result!.reason);renderDiagnostics()};
 w.postMessage({revision:rev,rows,dense,options:{fs:48000,slots:10,mixed:false,budget:6500}});
});
function renderDiagnostics(){set("diag",result?JSON.stringify({authorized:false,fs:48000,...result},null,2):"Tiada fit terkini. Playback dan hardware export blocked.");for(const id of ["diagnostic-export","diagnostic-export2"])($ (id) as HTMLButtonElement).disabled=!result}
function download(name:string,t:string){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:"text/plain;charset=utf-8"}));a.download=name;a.click();window.setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
for(const id of ["diagnostic-export","diagnostic-export2"])click(id,()=>{if(result)download("PandaiEQ-diagnostic.json",JSON.stringify({authorized:false,reference:ref.id,controls:z,result},null,2))});
click("txt",()=>download("PandaiEQ-"+ref.family+"-Target.txt",renderText(targetGrid,target(ref,z,basis))));
click("csv",()=>download("PandaiEQ-"+ref.family+"-Target.csv",renderText(targetGrid,target(ref,z,basis),",")));
for(const id of ["json","backup-json"])click(id,async()=>{const p=await makeProfile(ref,z,basis,parent);download("PandaiEQ-profile.json",JSON.stringify(p,null,2))});
function renderRevisions(){const box=$("revisions");box.replaceChildren();if(!revisions.length){const p=document.createElement("p");p.textContent="Belum ada revision.";box.append(p)}for(const p of revisions.slice().reverse()){const d=document.createElement("div");d.className="record";const h=document.createElement("strong");h.textContent=p.rigFamily+" · "+new Date(p.at).toLocaleString();d.append(h,makeButton("Restore revision",()=>install(p)));box.append(d)}}
function install(p:Profile){snapshot();invalidate();ref=registry.find(r=>r.id===p.referenceId)!;if(items.find(x=>x.id===current)?.referenceId!==ref.id){current=null;markers=[];selected=null;set("marker-count","0")}z=p.controls;basis=p.basis;parent=p.id;render();toast("Manual target revision restored")}
async function saveRevision(){const op=generation,p=await makeProfile(ref,z,basis,parent);if(op!==generation)return;const item=items.find(i=>i.id===current);
 await save({schema:1,profile:p,measurement:item?.measurement,result:result??undefined,notes:"UI prototype snapshot",sessions:[]});
 if(op!==generation){toast("Earlier revision saved separately");return}
 if(item){item.controls=z;item.basis=basis;item.parent=p.id}parent=p.id;revisions.push(p);try{localStorage.setItem("pandai-design-revisions-v1",JSON.stringify(revisions.slice(-30)))}catch{toast("Revision index storage failed; backup JSON recommended")}render();toast("Manual revision saved · not qualified evidence")}
click("revision",saveRevision);click("saveTune",saveRevision);
inp("restore-file").onchange=async()=>{const f=inp("restore-file").files?.[0];if(!f)return;const op=generation;try{if(f.size>1024*1024)throw Error("Profile too large");const p=await restoreProfile(await f.text(),registry);if(op!==generation||page!=="backup")return;install(p);set("restore-status","JSON validated and restored")}catch(e){set("restore-status",String(e))}};
try{const arr=JSON.parse(localStorage.getItem("pandai-design-revisions-v1")??"[]");for(const p of arr.slice(-30))revisions.push(await restoreProfile(JSON.stringify(p),registry))}catch{toast("Saved revision index cannot be restored")}
inp("music").onchange=()=>{const f=inp("music").files?.[0];set("track-label",f?f.name+" · nama sahaja, bukan decode":"Tiada track");set("track-mini",f?.name??"Listening")};
function loopRender(){inp("loop-start").value=String(loop[0]);inp("loop-end").value=String(loop[1]);set("start-val",loop[0]+" s");set("end-val",loop[1]+" s");set("loop-status",loop.join("–")+" s · "+(locked?"locked":"unlocked")+" · simulasi");set("lock-loop",locked?"Unlock loop":"Lock loop");inp("loop-start").disabled=locked;inp("loop-end").disabled=locked;($("accept-loop") as HTMLButtonElement).disabled=locked||!suggestion}
inp("loop-start").oninput=()=>{if(!locked){loop[0]=Math.min(Number(val("loop-start")),loop[1]-6);loopRender()}};inp("loop-end").oninput=()=>{if(!locked){loop[1]=Math.max(Number(val("loop-end")),loop[0]+6);loopRender()}};
click("lock-loop",()=>{locked=!locked;loopRender()});click("suggest",()=>{suggestion=true;set("smart-copy","Contoh "+val("smart-control")+": 18–30 s. Tidak berdasarkan analisis muzik; terima secara manual.");loopRender()});click("accept-loop",()=>{if(!locked&&suggestion){loop=[18,30];suggestion=false;loopRender()}});click("keep-loop",()=>{suggestion=false;set("smart-copy","Current loop dikekalkan.");loopRender()});
function ab(v:string){condition=v;locked=true;loopRender();for(const k of ["a","b"])$("ab-"+k).setAttribute("aria-pressed",String(k.toUpperCase()===v));set("ab-status",condition+" dipilih · "+(blind?"identiti disembunyikan · ":"")+"same loop · tiada audio")}
click("ab-a",()=>ab("A"));click("ab-b",()=>ab("B"));click("blind",()=>{blind=!blind;inp("condition").parentElement!.hidden=blind;set("blind",blind?"Exit blind simulation":"Blind comparison (simulasi)");ab(condition)});
inp("prep").onchange=()=>($("enter-sweep") as HTMLButtonElement).disabled=!inp("prep").checked;click("enter-sweep",()=>{if(inp("prep").checked)go("sweep")});
function setFreq(f:number){frequency=Math.round(Math.max(200,Math.min(8000,Number.isFinite(f)?f:frequency)));set("frequency",frequency.toLocaleString("en-US"));inp("freq-input").value=String(frequency);inp("freq-range").value=String(Math.round(1000*Math.log(frequency/200)/Math.log(40)));const x=300*Math.log(frequency/200)/Math.log(40);$("freq-line").setAttribute("d","M"+x+" 0V44")}
function setMode(v:string){haltCursor();mode=v;for(const m of ["guided","manual"])$(m).setAttribute("aria-pressed",String(m===v));for(const id of ["reverse","forward","sweep-run"])($(id) as HTMLButtonElement).disabled=v==="manual"}
click("guided",()=>setMode("guided"));click("manual",()=>setMode("manual"));inp("freq-range").oninput=()=>{haltCursor();setFreq(200*40**(Number(val("freq-range"))/1000))};inp("freq-input").onchange=()=>{haltCursor();setFreq(Number(val("freq-input")))};click("freq-minus",()=>{haltCursor();setFreq(frequency/2**(1/48))});click("freq-plus",()=>{haltCursor();setFreq(frequency*2**(1/48))});
click("reverse",()=>{direction=-1});click("forward",()=>{direction=1});click("sweep-run",()=>{if(mode!=="guided")return;if(timer){haltCursor();return}set("sweep-run","Pause cursor");set("sweep-status","Cursor bergerak · tiada audio");timer=window.setInterval(()=>{setFreq(frequency*2**(direction/24));if(frequency===200||frequency===8000)haltCursor()},100)});
document.querySelectorAll<HTMLElement>("[data-mark]").forEach(b=>b.onclick=()=>{haltCursor();const m={id:crypto.randomUUID(),f:frequency,kind:b.dataset.mark!};markers.push(m);selected=m.id;set("marker-count",String(markers.length));set("sweep-status",m.kind+" @ "+frequency+" Hz · unconfirmed")});
function renderMarkers(){const box=$("marker-list");box.replaceChildren();for(const m of markers){const d=document.createElement("div");d.className="record";const h=document.createElement("strong");h.textContent=m.kind+" · "+m.f+" Hz"+(selected===m.id?" · selected":"");d.append(h,makeButton("Select",()=>{selected=m.id;renderMarkers()}),makeButton("Revisit",()=>{selected=m.id;setFreq(m.f);go("sweep")}),makeButton("Remove",()=>{markers=markers.filter(x=>x!==m);if(selected===m.id)selected=null;set("marker-count",String(markers.length));renderMarkers()}));box.append(d)}($("refine") as HTMLButtonElement).disabled=!markers.some(m=>m.id===selected&&(m.kind==="Peak"||m.kind==="Dip"))}
click("refine",()=>{const m=markers.find(x=>x.id===selected);if(!m)return;inp("center").value=String(m.f);inp("lower").value="";inp("upper").value="";inp("cut").value="0";inp("cut").disabled=m.kind!=="Peak";set("cut-value","0 dB");go("refinement")});
inp("cut").oninput=()=>set("cut-value",val("cut")+" dB");click("repeat",()=>{const [l,c,h]=["lower","center","upper"].map(x=>Number(val(x)));if(!(200<=l&&l<c&&c<h&&h<=8000)){set("bracket-status","Invalid bracket. Enter lower < center < upper.");return}set("bracket-status","Draft bracket only");go("repeatability")});
click("bypass",()=>{toast("Calibration remains bypassed; no correction applied.")});click("discard-cal",()=>{markers=[];selected=null;set("marker-count","0");go("tune")});
click("stop",()=>{haltCursor();set("sweep-status","STOP · simulasi dihentikan");toast("Stopped. No audio emitted.")});click("cancel-sweep",()=>{haltCursor();go("calibration")});document.addEventListener("visibilitychange",haltCursor);window.addEventListener("blur",haltCursor);
setFreq(1000);loopRender();render();renderDiagnostics();if(prototypeAudioEnabled)throw Error("Unexpected gate");go("tune");
