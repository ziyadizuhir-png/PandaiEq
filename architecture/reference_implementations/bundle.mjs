// Narrow, synthetic conformance vector. Accepts only this fixture's schema subset.
// Production import must also check rights, signed registry and references externally.
import {createHash} from 'node:crypto';
import {strict as assert} from 'node:assert';
import {parse,delta,db,defs} from './target.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const rec=n=>({schema:1,id:'00000000-0000-4000-8000-'+String(n).padStart(12,'0'),at:'2026-12-26T00:00:00Z'});
const refDb=f=>-Math.log2(f/1000)+db({...defs[0],g:3},f)-db({...defs[0],g:3},1000);
const serialize=(hz,db)=>hz.map((f,i)=>f.toFixed(9)+'\t'+db[i].toFixed(8)).join('\n')+'\n';
export function vector(input) {
  const hz=parse(input).map(x=>x[0]);
  const rig={family:'synthetic',fixture:'simulation',calibration:'v1',compensation:'raw'};
  const theta=[.2,2,1,-1,.5,1];
  const curve=(n,db)=>({...rec(n),hz,db,channel:'linked',source:'synthetic',rights:'allowed',hash:sha(serialize(hz,db))});
  const R=curve(1,hz.map(refDb)),P=curve(2,hz.map(f=>delta(f,theta)));
  const T=curve(3,hz.map((_,i)=>R.db[i]+P.db[i]));
  const definitions=['Tilt','Bass','Warmth','Vocals','Clarity','Air'].map((name,j)=>{
    const k=defs[j-1];
    return {...rec(10+j),name,shape:j===0?{kind:'slope'}:k.kind==='PK'?{kind:'PK',q:k.q}:{kind:k.kind,S:k.s},
      fcHz:k?.fc??1000,unit:j?'dB':'dB/oct',range:[[-2,0],[-6,12],[-3,3],[-4,4],[-4,4],[-4,4]][j],
      step:j?.5:.1,initial:j?0:-1,designHz:48000,convention:'RBJ-1'};
  });
  const basis=sha(JSON.stringify(definitions,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0)):v));
  const coverageHz=[20,20000];
  const uncertainty={...rec(4),curve:R.id,ranges:[{hz:coverageHz,usable:false,reason:'fixture'}],reseats:[]};
  const evidence={...rec(5),claim:'A2',url:'../tests/core.mjs',status:'synthetic'};
  const reference={...rec(6),name:'Synthetic',revision:'1',curve:R.id,hash:R.hash,source:'formula v1',rig,
    transforms:[],tiltDbOct:-1,bass:{fcHz:105,gainDb:3,S:1,convention:'RBJ-1'},coverageHz,
    uncertainty:uncertainty.id,rights:'allowed',evidence:[evidence.id],status:'proxy',compatibleRigHashes:[]};
  const profile={...rec(7),revision:'1',reference:reference.id,basis,observations:[],method:'manual',
    theta,mad:null,quality:'unknown',holdouts:[],autoApply:false};
  const target={...rec(8),profile:profile.id,reference:reference.id,rig,basis,designHz:48000,coverageHz,
    anchor:'reference-1k',offsetDb:0,preference:P.id,total:T.id,included:['reference','preference'],
    confidence:'unknown',supportingSessions:[],provenance:'synthetic manual fixture',version:'1'};
  const text=serialize(hz,T.db);
  return {text,bundle:{schema:1,target,profile,reference,transforms:[],uncertainty:[uncertainty],
    definitions,curves:[R,P,T],evidence:[evidence],curveTextHash:sha(text),dependencies:[]}};
}
export function checkVector(json,text){
  const b=JSON.parse(json);
  assert.equal(b.schema,1);
  const {target:t,profile:p,reference:r}=b;
  assert.equal(p.autoApply,false);
  assert.equal(b.curveTextHash,sha(text));
  assert.equal(t.basis,p.basis);
  assert.equal(t.reference,r.id);
  assert.deepEqual(t.rig,r.rig);
  const full=vector(text);
  assert.deepEqual(b,full.bundle);
  const rows=parse(text);
  assert.equal(rows.length,480);
  assert.equal(rows[0][0],20);
  assert.equal(rows.at(-1)[0],20000);
  for(const [f,y] of rows)assert(Math.abs(refDb(f)+delta(f,p.theta)-y)<1e-6);
  return b;
}
