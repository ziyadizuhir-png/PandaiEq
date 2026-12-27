"""Browser CI. Synthetic fixtures only, offline and positively identified silent sink."""
import io, json, os, pathlib, time, traceback, wave, struct
import numpy as np
from scipy.signal import sosfreqz,sosfilt,resample_poly
from playwright.sync_api import sync_playwright, expect

BASE="http://127.0.0.1:4173"
HERE=pathlib.Path(__file__).resolve().parent
OUT=pathlib.Path(os.getenv("PANDAI_ARTIFACTS",str(HERE/"artifacts")))
OUT.mkdir(parents=True,exist_ok=True)
ROOT=HERE.parents[1]
report={}
def summary(x):
    print("PANDAI_RESULT "+json.dumps(x,allow_nan=False),flush=True)
def mark(label,fn,browser):
    ctx=browser.new_context(viewport={"width":390,"height":844},accept_downloads=True,has_touch=label=="touch_keyboard",is_mobile=label=="touch_keyboard")
    page=ctx.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    try:
        result=fn(page,ctx) or {}
        assert not errors,errors
        report[label]={"status":"PASS",**result}
    except Exception as e:
        report[label]={"status":"FAIL","error":str(e),"pageErrors":errors}
        traceback.print_exc()
        try:page.screenshot(path=str(OUT/(label+"-failure.png")),full_page=True)
        except Exception:pass
    finally:ctx.close()
    summary({label:report[label]})
def load(p):
    t=time.perf_counter();p.goto(BASE+"/");p.locator("html[data-ready=true]").wait_for(timeout=15000,state="attached")
    return (time.perf_counter()-t)*1000
def go(p,name):
    p.locator("nav [data-go='"+name+"']").click()
    expect(p.locator("#"+name)).to_be_visible()
def fixture(family):
    return (ROOT/"references/jm1-df-pilot-v1"/f"jm1-df-{family}-tilt-n1-b105-p2.txt").read_bytes()
def import_iem(p,name,family,reviewed=True,mismatch=False):
    go(p,"iems");p.locator("#iems [data-go='import']").first.click()
    p.locator("#model").fill(name);p.locator("#fr").set_input_files({"name":"synthetic.txt","mimeType":"text/plain","buffer":fixture(family)})
    p.locator("#rig").select_option(family if reviewed or mismatch else "")
    if not p.locator("#import-form details").evaluate("e=>e.open"):p.locator("#import-form details summary").click()
    if mismatch:p.locator("#reference").select_option("jm1-df-pilot-v1-"+("711" if family=="5128" else "5128"))
    else:p.locator("#reference").select_option("jm1-df-pilot-v1-"+family)
    p.locator("#source").fill("SYNTHETIC CI fixture; pilot bytes reused")
    p.locator("#units").select_option("Hz-dB")
    if reviewed or mismatch:
        for field in ["env-standard","env-simulator","env-pinna","env-database","env-procedure","env-operator","env-smoothing","env-level","fixture","cal-ver","transform","fit-note"]:
            p.locator("#"+field).fill("synthetic CI "+field)
        p.locator("#seal").select_option("ok")
        p.locator("#evidence").fill("Automated test only; no actual owner review or measured rig.")
        p.locator("#attest").check()
    p.locator("#import-form [type=submit]").click()
    expect(p.locator("#current")).to_have_text(name,timeout=15000)
    expect(p.locator("#tune")).to_be_visible()
    if reviewed and not mismatch:expect(p.locator("#fit")).to_be_enabled()
    else:expect(p.locator("#fit")).to_be_disabled()
def set_slider(p,i,value):
    p.locator("#slider-"+str(i)).evaluate("(e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}))}",value)
def fit_wait(p):
    # Read the status and diagnostics atomically; a scheduled fit may invalidate
    # the previous result between two independent browser round trips.
    return p.wait_for_function("""()=>{if(!document.querySelector('#tune-status').textContent.startsWith('Draf numerik'))return false;
      try{return JSON.parse(document.querySelector('#diag').textContent)}catch{return false}}""",timeout=35000).json_value()
def download(p,selector):
    with p.expect_download() as info:p.locator(selector).click()
    d=info.value
    return pathlib.Path(d.path()).read_bytes(),d.suggested_filename
def answer(p,value):
    p.once("dialog",lambda d:d.accept(value) if d.type=="prompt" else d.accept())
def open_details(p,sel):
    p.locator(sel).evaluate("e=>{e.open=true}")
def save_sound(p,value):
    p.locator("#revision").click()
    dlg=p.locator("dialog.app-dialog")
    expect(dlg).to_be_visible()
    dlg.locator("input[type=text]").fill(value)
    dlg.locator("button[type=submit]").click()

def dsp(p,ctx):
    load(p)
    x=p.evaluate((HERE/"browser-dsp.js").read_text())
    vals=[]
    for c in x["cases"]:
        _,h=sosfreqz(c["sos"],worN=c["hz"],fs=c["fs"])
        d=float(np.max(np.abs(20*np.log10(abs(h))-c["db"])))
        a=float(np.max(np.abs(np.angle(np.exp(1j*(np.angle(h)-c["phase"]))))))
        inp=np.zeros(len(c["pcm"]));inp[0]=np.float32(.1)
        m=float(np.max(np.abs(sosfilt(c["sos"],inp)-c["pcm"])))
        vals.append({**{k:v for k,v in c.items() if k not in ("sos","hz","db","phase","pcm")},"scipyDb":d,"scipyPhase":a,"scipyPCM":m})
    stress=[]
    for c in x["stress"]:
        proxy=float(np.max(np.abs(resample_poly(c["pcm"],8,1))))
        stress.append({**{k:v for k,v in c.items() if k!="pcm"},"oversampled8xProxy":proxy})
    transitions=[]
    for c in x["transitions"]:
        proxy=float(np.max(np.abs(resample_poly(c["pcm"],8,1))))
        transitions.append({**{k:v for k,v in c.items() if k!="pcm"},"oversampled8xProxy":proxy})
    evidence={"cases":vals,"stress":stress,"transitions":transitions,"proxyNotCertifiedTruePeak":True}
    (OUT/"dsp-metrics.json").write_text(json.dumps(evidence,indent=2))
    for c in vals:assert max(c["maxDb"],c["scipyDb"])<=.1 and max(c["maxPhase"],c["scipyPhase"])<=.02 and max(c["pcmError"],c["scipyPCM"])<=1e-4,c
    for c in stress:assert c["peak"]<=c["sampleBound"]+1e-5 and c["oversampled8xProxy"]<.5 and c["stereoError"]<=1e-6,c
    for c in transitions:assert max(abs(c[k]) for k in ["aEnd","aStart","bStart","bEnd"])<=1e-5 and c["oversampled8xProxy"]<.5,c
    return {"staticCases":len(vals),"stressCases":len(stress),"transitionCases":len(transitions),
      "maxDb":max(max(c["maxDb"],c["scipyDb"]) for c in vals),"maxPhase":max(max(c["maxPhase"],c["scipyPhase"]) for c in vals),"maxPCM":max(max(c["pcmError"],c["scipyPCM"]) for c in vals),
      "stressPeak":max(c["peak"] for c in stress),"stressOversampled8xProxy":max(c["oversampled8xProxy"] for c in stress),
      "transitionOversampled8xProxy":max(c["oversampled8xProxy"] for c in transitions),"proxyNotCertifiedTruePeak":True}

def viewport(p,ctx):
    start=load(p);samples=[]
    for w in [320,360,375,390,412,430,1280]:
        p.set_viewport_size({"width":w,"height":844})
        for name in ["tune","iems","sound"]:
            go(p,name)
            assert p.evaluate("document.documentElement.scrollWidth <= innerWidth"),(w,name)
            p.screenshot(path=str(OUT/f"runtime-{w}-{name}.png"),full_page=True)
        go(p,"tune")
        assert p.locator("#slider-0").get_attribute("aria-label")=="Master Tilt"
        for selector in ["#slider-0","#slider-5","#dock nav button"]:
            for el in p.locator(selector).all():
                b=el.bounding_box(); assert b and b["height"]>=40,(w,selector,b)
        # Fixed dock may cover content during scroll, but last action must be reachable.
        p.evaluate("window.scrollTo(0,document.documentElement.scrollHeight)")
        assert p.locator("#tune [data-go='diagnostics']").bounding_box()["y"]+p.locator("#tune [data-go='diagnostics']").bounding_box()["height"]<=p.locator("#dock").bounding_box()["y"],w
        p.evaluate("window.scrollTo(0,0)")
        samples.append(w)
    p.locator("#theme").click()
    expect(p.locator("html")).to_have_attribute("data-theme","light")
    return {"widths":samples,"pages":3,"startupMs":start,"minTestedControlHeightCssPx":40,"physicalPhone":False}

def ui_storage(p,ctx):
    start=load(p)
    import_iem(p,"CI unknown","5128",False)
    import_iem(p,"CI mismatch","5128",True,True)
    import_iem(p,"CI native 5128","5128")
    p.locator("#fit").click();d=fit_wait(p)
    assert d["authorized"] is False and len(d["filters"])<=10
    # edit with fit in flight; another edit must invalidate the first result.
    t=time.perf_counter();set_slider(p,1,1);set_slider(p,2,.5);set_slider(p,3,-1)
    d=fit_wait(p);assert d["controls"]==[-1,1,.5,-1,0,0,0] and len(d["filters"])<=10
    fit_ms=(time.perf_counter()-t)*1000
    expect(p.locator("#graph path")).to_have_count(2)
    p.locator("#saveTune").click()
    expect(p.locator("#toast")).to_contain_text("Saved locally")
    go(p,"sound");save_sound(p,"CI manual sound")
    expect(p.locator("#revisions")).to_contain_text("CI manual sound")
    p.reload();p.locator("html[data-ready=true]").wait_for(state="attached");go(p,"iems")
    expect(p.locator("#iem-list")).to_contain_text("CI native 5128")
    p.locator(".record").filter(has_text="CI native 5128").get_by_text("Tune",exact=True).click()
    expect(p.locator("#slider-1")).to_have_value("1")
    go(p,"sound");p.locator("#revisions .record").filter(has_text="CI manual sound").get_by_text("Restore revision").click()
    p.locator("#sound [data-go='export']").click();txt,name=download(p,"#txt")
    assert len(txt.strip().splitlines())==480 and "5128" in name
    js,_=download(p,"#json");profile=json.loads(js)
    assert profile["profile"]["controls"]==[-1,1,.5,-1,0,0,0] and profile["autoApply"] is False
    go(p,"sound");open_details(p,"#sound-advanced");p.locator("#sound [data-go='backup']").click();backup,_=download(p,"#backup-json")
    assert len(json.loads(backup)["items"])==3 and len(json.loads(backup)["sounds"])==1
    go(p,"iems");answer(p,"");p.locator(".record").filter(has_text="CI unknown").get_by_text("Delete",exact=True).click()
    expect(p.locator("#iem-list")).not_to_contain_text("CI unknown")
    go(p,"sound");open_details(p,"#sound-advanced");p.locator("#sound [data-go='backup']").click();answer(p,"")
    p.locator("#restore-file").set_input_files({"name":"synthetic-backup.json","mimeType":"application/json","buffer":backup})
    expect(p.locator("#restore-status")).to_contain_text("Restored locally")
    go(p,"iems");expect(p.locator("#iem-list")).to_contain_text("CI unknown")
    # CAS conflict uses actual IDB transaction. Snapshot remains unchanged.
    cas=p.evaluate("""async()=>{const {readLibrary,writeLibrary}=await import('/src/storage/profiles.js');const r=await readLibrary();let failed=false;try{await writeLibrary({...r,revision:'bad'},'wrong')}catch(e){failed=true}return failed&&JSON.stringify(await readLibrary())===JSON.stringify(r)}""")
    assert cas
    # Deliberately edit items[0].notes in IndexedDB and verify fail-closed recovery + no overwrite on import.
    before_edit=p.evaluate("""async()=>{const {readLibrary,writeLibrary}=await import('/src/storage/profiles.js');const r=await readLibrary();const edited=structuredClone(r);edited.items[0].notes='CORRUPT_EDIT_TEST';await writeLibrary(edited,r.revision);return {count:edited.items.length,models:edited.items.map(x=>x.measurement.model),revision:edited.revision}}""")
    p.reload();p.locator("html[data-ready=true]").wait_for(state="attached")
    expect(p.locator("#toast")).to_contain_text("Library integrity mismatch")
    go(p,"iems");expect(p.locator("#iem-list")).not_to_contain_text("CI native 5128")
    expect(p.locator("#library-recovery")).to_contain_text("mod baca sahaja")
    raw_data,_=download(p,"#export-raw-library")
    raw_json=json.loads(raw_data)
    assert len(raw_json["raw"]["items"])==before_edit["count"] and raw_json["raw"]["items"][0]["notes"]=="CORRUPT_EDIT_TEST"
    go(p,"iems");p.locator("#iems [data-go='import']").first.click()
    p.locator("#model").fill("CI after corrupt");p.locator("#fr").set_input_files({"name":"synthetic.txt","mimeType":"text/plain","buffer":fixture("5128")})
    p.locator("#rig").select_option("5128");p.locator("#import-form [type=submit]").click()
    expect(p.locator("#import-status")).to_contain_text("disekat")
    after_attempt=p.evaluate("""async()=>{const {readLibrary}=await import('/src/storage/profiles.js');const r=await readLibrary();return {count:r.items.length,models:r.items.map(x=>x.measurement.model),notes:r.items[0].notes,revision:r.revision}}""")
    assert after_attempt["count"]==before_edit["count"] and after_attempt["revision"]==before_edit["revision"] and after_attempt["notes"]=="CORRUPT_EDIT_TEST" and "CI after corrupt" not in after_attempt["models"],after_attempt
    return {"startupMs":start,"debouncedFitMs":fit_ms,"unknownAndMismatchBlocked":True,"savedRestoredDeleted":True,"backupRestore":True,"transactionCAS":True,"corruptionDetected":True,"corruptNoOverwrite":True,"rawRecoveryExport":True,"quotaNotExecuted":True}

def migration(p,ctx):
    # Seed an actual v1 database before app boot on the same origin.
    p.goto(BASE+"/manifest.webmanifest")
    p.evaluate("""async()=>{const {loadRegistry}=await import('/src/domain/registry.js'); const {makeProfile,initial,pilot}=await import('/src/domain/target.js');const refs=await loadRegistry(async path=>(await fetch('/'+path)).text());const v=await makeProfile(refs[0],initial,pilot);await new Promise((ok,no)=>{const r=indexedDB.open('pandai-eq-personal',1);r.onupgradeneeded=()=>r.result.createObjectStore('snapshots');r.onerror=()=>no(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('snapshots','readwrite'),s=tx.objectStore('snapshots');s.put({schema:1,profile:v,notes:'CI legacy',sessions:[]},v.id);s.put(v.id,'active');tx.oncomplete=()=>{db.close();ok()};tx.onerror=()=>no(tx.error)}})}""")
    load(p);go(p,"sound");expect(p.locator("#revisions")).to_contain_text("Legacy profile")
    res=p.evaluate("""async()=>{const {readActive,readLibrary}=await import('/src/storage/profiles.js');const a=await readActive(),r=await readLibrary();return {old:a.notes,anchor:r.sounds[0].anchor,items:r.items.length}}""")
    assert res=={"old":"CI legacy","anchor":None,"items":0},res
    return {"v1ToV2":True,"legacyPreserved":True,"unknownAnchor":True}

def portability_audio(p,ctx):
    load(p);import_iem(p,"CI 5128","5128");go(p,"sound")
    save_sound(p,"CI source");expect(p.locator("#revisions")).to_contain_text("CI source")
    import_iem(p,"CI 711","711");go(p,"sound")
    p.locator("#revisions .record").filter(has_text="CI source").get_by_text("Restore revision").click()
    open_details(p,"#sound-advanced");p.locator("#project-dest").select_option(label="CI 711 · jm1-df-pilot-v1-711")
    p.locator("#project").click();expect(p.locator("#toast")).to_contain_text("consent")
    p.locator("#project-consent").check();p.locator("#project").click()
    expect(p.locator("#project-status")).to_contain_text("Experimental target")
    expect(p.locator("#project-export")).to_be_enabled()
    # WAV is a short generated silence fixture, no music or external media.
    buf=io.BytesIO()
    with wave.open(buf,"wb") as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(48000);f.writeframes(bytes(48000*2))
    go(p,"tune");p.locator("#dock [data-go='listen']").click()
    t=time.perf_counter();p.locator("#music").set_input_files({"name":"CI-silence.wav","mimeType":"audio/wav","buffer":buf.getvalue()})
    expect(p.locator("#track-label")).to_contain_text("1.00 s")
    decode_ms=(time.perf_counter()-t)*1000
    expect(p.locator("#play-owner")).to_be_enabled()
    expect(p.locator("#player-sub")).to_contain_text("Muted")
    assert p.locator("#player-sub").get_attribute("data-source-starts")=="0"
    expect(p.locator("#ab-a")).to_be_disabled()
    p.locator("#loop-start").evaluate("(e)=>{e.value='.6';e.dispatchEvent(new Event('input'))}")
    p.locator("#lock-loop").click();expect(p.locator("#loop-start")).to_be_disabled()
    return {"experimentalProjection":True,"decodedSilenceMs":decode_ms,"directPlayAvailable":True,"noAutoplay":True,"loopMarkersLocked":True}

def touch_keyboard(p,ctx):
    load(p)
    controls=["Master Tilt","Bass","Warmth","Mid Body","Vocals","Clarity","Air"]
    defaults=["-1","0","0","0","0","0","0"]
    expect(p.locator("#slider-0")).to_have_value("-1")
    assert abs(float(p.locator("#slider-1").evaluate("e=>e.parentElement.style.getPropertyValue('--zero-ratio')"))-1/3)<1e-10
    for i,name in enumerate(controls):
        slider=p.locator("#slider-"+str(i))
        expect(slider).to_have_attribute("aria-label",name)
        slider.focus();slider.press("ArrowRight")
        v=-.9 if i==0 else .5
        assert float(slider.input_value())==v
    expect(p.locator("#value-0")).to_have_text("-0.9 dB/oct")
    p.locator("#value-1").tap()
    p.get_by_role("button",name="Bass +",exact=True).tap()
    expect(p.locator("#slider-1")).to_have_value("1")
    p.get_by_role("button",name="Bass Reset",exact=True).tap()
    expect(p.locator("#slider-1")).to_have_value("0")
    p.locator("#reset").tap()
    for i,v in enumerate(defaults):expect(p.locator("#slider-"+str(i))).to_have_value(v)
    p.locator("#undo").tap();expect(p.locator("#slider-5")).to_have_value("0.5")
    p.locator("#expand").tap();expect(p.locator("#expand")).to_have_attribute("aria-expanded","true")
    p.locator("#expand").tap()
    p.locator("#theme").tap();expect(p.locator("html")).to_have_attribute("data-theme","light")
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    p.screenshot(path=str(OUT/"runtime-touch-light.png"),full_page=True)
    return {"controls":7,"arrowKeys":True,"precisionTap":True,"asymmetricBass":True,"resetUndo":True,"lightTheme":True,"emulatedTouch":True,"screenReaderNotExecuted":True}

def performance(p,ctx):
    startup=[load(p) for _ in range(10)]
    import_iem(p,"CI perf","5128")
    graph=[]
    for i in range(20):
        graph.append(p.evaluate("""v=>{const t=performance.now();const e=document.querySelector('#slider-1');e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));return performance.now()-t}""", (i%7)*.5))
    fits=[]
    for i in range(10):
        t=time.perf_counter();set_slider(p,2,(i%5)*.5);p.locator("#fit").click();d=fit_wait(p)
        assert d["controls"][2]==(i%5)*.5 and len(d["filters"])<=10
        fits.append((time.perf_counter()-t)*1000)
    decode=[]
    go(p,"tune");p.locator("#dock [data-go='listen']").click()
    for i in range(10):
        buf=io.BytesIO()
        with wave.open(buf,"wb") as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(48000);f.writeframes(bytes((48000+i*480)*2))
        t=time.perf_counter();p.locator("#music").set_input_files({"name":f"CI-{i}.wav","mimeType":"audio/wav","buffer":buf.getvalue()})
        expect(p.locator("#track-label")).to_contain_text(f"CI-{i}.wav")
        decode.append((time.perf_counter()-t)*1000)
    def stats(v):
        return {"n":len(v),"p50ms":float(np.percentile(v,50)),"p95ms":float(np.percentile(v,95))}
    # Includes Playwright round-trips/waits except graph synchronous dispatch.
    return {"startup":stats(startup),"graphDispatch":stats(graph),"fitButtonToResult":stats(fits),"decodeFileToLabel":stats(decode),"fixture":"synthetic pilot curve, short silent WAV","desktopEmulation":True}

def target_import(p,ctx):
    load(p);import_iem(p,"CI native source","5128")
    set_slider(p,1,2);go(p,"sound");p.locator("#sound [data-go='export']").click()
    profile,_=download(p,"#json");txt,_=download(p,"#txt")
    go(p,"sound")
    open_details(p,"#sound-advanced");p.locator("#target-text").set_input_files({"name":"CI-target.txt","mimeType":"text/plain","buffer":txt})
    expect(p.locator("#target-text-status")).to_contain_text("graph only")
    expect(p.locator("#sound-graph path")).to_have_count(1)
    open_details(p,"#sound-advanced");p.locator("#sound [data-go='backup']").click()
    p.locator("#restore-file").set_input_files({"name":"CI-profile.json","mimeType":"application/json","buffer":profile})
    expect(p.locator("#restore-status")).to_contain_text("Restored locally")
    go(p,"sound");expect(p.locator("#revisions")).to_contain_text("Imported manual preference")
    import_iem(p,"CI native destination","5128")
    go(p,"sound");p.locator("#revisions .record").filter(has_text="Imported manual preference").get_by_text("Restore revision").click()
    go(p,"iems");answer(p,"")
    p.locator(".record").filter(has_text="CI native destination").get_by_text("Apply saved My Sound").click()
    expect(p.locator("#slider-1")).to_have_value("2")
    p.locator("#fit").click();d=fit_wait(p)
    assert d["authorized"] is False and d["controls"][1]==2 and len(d["filters"])<=10
    return {"unannotatedGraphOnly":True,"profileRoundtrip":True,"explicitNativeTargetDraft":True}

def calibration_workflow(p,ctx):
    load(p);import_iem(p,"Synthetic calibration unit","5128")
    p.locator("#fit").click();base=fit_wait(p)
    assert base["triage"] and base["authorized"] is False
    p.locator("#tune [data-go=calibration]").click();p.locator("#prep").check();p.locator("#enter-sweep").click()
    p.locator("#manual").click();p.locator("#freq-input").fill("3000");p.locator("#freq-input").dispatch_event("change")
    p.locator("[data-mark=Peak]").click();p.locator("#sweep [data-go=markers]").click()
    p.locator("#refine").click()
    for id,v in [("lower","2400"),("center","3000"),("upper","3700")]:p.locator("#"+id).fill(v)
    p.locator("#cut").evaluate("e=>{e.value=-2;e.dispatchEvent(new Event('input'))}")
    p.locator("#repeat").click();p.locator("#repeat-cut").fill("-1.5");p.locator("#reseat").check()
    p.locator("#compare-brackets").click();expect(p.locator("#repeat-outcome")).to_contain_text("owner experimental")
    p.locator("#calmusic [data-go=calresult]").click();p.locator("#save-cal-draft").click()
    expect(p.locator("#cal-saved")).to_contain_text("experimental calibration draft")
    p.locator("#cal-saved").get_by_text("Preview paired fit").click()
    d=fit_wait(p);expect(p.locator("#cal-preview-status")).to_contain_text("NOT applied")
    assert d["filters"]==base["filters"]
    set_slider(p,1,.5);fit_wait(p);expect(p.locator("#cal-preview-status")).to_contain_text("NOT applied")
    p.reload();p.locator("html[data-ready=true]").wait_for(state="attached");go(p,"iems")
    p.locator(".record").filter(has_text="Synthetic calibration unit").get_by_text("Tune",exact=True).click()
    p.locator("#tune [data-go=calibration]").click();expect(p.locator("#cal-saved")).to_contain_text("experimental calibration draft")
    p.screenshot(path=str(OUT/"calibration-silent.png"),full_page=True)
    return {"savedRestored":True,"pairedPreviewOnly":True,"noAutomaticTone":True,"subjectiveValidation":False}

def smart_listening(p,ctx):
    p.add_init_script("""(() => {const Native=window.AudioContext;window.AudioContext=class extends Native {constructor(opts={}){super({...opts,sinkId:{type:"none"}});if(this.sinkId?.type!=="none")throw Error("No silent sink")}}})()""")
    load(p);import_iem(p,"Synthetic segment test","5128");p.locator("#fit").click();fit_wait(p)
    p.locator("#dock [data-go=listen]").click()
    fs=48000;t=np.arange(fs*24)/fs
    # Synthetic analysis tones, no music or physical output. Quieter broadband
    # segments compete with louder narrow-band signals and silence.
    x=np.where(t<6,.65*np.sin(2*np.pi*300*t),np.where(t<18,.15*(np.sin(2*np.pi*300*t)+np.sin(2*np.pi*2000*t)),0))
    buf=io.BytesIO()
    with wave.open(buf,"wb") as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(fs);f.writeframes((x*32767).astype("<i2").tobytes())
    p.locator("#music").set_input_files({"name":"synthetic-spectrum.wav","mimeType":"audio/wav","buffer":buf.getvalue()})
    expect(p.locator("#track-label")).to_contain_text("24.00 s")
    expect(p.locator("#smart-metrics")).to_have_text("");expect(p.locator("#suggest")).to_be_enabled()
    p.locator("#smart-control").select_option("Warmth");p.locator("#smart-duration").select_option("6")
    # Cancellation in same browser task before any worker reply can be handled.
    p.evaluate("()=>{document.querySelector('#suggest').click();document.querySelector('#smart-cancel').click()}")
    expect(p.locator("#smart-copy")).to_contain_text("Cancelled");expect(p.locator("#accept-loop")).to_be_disabled()
    start=time.perf_counter();p.locator("#suggest").click()
    expect(p.locator("#smart-copy")).to_contain_text("local ranking",timeout=35000)
    elapsed=(time.perf_counter()-start)*1000;metrics=p.locator("#smart-metrics").inner_text()
    expect(p.locator("#accept-loop")).to_be_enabled()
    # Suggested loop never applied until explicitly accepted.
    expect(p.locator("#loop-start")).to_have_value("0")
    p.locator("#accept-loop").click();locked=p.locator("#loop-status").inner_text()
    p.locator("#play-owner").click();expect(p.locator("#player-sub")).to_contain_text("Applied EQ",timeout=45000)
    expect(p.locator("#loop-mode-label")).to_contain_text("Smart Loop · excerpt active")
    p.locator("#dock-stop").click()
    expect(p.locator("#loop-start")).to_be_disabled();expect(p.locator("#accept-loop")).to_be_disabled()
    p.locator("#suggest").click();expect(p.locator("#smart-copy")).to_contain_text("current loop locked",timeout=35000)
    assert p.locator("#loop-status").inner_text()==locked
    p.locator("#keep-loop").click();assert p.locator("#loop-status").inner_text()==locked
    p.locator("#lock-loop").click();expect(p.locator("#loop-start")).to_be_enabled()
    # An edit while a recommendation is in progress invalidates the result.
    p.evaluate("()=>{document.querySelector('#suggest').click();const s=document.querySelector('#slider-1');s.value=1;s.dispatchEvent(new Event('input',{bubbles:true}))}")
    expect(p.locator("#accept-loop")).to_be_disabled()
    p.locator("#dock [data-go=tune]").click();fit_wait(p)
    p.locator("#dock [data-go=listen]").click();expect(p.locator("#accept-loop")).to_be_disabled()
    p.screenshot(path=str(OUT/"smart-listening-silent.png"),full_page=True)
    return {"elapsedMs":elapsed,"metrics":metrics,"cancelAndStale":True,"manualLockPreserved":True,"synthetic":True,"ownerListening":False}

def master_workflow(p,ctx):
    load(p);import_iem(p,"CI WP17 native","5128");p.locator("#fit").click();fit_wait(p)
    set_slider(p,2,1.5);d=fit_wait(p)
    assert d["realized"]["bankHash"] and d["realized"]["basisVersion"]=="tune-seven-v1"
    expect(p.locator("#realized-status")).to_contain_text("Realized delta")
    go(p,"sound");p.locator("#device-group").fill("CI synthetic model");p.locator("#observe-consent").check();p.locator("#observe").click()
    expect(p.locator("#learning-status")).to_contain_text("1 draft observations")
    expect(p.locator("#learning-status")).to_contain_text("0 scientifically qualified")
    expect(p.locator("#learning-status")).to_contain_text("1 contributing IEM groups")
    expect(p.locator("#learn-accept")).to_be_enabled()
    p.locator("#learn-reject").click();expect(p.locator("#learn-accept")).to_be_disabled()
    p.locator("#learn-rebuild").click();p.locator("#learn-accept").click()
    expect(p.locator("#revisions")).to_contain_text("Learned candidate")
    open_details(p,"#sound-advanced");p.locator("#sound [data-go=research]").click()
    p.locator("#body-slider").evaluate("(e)=>{e.value='1.5';e.dispatchEvent(new Event('input',{bubbles:true}))}")
    p.locator("#body-fit").click();expect(p.locator("#body-status")).to_contain_text("not applied",timeout=35000)
    p.locator("#body-save").click();expect(p.locator("#body-revisions")).to_contain_text("1.5 dB")
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    p.screenshot(path=str(OUT/"wp17-body-draft.png"),full_page=True)
    go(p,"tune");expect(p.locator("#slider-2")).to_have_value("1.5")
    p.locator("#dock [data-go=listen]").click()
    fs=48000;t=np.arange(fs*6)/fs
    x=.15*(np.sin(2*np.pi*300*t)+np.sin(2*np.pi*2000*t))
    buf=io.BytesIO()
    with wave.open(buf,"wb") as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(fs);f.writeframes((x*32767).astype("<i2").tobytes())
    p.locator("#music").set_input_files({"name":"CI-pair.wav","mimeType":"audio/wav","buffer":buf.getvalue()})
    expect(p.locator("#track-label")).to_contain_text("6.00 s")
    p.locator("#lock-loop").click();p.locator("#prepare-blind").click()
    expect(p.locator("#toast")).to_contain_text("Prepare actual-rate music and fit")
    expect(p.locator("#listen")).to_be_visible()
    expect(p.locator("#vote-a")).to_be_disabled();expect(p.locator("#vote-tie")).to_be_disabled()
    p.screenshot(path=str(OUT/"wp17-blind-locked.png"),full_page=True)
    p.reload();p.locator("html[data-ready=true]").wait_for(state="attached");go(p,"sound")
    expect(p.locator("#learning-status")).to_contain_text("1 draft observations")
    open_details(p,"#learning-manage");p.locator("#observations").get_by_text("Delete draft").click()
    expect(p.locator("#learning-status")).to_contain_text("0 draft observations")
    p.locator("#learn-undo").click();expect(p.locator("#learning-status")).to_contain_text("1 draft observations")
    open_details(p,"#sound-advanced");p.locator("#sound [data-go=research]").click();expect(p.locator("#body-revisions")).to_contain_text("1.5 dB")
    return {"synthetic":True,"quantizedDelta":True,"isolatedBody":True,"blindRequiresActualRate":True,"votesLockedUntilAudition":True,"draftPersistenceUndo":True,"personalCandidateAccepted":True}

def lifecycle(p,ctx):
    load(p)
    x=p.evaluate((HERE/"browser-player.js").read_text())
    (OUT/"silent-lifecycle.json").write_text(json.dumps(x,indent=2))
    return x

def owner_audio(p,ctx):
    load(p)
    result=p.evaluate((HERE/"browser-owner.js").read_text())
    (OUT/"owner-digital-checks.json").write_text(json.dumps(result,indent=2))
    return result

def owner_ui(p,ctx):
    # Exercise ordinary Play with a browser-supported
    # positively identified silent destination. Not physical audio evidence.
    p.add_init_script("""(() => {const Native=window.AudioContext;window.AudioContext=class extends Native {
      constructor(opts={}){super({...opts,sinkId:{type:"none"}});if(this.sinkId?.type!=="none")throw Error("No silent sink")}
    }})()""")
    load(p);assert p.locator("#owner-banner,#owner-activate,#owner-consent").count()==0
    expect(p.locator("#play-owner")).to_be_disabled()
    p.locator("#dock [data-go=listen]").click()
    buf=io.BytesIO()
    with wave.open(buf,"wb") as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(48000);f.writeframes(bytes(48000*2))
    p.locator("#music").set_input_files({"name":"CI-neutral.wav","mimeType":"audio/wav","buffer":buf.getvalue()})
    expect(p.locator("#track-label")).to_contain_text("1.00 s")
    assert p.locator("#player-sub").get_attribute("data-source-starts")=="0"
    p.locator("#play-owner").click();expect(p.locator("#player-sub")).to_contain_text("Neutral diagnostic",timeout=15000)
    p.locator("#dock-stop").click();expect(p.locator("#player-sub")).to_contain_text("muted")
    go(p,"iems");p.locator("#iems [data-go=import]").first.click()
    p.locator("#model").fill("CI owner experimental")
    p.locator("#fr").set_input_files({"name":"synthetic.txt","mimeType":"text/plain","buffer":fixture("5128")})
    p.locator("#rig").select_option("5128")
    p.locator("#import-form [type=submit]").click();expect(p.locator("#current")).to_have_text("CI owner experimental");fit_wait(p)
    expect(p.locator("#context")).to_contain_text("owner experimental")
    p.locator("#dock [data-go=listen]").click();fs=48000;t=np.arange(fs*8)/fs
    x=.30*np.sin(2*np.pi*300*t)+.20*np.sin(2*np.pi*2000*t);buf=io.BytesIO()
    with wave.open(buf,"wb") as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(fs);f.writeframes((x*32767).astype("<i2").tobytes())
    p.locator("#music").set_input_files({"name":"CI-owner.wav","mimeType":"audio/wav","buffer":buf.getvalue()})
    expect(p.locator("#track-label")).to_contain_text("8.00 s")
    assert p.locator("#player-sub").get_attribute("data-source-starts")=="0"
    p.locator("#play-owner").click();expect(p.locator("#realized-status")).to_contain_text("fit checked",timeout=45000)
    expect(p.locator("#player-sub")).to_contain_text("Applied EQ",timeout=45000)
    go(p,"tune")
    # Keep dispatching input while the worker fits, not merely after drag ends.
    drag=p.evaluate("""async()=>{const s=document.querySelector('#slider-3'),p=document.querySelector('#player-sub'),original=p.dataset.appliedIdentity,starts=p.dataset.sourceStarts;
      const distinct=new Set();let n=0;const start=performance.now();while(performance.now()-start<1500){
        s.value=String([.5,1,1.5,2,2.5,3,2.5,2,1.5,1,.5,0][Math.floor(n++/4)%12]);s.dispatchEvent(new Event('input',{bubbles:true}));
        await new Promise(r=>setTimeout(r,30));if(p.dataset.appliedIdentity&&p.dataset.appliedIdentity!==original)distinct.add(p.dataset.appliedIdentity);
        if(p.dataset.sourceStarts!==starts)throw Error('music source restarted during drag');
      }return {updates:distinct.size,sourceStarts:starts,elapsedMs:performance.now()-start}}""")
    assert drag["updates"]>=1,drag
    set_slider(p,3,0)
    p.wait_for_function("""()=>{try {const d=JSON.parse(document.querySelector('#diag').textContent);return d.controls[3]===0&&document.querySelector('#realized-status').textContent.includes('fit checked')&&document.querySelector('#player-sub').textContent.includes('Applied EQ')}catch{return false}}""",timeout=45000)
    set_slider(p,2,1.5);fit_wait(p);expect(p.locator("#player-sub")).to_contain_text("Applied EQ",timeout=45000)
    p.locator("#dock-stop").click();expect(p.locator("#player-sub")).to_contain_text("muted")
    p.locator("#dock [data-go=listen]").click();p.locator("#lock-loop").click();p.locator("#owner-loop").click()
    p.locator("#condition").select_option("Previous / current");p.locator("#prepare-ab").click();expect(p.locator("#ab-status")).to_contain_text("BS.1770",timeout=45000)
    p.locator("#ab-a").click();expect(p.locator("#ab-a")).to_have_attribute("aria-pressed","true");p.locator("#ab-b").click()
    expect(p.locator("#prepare-blind")).to_be_enabled(timeout=10000);p.locator("#prepare-blind").click();expect(p.locator("#blind-state")).to_contain_text("pair ready",timeout=45000)
    p.locator("#study-a").click();p.wait_for_timeout(1400);p.locator("#study-b").click();expect(p.locator("#vote-tie")).to_be_enabled(timeout=10000)
    p.locator("#vote-a").click();expect(p.locator("#blind-state")).to_contain_text("perlu sekurang-kurangnya 1 ulangan",timeout=10000)
    p.locator("#study-repeat").click();expect(p.locator("#blind-state")).to_contain_text("pair ready",timeout=45000)
    p.locator("#study-a").click();p.wait_for_timeout(1400);p.locator("#study-b").click();expect(p.locator("#vote-tie")).to_be_enabled(timeout=10000)
    p.locator("#vote-a").click();expect(p.locator("#blind-state")).to_contain_text("chosen tuning added to personal learning",timeout=10000)
    p.locator("#study-skip").click();go(p,"tune")
    p.locator("#tune [data-go=calibration]").click();p.locator("#prep").check();p.once("dialog",lambda d:d.accept());p.locator("#enter-sweep").click()
    p.locator("#sweep-run").click();expect(p.locator("#sweep-status")).to_contain_text("audible experimental",timeout=15000)
    p.wait_for_timeout(300);assert float(p.locator("#freq-input").input_value())>200
    p.locator("#stop").click();p.wait_for_timeout(2200)
    p.locator("#play-tone").click();expect(p.locator("#stimulus-info")).to_contain_text("automatic stop",timeout=15000)
    p.locator("#stop").click()
    # Experimental bracket persists but cannot qualify as measured eardrum FR.
    p.locator("#freq-input").fill("3000");p.locator("#freq-input").dispatch_event("change")
    p.locator("[data-mark=Peak]").click();p.locator("#sweep [data-go=markers]").click();p.locator("#refine").click()
    for id,v in [("lower","2400"),("center","3000"),("upper","3700")]:p.locator("#"+id).fill(v)
    p.locator("#cut").evaluate("e=>{e.value=-2;e.dispatchEvent(new Event('input'))}")
    p.locator("#repeat").click();p.locator("#repeat-cut").fill("-1.5");p.locator("#reseat").check()
    p.locator("#compare-brackets").click();expect(p.locator("#repeat-outcome")).to_contain_text("owner experimental")
    p.locator("#calmusic [data-go=calresult]").click();p.locator("#save-cal-draft").click()
    expect(p.locator("#cal-saved")).to_contain_text("experimental calibration draft")
    p.locator("#cal-saved").get_by_text("Preview paired fit").click();fit_wait(p)
    expect(p.locator("#cal-preview-status")).to_contain_text("Paired draft")
    expect(p.locator("#realized-status")).to_contain_text("fit checked",timeout=45000)
    p.locator("#dock [data-go=listen]").click();p.locator("#condition").select_option("Calibration off / on");p.locator("#prepare-ab").click()
    expect(p.locator("#ab-status")).to_contain_text("A calibration on",timeout=45000)
    p.locator("#ab-a").click();expect(p.locator("#ab-a")).to_have_attribute("aria-pressed","true");p.locator("#dock-stop").click()
    go(p,"tune");p.locator("#clear-cal-preview").click();fit_wait(p);expect(p.locator("#realized-status")).to_contain_text("fit checked",timeout=45000)
    p.locator("#dock [data-go=listen]").click();p.locator("#lock-loop").click()
    p.locator("#smart-control").select_option("Warmth");p.locator("#smart-duration").select_option("6");p.locator("#suggest").click()
    expect(p.locator("#smart-copy")).to_contain_text("local ranking",timeout=45000);p.locator("#accept-loop").click();expect(p.locator("#loop-status")).to_contain_text("locked")
    go(p,"sound");open_details(p,"#sound-advanced");p.locator("#sound [data-go=research]").click();p.locator("#body-slider").evaluate("e=>{e.value=3;e.dispatchEvent(new Event('input',{bubbles:true}))}")
    p.locator("#body-fit").click();expect(p.locator("#body-status")).to_contain_text("not applied",timeout=35000);p.locator("#body-audition").click()
    expect(p.locator("#body-status")).to_contain_text("Applied experimental Mid Body",timeout=45000);p.locator("#body-six").click();expect(p.locator("#player-sub")).to_contain_text("Applied EQ",timeout=45000)
    p.locator("#dock-stop").click();go(p,"sound");save_sound(p,"CI manual");expect(p.locator("#revisions")).to_contain_text("CI manual")
    expect(p.locator("#learning-status")).to_contain_text("1 contributing IEM groups")
    p.locator("#learn-accept").click();expect(p.locator("#revisions")).to_contain_text("Learned candidate")
    go(p,"iems");p.locator("#iems [data-go=import]").first.click();p.locator("#model").fill("CI destination experimental");p.locator("#fr").set_input_files({"name":"synthetic.txt","mimeType":"text/plain","buffer":fixture("5128")})
    p.locator("#rig").select_option("5128");p.locator("#import-form [type=submit]").click()
    expect(p.locator("#current")).to_have_text("CI destination experimental");fit_wait(p);go(p,"iems")
    def accept_confirm(d):d.accept()
    p.on("dialog",accept_confirm)
    try:
        p.locator(".record").filter(has_text="CI destination experimental").get_by_text("Apply saved My Sound").click()
        dlg=p.locator("dialog.app-dialog")
        try:
            dlg.wait_for(state="visible",timeout=600)
            dlg.locator("select").select_option("0")
            dlg.locator("button[type=submit]").click()
        except Exception:
            pass
    finally:p.remove_listener("dialog",accept_confirm)
    expect(p.locator("#current")).to_have_text("CI destination experimental")
    expect(p.locator("#tune")).to_be_visible();expect(p.locator("#slider-2")).to_have_value("1.5")
    d=fit_wait(p);assert d["controls"][2]==1.5,d
    expect(p.locator("#realized-status")).to_contain_text("fit checked",timeout=45000);p.locator("#play-owner").click();expect(p.locator("#player-sub")).to_contain_text("Applied EQ")
    p.locator("#dock-stop").click();go(p,"tune");p.locator("[data-go=settings]").first.click();p.locator("#settings [data-go=feedback]").click();p.locator("#feedback-note").fill("Synthetic UI automation");p.locator("#feedback-pass").click()
    expect(p.locator("#feedback-count")).to_contain_text("3 local")
    flags=json.loads(p.locator("#owner-checks").text_content())
    assert flags["audioEnabled"] and flags["neutralEnabled"] and flags["runtimeChecksRequired"] and not flags["scientificQualificationEnabled"] and not flags["physicalOutputValidated"] and "productionEligible" not in flags,flags
    data,_=download(p,"#feedback-export");record=json.loads(data)
    assert record["qualified"] is False and len(record["observations"])==3 and all(not x["qualified"] for x in record["observations"])
    p.screenshot(path=str(OUT/"owner-testing.png"),full_page=True)
    expect(p.locator("#player-sub")).to_contain_text("muted")
    p.reload();p.locator("html[data-ready=true]").wait_for(state="attached");expect(p.locator("#play-owner")).to_be_disabled()
    go(p,"sound");expect(p.locator("#learning-status")).to_contain_text("1 draft observations");expect(p.locator("#revisions")).to_contain_text("Learned candidate")
    return {"silentSink":True,"quickFR":True,"checkedPlayback":True,"sliderRefit":True,"continuousDrag":drag,"loopAB":True,"blindExperimentalVote":True,"blindPersonalLearning":True,"tone":True,"calibrationPair":True,"smartLoop":True,"bodyAudition":True,"autoEqAudition":True,"feedback":True,"directNeutralWithoutFR":True,"noActivationRequired":True,"reloadMutedUntilImport":True,"physicalOutputValidated":False}

def offline(p,ctx):
    load(p);import_iem(p,"CI offline","5128")
    p.evaluate("Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('SW timeout')),12000))])")
    p.reload();p.locator("html[data-ready=true]").wait_for(state="attached")
    p.wait_for_function("!!navigator.serviceWorker.controller")
    cache=p.evaluate("caches.keys()");assert any(k.startswith("pandai-mvp-") for k in cache)
    assert p.evaluate("fetch('./manifest.webmanifest').then(r=>r.json()).then(m=>m.display==='standalone'&&m.scope==='./')")
    ctx.set_offline(True);p.reload();p.locator("html[data-ready=true]").wait_for(state="attached")
    go(p,"iems");p.locator(".record").filter(has_text="CI offline").get_by_text("Tune",exact=True).click()
    set_slider(p,1,.5);p.locator("#fit").click();d=fit_wait(p)
    assert d["authorized"] is False
    go(p,"sound");p.locator("#sound [data-go='export']").click()
    data,_=download(p,"#txt");assert len(data.strip().splitlines())==480
    return {"registered":True,"offlineReload":True,"offlineLibrary":True,"offlineFitAndExport":True,"cacheNames":cache,"installabilityNotExecuted":True}

def update_cache(p,ctx):
    load(p)
    p.evaluate("navigator.serviceWorker.ready")
    p.reload();p.locator("html[data-ready=true]").wait_for(state="attached")
    p.wait_for_function("!!navigator.serviceWorker.controller")
    old=p.evaluate("caches.keys()")
    original=(ROOT/"dist/sw.js").read_text()
    version=next(k for k in old if k.startswith("pandai-mvp-"))
    candidate=version+"-ci-update"
    try:
        (ROOT/"dist/sw.js").write_text(original.replace(version,candidate,1))
        p.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.update())")
        p.wait_for_function("navigator.serviceWorker.getRegistration().then(r=>r.waiting?.state==='installed')",timeout=15000)
        p.close()
        # The previous worker is allowed to retire naturally when no client remains.
        q=ctx.new_page();q.goto(BASE+"/manifest.webmanifest")
        q.wait_for_function("(k)=>caches.keys().then(a=>a.includes(k)&&a.filter(x=>x.startsWith('pandai-mvp-')).length===1)",arg=candidate,timeout=15000)
        load(q)
        q.wait_for_function("!!navigator.serviceWorker.controller")
        ctx.set_offline(True);q.reload();q.locator("html[data-ready=true]").wait_for(state="attached")
        return {"oldCacheRetired":True,"newCacheActive":True,"offlineAfterUpdate":True}
    finally:(ROOT/"dist/sw.js").write_text(original)

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None,args=["--no-sandbox"])
    print("BROWSER_VERSION",browser.version,flush=True)
    for label,fn in [("DSP",dsp),("viewports",viewport),("touch_keyboard",touch_keyboard),("UI_storage",ui_storage),("migration",migration),("projection_decode",portability_audio),("silent_lifecycle",lifecycle),("owner_audio",owner_audio),("owner_ui",owner_ui),("calibration",calibration_workflow),("smart_listening",smart_listening),("target_import",target_import),("master_wp17",master_workflow),("performance",performance),("offline",offline),("PWA_update",update_cache)]:
        mark(label,fn,browser)
    browser.close()
(OUT/"summary.json").write_text(json.dumps(report,indent=2,allow_nan=False))
assert all(x["status"]=="PASS" for x in report.values()),report
