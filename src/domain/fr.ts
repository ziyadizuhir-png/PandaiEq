import {requireThat} from "../dsp/biquad.ts";
export type RigFamily="5128"|"711";
export type Curve={readonly hz:readonly number[];readonly db:readonly number[];readonly raw:string;readonly hash:string};
export type Rig={family:RigFamily;fixture:string;calibration:string;representation:"raw"|"compensated";baselineHash:string|null;transformHistory:string};
export type Measurement={curve:Curve;rig:Rig|null;model:string;source:string;channel:"linked"|"L"|"R";seal:"ok"|"unknown"|"leak";fit:string;uncertainty:readonly {lo:number;hi:number;sdDb:number|null;usable:boolean}[]};
export async function sha(text:string|Uint8Array){const b=typeof text==="string"?new TextEncoder().encode(text):text;return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),x=>x.toString(16).padStart(2,"0")).join("")}
export const freeze=<T>(x:T):Readonly<T>=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){for(const a of Object.values(x))freeze(a);Object.freeze(x)}return x};
const numeric=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
export async function parseFR(raw:string):Promise<Curve>{
  requireThat(typeof raw==="string"&&new TextEncoder().encode(raw).length<=4*1024*1024,"FR file too large");
  const hz:number[]=[],db:number[]=[];let delim:string|null=null,header=false;
  for(const [i,line] of raw.replace(/^\uFEFF/,"").split(/\r?\n/).entries()){
    const s=line.trim();if(!s||s.startsWith("*")||s.startsWith("#"))continue;
    if(!hz.length&&!header&&/^(?:frequency|freq)(?:\s*\(hz\))?[,\t;\s]+(?:raw|db|spl(?:\s*\(db\))?|magnitude(?:\s*\(db\))?)(?:[,\t;\s]+(?:phase(?:\s*\((?:deg|degrees|rad)\))?|deg|degrees))?$/i.test(s)){header=true;continue}
    const type=s.includes(";")?"semi":s.includes(",")?"comma":s.includes("\t")?"tab":"space";delim??=type;
    requireThat(type===delim,"Mixed delimiter at line "+(i+1));
    const a=(type==="semi"?s.split(";"):type==="comma"?s.split(","):type==="tab"?s.split("\t"):s.split(/\s+/)).map(x=>x.trim());
    requireThat((a.length===2||a.length===3)&&a.every(x=>numeric.test(x)),"Invalid data at line "+(i+1));
    const [f,g]=a.slice(0,2).map(Number);
    requireThat(Number.isFinite(f)&&Number.isFinite(g)&&f>(hz.at(-1)??0)&&Math.abs(g)<1000,"Invalid/order/duplicate at line "+(i+1));
    hz.push(f);db.push(g);requireThat(hz.length<=100000,"Too many rows");
  }
  requireThat(hz.length>=2,"At least two samples required");
  return freeze({raw,hash:await sha(raw),hz,db});
}
export function interp(c:Curve,f:number,gaps=true):number|null{
  const x=c.hz,y=c.db; if(!Number.isFinite(f)||f<x[0]||f>x.at(-1)!)return null;
  let l=0,h=x.length-1;while(h-l>1){const m=(l+h)>>1;if(x[m]<=f)l=m;else h=m}
  if(f===x[l])return y[l];if(f===x[h])return y[h];
  if(gaps&&Math.log2(x[h]/x[l])>1/6+1e-9)return null;
  return y[l]+(y[h]-y[l])*Math.log(f/x[l])/Math.log(x[h]/x[l]);
}
export function aligned(c:Curve,f:number,gaps=true):number|null{
  const zero=interp(c,1000,gaps),v=interp(c,f,gaps);return zero===null||v===null?null:v-zero;
}
export function bandOffset(c:Curve,lo=500,hi=2000,gaps=true):number|null{
  const vals:number[]=[];
  for(let i=0;i<=24;i++){const f=lo*(hi/lo)**(i/24),v=interp(c,f,gaps);if(v!==null)vals.push(v)}
  if(vals.length>=5)return vals.reduce((s,v)=>s+v,0)/vals.length;
  return interp(c,1000,gaps);
}
export function bandAligned(c:Curve,f:number,gaps=true,lo=500,hi=2000):number|null{
  const zero=bandOffset(c,lo,hi,gaps),v=interp(c,f,gaps);return zero===null||v===null?null:v-zero;
}
export function validateRig(r:Rig|null):r is Rig{
  return !!r&&["5128","711"].includes(r.family)&&[r.fixture,r.calibration,r.transformHistory].every(v=>typeof v==="string"&&v.trim()&&!/^(unknown|n\/a|\?)$/i.test(v.trim()))&&(r.representation==="raw"?r.baselineHash===null:r.representation==="compensated"&&typeof r.baselineHash==="string"&&/^[a-f0-9]{64}$/.test(r.baselineHash));
}
export function sameRig(a:Rig|null,b:Rig|null){return validateRig(a)&&validateRig(b)&&a.family===b.family&&a.fixture===b.fixture&&a.calibration===b.calibration&&a.representation===b.representation&&a.baselineHash===b.baselineHash&&a.transformHistory===b.transformHistory}
export function validateMeasurement(m:Measurement){
  requireThat(typeof m.model==="string"&&m.model.trim()&&typeof m.source==="string"&&m.source.trim()&&["linked","L","R"].includes(m.channel)&&["ok","unknown","leak"].includes(m.seal)&&typeof m.fit==="string","Invalid measurement metadata");
  let last=0;for(const a of m.uncertainty){requireThat(Number.isFinite(a.lo)&&Number.isFinite(a.hi)&&a.lo>=last&&a.hi>a.lo&&a.lo>=m.curve.hz[0]&&a.hi<=m.curve.hz.at(-1)!&&typeof a.usable==="boolean"&&(a.sdDb===null||Number.isFinite(a.sdDb)&&a.sdDb>=0),"Invalid uncertainty range");last=a.hi}
}
