async()=>{
 const {CandidatePlayer}=await import('/src/audio/player.js');
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const rejects=async f=>{try{await f();return false}catch{return true}};
 const cases=[];
 check(await rejects(()=>CandidatePlayer.owner(true)),"Owner gate bypass");
 for(const fs of [44100,48000,96000]){
  const player=await CandidatePlayer.silentValidation(fs);
  try{
   check(player.snapshot.state==="muted"&&player.snapshot.silentSink,"Not muted or silent");
   const b=new AudioBuffer({length:fs*2,numberOfChannels:2,sampleRate:fs});
   for(let c=0;c<2;c++)for(let i=0;i<b.length;i++)b.getChannelData(c)[i]=.1*Math.sin(2*Math.PI*997*i/fs);
   player.loadBuffer(b);
   check(await rejects(()=>player.play()),"Playback allowed without bank revision");
   const bank=[{kind:"PK",fc:1000,g:3,q:.8},{kind:"LS",fc:105,g:2,s:1}];
   await player.setBank(bank,fs,1);
   check(await rejects(()=>player.setBank(bank,fs,1)),"Stale revision accepted");
   check(await rejects(()=>player.setBank(bank,fs===48000?44100:48000,2)),"Wrong rate accepted");
   check(await rejects(()=>player.setLoop(.5,.6)),"Short loop accepted");
   await player.setLoop(.25,.75);await player.seek(.7);
   await player.play();await wait(180);
   let s=player.snapshot;check(s.state==="playing"&&s.position>=.25&&s.position<.7,"Loop not wrapping "+JSON.stringify(s));
   const starts=player.snapshot.sourceStarts;let t=performance.now();await player.setCondition("A");const abMs=performance.now()-t;
   s=player.snapshot;check(s.condition==="A"&&s.state==="playing"&&s.position>=.25&&s.position<.75,"A/B state");
   await player.setCondition("B");
   t=performance.now();await player.setBank([{kind:"HS",fc:10000,g:-3,s:1}],fs,2);const fitSwitchMs=performance.now()-t;
   check(player.snapshot.revision===2&&player.snapshot.state==="playing"&&player.snapshot.sourceStarts===starts,"Bank switch continuity");
   player.setVolume(.1);await player.pause();s=player.snapshot;await wait(80);
   check(s.state==="muted"&&player.snapshot.position===s.position,"Pause moved cursor");
   await player.play();player.stop();await wait(80);check(player.snapshot.state==="muted"&&player.snapshot.position===.25,"STOP");
   await player.play();window.dispatchEvent(new Event("pagehide"));await wait(80);
   check(player.snapshot.state==="muted","Pagehide did not stop");
   await player.play();
   if(navigator.mediaDevices){navigator.mediaDevices.dispatchEvent(new Event("devicechange"));await wait(80);check(player.snapshot.state==="muted","Route event did not stop")}
   else player.stop();
   await player.setBank(bank,fs,3);
   await player.prepareComparison();
   // STOP cancels a pending transition and can never resume it.
   await player.play();const pending=player.setCondition("A").catch(()=>{});player.stop();await pending;await wait(80);
   check(player.snapshot.state==="muted","Obsolete transition resumed");
   await player.clearLoop();await player.seek(1.95);await player.play();await wait(200);
   check(player.snapshot.state==="playing"&&player.snapshot.position<.5,"Full track wraps");
   cases.push({fs,abMs,fitSwitchMs,routeEventSimulated:!!navigator.mediaDevices,ownerOutputEnabled:false});
  }finally{await player.close()}
 }
 return {cases,physicalRouteNotTested:true,realOutputNotConnected:true,levelMatchingNotValidated:true};
}
