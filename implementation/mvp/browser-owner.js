async()=>{
 const {CandidatePlayer}=await import('/src/audio/player.js'),{activateOwnerTesting,revokeOwnerTesting}=await import('/src/audio/owner.js');
 const {fit}=await import('/src/dsp/optimizer.js'),{response,logGrid}=await import('/src/dsp/biquad.js');
 const check=(ok,msg)=>{if(!ok)throw Error(msg)},wait=ms=>new Promise(r=>setTimeout(r,ms)),rejects=async f=>{try{await f();return false}catch{return true}};
 const cases=[];
 for(const fs of [44100,48000,96000]){
  const session=activateOwnerTesting(true),p=await CandidatePlayer.ownerSilentValidation(session,fs);
  try{
   check(p.snapshot.silentSink&&p.snapshot.state==="muted","not silent/muted");
   const neutral=await p.arm(),f=logGrid(180,20,20000),want=[{kind:"PK",fc:800,g:3,q:1},{kind:"LS",fc:105,g:4,s:1}],y=response(want,f,fs);
   const rows=f.map((hz,i)=>({f:hz,desired:y[i],p:0,eligible:true,forbidden:false,weight:1}));
   const v=fit(rows,rows,{fs,slots:10,mixed:true,budget:6500});check(v.feasible&&v.filters.length>0,"fit invalid");
   const b=new AudioBuffer({length:fs*5,numberOfChannels:1,sampleRate:fs});
   for(let i=0;i<b.length;i++)b.getChannelData(0)[i]=.4*Math.sin(2*Math.PI*800*i/fs)+.3*Math.sin(2*Math.PI*105*i/fs);
   p.loadBuffer(b);check(await rejects(()=>p.play()),"unchecked initial play");
   await p.setFittedState(v,fs,1,"test-b");const measured=p.snapshot.softwareCheck;
   check(measured.maxDb<=.1&&measured.maxPhase<=.02&&measured.maxPCM<=1e-4,"numeric gate");
   check(await rejects(()=>p.setFittedState(v,fs===48000?44100:48000,2,"wrong")),"wrong rate");
   check(await rejects(()=>p.setFittedState({...v,feasible:false},fs,2,"unsafe")),"unsafe fit");
   check(await rejects(()=>p.setFittedState(v,fs,1,"stale")),"stale fit");
   check(await rejects(()=>p.setVolume(1.01)),"volume cap");
   await p.setLoop(.2,4.2);const m=await p.prepareOwnerComparison([],"neutral","test-b");check(m.eligible&&m.residual<=.1&&m.gain.every(g=>g<=1),"match");
   await p.setCondition("A");await p.play();await wait(100);check(p.conditionIdentity==="neutral","A identity");
   const starts=p.snapshot.sourceStarts,t=performance.now();await p.setCondition("B");const switchMs=performance.now()-t;check(p.conditionIdentity==="test-b"&&p.snapshot.sourceStarts===starts,"B identity and persistent source");
   await p.setBypass(true);check(p.snapshot.bypass,"bypass");await p.setBypass(false);
   const transition=p.setFittedState(v,fs,2,"test-next").catch(()=>{});p.stop();await transition;check(p.snapshot.state==="muted","STOP raced fit");
   await p.play();window.dispatchEvent(new Event("pagehide"));await wait(30);check(p.snapshot.state==="muted","pagehide stop");
   navigator.mediaDevices?.dispatchEvent(new Event("devicechange"));check(p.snapshot.revision===-1&&await rejects(()=>p.play()),"route refit required");
   await p.arm();await p.setFittedState(v,fs,3,"sweep-tuned");
   await p.playSweep(500,4000,false);await wait(150);const sweep=p.sweepStatus;check(sweep&&sweep.frequency>500&&sweep.frequency<4000,"Audio-clock tuned sweep");p.pauseSweep(false);check(p.sweepPaused&&p.snapshot.state==="muted","Sweep pause");await wait(2100);await p.resumeSweep();await wait(100);check(p.sweepStatus.frequency>sweep.frequency,"Sweep resumes at offset");p.stop();await wait(2100);
   await p.setNeutralState(4);await p.play();p.stop();
   await p.playTone("warble",1000,true);check(p.snapshot.state==="tone","tone not active");p.stop();check(p.snapshot.state==="muted","tone stop");check(await rejects(()=>p.playTone("step",1000,true)),"rest gate");
   revokeOwnerTesting(session);check(await rejects(()=>p.play()),"revocation gate");
   cases.push({fs,neutral,measured,matchResidualLU:m.residual,switchMs,physicalRouteNotTested:true});
  }finally{await p.close();revokeOwnerTesting(session)}
 }
 return {cases,silentSink:true,physicalOutputValidated:false}
}
