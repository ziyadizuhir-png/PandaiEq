"""Independent Web Audio cascade check. Run from architecture with Playwright Chromium."""
import csv,sys,subprocess,json
from pathlib import Path
import numpy as np
from playwright.sync_api import sync_playwright
filters=[dict(kind='LS',fc=105,g=3,s=1),dict(kind='PK',fc=300,g=-1.25,q=.8),dict(kind='PK',fc=6000,g=-4,q=6),dict(kind='HS',fc=10000,g=2,s=1)]
script="""async ([fs,bank,hz,Q])=>{
const ctx=new OfflineAudioContext(1,65536,fs);
let src=ctx.createBufferSource(),prev=src,db=hz.map(()=>0);
src.buffer=ctx.createBuffer(1,65536,fs);src.buffer.getChannelData(0)[0]=1;
for(const b of bank){
 const n=new BiquadFilterNode(ctx,{type:({LS:'lowshelf',HS:'highshelf',PK:'peaking'})[b.kind],frequency:b.fc,gain:b.g,Q:b.q??Q});
 const m=new Float32Array(hz.length);
 n.getFrequencyResponse(new Float32Array(hz),m,new Float32Array(hz.length));
 db=db.map((v,i)=>v+20*Math.log10(m[i]));
 prev.connect(n);prev=n;
}
prev.connect(ctx.destination);src.start();
return [db,Array.from((await ctx.startRendering()).getChannelData(0))];
}"""
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page()
    for rate in [44100,48000,96000]:
        bins=np.unique(np.round(np.geomspace(20,20000,1024)*65536/rate).astype(int))
        hz=bins*rate/65536
        js="import {cascade} from './reference_implementations/target.mjs'; const b="+json.dumps(filters)+";console.log(JSON.stringify("+json.dumps(hz.tolist())+".map(f=>cascade(b,f,"+str(rate)+"))))"
        ref=np.array(json.loads(subprocess.check_output(['node','--input-type=module','-e',js])))
        for q in [.4,4]:
            m,ir=page.evaluate(script,[rate,filters,hz.tolist(),q])
            errors=[max(abs(m-ref)),max(abs(20*np.log10(abs(np.fft.rfft(ir)[bins]))-ref))]
            print(browser.version,rate,q,errors)
            assert max(errors)<=.1
    browser.close()
