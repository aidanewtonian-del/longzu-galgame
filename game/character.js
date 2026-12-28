'use strict';
// 只加载本地选取的图片。原作素材、进度、图库解锁和玩家选用的素材分开保存。
const Characters=(()=>{
 const original=CAST.h,defaultArt=k=>Edition.src(k);
 const names={...Edition.names,s:'常态',q:'认真',l:'笑颜',cover:'封面',date:'夏祭',rescue:'救援',sunrise:'晨光'};
 const events={cover:['town','s'],date:['fair','l'],rescue:['storm','t'],sunrise:['town','s']};
 const tokyoSet=group=>Edition.tokyo?Object.keys(group):[];
 const facing=tokyoSet(Edition.facing),gestures=tokyoSet(Edition.gestures),rain=tokyoSet(Edition.rain),sea=tokyoSet(Edition.sea);
 const poses=[...Edition.all,...facing,...gestures,...rain,...sea],scenes=Object.keys(events),keys=[...poses,...scenes];
 const tabs={s:['s','l','q','t','shy'],pout:['pout','tease','surprise','resolve','relief'],front:facing,cherry:gestures,rainSurprise:rain,seaLook:sea,cover:scenes};
 const backdrops={s:'town',l:'fair',q:'tower',t:'storm',shy:'fair',pout:'tower',tease:'fair',resolve:'storm',surprise:'night',relief:'town',
  front:'town',listen:'town',peek:'tower',tickets:'fair',pencil:'fair',cherry:'tower',breeze:'fair',bow:'night',reach:'town',safe:'night'};
 const forBook=p=>(p?.book||'coast')===Edition.book;
 const lines=Object.values(STORY).flatMap(s=>s.lines.map(l=>({l,who:l.who,text:l.text})));
 const knownType=/^image\/(png|jpeg|webp)$/;
 let active=null,stored=null,draft=null,selected='s',loading=false,revision=0;
 let objectURL=new Map();
 const urls=b=>{if(!objectURL.has(b))objectURL.set(b,URL.createObjectURL(b));return objectURL.get(b)};
 function release(){
  const keep=new Set([...Object.values(stored?.images||{}),...Object.values(draft?.images||{})]);
  for(const [b,u] of objectURL)if(!keep.has(b)){URL.revokeObjectURL(u);objectURL.delete(b)}
 }
 const legal=name=>typeof name==='string'&&/^[\p{L}\p{N}· ]{1,8}$/u.test(name)&&/[\p{L}\p{N}]/u.test(name);
 function activatePack(pack){
  stored=pack;active=pack?.enabled&&forBook(pack)?pack:null;
  CAST.h=active?.name||original;
  for(const {l,who,text} of lines){
   l.who=who===original?CAST.h:who;
   l.text=active?(Edition.tokyo?text.replace(/(?:上杉)?绘梨衣/g,CAST.h):text.replaceAll(original,CAST.h)).replace(/那双(金|红)色的眼睛/g,'那双眼睛'):
     Edition.id==='coral'?text.replace('那双金色的眼睛','那双海蓝色的眼睛'):text;
  }
 }
 function source(k,p=active){
  if(!p)return defaultArt(k);
  if(p.images[k])return urls(p.images[k]);
  if(Edition.fallback[k])return source(Edition.fallback[k],p);
  if(poses.includes(k))return urls(p.images[Edition.extra[k]]||p.images.s);
  return defaultArt(events[k]?.[0]||k);
 }
 function portrait(k,pose,p=active){
  if(!p)return pose?{src:defaultArt(pose),mode:'standard'}:null;
  if(events[k]&&!p.images[k])pose=events[k][1];
  if(!pose)return null;
  if(Edition.fallback[pose]&&!p.images[pose])pose=Edition.fallback[pose];
  const ix=p.images[pose]?pose:p.images[Edition.extra[pose]]?Edition.extra[pose]:'s';
  return {src:source(ix,p),mode:p.modes[ix]||'stand'};
 }
 function figure(item){return '<img class="cast-'+item.mode+'" draggable="false" alt="'+CAST.h+'" src="'+item.src+'">'}
 function art(k,p=active,pose=''){
  const v=portrait(k,pose,p);
  const bg='<img draggable="false" alt="'+(GALLERY[k]||'')+'" src="'+source(k,p)+'">';
  return v?'<em class="castComposition '+k+'">'+bg+figure(v)+'</em>':bg;
 }
 async function database(writePack,book=Edition.book){
  const db=await new Promise((resolve,reject)=>{
   const r=indexedDB.open('shiosai-illustration',1);
   r.onupgradeneeded=()=>r.result.createObjectStore('character');
   r.onerror=r.onblocked=()=>reject(r.error||Error('数据库忙'));
   r.onsuccess=()=>resolve(r.result);
  });
  try{return await new Promise((resolve,reject)=>{
   const op=writePack!==undefined;
   const tx=db.transaction('character',op?'readwrite':'readonly');
   const box=tx.objectStore('character');
   const slot=book==='coast'?'current':'tokyo';
   const req=op?(writePack?box.put(writePack,slot):box.delete(slot)):box.get(slot);
   tx.oncomplete=()=>resolve(req.result);
   tx.onabort=()=>reject(tx.error);
  })}finally{db.close()}
 }
 async function restore(){
  try{
   const p=await database();
   if(!p){activatePack(null);return}
   if(!p.images?.s||!legal(p.name)||!p.modes)throw Error('invalid');
   for(const k of Object.keys(p.images)){
    const f=p.images[k];
    if(!keys.includes(k)||!(f instanceof Blob)||!knownType.test(f.type))throw Error('invalid');
    if(poses.includes(k)&&!['stand','frame'].includes(p.modes[k]))throw Error('invalid');
   }
   if(p.enabled&&forBook(p))await Promise.all(Object.values(p.images).map(file=>decode(file)));
   activatePack(p);
  }catch{
   activatePack(null);toast('本地角色素材未能读取，已使用原版插画。')
  }
 }
 const decode=async file=>{
  const im=new Image();im.src=urls(file);await im.decode();return im;
 };
 function mode(im){
  // 只测量透明边缘，显示时始终引用原文件。
  const board=document.createElement('canvas');board.width=board.height=36;
  const ctx=board.getContext('2d');ctx.drawImage(im,0,0,36,36);
  const px=ctx.getImageData(0,0,36,36).data;
  let alpha=0;for(let i=3;i<px.length;i+=4)if(px[i]<24)alpha++;
  return alpha>60?'stand':'frame';
 }
 function cancel(){closeClip();revision++;draft=null;loading=false;release()}
 function open(){
  if(screen!=='title'||loading)return;
  revision++;
  draft=stored?{...stored,images:{...stored.images},modes:{...stored.modes}}:{name:'',enabled:false,images:{},modes:{}};
  selected='s';
  panel('character','本地立绘',
   '<div class="castEditor"><div class="castLeft"><div id="castStage"></div>'+
   '<div id="castCaption"><b></b><span></span></div><div id="castInfo"></div></div>'+
   '<div class="castRight"><label class="castField">角色名<input id="castName" type="text" spellcheck="false" autocomplete="off" maxlength="8" placeholder="输入姓名"></label>'+
   '<div id="castTabs"></div><div id="castSlots"></div>'+
   '<input type="file" hidden id="castFile" accept="image/png,image/jpeg,image/webp">'+
   '<input type="file" hidden id="castClip" accept="video/mp4,video/webm,.mp4,.webm">'+
   '<div id="castControls"></div><div id="castHint" role="status"></div></div></div>'+
   '<footer id="castBottom"></footer>',
   Edition.titles[Edition.id]+'　·　当前出场　'+CAST.h);
  $('castName').value=draft.name;
  $('castName').oninput=()=>{draft.name=$('castName').value;showAction()};
  $('castFile').onchange=e=>{const f=e.target.files?.[0];if(f)importFile(f);e.target.value=''};
  $('castClip').onchange=e=>{const f=e.target.files?.[0];if(f)fromVideo(f);e.target.value=''};
  drawEditor();
 }
 function info(txt='',isError=false){
  $('castHint').textContent=txt;$('castHint').classList.toggle('castError',isError);
 }
 function showAction(){
  const name=draft.name.trim();
  const ready=legal(name)&&draft.images.s;
  $('castBottom').innerHTML='<div>'+ (stored?button('costume:forget','移除本地素材','delink'):'')+
    '</div>'+button('costume:original',active?'切回原版':'取消','flat')+
    button('costume:apply','保存并使用','flat primary',ready&&!loading?'':'disabled');
  if(loading) return;
  if(!draft.images.s)info('先选择一张常态图，其他表情和插画可以稍后再加。');
  else if(!legal(name))info('请输入 1 到 8 个字的角色名。',!!name);
  else info('仅保存到本机。使用后只在'+Edition.titles[Edition.id]+'出场，随时可以切回内置立绘。');
 }
 function drawEditor(){
  const eventMode=scenes.includes(selected),file=draft.images[selected],p=draft.images.s?draft:null;
  const group=Object.keys(tabs).find(t=>tabs[t].includes(selected)),activeSlots=tabs[group];
  $('castTabs').innerHTML=[['s','基础表情'],['pout','更多表情'],['front','正面'],['cherry','动作'],['rainSurprise','红井'],['seaLook','海边'],['cover','事件插画']].filter(([k])=>tabs[k].length).map(([k,t])=>button('costume:tab:'+k,t,group===k?'chosen':'','aria-pressed="'+(group===k)+'"')).join('');
  $('castSlots').style.gridTemplateColumns='repeat('+activeSlots.length+',1fr)';
  $('castSlots').innerHTML=activeSlots.map(k=>
    button('costume:slot:'+k,
      (draft.images[k]?'<img draggable="false" src="'+urls(draft.images[k])+'">':'<i>＋</i>')+
      '<b>'+names[k]+'</b>',k===selected?'chosen':'','aria-label="'+names[k]+'" aria-pressed="'+(k===selected)+'"')).join('');
  const stage=$('castStage'),bg=eventMode?selected:group==='rainSurprise'?'storm':group==='seaLook'?'shore':backdrops[selected]||'town';
  if(p)stage.innerHTML=art(bg,p,eventMode?'':selected);
  else if(eventMode&&file)stage.innerHTML='<img src="'+urls(file)+'">';
  else if(!eventMode&&!file)stage.innerHTML=art(bg,null,selected);
  else if(!eventMode)stage.innerHTML=art(bg,{images:{s:file},modes:{s:draft.modes[selected]}},'s');
  else stage.innerHTML=art(bg,null);
  $('castCaption').querySelector('b').textContent=names[selected]+'预览';
  const base=Edition.fallback[selected]||selected,used=draft.images[base]?base:draft.images[Edition.extra[base]]?Edition.extra[base]:'s';
  $('castCaption').querySelector('span').textContent=file?'已导入':p?eventMode?'场景与立绘组合':'沿用'+names[used]:'原版示例';
  $('castInfo').innerHTML=eventMode?'<strong>事件插画</strong>可单独指定封面、夏祭、雨夜救援和清晨结局。建议使用横向 16∶9 图片。':
    '<strong>单张立绘也能使用</strong>透明立绘会直接显示在场景中。带背景的截图可用相框显示，也可以从本地视频里选一帧。';
  $('castControls').innerHTML=button('costume:choose',icon('photo')+(file?'更换图片':'选择图片'),'flat primary')+
    button('costume:video','视频选帧','flat')+
    (file&&!eventMode?button('costume:mode',draft.modes[selected]==='frame'?'改为立绘':'改为相框','delink'):'')+
    (file&&selected!=='s'?button('costume:remove','移除','delink'):'');
  $('castName').disabled=loading;
  showAction();
 }
 // 视频只在选帧弹窗中本地解码。存档仅包含确认的静帧，不含源视频和声音。
 let clip=null;
 function closeClip(){
  if(!clip)return;
  const {v,url}=clip;clip=null;
  v.onloadeddata=v.onerror=v.onseeked=v.ontimeupdate=v.onended=null;
  v.pause();v.removeAttribute('src');v.load();URL.revokeObjectURL(url);
  $('ask').replaceChildren();show('ask',false);
 }
 function fromVideo(file){
  if(loading||!draft)return;
  show('ask');
  $('ask').innerHTML='<article class="paper" id="clipPanel"><header><h2>从视频选帧</h2><span>用于'+names[selected]+'　·　仅保存所选画面</span>'+orb('no','close','关闭')+'</header>'+
   '<div id="clipPicture"><video id="clipVideo" preload="auto" muted playsinline disablepictureinpicture></video><div id="clipMask" hidden></div></div>'+
   '<div class="clipLine">'+button('costume:playClip','播放','flat','id="playClip" disabled')+
     '<input id="clipTime" type="range" aria-label="定位画面" min="0" max="1" step="0.001" value="0" disabled><output id="clipStamp">读取中…</output></div>'+
   '<div class="clipLine"><div id="clipDetail">'+button('costume:cropClip','取半身区域','flat','id="cropClip" disabled')+
     '<input id="clipFocus" type="range" min="0" max="100" value="50" aria-label="移动取景范围" hidden>'+
     '<span id="clipHelp">拖动进度条，停在想用的画面。</span></div>'+
     button('costume:useClip','取这一帧','flat primary','id="useClip" disabled')+'</div></article>';
  const v=$('clipVideo'),seek=$('clipTime'),stamp=$('clipStamp'),crop=$('cropClip'),play=$('playClip'),use=$('useClip'),focus=$('clipFocus'),mask=$('clipMask');
  const url=URL.createObjectURL(file);
  const state=clip={v,url,crop:false,start:0,width:0,busy:false};
  v.muted=true;v.defaultMuted=true;v.volume=0;
  const ready=()=>v.readyState>=2&&!v.seeking&&!state.busy;
  const clock=t=>Number.isFinite(t)?String(Math.floor(t/60)).padStart(2,'0')+':'+(t%60).toFixed(2).padStart(5,'0'):'--:--';
  function sync(){
   play.textContent=v.paused?'播放':'暂停';
   stamp.textContent=clock(v.currentTime)+' / '+clock(v.duration);
   seek.value=v.currentTime;use.disabled=!ready();
  }
  function maskView(){
   state.width=state.crop?Math.min(v.videoWidth,Math.round(v.videoHeight*2/3)):v.videoWidth;
   state.start=Math.round((v.videoWidth-state.width)*Number(focus.value)/100);
   crop.textContent=state.crop?'取整幅画面':'取半身区域';mask.hidden=focus.hidden=!state.crop;
   $('clipHelp').hidden=state.crop;
   const ratio=Math.min(1074/v.videoWidth,492/v.videoHeight);
   mask.style.cssText='height:'+v.videoHeight*ratio+'rem;width:'+state.width*ratio+'rem;left:'+((1074-v.videoWidth*ratio)/2+state.start*ratio)+'rem';
  }
  v.onloadeddata=()=>{
   if(!Number.isFinite(v.duration)||!v.duration||!v.videoHeight){v.onerror();return}
   seek.max=Math.max(0,v.duration-.001);play.disabled=seek.disabled=false;
   crop.disabled=v.videoWidth<=v.videoHeight*2/3;maskView();sync();
  };
  v.onseeked=v.ontimeupdate=v.onended=sync;
  v.onerror=()=>{closeClip();info('无法读取这个视频。可改用 MP4、WebM 或单张截图。',true)};
  seek.oninput=()=>{v.pause();v.currentTime=+seek.value;sync()};
  focus.oninput=maskView;
  state.toggle=async()=>{
   try{if(v.paused)await v.play();else v.pause();sync()}catch{if(clip===state)info('播放失败，请尝试拖动进度条。',true)}
  };
  state.toggleMask=()=>{state.crop=!state.crop;maskView()};
  state.accept=()=>{
   if(!ready())return;
   state.busy=true;v.pause();sync();
   const canvas=document.createElement('canvas');canvas.width=state.width;canvas.height=v.videoHeight;
   try{
    canvas.getContext('2d').drawImage(v,state.start,0,state.width,v.videoHeight,0,0,canvas.width,canvas.height);
    canvas.toBlob(blob=>{
     if(clip!==state)return;
     closeClip();if(blob)importFile(blob);else info('没有读到画面，请重新选帧。',true);
    },'image/png');
   }catch{closeClip();info('取帧失败，请改用视频截图。',true)}
  };
  v.src=url;
 }
 async function importFile(file){
  if(loading||!draft)return;
  if(!knownType.test(file.type))return info('可使用 PNG、JPG 或 WebP 图片。',true);
  const id=revision,k=selected;
  loading=true;
  $('castBottom').querySelector('.primary').disabled=true;
  info('正在读取本地图片…');
  try{
   const im=await decode(file);
   if(id!==revision)return;
   if(!im.naturalWidth||!im.naturalHeight)throw Error('empty');
   const display=poses.includes(k)?mode(im):null;
   draft.images[k]=file;
   if(display)draft.modes[k]=display;
   loading=false;release();drawEditor();
  }catch{
   loading=false;release();
   if(id===revision){showAction();info('这张图片无法读取，请换一张完整的图片。',true)}
  }
 }
 async function persist(next){
  if(loading)return;
  loading=true;showAction();
  info('正在保存…');
  try{
   await database(next);
   activatePack(next);loading=false;cancel();refreshArt();
   toast(next?.enabled?'已启用「'+next.name+'」的立绘':next?'已切回原版，导入的图片仍然保留。':'本地导入的图片已移除。');
  }catch{
   loading=false;
   showAction();info('未能保存到本机。请检查可用空间后重试，原有素材和进度没有改动。',true);
  }
 }
 function action(cmd,arg){
  if(loading||!draft)return;
  switch(cmd){
   case 'tab':case 'slot':
    if(keys.includes(arg)){selected=arg;drawEditor()}break;
   case 'choose':$('castFile').click();break;
   case 'video':$('castClip').click();break;
   case 'playClip':clip?.toggle();break;
   case 'cropClip':clip?.toggleMask();break;
   case 'useClip':clip?.accept();break;
   case 'mode':draft.modes[selected]=draft.modes[selected]==='frame'?'stand':'frame';drawEditor();break;
   case 'remove':delete draft.images[selected];delete draft.modes[selected];release();drawEditor();break;
   case 'apply':
    if(!legal(draft.name.trim())||!draft.images.s)return;
    persist({...draft,name:draft.name.trim(),enabled:true,book:Edition.book});break;
   case 'original':active?persist({...stored,enabled:false}):exitPanel();break;
   case 'forget':confirmBox('移除已导入的本地图片并恢复原版？源文件和故事进度会保留。',()=>persist(null),'移除');break;
  }
 }
 async function useEdition(id){
  if(loading||!Object.hasOwn(Edition.sets,id))return;
  loading=true;
  try{
   const book=Edition.profile(id);
   const target=book===Edition.book?stored:await database(undefined,book);
   if(target?.enabled){
    const next={...target,enabled:false};
    await database(next,book);
    if(book===Edition.book)activatePack(next);
   }
   if(id!==Edition.id)return Edition.switchTo(id);
   refreshArt();toast('已启用「'+Edition.sets[id]+'」');
  }catch{toast('本机存储暂不可用，未能切换。')}
  finally{loading=false}
 }
 return {open,source,portrait,figure,art,action,restore,cancel,closeClip,useEdition,personal:()=>!!active,busy:()=>loading};
})();
