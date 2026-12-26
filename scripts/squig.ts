import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {loadRegistry} from "../src/domain/registry.ts";
import {target,targetGrid,pilot,renderText} from "../src/domain/target.ts";
const dir=process.env.SQUIG_DIR??"vendor-sq";
function source(file:string,hash:string){const t=readFileSync(dir+"/"+file,"utf8").trimEnd()+"\n";assert.equal(createHash("sha256").update(t).digest("hex"),hash);return t}
const config=source("config.js","b78895d3eba750eecf097a99f10d20606006457c6ddf9a5cdd91079697325f7c");
const eq=source("equalizer.js","8a2f4d5b4f5c322260a38944aa77ae80573d0a355d1febefb419c5371b7d256a");
const parse=Function(config.slice(config.indexOf("function tsvParse"),config.indexOf("// Apply stylesheet"))+";return tsvParse")();
const interp=Function(eq.slice(eq.indexOf("let interp ="),eq.indexOf("let lowshelf ="))+";return interp")();
const registry=await loadRegistry(async p=>readFileSync(p,"utf8"));
for(const r of registry){
 const y=target(r,[-.8,2,.5,-1,1,0],pilot);
 for(const sep of ["\t",","]){
  const v=parse(renderText(targetGrid,y,sep));assert.equal(v.length,targetGrid.length);
  const actual=interp(targetGrid,v),err=Math.max(...actual.map((a:number[],i:number)=>Math.abs(a[1]-y[i])));
  assert(err<1e-7);console.log(r.family,JSON.stringify(sep),v.length,err);
 }
}
