import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {loadRegistry,compatibility} from "../src/domain/registry.ts";
import {parseFR,interp,aligned} from "../src/domain/fr.ts";
import type {Rig,Measurement} from "../src/domain/fr.ts";
import {compose,initial,pilot,preference,target,targetGrid,renderText,makeProfile,restoreProfile,inspectTextTarget,trainingGrid,validationGrid} from "../src/domain/target.ts";
import {response,coefficients,headroom,quantize,phaseDelay,logGrid,shelfQ} from "../src/dsp/biquad.ts";
import type {Filter} from "../src/dsp/biquad.ts";
import {fit} from "../src/dsp/optimizer.ts";
import {renderPCM} from "../src/audio/offline.ts";
import {RevisionGuard} from "../src/storage/profiles.ts";
const registry=await loadRegistry(p=>readFile(p,"utf8")),r=registry[0];
const rig:Rig={family:"5128",fixture:"test fixture",calibration:"test-1",representation:"raw",baselineHash:null,transformHistory:"raw fixture"};
const m:Measurement={curve:r.curve,rig,model:"synthetic",source:"fixture",channel:"linked",seal:"ok",fit:"test reseat",uncertainty:[]};
const review={referenceId:r.id,hash:r.curve.hash,rig,note:"synthetic same source",personalAttestation:true as const};
const near=(a:number,b:number,t=1e-7)=>assert(Math.abs(a-b)<t,[a,b].join(" "));
test("registry hashes and strict compatibility",async()=>{
 assert.equal(registry.length,2);assert(!compatibility(r,m).eligible);
 assert(compatibility(r,m,review).eligible);assert(!compatibility(registry[1],m,review).eligible);
 assert(!compatibility(r,{...m,rig:null},review).eligible);
 assert(!compatibility(r,{...m,rig:{...rig,calibration:"different"}},review).eligible);
 await assert.rejects(loadRegistry(async p=>(await readFile(p,"utf8"))+(p.endsWith(".txt")?"\n":"")));
});
test("strict parsing, raw preservation, gap and no extrapolation",async()=>{
 for(const bad of ["20 1\n20 2","20 1\n19 2","0 1\n20 2","20 NaN\n21 2","20 1\n21 Infinity","20,1\n21 2","20 1 2 3\n21 2 3 4","20 1\n21 2junk","20 1\n21 1e1000"])await assert.rejects(parseFR(bad));
 const raw="* metadata\nfrequency,raw\n20.0,1\n21,2\n1000,3";
 const c=await parseFR(raw);assert.equal(c.raw,raw);assert.equal(interp(c,100),null);assert.equal(interp(c,2000),null);near(aligned(c,1000)!,0);
});
test("identity and single tilt/bass, immutable target",()=>{
 assert(compose(r,m,initial,pilot,review,trainingGrid()).every(x=>x.desired===0));
 const t=target(r,initial);for(let i=0;i<t.length;i++)near(t[i],aligned(r.curve,targetGrid[i])!);
 const z=[-0.5,2,1,-1,1,1] as const,p=preference(r,z,pilot,[100,1000,10000]);
 const bank=pilot.shapes.map((x,i)=>({...x,g:z[i+1]}));
 const v=response(bank,[100,1000,10000]);p.forEach((x,i)=>near(x,v[i]+.5*Math.log2([100,1000,10000][i]/1000)));
 assert(Object.isFrozen(t));assert.deepEqual(target(r,initial),t);
});
test("six controls and canonical shelves, poles, combined gain",()=>{
 for(let j=0;j<6;j++){const v=[...initial];v[j]+=.5;assert(preference(r,v as any,pilot,[20,105,300,2000,5000,10000]).some(x=>Math.abs(x)>.001))}
 for(const fs of [44100,48000,96000])for(const kind of ["LS","HS"] as const){
 const k={kind,fc:1000,g:6,s:1};near(response([k],[1000],fs)[0],3);near(shelfQ(6,1),Math.SQRT1_2);
 assert(headroom([quantize(k)],fs).poleRadius<1);assert(phaseDelay([k],logGrid(120),fs).delaySeconds.every(Number.isFinite));
 }
 const bank=Array.from({length:10},()=>({kind:"PK",fc:6000,g:3,q:6} as const));near(headroom(bank,48000).peakGainDb,30,1e-5);
 assert.throws(()=>response([...bank,bank[0]],[1000]));assert.throws(()=>coefficients({kind:"LS",fc:100,g:1,s:0},48000));
});
test("portable profile hash, TXT CSV and new measurement",async()=>{
 const p=await makeProfile(r,[-.5,2,1,-1,0,0],pilot),p2=await restoreProfile(JSON.stringify(p),registry);assert.deepEqual(p,p2);
 for(const mutation of [{rigFamily:"711"},{targetHash:"fake"},{referenceHash:"fake"},{autoApply:true},{controls:initial}])await assert.rejects(restoreProfile(JSON.stringify({...p,...mutation}),registry));
 const t=target(r,p.controls),text=renderText(targetGrid,t);assert.equal((await parseFR(text)).hz.length,480);assert.equal((await parseFR(renderText(targetGrid,t,","))).hz.length,480);
 const plain=await inspectTextTarget(text);assert(!plain.eligible);
 const rows=compose(r,m,p.controls,pilot,review,trainingGrid());assert(rows.some(x=>Math.abs(x.desired)>.1));
});
test("bounded dynamic optimizer, draft, identity and local residual",()=>{
 const identity=compose(r,m,initial,pilot,review,trainingGrid()),id=fit(identity,compose(r,m,initial,pilot,review,validationGrid()),{fs:48000,slots:10,mixed:false,budget:100});assert.equal(id.filters.length,0);
 const source:Filter={kind:"PK",fc:1000,g:-4,q:1.2};
 const mk=(n:number)=>logGrid(n).map(f=>({f,desired:response([source],[f])[0],weight:1,eligible:true,forbidden:false,p:0}));
 const a=fit(mk(241),mk(8193),{fs:48000,slots:10,mixed:false,budget:2500});
 assert(a.filters.length<=10&&a.filters.length>0&&a.metrics.wrms<.5&&a.metrics.maxLt8k!<2&&a.feasible);assert.equal(a.status,"draft");
 const b=fit(mk(241),mk(8193),{fs:48000,slots:0,mixed:false,budget:0});assert(!b.triage);assert(b.metrics.max>3);
});
test("deep dip mask and forbidden spill",async()=>{
 const fake=await parseFR(renderText(r.curve.hz,r.curve.db.map((d,i)=>d-12*Math.exp(-(Math.log2(r.curve.hz[i]/1000)**2)*100))));
 const f=compose(r,{...m,curve:fake},initial,pilot,review,trainingGrid());assert(f.some(x=>x.forbidden));assert(f.filter(x=>x.forbidden).every(x=>x.desired<=x.p));
});
test("rollback, stale replies and bounded PCM offline",()=>{
 const g=new RevisionGuard<number>();const a=g.begin(),b=g.begin();assert(!g.commit(a,1));assert(g.commit(b,2));assert.equal(g.rollback(),2);assert(!g.commit(b,3));
 const pcm=new Float32Array(4096);pcm[0]=1;
 const k:Filter={kind:"PK",fc:100,g:3,q:1};const v=renderPCM(pcm,[k],48000);assert(v.samplePeak>0&&!v.playbackAuthorized);
 assert.throws(()=>renderPCM(Float32Array.of(NaN),[],48000));
});

test("explicit immutable response layers and inactive global/calibration",async()=>{
 const {responseLayers}=await import("../src/domain/target.ts");
 const {loadRegistry}=await import("../src/domain/registry.ts");
 const {readFileSync}=await import("node:fs");
 const [r]=await loadRegistry(async p=>readFileSync(p,"utf8"));
 const f=[100,1000,10000],z=[-1,0,0,0,0,0] as const;
 const {pilot}=await import("../src/domain/target.ts");
 const a=responseLayers(r,z,pilot,f);
 assert.deepEqual(a.calibration,[0,0,0]);assert.equal(a.globalTransferActive,false);
 assert(a.personalPreference.every(x=>Math.abs(x)<1e-9));
 assert(Object.isFrozen(a.controls[0]));
});
