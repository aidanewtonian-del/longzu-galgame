'use strict';
const Portraits=(()=>{
 const lines={
  tokyo:{s:'Sakura，今天的鸟都往哪里飞？',l:'今天我请客。Sakura 负责明天。',shy:'明天在车上睡着了的话，可以靠一会儿吗？',tease:'那个从刚才就听得见。比手表响。',pout:'你能把胳膊这么粗的铁链咬断吗？',surprise:'是有人，在找我吗？',q:'在想，应该怎么写。',resolve:'让我来选。你跟上我，好不好？',t:'刚才以为，明天要一个人去坐车了。',relief:'绘梨衣一个。自己回来的。'},
  coast:{s:'林主播，今天不去上班吗？',l:'好啊。明天也约我吧。',shy:'有人把我算在明天里了。',tease:'那今天晚上呢？',pout:'我二十二了。',surprise:'等一下，谁要搬家？',q:'……怎么了？',resolve:'我要出去了。把那台调频对讲机给我。',t:'好冷。我快听不见你了。',relief:'下班啦。今天想吃点什么？'}
 };
 Object.assign(lines.tokyo,{rainSurprise:'隔着玻璃，她抬起了手。',rainCry:'两长，一短。我在这里。',rainResolve:'让我来选。你跟上我，好不好？'});
 let id,pose,scene,group,expanded=false;
 Object.assign(lines.tokyo,{seaLook:'昨天，铁塔旁边的那群鸟。',seaWave:'万一它认得我呢？',seaSmile:'这张也算合照。'});
 Object.assign(lines.tokyo,{front:'Sakura，今天的鸟都往哪里飞？',listen:'是有人，在找我吗？',peek:'……等一下。再说一次。刚才鸭子没听见。',tickets:'你猜哪张是你的？',pencil:'把你刚才说的那句话写下来。名字那里，留空。',
  cherry:'两个人一起吃，才会同时变得幸运。',breeze:'想听一听，没有人在找我们的时候，东京是什么声音。',bow:'饭团，两个鲑鱼。还要一颗樱桃。',reach:'明天开始，我来接你。',safe:'刚才以为，明天要一个人去坐车了。',
  rainTicket:'一起去。',rainHeart:'我在这里。',seaRun:'等一下，草帽要飞了！',seaPhoto:'这张也算合照。'});
 const groups={acting:[...Object.keys(Edition.facing),...Object.keys(Edition.gestures)],daily:Edition.all,storm:Object.keys(Edition.rain),shore:Object.keys(Edition.sea)};
 const labels={acting:'正面与动作',daily:'回眸',storm:'红井',shore:'海边'};
 const list=()=>id==='classic'?['s','l','q','t']:id==='tokyo'?groups[group]:Edition.all;
 const current=()=>Edition.id===id&&!Characters.personal();
 const faces=()=>list().map((k,i)=>button('portraits:pose:'+k,'<span><img alt="" src="'+Edition.src(k,id)+'" draggable="false"></span><b>'+Edition.names[k]+'</b>','face','aria-pressed="'+(k===pose)+'" aria-label="'+Edition.names[k]+'"')).join('');
 function sceneName(){
  return {town:id==='tokyo'?'夕照':'海岸',tower:'茶店',fair:'夏祭',night:'雨夜',storm:'红井',shore:'海边'}[scene];
 }
 const arrows=()=>orb('portraits:prev','right','上一张')+orb('portraits:next','right','下一张');
 function open(){
  if(screen!=='title'||Characters.busy())return;
  id=Edition.id;group=id==='tokyo'?'acting':'daily';pose=list()[0];scene='town';expanded=false;
  panel('portraits','角色立绘',
   '<div class="collection"><div id="portraitStage"><img id="portraitBack" alt=""><img id="portraitHero" alt="">'+
   '<div class="inset"></div><div class="portraitMark"></div>'+orb('portraits:zoom','full','全屏欣赏')+
   '<div id="portraitText" aria-live="polite"><b></b><p></p></div></div>'+
   '<div class="albumRight"><div id="suits"></div><div class="albumMeta"><div id="poseGroups"></div><i></i><small></small></div>'+
   '<div id="facegrid"></div><div class="albumPlaces"></div>'+
   '<footer>'+button('portraits:import',icon('photo')+'导入本地素材','flat')+button('portraits:compare','原画对照','flat sourceButton')+'<div id="useSuit"></div></footer></div></div>',
   '当前　'+Edition.titles[Edition.id]+'　·　'+CAST.h+(Characters.personal()?'（本地）':''));
  renderSet();
 }
 function renderSet(){
  $('suits').innerHTML=Object.entries(Edition.sets).map(([k,v])=>button('portraits:set:'+k,v,'','aria-pressed="'+(k===id)+'"')).join('');
  $('facegrid').innerHTML=faces();$('facegrid').classList.toggle('old',id==='classic');
  $('facegrid').classList.toggle('wet',group==='storm'||group==='shore');
  $('facegrid').classList.toggle('summer',group==='shore');
  document.querySelector('.sourceButton').hidden=id!=='tokyo';
  $('poseGroups').innerHTML=id==='tokyo'?Object.entries(labels).map(([key,name])=>button('portraits:group:'+key,name+'<em>'+groups[key].length+'</em>','','aria-pressed="'+(group===key)+'"')).join(''):'<span>表情</span>';
  document.querySelector('[data-do="portraits:import"]').innerHTML=icon('photo')+(Edition.profile(id)===Edition.book?'导入本地素材':'为'+Edition.titles[Edition.id]+'导入');
  $('useSuit').innerHTML=button('portraits:apply',current()?icon('bloom')+'正在使用':Edition.profile(id)===Edition.book?'使用这套立绘':'切换到'+Edition.titles[id],'flat primary',current()?'disabled':'');
  drawFace();drawBackground();
 }
 function drawFace(){
  const pos=list().indexOf(pose),name=id==='tokyo'?'上杉绘梨衣':'汐音';
  for(const btn of $('facegrid').children)btn.setAttribute('aria-pressed',btn.dataset.do==='portraits:pose:'+pose);
  $('portraitHero').src=Edition.src(pose,id);$('portraitHero').alt=name+' · '+Edition.names[pose];
  $('portraitText').querySelector('b').textContent=name;
  $('portraitText').querySelector('p').textContent=lines[Edition.profile(id)][pose];
  document.querySelector('.albumMeta small').textContent=pad(pos+1)+' / '+pad(list().length);
  $('portraitStage').dataset.pose=pose;
  document.querySelector('.portraitMark').textContent=Edition.names[pose];
 }
 function drawBackground(){
  $('portraitBack').src=Edition.src(scene,id);$('portraitStage').dataset.place=scene;
  const places=id==='tokyo'?{town:'夕照',tower:'茶店',fair:'夏祭',night:'雨夜',storm:'红井',shore:'海边'}:{town:'海岸',fair:'夏祭',night:'雨夜'};
  document.querySelector('.albumPlaces').innerHTML='<span>背景</span>'+Object.entries(places).map(([k,v])=>button('portraits:scene:'+k,v,'','aria-pressed="'+(scene===k)+'"')).join('');
 }
 function zoom(){
  expanded='zoom';show('viewer');
  $('viewer').innerHTML='<div id="portraitLightbox" data-place="'+scene+'"><img alt="" src="'+Edition.src(scene,id)+'"><img alt="'+Edition.choices[id]+'" src="'+Edition.src(pose,id)+'"></div>'+
   orb('leaveView','close','关闭')+arrows()+'<span id="lightboxCap"></span>';
  nameZoom();
 }
 function nameZoom(){
  $('lightboxCap').textContent=Edition.choices[id]+'　/　'+Edition.names[pose]+'　·　'+sceneName();
 }
 function compare(whole=false){
  if(id!=='tokyo')return;
  expanded=whole?'original':'compare';
  const card=group==='shore',name=card?'海边留影':'东京塔夕照';
  const original='<img class="originPhoto'+(card?' beachCard':'')+'" draggable="false" alt="'+name+' · 包内原画" src="'+Edition.src(card?'Img_HuiliyiCard':'cover','tokyo')+'">';
  const label='<span class="originCaption">'+name+'　·　包内原画</span>';
  const pair='<div class="sourcePanel">'+original+label+'</div>'+
   '<div class="sourcePanel restored"><img alt="" src="'+Edition.src(scene,id)+'">'+
   '<img id="comparePose" src="'+Edition.src(pose,id)+'" alt="还原立绘">'+
   '<span class="originCaption" id="compareName">还原立绘　·　'+Edition.names[pose]+'</span></div>';
  $('viewer').innerHTML=(whole?'<div id="sourceFull">'+original+'</div>':'<div id="sourcePair">'+pair+'</div>')+
   orb('leaveView','close','返回立绘')+(whole?'':arrows())+
   button(whole?'portraits:compare':'portraits:original',whole?'返回对照':'完整原画','originSwitch');
  show('viewer');
 }
 function move(delta){
  const poses=list();pose=poses[(poses.indexOf(pose)+delta+poses.length)%poses.length];
  drawFace();
  if($('viewer').hidden)return;
  if(expanded==='zoom'){$('portraitLightbox').lastElementChild.src=Edition.src(pose,id);nameZoom()}
  else if(expanded==='original')compare();
  else if(expanded==='compare'){
   $('comparePose').src=Edition.src(pose,id);
   $('compareName').textContent='还原立绘　·　'+Edition.names[pose];
  }
 }
 function action(cmd,arg){
  if(modal!=='portraits'||Characters.busy())return;
  if(cmd==='set'&&Object.hasOwn(Edition.sets,arg)){
   if(arg===id)return;
   id=arg;
   if(id==='tokyo'){group='acting';pose='front'}
   else{
    group='daily';pose=Edition.fallback[pose]||pose;
    if(!['town','fair','night'].includes(scene))scene=scene==='storm'?'night':'town';
    if(!list().includes(pose))pose='s';
   }
   renderSet();
  }else if(cmd==='group'&&id==='tokyo'&&Object.hasOwn(groups,arg)){
   if(group===arg)return;
   group=arg;pose=list()[0];
   scene=group==='storm'||group==='shore'?group:scene==='storm'||scene==='shore'?'town':scene;
   renderSet();
  }else if(cmd==='pose'&&list().includes(arg)){pose=arg;drawFace()}
  else if(cmd==='scene'&&(['town','fair','night'].includes(arg)||id==='tokyo'&&['tower','storm','shore'].includes(arg))){
   if(arg===scene)return;
   scene=arg;drawBackground();
  }
  else if(cmd==='zoom')zoom();
  else if(cmd==='compare'||cmd==='original')compare(cmd==='original');
  else if(cmd==='prev'||cmd==='next')move(cmd==='prev'?-1:1);
  else if(cmd==='apply'&&!current())Characters.useEdition(id);
  else if(cmd==='import')Characters.open();
 }
 return {open,move,action};
})();

