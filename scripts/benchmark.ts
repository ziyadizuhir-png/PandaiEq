import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {parseFR,sha,aligned} from "../src/domain/fr.ts";
import {fit} from "../src/dsp/optimizer.ts";
import {logGrid} from "../src/dsp/biquad.ts";
import type {Sample} from "../src/domain/target.ts";
const dir=process.env.PUBLIC_DIR??"public";
const sources=readFileSync("research/data/public_sources.csv","utf8").trim().split(/\r?\n/).slice(1).map(x=>x.split(","));
const curves=[];
for(const [id,,hash] of sources){const b=readFileSync(dir+"/"+id+".csv");if(await sha(b)!==hash)throw Error("Source hash mismatch "+id);curves.push(await parseFR(b.toString("utf8")))}
if(curves.length!==13)throw Error("Unexpected benchmark size");
const lo=Math.max(20,...curves.map(x=>x.hz[0])),hi=Math.min(20000,...curves.map(x=>x.hz.at(-1)!));
const out=["id,mode,lo_hz,hi_hz,budget,filters,evaluations,wrms,rms,max_lt8k,max_upper,max_hz,boundary,peak_gain,preamp,pole_radius,termination,feasible,triage,runtime_ms"];
const summaries=[];
for(let i=1;i<curves.length;i++){
 const samples=(n:number):Sample[]=>logGrid(n,lo,hi).map(f=>{const a=aligned(curves[0],f,false),b=aligned(curves[i],f,false);if(a===null||b===null)throw Error("No overlap");return {f,desired:a-b,weight:f<8000?1:.15,eligible:true,forbidden:false,p:0}});
 const a=samples(241),b=samples(8193);
 for(const mixed of [false,true]){
  const v=fit(a,b,{fs:48000,slots:10,mixed,budget:7000}),m=v.metrics,h=v.headroom,mode=mixed?"mixed":"peak";
  out.push([i,mode,lo,hi,7000,v.filters.length,v.evaluations,m.wrms,m.rms,m.maxLt8k,m.maxUpper,m.maxHz,m.boundary,h.peakGainDb,h.preampDb,h.poleRadius,v.termination,v.feasible,v.triage,v.runtimeMs].join(","));
  summaries.push({mode,wrms:m.wrms,local:m.maxLt8k!,triage:v.triage});console.log(i,mode,m.wrms.toFixed(3),m.maxLt8k?.toFixed(3),v.filters.length,v.runtimeMs.toFixed(0));
 }
}
mkdirSync("implementation/benchmarks",{recursive:true});writeFileSync("implementation/benchmarks/core.csv",out.join("\n")+"\n");
for(const mode of ["peak","mixed"]){const a=summaries.filter(x=>x.mode===mode),s=a.map(x=>x.wrms).sort((a,b)=>a-b);console.log(mode,"median",(s[5]+s[6])/2,"max local",Math.max(...a.map(x=>x.local)),"triage",a.filter(x=>x.triage).length)}
