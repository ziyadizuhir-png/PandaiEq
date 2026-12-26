// Synthetic reference harness only. No audio output or filesystem access.
import assert from "node:assert/strict";
export const grid = [20];
while (grid.at(-1)<20000) grid.push(grid.at(-1)*2**(1/48));
Object.freeze(grid);
export function coefficients({kind,fc,g,q,s},fs) {
  assert([fc,g,fs].every(Number.isFinite) && fc>0 && fc<fs/2);
  const A=10**(g/40), w=2*Math.PI*fc/fs, c=Math.cos(w);
  let b;
  if(kind==="PK"){
    assert(Number.isFinite(q)&&q>0&&s===undefined);
    const h=Math.sin(w)/(2*q);
    b=[1+h*A,-2*c,1-h*A,1+h/A,-2*c,1-h/A];
  } else {
    assert(["LS","HS"].includes(kind)&&s>0&&s<=1&&q===undefined);
    const t=kind==="LS"?1:-1, u=A+1,v=A-1;
    const d=Math.sqrt(A)*Math.sin(w)*Math.sqrt((A+1/A)*(1/s-1)+2);
    b=[A*(u-t*v*c+d),2*t*A*(v-t*u*c),A*(u-t*v*c-d),u+t*v*c+d,-2*t*(v+t*u*c),u+t*v*c-d];
  }
  const a=b.map(x=>x/b[3]);
  assert(a.every(Number.isFinite)&&Math.abs(a[5])<1&&1+a[4]+a[5]>0&&1-a[4]+a[5]>0);
  return a;
}
export function db(filter,f,fs=48000){
  const a=coefficients(filter,fs),w=2*Math.PI*f/fs;
  const amp=i=>Math.hypot((a[i]+a[i+2])*Math.cos(w)+a[i+1],(a[i]-a[i+2])*Math.sin(w));
  return 20*Math.log10(amp(0)/amp(3));
}
export const defs=[{kind:'LS',fc:105,s:1},{kind:'PK',fc:300,q:.8},{kind:'PK',fc:2000,q:.8},{kind:'PK',fc:5000,q:1},{kind:'HS',fc:10000,s:1}];
export function delta(f,z){
  assert(z.length===6&&z.every(Number.isFinite));
  return z[0]*Math.log2(f/1000)+defs.reduce((a,b,j)=>a+db({...b,g:z[j+1]},f),0);
}
export function compose(R,M,z,cal=[],mask=()=>true){
  assert(R.rig && R.rig!=='unknown' && R.rig===M.rig && R.anchor && M.anchor===R.anchor);
  assert(new Set(cal.map(x=>x.id)).size===cal.length&&cal.every(x=>x.id&&x.g<=0&&x.kind==='PK'));
  return grid.map(f=>{
    const target=R.value(f)+delta(f,z);
    const desired=mask(f)?target-M.value(f)+cal.reduce((a,k)=>a+db(k,f),0):null;
    assert(Number.isFinite(target)&&(desired===null||Number.isFinite(desired)));
    return {f,target,desired};
  });
}
export function cascade(bank,f,fs=48000){
  assert(bank.length<=10);
  return bank.reduce((v,b)=>v+db(b,f,fs),0);
}
export function contrast(power,h){
  assert(power.length===h.length&&power.every(p=>Number.isFinite(p)&&p>=0)&&h.every(Number.isFinite));
  const total=power.reduce((a,b)=>a+b,0);
  if(!total)return null;
  const avg=x=>power.reduce((a,p,i)=>a+p*x[i],0)/total;
  const mean=avg(h);
  return Math.sqrt(avg(h.map(v=>(v-mean)**2)));
}
export function parse(text,sep='\t'){
  let last=0;
  const a=text.trim().split(/\r?\n/).map(line=>{
    let row=line.split(sep);
    assert(row.length===2&&row.every(v=>/^-?\d+(\.\d+)?$/.test(v)));
    const [f,g]=row.map(Number);
    assert(f>last&&[f,g].every(Number.isFinite));
    last=f;
    return [f,g];
  });
  assert(a.length>=2);
  return a;
}
