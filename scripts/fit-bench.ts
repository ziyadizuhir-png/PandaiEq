// Measures fit() wall time on representative targets (no hardware claims).
import {fit} from "../src/dsp/optimizer.ts";
import {response, logGrid} from "../src/dsp/biquad.ts";
const f = logGrid(241);
const cases: Record<string, any[]> = {
  bass6: [{kind:"LS",fc:105,s:1,g:6}],
  allMax: [{kind:"LS",fc:105,s:1,g:6},{kind:"PK",fc:300,q:1,g:3},{kind:"PK",fc:800,q:1,g:-3},{kind:"PK",fc:2000,q:1,g:4},{kind:"PK",fc:5000,q:1,g:4},{kind:"HS",fc:10000,s:1,g:4}],
  hi11k: [{kind:"PK",fc:11000,q:2,g:4}],
};
const out: any = {};
for (const [name, bank] of Object.entries(cases)) {
  const d = response(bank, f, 48000);
  const rows = f.map((x,i)=>({f:x,desired:d[i],weight:1,eligible:true,forbidden:false,p:d[i]}));
  const t: number[] = []; let r: any;
  for (let i=0;i<5;i++){ const s=performance.now(); r=fit(rows,rows,{fs:48000,slots:10,mixed:true,budget:6500}); t.push(performance.now()-s); }
  t.sort((a,b)=>a-b);
  out[name]={p50:+t[2].toFixed(0),max:+t[4].toFixed(0),n:r.filters.length,wrms:+r.metrics.wrms.toFixed(4),evals:r.evaluations};
}
console.log(JSON.stringify(out));
