(async()=>{
 const test=window.__tideProbe,log=[];
 const wait=async(predicate,name,timeout=10500)=>{
  const until=performance.now()+timeout;
  while(!predicate()){
   if(performance.now()>=until)throw Error(name+' timed out');
   await new Promise(r=>setTimeout(r,50));
  }
 };
 const assert=(v,k)=>{if(!v)throw Error(k)};
 const click=k=>{
  const el=Array.from(document.querySelectorAll('[data-do="'+k+'"]')).find(e=>e.getClientRects().length&&!e.disabled);
  assert(el,k+' control');el.click();
 };
 const cue=k=>Array.from(test.audio).find(a=>a.currentSrc.endsWith('/'+k+'.mp3'));
 try{
  await wait(()=>$('mainMenu').children.length&&assets.seaPhoto&&Object.values(assets).every(a=>a.naturalWidth>0),'startup');
  cfg.rate=0;cfg.effect=false;apply();
  if(valid(ends.true)){
   assert(gallery.shore&&Journal.count()>=7&&valid(read('quick')),'lost records');
   click('load');click('quickLoad');click('yes');
   assert(state.n===3&&line().pose==='front','quick save');
   await wait(()=>$('girl').querySelector('img')?.naturalWidth===1024,'front after re-open');
   home();click('memories');click('tab:journal');click('note:open:9');
   await wait(()=>$('journal').querySelector('.cast-standard')?.naturalWidth===1024,'diary');
   assert($('journal').querySelector('h3').textContent==='第一张合照','wrong entry');
   log.push('reopened WebView2, quick save, restored journal '+Journal.count()+'/12 and seaside photo');
  }else{
   click('start');
   const files=new Set(),chapters=new Set();
   for(let n=0;n<375&&screen==='play';n++){
    const s=current();chapters.add(s.id);
    if(line().pose){
     const img=$('girl').querySelector('img');
     assert(img.src.endsWith(Edition.src(line().pose)),'wrong sprite '+s.id);
     files.add(line().pose);
    }
    if(s.id==='first'&&state.n===3){assert(line().pose==='front','missing front');quickSave()}
    if(s.id==='true'&&state.n===8){
     await wait(()=>cue('surf')?.currentTime>.2&&cue('surf').volume>0,'ocean');
     assert(cue('surf').loop&&imageKey==='shore','beach');
     toggleMute();assert(cue('surf').paused&&cue('surf').volume===0,'mute');toggleMute();
    }
    if(s.id==='true'&&state.n===15){
     await wait(()=>cue('shutter')?.currentTime>.1,'shutter');
     assert(!cue('shutter').loop,'shutter repeated');
     log.push('audio '+cue('surf').duration.toFixed(2)+' s / '+cue('shutter').duration.toFixed(2)+' s');
    }
    if(state.step==='pick')click('choice:'+s.to.options[0][1]);
    else if(state.step==='tune'){click('tune');click('connect')}
    else $('play').click();
    if(n%8===0)await new Promise(r=>setTimeout(r,30));
   }
   assert(screen==='finish'&&!!ends.true&&files.has('rainTicket')&&files.has('seaPhoto'),'true ending');
   click('turnPhoto');
   assert(document.querySelector('.souvenir.turned'),'turn card');
   log.push(chapters.size+' scenes',files.size+' unique poses',Journal.count()+' diary pages',ENDINGS.true.title);
  }
  await new Promise(r=>setTimeout(r,600));
  assert(!test.errors.length,test.errors.join(' '));
  return 'PASS | '+log.join(' | ');
 }catch(err){return 'FAIL | '+err.message+' | '+log.join(' | ')+' | '+test.errors.join(' ')}
})()
