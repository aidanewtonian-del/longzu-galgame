(async()=>{
  const $=q=>document.querySelector(q), sleep=n=>new Promise(r=>setTimeout(r,n));
  const visible=q=>!!$(q)?.getClientRects().length && getComputedStyle($(q)).visibility!=='hidden';
  const {audio,errors}=window.__tideProbe;
  const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
  const wait=async(fn,label,ms=6000)=>{
    const stop=performance.now()+ms;
    while(!fn()){
      if(performance.now()>stop) throw Error('timeout: '+label);
      await sleep(60);
    }
  };
  const checkImage=async name=>{
    const i=new Image();
    i.src='art/'+name;
    await Promise.race([i.decode(),sleep(4200)]);
    assert(i.complete && i.naturalWidth>0, name+' failed to decode');
    return name+' '+i.naturalWidth+'x'+i.naturalHeight;
  };
  const activeTrack=()=>[...audio].find(x=>x.currentSrc.includes('/day.')&&x.readyState>=2&&!x.paused&&x.currentTime>.05);
  const scene=()=>[...document.querySelectorAll('#scenery div')].some(el=>{
    const c=getComputedStyle(el);
    return Number(c.opacity)>.5 && (c.backgroundImage.includes('town.') || c.backgroundImage.includes('update02.'));
  });
  const state=()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)]));
  const choices=()=>visible('#branch') && !!$('#branch').innerText.trim();
  let log=[], clicks=0;
  try {
    assert(document.title.includes('潮声未晚') && visible('#title'),'title');
    await wait(()=>visible('#mainMenu button:first-child'),'menu');
    log.push(document.title,await checkImage('tokyo/update02.png'));
    const prior=state();
    const start=$('#mainMenu button:first-child');
    log.push('start='+start.innerText.trim().replace(/\s+/g,' '));
    start.click();
    await wait(()=>visible('#play') && scene() && $('#sentence').innerText.trim().length>0,'first scene');
    log.push(await checkImage('tokyo/town.png'));
    await wait(()=>activeTrack(),'playing day.mp3');
    await sleep(700);
    const first=$('#sentence').innerText, t=activeTrack()?.currentTime;
    const lines=new Set([first]);
    const opened=state();
    for(; clicks<22 && !choices();){
      $('#play').click();
      clicks++;
      await sleep(165);
      lines.add($('#sentence').innerText);
    }
    await sleep(900);
    const last=state(), track=activeTrack();
    const changed=Object.keys(last).filter(k=>last[k] && last[k]!==prior[k]);
    const advanced=changed.filter(k=>last[k]!==opened[k]);
    log.push('clicks='+clicks+' branch='+choices()+' lines='+lines.size);
    log.push('text='+((choices()?$('#branch'):$('#sentence')).innerText.trim().replace(/\s+/g,' ').slice(0,90)));
    log.push('saves='+changed.map(k=>k+'('+last[k].length+')').join(',')+' advanced='+advanced.join(','));
    assert(changed.length>0,'no game save written');
    assert(advanced.length>0,'save did not advance');
    assert(choices() || lines.size>2,'dialogue did not advance');
    assert(scene(),'no scene displayed');
    const portrait=$('#girl img');
    if (portrait) {
      assert(portrait.complete && portrait.naturalWidth>0,'portrait not loaded');
      log.push('portrait='+portrait.src.split('/').pop());
    }
    assert(track && track.currentTime>t && track.volume>0 && !track.muted,'music stalled or muted');
    log.push('music='+track.currentSrc.split('/').pop()+' '+track.currentTime.toFixed(2)+'s');
    assert(!errors.length,'page errors');
    return 'PASS | '+log.join(' | ');
  } catch(e) {
    const music=[...audio].map(a=>[a.currentSrc,a.readyState,a.paused,a.currentTime,a.error?.message].join(':'));
    return 'FAIL | '+e.message+' | '+log.join(' | ')+'\n'+errors.slice(0,4).join('\n')+'\n'+music.join('\n')+'\n'+document.body.innerText.trim().replace(/\s+/g,' ').slice(0,200);
  }
})()
