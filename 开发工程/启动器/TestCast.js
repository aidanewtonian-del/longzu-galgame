(async()=>{
 const errors=window.__tideProbe.errors;
 const wait=async(fn,note='condition')=>{
  const t=performance.now();
  while(!fn()){if(performance.now()-t>6800)throw Error(note+' timed out.');await new Promise(r=>setTimeout(r,50))}
 };
 const insist=(ok,note)=>{if(!ok)throw Error(note)};
 const click=s=>{document.querySelector('#stage [data-do="'+s+'"]').click();if(s==='character')click('portraits:import')};
 const waitStill=()=>new Promise(r=>setTimeout(r,500));
 const assignFile=(el,b,n)=>{
   const d=new DataTransfer();
   d.items.add(new File([b],n,{type:n.endsWith('mp4')?'video/mp4':'image/png'}));
   el.files=d.files;el.dispatchEvent(new Event('change',{bubbles:true}));
 };
 try{
  await wait(()=>$('mainMenu').children.length>0);
  if(CAST.h==='千夏'){
   await wait(()=>$('girl').querySelector('img')?.naturalWidth===384,'stored video frame');
   insist(read('slot1').n===3,'lost save');
   click('continue');await wait(()=>$('girl').querySelector('img')?.naturalWidth===384,'story sprite');
   insist(line().who==='千夏','wrong displayed name');
   return 'PASS | stored local video still | reopened native app with original dialog progress and active new cast';
  }
  cfg.rate=0;startAt('first');state.n=3;render();write('slot1',saveData());home();
  click('character');$('castName').value='夏夜';$('castName').dispatchEvent(new Event('input'));
  const r=await fetch('art/quiet.png');
  assignFile($('castFile'),await r.blob(),'test.png');
  await wait(()=>!Characters.busy()&&!!document.querySelector('#castSlots img'),'picture upload');
  click('costume:apply');
  await wait(()=>CAST.h==='夏夜'&&!Characters.busy(),'save picture');
  await wait(()=>$('girl').querySelector('img')?.naturalWidth===1024,'display local art');
  click('character');
  $('castName').value='千夏';$('castName').dispatchEvent(new Event('input'));
  const vid=await fetch('frame-test.mp4');insist(vid.ok,'fixture missing');
  assignFile($('castClip'),await vid.blob(),'test.mp4');
  await wait(()=>$('useClip')&&!$('useClip').disabled,'video decode');
  insist($('clipVideo').muted,'audio was not muted');
  click('costume:cropClip');$('clipFocus').value='81';$('clipFocus').dispatchEvent(new Event('input'));
  click('costume:useClip');
  await wait(()=>!Characters.busy()&&document.querySelector('#castSlots img')?.naturalWidth===384,'frame selection');
  click('costume:apply');await wait(()=>CAST.h==='千夏'&&!Characters.busy(),'save video still');
  await wait(()=>$('girl').querySelector('img')?.naturalWidth===384,'framed title');
  insist(!errors.length,errors.join(' | '));await waitStill();
  return 'PASS | PNG | silent MP4 | native video frame | persistent custom heroine';
 }catch(e){return 'FAIL | '+e.message+' | '+errors.join(' | ')+' | '+document.body.innerText.trim().replace(/\s+/g,' ').slice(-300)}
})()

