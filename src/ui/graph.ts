import {bandAligned,interp} from "../domain/fr.ts";
import type {Curve,Measurement} from "../domain/fr.ts";
import type {Reference} from "../domain/registry.ts";
import {pilot,sevenInitial as initial,sevenBasis,legacySix,target,targetGrid} from "../domain/target.ts";
import type {Seven,Basis} from "../domain/target.ts";
import {bodyTarget} from "../domain/experiment.ts";
import {response} from "../dsp/biquad.ts";
import type {FitResult} from "../dsp/optimizer.ts";
import {$,svgEl} from "./dom.ts";

export function renderCurveGraph(
 id:string,
 rr:Reference,
 zz:Seven,
 bb:Basis,
 ctx:{measurement:Measurement|null;result:FitResult|null;fitFs:number;importedTarget:Curve|null},
 body:number|undefined=undefined
){
 const svg=$(id) as unknown as SVGSVGElement;
 const ht=id==="graph"?($("graph").parentElement!.classList.contains("expanded")?210:108):170;
 svg.setAttribute("viewBox","0 0 360 "+ht);
 svg.replaceChildren();
 const a=body===undefined?target(rr,zz,bb):bodyTarget(rr,legacySix(zz),body);
 const b=target(rr,body===undefined?initial:legacySix(zz),body===undefined?sevenBasis:pilot);
 const m=id==="graph"&&ctx.measurement?targetGrid.map(f=>bandAligned(ctx.measurement!.curve,f)):null;
 const eq=m&&ctx.result?response(ctx.result.filters,targetGrid,ctx.fitFs):null;
 const corrected=m&&eq?m.map((v,i)=>v===null?null:v+eq[i]):null;
 const imported=id==="sound-graph"&&ctx.importedTarget?targetGrid.map(f=>interp(ctx.importedTarget!,f)):null;
 const extras=[...(m??[]),...(corrected??[]),...(imported??[])].filter((v):v is number=>v!==null);
 const lo=Math.min(-10,Math.floor(Math.min(...a,...b,...extras)/10)*10);
 const hi=Math.max(20,Math.ceil(Math.max(...a,...b,...extras)/10)*10);
 const X=(f:number)=>32+318*Math.log(f/20)/Math.log(1000);
 const Y=(v:number)=>6+(ht-27)*(hi-v)/(hi-lo);
 for(let v=lo;v<=hi;v+=10){
  svg.append(svgEl("line",{x1:"32",x2:"350",y1:String(Y(v)),y2:String(Y(v)),stroke:"var(--line)","stroke-width":".7"}));
  const t=svgEl("text",{x:"0",y:String(Y(v)+3)});t.textContent=v+" dB";svg.append(t);
 }
 for(const f of [20,100,1000,10000,20000]){
  const t=svgEl("text",{x:String(X(f)),y:String(ht-4),"text-anchor":f===20000?"end":f===20?"start":"middle"});
  t.textContent=f>=1000?f/1000+"k":String(f);svg.append(t);
 }
 for(const [y,color,dash,w] of [[b,"var(--muted)","4 4","1.4"],[a,"var(--accent)","","2.0"]] as const){
  svg.append(svgEl("polyline",{points:targetGrid.map((f,i)=>X(f)+","+Y(y[i])).join(" "),fill:"none",stroke:color,"stroke-width":w,"stroke-dasharray":dash}));
 }
 for(const [ys,color,op,w] of [[m,"var(--muted)","0.75","1.2"],[corrected,"#478be0","0.95","1.5"],[imported,"#9b7be0","1","1.4"]] as const){
  if(!ys)continue;let d="",open=false;
  ys.forEach((v,i)=>{if(v===null){open=false;return}d+=(open?"L":"M")+X(targetGrid[i])+" "+Y(v)+" ";open=true});
  svg.append(svgEl("path",{d,fill:"none",stroke:color,"stroke-opacity":op,"stroke-width":w}));
 }
 svg.setAttribute("aria-label","Reference, native FR, target and fitted corrected curves; source reference normalized at 1 kHz, control delta not renormalized. Export exact numeric data.");
}
