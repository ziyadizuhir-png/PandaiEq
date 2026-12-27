import {bandAligned,interp} from "../domain/fr.ts";
import type {Curve,Measurement} from "../domain/fr.ts";
import type {Reference} from "../domain/registry.ts";
import {pilot,sevenInitial as initial,sevenBasis,legacySix,target,targetGrid} from "../domain/target.ts";
import type {Seven,Basis} from "../domain/target.ts";
import {bodyTarget} from "../domain/experiment.ts";
import {response} from "../dsp/biquad.ts";
import type {FitResult} from "../dsp/optimizer.ts";
import {$,svgEl} from "./dom.ts";

export type GraphMode="resp"|"err";

export function renderCurveGraph(
 id:string,
 rr:Reference,
 zz:Seven,
 bb:Basis,
 ctx:{measurement:Measurement|null;result:FitResult|null;fitFs:number;importedTarget:Curve|null;mode?:GraphMode},
 body:number|undefined=undefined
){
 const svg=$(id) as unknown as SVGSVGElement;
 const ht=id==="graph"?($("graph").parentElement!.classList.contains("expanded")?210:128):170;
 svg.setAttribute("viewBox","0 0 360 "+ht);
 svg.replaceChildren();
 const mode:GraphMode=id==="graph"?(ctx.mode??"resp"):"resp";
 const a=body===undefined?target(rr,zz,bb):bodyTarget(rr,legacySix(zz),body);
 const b=target(rr,body===undefined?initial:legacySix(zz),body===undefined?sevenBasis:pilot);
 const m=id==="graph"&&ctx.measurement?targetGrid.map(f=>bandAligned(ctx.measurement!.curve,f)):null;
 const eq=m&&ctx.result?response(ctx.result.filters,targetGrid,ctx.fitFs):null;
 const corrected=m&&eq?m.map((v,i)=>v===null?null:v+eq[i]):null;
 const imported=id==="sound-graph"&&ctx.importedTarget?targetGrid.map(f=>interp(ctx.importedTarget!,f)):null;

 const X=(f:number)=>32+318*Math.log(f/20)/Math.log(1000);
 let lo=-10,hi=10,step=5;

 if(mode==="err"){
  const err=corrected?corrected.map((v,i)=>v===null?null:v-a[i]):null;
  const vals=(err??[]).filter((v):v is number=>v!==null);
  const mx=vals.length?Math.max(2,Math.ceil(Math.max(...vals.map(Math.abs)))):2;
  lo=-mx;hi=mx;step=mx<=2?1:Math.ceil(mx/2);
  const rangeEl=document.getElementById("graph-range");if(rangeEl)rangeEl.textContent=`±${mx} dB (ralat)`;
  const Y=(v:number)=>6+(ht-27)*(hi-v)/(hi-lo);
  for(let v=lo;v<=hi;v+=step){
   svg.append(svgEl("line",{x1:"32",x2:"350",y1:String(Y(v)),y2:String(Y(v)),stroke:v===0?"var(--muted)":"var(--line)","stroke-width":v===0?"1.1":".7"}));
   const t=svgEl("text",{x:"28",y:String(Y(v)+3),"text-anchor":"end"});t.textContent=(v>0?"+":"")+v;svg.append(t);
  }
  for(const f of [20,100,1000,10000,20000]){
   const t=svgEl("text",{x:String(X(f)),y:String(ht-4),"text-anchor":f===20000?"end":f===20?"start":"middle"});
   t.textContent=f>=1000?f/1000+"k":String(f);svg.append(t);
  }
  if(err){
   let d="",open=false;
   err.forEach((v,i)=>{if(v===null){open=false;return}d+=(open?"L":"M")+X(targetGrid[i])+" "+Y(v)+" ";open=true});
   svg.append(svgEl("path",{d,fill:"none",stroke:"#6ed294","stroke-width":"2"}));
  }
  svg.setAttribute("aria-label","Graf ralat antara respons selepas EQ dan sasaran (dB).");
  return;
 }

 const extras=[...(m??[]),...(corrected??[]),...(imported??[])].filter((v):v is number=>v!==null);
 const maxAbs=Math.max(10,...[...a,...b,...extras].map(Math.abs));
 const lim=maxAbs<=10?10:Math.ceil(maxAbs/5)*5;
 lo=-lim;hi=lim;step=lim>15?10:5;
 if(id==="graph"){
  const rangeEl=document.getElementById("graph-range");if(rangeEl)rangeEl.textContent=`±${lim} dB`;
 }
 const Y=(v:number)=>6+(ht-27)*(hi-v)/(hi-lo);
 for(let v=lo;v<=hi;v+=step){
  svg.append(svgEl("line",{x1:"32",x2:"350",y1:String(Y(v)),y2:String(Y(v)),stroke:v===0?"var(--muted)":"var(--line)","stroke-width":v===0?"1":".7"}));
  const t=svgEl("text",{x:"28",y:String(Y(v)+3),"text-anchor":"end"});t.textContent=(v>0?"+":"")+v;svg.append(t);
 }
 for(const f of [20,100,1000,10000,20000]){
  const t=svgEl("text",{x:String(X(f)),y:String(ht-4),"text-anchor":f===20000?"end":f===20?"start":"middle"});
  t.textContent=f>=1000?f/1000+"k":String(f);svg.append(t);
 }
 for(const [y,color,dash,w] of [[b,"var(--muted)","4 4","1.4"],[a,"var(--accent)","","2.0"]] as const){
  svg.append(svgEl("polyline",{points:targetGrid.map((f,i)=>X(f)+","+Y(y[i])).join(" "),fill:"none",stroke:color,"stroke-width":w,"stroke-dasharray":dash}));
 }
 for(const [ys,color,op,w] of [[m,"var(--muted)","0.75","1.2"],[corrected,"#478be0","0.95","1.6"],[imported,"#9b7be0","1","1.4"]] as const){
  if(!ys)continue;let d="",open=false;
  ys.forEach((v,i)=>{if(v===null){open=false;return}d+=(open?"L":"M")+X(targetGrid[i])+" "+Y(v)+" ";open=true});
  svg.append(svgEl("path",{d,fill:"none",stroke:color,"stroke-opacity":op,"stroke-width":w}));
 }
 svg.setAttribute("aria-label","Graf respons sasaran, FR asal, dan selepas EQ.");
}
