from run import *
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page()
    rows=[]
    for fs in [44100,48000,96000]:
        for kind,fc in [('peaking',105),('lowshelf',105),('highshelf',10000),('peaking',6000)]:
            for q in [.4,4]:
                p=[fc,-5,q]
                mag,ir=page.evaluate("""async ([fs,type,fc,Q,F])=>{
                const ctx=new OfflineAudioContext(1,32768,fs);
                const node=new BiquadFilterNode(ctx,{type,frequency:fc,Q,gain:-5});
                let a=new Float32Array(F.length);
                node.getFrequencyResponse(new Float32Array(F),a,new Float32Array(F.length));
                const src=ctx.createBufferSource();
                src.buffer=ctx.createBuffer(1,32768,fs);
                src.buffer.getChannelData(0)[0]=1;
                src.connect(node).connect(ctx.destination);src.start();
                return [Array.from(a),Array.from((await ctx.startRendering()).getChannelData(0))]}""",[fs,kind,fc,q,f.tolist()])
                hz=np.fft.rfftfreq(len(ir),1/fs)
                mask=(hz>=20)&(hz<=20000)
                ref=db(sosfreqz(sos(p,fs,kind),worN=hz[mask],fs=fs)[1])
                rows.append([fs,kind,fc,q,max(abs(db(np.array(mag))-resp(p,kind,fs))),max(abs(db(np.fft.rfft(ir)[mask])-ref))])
    save('browser','fs kind fc q get_max_db impulse_max_db',rows)
    Path('data/browser_environment.txt').write_text(platform.platform()+' '+platform.python_version()+' Chromium '+browser.version+'\n'+Path('/proc/cpuinfo').read_text().split('model name')[1].splitlines()[0]+'\n')
    browser.close()
