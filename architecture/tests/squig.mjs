import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {grid,parse} from '../reference_implementations/target.mjs';
import assert from 'node:assert/strict';
function source(file,hash){
  const text=readFileSync(process.argv[2]+'/'+file,'utf8').trimEnd()+'\n';
  assert.equal(createHash('sha256').update(text).digest('hex'),hash);
  return text;
}
const config=source('config.js','b78895d3eba750eecf097a99f10d20606006457c6ddf9a5cdd91079697325f7c');
const eq=source('equalizer.js','8a2f4d5b4f5c322260a38944aa77ae80573d0a355d1febefb419c5371b7d256a');
// Execute only the two audited pure functions in the pinned local checkout.
const tsvParse=Function(config.slice(config.indexOf('function tsvParse'),config.indexOf('// Apply stylesheet'))+';return tsvParse')();
const interp=Function(eq.slice(eq.indexOf('let interp ='),eq.indexOf('let lowshelf ='))+';return interp')();
const input=readFileSync('benchmarks/Synthetic-v1.txt','utf8');
const original=parse(input);
for(const sep of ['\t',' ', ',']){
 const read=tsvParse(input.replaceAll('\t',sep));
 assert.deepEqual(read,original);
 assert(read.length>=128);
 const output=interp(grid,read);
 const last=output.at(-1);
 assert(last[0]>20000&&last[1]===read.at(-1)[1]);
 const err=Math.max(...output.slice(0,-1).map((v,i)=>Math.abs(v[1]-read[i][1])));
 assert(err<1e-7);
 console.log('PASS',JSON.stringify(sep),read.length,last,err);
}
