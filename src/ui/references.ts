import {loadRegistry} from "../domain/registry.ts";
import {sha} from "../domain/fr.ts";
import {$,click,inp,set} from "./dom.ts";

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
 return value;
}
async function fetchReference(url:string){
 const r=await fetch(url,{credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error("Reference unavailable");return r.text();
}
async function retrieveReference(name:string){
 try{const local=localStorage.getItem(referenceKey(name));if(local!==null)return await acceptReference(name,local)}catch{/* rejected cache, retry original */}
 try{return await acceptReference(name,await fetchReference("./"+referenceRoot+name))}catch{/* public shell deliberately omits reference bytes */}
 return acceptReference(name,await fetchReference(originalSource+referenceRoot+name));
}
const readReference=async(p:string)=>{
 if(p.endsWith(".txt")){
  const value=verifiedReferences.get(p.split("/").at(-1)!);if(value===undefined)throw Error("Reference unavailable");return value;
 }
 return fetchReference("./"+p);
};

export async function bootRegistry(){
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
     if(f&&f.size<=100000)await acceptReference(n,await f.text());
    }
    if(verifiedReferences.size===referenceNames.length)resolve(await finish());else updateSetup();
   }catch(e){updateSetup();set("reference-status","Fail tidak diterima: "+String(e))}
   finally{loading=false}
  };
  click("reference-continue",()=>attempt(false));click("reference-retry",()=>attempt(true));
 });
}
