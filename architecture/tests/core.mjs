import {grid,db,defs,compose,parse,contrast,cascade,delta} from '../reference_implementations/target.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const R={rig:'fixture',anchor:'v1',value:f=>-Math.log2(f/1000)+db({...defs[0],g:3},f)};
const zero=Array(6).fill(0),z=[.2,2,1,-1,.5,1], C={id:'c',kind:'PK',fc:6000,q:6,g:-4};
const a=compose(R,R,zero),b=compose(R,R,z),on=compose(R,R,z,[C]);
const near=(x,y,t=1e-8)=>assert(Math.abs(x-y)<t,[x,y]);
for(let i=0;i<grid.length;i++){
  near(a[i].desired,0);
  near(b[i].desired,delta(grid[i],z));
  near(on[i].desired-b[i].desired,db(C,grid[i]));
  near(on[i].target,b[i].target);
}
assert.throws(()=>compose(R,{...R,rig:'other'},z));
assert.throws(()=>compose(R,R,z,[C,C]));
assert.throws(()=>compose(R,R,z,[{...C,g:1}]));
assert.throws(()=>db({...defs[0],q:.707,g:1},50));
assert.throws(()=>cascade(Array(11).fill(C),100));
assert.throws(()=>parse('20\t1\n20\t2'));
assert.throws(()=>parse('20\t1\n30\tNaN'));
near(cascade([{...C,g:3,q:1},C],6000),-1);
near(contrast([1,2],[3,3]),0);
near(contrast([1,2],[1,4]),contrast([1,2],[11,14]));
assert.equal(contrast([0],[0]),null);
const bank=Array(10).fill({...C,g:3});
near(cascade(bank,6000),30);
const rows=[];
for(const fc of [80,105,125]){
  const filter={...defs[0],fc,g:6};
  near(db(filter,fc),3);
  rows.push([fc,...[50,105,200,300].map(f=>db(filter,f))]);
}
console.log('Bass +6 dB at 50,105,200,300 Hz',rows);
const fixture=b.filter(x=>x.f<20000).concat([{f:20000,target:R.value(20000)+delta(20000,z)}]);
for(const sep of ['\t',',']){
  const txt=fixture.map(x=>x.f.toFixed(9)+sep+x.target.toFixed(8)).join('\n')+'\n';
  const pairs=parse(txt,sep);
  pairs.forEach(([f,y],i)=>{near(f,fixture[i].f); near(y,fixture[i].target)});
  if(sep==='\t')fs.writeFileSync('benchmarks/Synthetic-v1.txt',txt);
}
const original={version:1,z,curve:fixture},restored=JSON.parse(JSON.stringify(original));
assert.deepEqual(original,restored);
const lines=fs.readFileSync('../research/data/basis.csv','utf8').trim().split('\n').slice(1);
let max=0;
for(const line of lines){
  const [f,t,...g]=line.split(',').map(Number);
  defs.forEach((k,i)=>max=Math.max(max,Math.abs(db({...k,g:1},f)-g[i])));
}
assert(max<1e-6);
console.log('PASS. CSV basis max dB',max,'rows',fixture.length);
