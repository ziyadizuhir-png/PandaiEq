"""Run after npm run build and node scripts/serve.mjs. No audible audio."""
from playwright.sync_api import sync_playwright
import json, os, pathlib
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None,args=["--no-sandbox"])
    context=browser.new_context(viewport={"width":390,"height":844})
    page=context.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto("http://127.0.0.1:4173/")
    page.locator("#slider-5").wait_for()
    for w in [320,360,375,390,412,430,1280]:
        page.set_viewport_size({"width":w,"height":844})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.screenshot(path=str(pathlib.Path(__file__).parent/f"runtime-{w}.png"))
    assert not errors,errors
    result=page.evaluate("""async()=>{
      const {coefficients,magnitudePhase,quantize}=await import('/src/dsp/biquad.js');
      const {renderPCM}=await import('/src/audio/offline.js');
      const cases=[];
      for(const fs of [44100,48000,96000]){
       const filters=[{kind:'PK',fc:1500,g:3,q:1.2},{kind:'LS',fc:105,g:5,s:1},{kind:'HS',fc:10000,g:-3,s:1}].map(quantize);
       for(const bank of [...filters.map(f=>[f]),filters]){
        const ctx=new OfflineAudioContext(1,fs,fs),input=ctx.createBuffer(1,fs,fs);
        input.getChannelData(0)[0]=0.1;const src=ctx.createBufferSource();src.buffer=input;
        let last=src,maxDb=0,maxPhase=0;
        for(const f of bank){
         const n=ctx.createBiquadFilter();n.type={PK:'peaking',LS:'lowshelf',HS:'highshelf'}[f.kind];
         n.frequency.value=f.fc;n.gain.value=f.g;if(f.kind==='PK')n.Q.value=f.q;
         const hz=Float32Array.from({length:241},(_,i)=>20*1000**(i/240)),m=new Float32Array(hz.length),ph=new Float32Array(hz.length);
         n.getFrequencyResponse(hz,m,ph);
         hz.forEach((x,i)=>{const [d,a]=magnitudePhase(coefficients(f,fs),x,fs);maxDb=Math.max(maxDb,Math.abs(20*Math.log10(m[i])-d));maxPhase=Math.max(maxPhase,Math.abs(Math.atan2(Math.sin(ph[i]-a),Math.cos(ph[i]-a))))});
         last.connect(n);last=n;
        }
        last.connect(ctx.destination);src.start();const pcm=(await ctx.startRendering()).getChannelData(0);
        const oracle=renderPCM(input.getChannelData(0),bank,fs,0).pcm;let pcmError=0,peak=0;
        pcm.forEach((x,i)=>{pcmError=Math.max(pcmError,Math.abs(x-oracle[i]));peak=Math.max(peak,Math.abs(x))});
        cases.push({fs,types:bank.map(x=>x.kind),maxDb,maxPhase,pcmError,peak});
       }
      }return cases;
    }""")
    print(json.dumps(result,indent=2))
    for r in result:
        assert r["maxDb"]<=.1 and r["maxPhase"]<=.02 and r["pcmError"]<=1e-4
    page.evaluate("navigator.serviceWorker.ready")
    page.reload();page.locator("#slider-5").wait_for()
    context.set_offline(True);page.reload();page.locator("#slider-5").wait_for()
    assert not errors,errors
    browser.close()
