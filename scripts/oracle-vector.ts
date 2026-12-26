import {coefficients, response, phaseDelay, logGrid} from "../src/dsp/biquad.ts";
import {renderPCM} from "../src/audio/offline.ts";
import type {Filter} from "../src/dsp/biquad.ts";
const cases=[];
for(const fs of [44100,48000,96000])for(const bank of [
 [{kind:"PK",fc:23,g:-12,q:.3},{kind:"PK",fc:7000,g:3,q:10}],
 [{kind:"LS",fc:105,g:12,s:.5},{kind:"HS",fc:10000,g:-4,s:1}],
 [{kind:"PK",fc:300,g:2,q:.8},{kind:"LS",fc:80,g:3,s:1},{kind:"HS",fc:18000,g:3,s:.7}]
] as Filter[][]){
 const f=logGrid(2049,20,Math.min(20000,fs/2-1)),x=new Float32Array(8192);x[0]=.1;
 cases.push({fs,bank,f,sos:bank.map(k=>coefficients(k,fs)),db:response(bank,f,fs),phase:phaseDelay(bank,f,fs).phase,pcm:[...renderPCM(x,bank,fs,0).pcm],input:[...x]});
}
console.log(JSON.stringify(cases));
