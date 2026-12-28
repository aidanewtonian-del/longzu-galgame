'use strict';
const $=id=>document.getElementById(id);
function show(id,yes=true){
 $(id).hidden=!yes;
 if(['ask','viewer','modal'].includes(id)){
  const blocked=!$('ask').hidden||!$('viewer').hidden;
  $('modal').inert=blocked;
  for(const k of ['play','utility','finish','title'])$(k).inert=blocked||!$('modal').hidden;
 }
}
const icon=k=>'<svg class="ic" aria-hidden="true"><use href="#i-'+k+'"></use></svg>';
const button=(act,text,cl='',more='')=>'<button class="'+cl+'" data-do="'+act+'" '+more+'>'+text+'</button>';
const orb=(act,i,text)=>button(act,icon(i),'round','aria-label="'+text+'" title="'+text+'"');
const pad=n=>String(n).padStart(2,'0'), picture=k=>Characters.source(k);
const snapshot=x=>JSON.parse(JSON.stringify(x));
const defaults={vol:43,bgm:100,sfxVol:100,mute:false,rate:33,delay:22,scale:29,effect:true,sfx:true,readOnly:false};
const tokyo=Edition.tokyo;
const key=tokyo?'shiosai.tokyo.v1.':'shiosai.v1.';
const storeKey=k=>(k==='config'?'shiosai.v1.':key)+k;
let memory={},warning=false;
function read(k,d){if(k in memory)return memory[k];try{return JSON.parse(localStorage.getItem(storeKey(k)))??d}catch{return d}}
function write(k,x){try{localStorage.setItem(storeKey(k),JSON.stringify(x));delete memory[k]}catch{memory[k]=snapshot(x);if(!warning){warning=true;toast('本机存储不可用，退出后进度可能丢失。')}}}
let cfg={...defaults,...read('config',{})}, gallery=read('art',{cover:true}), ends=read('ends',{});
let state=null,screen='title',modal='',running='',textTimer,autoTimer,toastTimer,typed=true,confirmFn=null,hiddenUI=false;
let imageKey='',avatar='',audioKey='',fading=0,ambience=null,activated=false,viewIndex=0;
const tracks=Object.fromEntries(['day','storm','dawn'].map(k=>{
 const a=new Audio('sound/'+k+'.mp3');a.loop=true;a.volume=0;a.preload='auto';return [k,a];
}));
const current=(st=state)=>STORY[st.path.at(-1)];
const valid=x=>!!(x&&Array.isArray(x.path)&&x.path.length>0&&x.path.every(id=>Object.hasOwn(STORY,id))&&Number.isInteger(x.n)&&
 current(x).lines[x.n]&&(x.step==='line'||x.step==='pick'&&current(x).to.options||x.step==='tune'&&current(x).to.tune));
const line=()=>current().lines[state.n];
const route=()=>Object.fromEntries(state.path.slice(0,-1).map((s,i)=>[s,state.path[i+1]]));
const locked=()=>modal||!$('ask').hidden||!$('viewer').hidden;
let assets={};
function cache(k,priority='auto'){
 const im=assets[k]??=new Image();
 if(!im.getAttribute('src')){im.decoding='async';im.fetchPriority=priority;im.src=picture(k)}
 else if(priority==='high')im.fetchPriority='high';
 return im;
}
function toast(txt){clearTimeout(toastTimer);$('toast').textContent=txt;show('toast');toastTimer=setTimeout(()=>show('toast',false),2350)}
function music(k,instant=false){
 if(!activated)return;
 if(k===audioKey&&!instant&&!tracks[k].paused)return;
 audioKey=k;let target=tracks[k];
 if(target.paused&&!cfg.mute&&cfg.vol&&cfg.bgm)target.play().catch(()=>{});
 cancelAnimationFrame(fading);
 const from=Object.values(tracks).map(t=>t.volume),at=performance.now();
 function frame(now){
  let f=instant?1:Math.min(1,(now-at)/850);
  Object.values(tracks).forEach((t,i)=>{
   let end=t===target&&!cfg.mute?cfg.vol*cfg.bgm/10000:0;
   t.volume=Math.max(0,Math.min(1,from[i]*(1-f)+end*f));
   if(f===1&&!end)t.pause();
  });
  if(f<1)fading=requestAnimationFrame(frame);
 }frame(at);
}
function clickFX(){
 if(!cfg.sfx||cfg.mute||!cfg.vol||!cfg.sfxVol)return;
 try{
  const c=ambience??=new AudioContext(),time=c.currentTime;
  const osc=c.createOscillator(),amp=c.createGain();osc.type='sine';osc.frequency.setValueAtTime(1240,time);osc.frequency.exponentialRampToValueAtTime(690,time+.08);
  amp.gain.value=.0001;amp.gain.exponentialRampToValueAtTime(.00085*cfg.vol*cfg.sfxVol/100,time+.004);
  amp.gain.exponentialRampToValueAtTime(.0001,time+.095);osc.connect(amp).connect(c.destination);osc.start();osc.stop(time+.1);
 }catch{}
}
const soundscape=(()=>{
 const source=(name,repeating=false)=>{
  const a=new Audio('sound/'+name+'.mp3');a.loop=repeating;a.volume=0;a.preload='auto';return a;
 };
 const clips={rain:source('rain',true),static:source('static',true),chime:source('chime'),firework:source('firework')};
 if(tokyo){clips.surf=source('surf',true);clips.shutter=source('shutter')}
 const taps=new Set();
 const fadeJobs={};
 let lastCue='',lastLevel={};
 function level(k,target,immediate=false){
  if(immediate){clearInterval(fadeJobs[k]);lastLevel[k]=0;clips[k].volume=0;clips[k].pause();return}
  const el=clips[k];if(target===lastLevel[k])return;
  lastLevel[k]=target;clearInterval(fadeJobs[k]);
  if(target&&el.paused)el.play().catch(()=>{});
  const first=el.volume,at=performance.now();
  const slide=()=>{const p=Math.min(1,(performance.now()-at)/(k==='static'?160:800));
   el.volume=Math.max(0,Math.min(1,first+(target-first)*p));
   if(p===1){if(!target)el.pause();clearInterval(fadeJobs[k])}
  };
  fadeJobs[k]=setInterval(slide,32);
 }
 function knocks(gain){
  try{
   const c=ambience??=new AudioContext();
   const noise=c.createBuffer(1,Math.ceil(c.sampleRate*.18),c.sampleRate);
   const samples=noise.getChannelData(0);for(let j=0;j<samples.length;j++)samples[j]=Math.random()*2-1;
   [0,.54,1.08].forEach((dt,i)=>{
    const t=c.currentTime+dt+.05,src=c.createBufferSource(),amp=c.createGain(),f=c.createBiquadFilter();
    src.buffer=noise;f.type='bandpass';f.Q.value=4;f.frequency.value=720;
    amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(gain*1.5,t+.004);
    amp.gain.exponentialRampToValueAtTime(.0001,t+(i===2?.065:.175));
    taps.add(src);src.onended=()=>taps.delete(src);
    src.connect(f).connect(amp).connect(c.destination);src.start(t);
   });
  }catch{}
 }
 return function refresh(){
  const s=state&&screen==='play'?current():null;
  const v=cfg.mute||!cfg.sfx||!activated?0:cfg.vol*cfg.sfxVol/10000;
  const tune=state?.step==='tune',moment=s?s.id+'-'+state.n:'';
  const wet=s?.id==='off'?0:s?.bg==='night'&&s.id!=='extra'?.24:s?.bg==='storm'?.53:s?.bg==='rescue'&&(tokyo||s.music==='storm')?.39:0;
  if(!v||!s)for(const src of taps)try{src.stop()}catch{}
  level('rain',v*wet,!v);
  const beach=tokyo&&imageKey==='shore'&&(s?.id==='true'||screen==='finish')&&modal!=='memories';
  if(tokyo)level('surf',v*(beach?(screen==='finish'?.24:.38):0),!v);
  const distance=tune?Math.min(1,Math.abs(state.freq-817)/14):0;
  level('static',v*(tune?distance*.32:s?.id==='first'&&state.n<5?.08:0),!v);
  for(const [k,g] of Object.entries({firework:.48,chime:.56,shutter:.8})){
   if(!clips[k])continue;
   clips[k].volume=v*g;
   if(!v||!s||k==='shutter'&&!beach)clips[k].pause();
  }
  if(moment&&moment!==lastCue&&v&&running!=='skip'){
   const cue=(tokyo?{'first-3':'chime','festival-4':'chime','apple-0':'firework','sun-0':'chime','true-15':'shutter','good-2':'chime','extra-0':'chime'}:
    {'first-5':'chime','apple-0':'firework','voice2-0':'firework','sun-0':'chime','good-0':'chime'})[moment];
   if(cue){clips[cue].currentTime=0;clips[cue].play().catch(()=>{})}
   if(/两长.{0,1}一短/.test(line().text))knocks(v);
  }
  lastCue=moment;
 };
})();
function fx(k){
 let str='',rand=Math.random;
 if(!cfg.effect){$('effects').innerHTML='';return}
 const wet=['storm','rescue'].includes(k),light=['cover','town','fair','date','sunrise'].includes(k);
 for(let i=0;i<(wet?88:light?42:14);i++){
  let type=wet?'rain':light&&i<12?'petal':'',w=wet?1:type?rand()*10+7:rand()*4+2;
  let h=wet?rand()*46+24:type?w*.55:w,x=wet?rand()*134:type?rand()*50-30:rand()*100,y=wet?0:type?rand()*115-60:rand()*92;
  str+='<i class="'+type+'" style="width:'+w+'rem;height:'+h+'rem;left:'+x+'%;top:'+y+'%;animation-delay:-'+rand()*24+'s;animation-duration:'+(wet?.55+rand()*.36:type?13+rand()*12:4+rand()*7)+'s"></i>';
 }$('effects').innerHTML=str;
}
let paintSeq=0;
function paint(k,pose='',close=false){
 const original=tokyo&&!Characters.personal()&&k==='cover';
 $('stage').classList.toggle('sourceArt',original);
 if(k!==imageKey){
  const seq=++paintSeq,prev=imageKey;
  imageKey=k;const im=cache(k,'high');
  const draw=()=>{
   if(seq!==paintSeq)return;
   const b=$('back'),f=$('front');
   b.style.backgroundImage=f.style.backgroundImage;
   const cut=original||tokyo&&prev==='cover'&&!Characters.personal();
   f.style.transition='none';f.style.opacity=prev&&!cut?'0':'1';f.style.backgroundImage='url("'+picture(k)+'")';
   void f.offsetWidth;f.style.transition='';f.style.opacity=1;fx(k);
  };
  if(im.complete) draw();else im.decode().then(draw).catch(draw);
 }
 const look=Characters.portrait(k,pose);
 if(look?.mode==='standard')cache(pose,'high');
 $('girl').dataset.pose=look?.mode==='standard'?pose:'';
 $('stage').classList.toggle('newCover',k==='cover'&&!!look);
 $('girl').className=k+(close?' close':'')+(screen==='finish'?' finalArt':'');
 const tag=look?look.src+look.mode:'';
 if(tag!==avatar){
  const el=$('girl'),last=el.firstElementChild;
  avatar=tag;
  // A face change shouldn't trigger a second entrance animation.
  if(look&&last&&last.classList.contains('cast-'+look.mode)){
   last.setAttribute('src',look.src);
  }else el.innerHTML=look?Characters.figure(look):'';
 }
}
function utility(){
 $('utility').innerHTML=orb('sound',cfg.mute?'mute':'audio',cfg.mute?'开启声音':'静音')+orb('full','full','切换全屏 · F')+
 (screen==='title'?(window.chrome?.webview?orb('exit','exit','退出游戏'):''):orb('home','home','返回标题'));
}
function apply(){
 document.documentElement.style.setProperty('--text',cfg.scale+'rem');
 $('stage').classList.toggle('still',!cfg.effect);utility();
}
function home(){
 closePanel();halt();clean(false);state=null;screen='title';show('play',false);show('finish',false);
 show('title');paint('cover');music('day');soundscape();
 document.title='潮声未晚 · '+Edition.titles[Edition.id];
 $('stage').classList.toggle('tokyo',tokyo);
 document.querySelector('.seal').innerHTML=tokyo?'东<br>京':'夏<br>祭';
 document.querySelector('.edition').innerHTML='<i></i>'+(tokyo?'东京篇　·　'+CAST.h:'雾浦篇　·　'+CAST.h)+'<span>DEMO　05</span>';
 $('switchBook').innerHTML=icon('book')+(tokyo?'前往雾浦篇':'前往东京篇')+icon('right');
 const list=[['start','开始故事','START','start'],['continue','继续故事','CONTINUE','continue'],['load','读取存档','LOAD','book'],['memories','夏日回忆','EXTRA','photo'],['character','角色立绘','CAST','character'],['settings','系统设置','CONFIG','settings']];
 $('mainMenu').innerHTML=list.map(([a,c,e,i])=>button(a,icon(i)+'<b>'+c+'</b><small>'+e+'</small>','',a==='continue'&&!valid(read('auto'))?'disabled':'')).join('');
 utility();
}
function clean(on){hiddenUI=on;$('stage').classList.toggle('clean',on);if(on)setRun('')}
function setRun(v){
 if(v==='skip'&&cfg.readOnly&&!Reading.has(current().id,state.n)){v='';toast('遇到未读对白，已停止快进')}
 clearTimeout(autoTimer);running=v;
 for(let b of $('tools').children)b.classList.toggle('on',b.dataset.do===v);
 $('mode').textContent=v==='auto'?'自动播放':v==='skip'?(cfg.readOnly?'已读快进':'快进中'):'';
 if(v==='skip'&&!typed)complete();
 else if(v&&typed)schedule();
}
function halt(){clearTimeout(textTimer);typed=true;setRun('')}
function schedule(){
 clearTimeout(autoTimer);
 if(!running||locked()||screen!=='play'||state.step!=='line'||hiddenUI||!typed)return;
 autoTimer=setTimeout(()=>advance(true),running==='skip'?85:cfg.delay*100+line().text.length*42);
}
function complete(){
 clearTimeout(textTimer);typed=true;$('sentence').textContent=line().text;show('next');schedule();
}
function typeLine(){
 const str=line().text;clearTimeout(textTimer);show('next',false);typed=false;
 if(!cfg.rate||running==='skip')return complete();
 const start=performance.now();$('sentence').textContent='';
 const tick=()=>{let n=Math.floor((performance.now()-start)/cfg.rate)+1;if(n>=str.length)complete();
  else{$('sentence').textContent=str.slice(0,n);textTimer=setTimeout(tick,Math.min(30,cfg.rate))}
 };tick();
}
function saveData(){return {...snapshot(state),at:Date.now()}}
function resume(x){
 if(!valid(x))return toast('没有找到可用的进度');
 closePanel();halt();clean(false);state=snapshot(x);screen='play';show('title',false);show('finish',false);show('play');utility();render();
}
const startAt=id=>resume({path:[id],n:0,step:'line',freq:790});
// The three opening lines refer to the duck in the supplied rooftop illustration.
function frameFor(s,n){
 if(tokyo&&s.id==='true'&&Edition.sea[s.lines[n].pose])return 'shore';
 return tokyo&&!Characters.personal()&&s.id==='first'&&n<3?'cover':s.bg;
}
function render(){
 const s=current(),l=line();clearTimeout(textTimer);clearTimeout(autoTimer);clean(false);
 const bg=frameFor(s,state.n);
 if(!gallery[bg]){gallery[bg]=true;write('art',gallery)}
 if(running==='skip'&&cfg.readOnly&&!Reading.has(s.id,state.n)){setRun('');toast('遇到未读对白，已停止快进')}
 paint(bg,l.pose,s.id==='last');music(s.music);soundscape();
 // Prioritize the next change of expression even if the idle queue is still catching up.
 if(!Characters.personal()&&running!=='skip'){
  const next=s.lines.slice(state.n+1).find(row=>row.pose&&row.pose!==l.pose);
  if(next)cache(next.pose,'high');
 }
 $('time').textContent=bg==='shore'?'07:12':s.time;$('place').textContent=s.place;
 const chapter=tokyo&&ENDINGS[s.id]?ENDINGS[s.id].title:CHAPTER[s.ch];
 $('folio').innerHTML='<span>'+(s.ch===5?'EXTRA':'CH. '+pad(s.ch+1))+'</span><b>'+chapter+'</b>';
 const paper=tokyo&&l.who===CAST.h;
 const mark=paper&&!Characters.personal()?'<img class="duckMark" src="'+Edition.src('HuiLiYi_Icon_Light')+'" alt="">':icon('bloom');
 $('speaker').innerHTML=l.who?mark+l.who+(paper?'<small>手记</small>':''):'';
 $('talk').classList.toggle('notebook',paper);
 show('talk',state.step==='line');show('branch',state.step!=='line');
 if(state.step==='line')typeLine();
 else{halt();if(state.step==='pick')choices();else if(state.step==='tune')tuner()}
 write('auto',saveData());
}
function advance(byTime=false){
 if(locked()||screen!=='play')return;
 if(hiddenUI)return clean(false);
 if(state.step!=='line')return;
 if(running&&!byTime){setRun('');return}
 if(!typed)return complete();
 const s=current();
 Reading.visit(s.id,state.n);
 if(++state.n<s.lines.length)return render();
 state.n--;
 const to=typeof s.to==='function'?s.to(route()):s.to;
 if(typeof to==='string')return go(to);
 if(to.end)return finish(to.end);
 state.step=to.options?'pick':'tune';render();
}
function go(id){state.path.push(id);state.n=0;state.step='line';render()}
function back(){
 if(locked()||screen!=='play')return;
 if(hiddenUI)return clean(false);
 if(state.step==='line'&&state.n===0&&state.path.length===1){
  setRun('');if(!typed)complete();
  return toast('已经到开头了');
 }
 halt();
 if(state.step!=='line')state.step='line';
 else if(state.n>0)state.n--;
 else{
  state.path.pop();let s=current();state.n=s.lines.length-1;state.step=s.to.options?'pick':s.to.tune?'tune':'line';
 }
 render();if(state.step==='line')complete();
}
const branchNav='<div id="branchFoot">'+[['back','rewind','上一句'],['save','save','存档'],['load','book','读档'],['history','log','回看'],['settings','settings','设置']].map(([a,i,t])=>button(a,icon(i)+t)).join('')+'</div>';
function choices(){
 const s=current(),p=s.to,no=['first','apple','signal','last'].indexOf(s.id)+1;
 $('branch').innerHTML='<small>✦　分 歧　·　'+pad(no)+'　✦</small><h2>'+p.title+'</h2>'+p.options.map(([txt,id],n)=>button('choice:'+id,icon('bloom')+txt+'<i>0'+(n+1)+'</i>','choice')).join('')+branchNav;
}
function tuner(){
 $('branch').innerHTML='<div id="radio"><small>雾 浦 放 送 局　 /　调 频 接 收 机</small><b id="mhz"></b><div class="lines"><span>78</span><span>80</span><span>82</span><span>84</span><span>86</span></div><input type="range" aria-label="调节接收频率" min="780" max="860" id="freq" value="'+state.freq+'"><p id="radioHint"></p><div class="actionRow">'+button('tune','自动调频','flat')+button('connect','接通她的声音','flat primary','id="connect"')+'</div></div>'+branchNav;
 $('freq').oninput=updateFreq;updateFreq();
 if(tokyo)$('radio').querySelector('small').textContent='红 井　 /　调 频 接 收 机';
}
function updateFreq(){
 const n=state.freq=+$('freq').value,hit=n===817;
 $('mhz').textContent='FM  '+(n/10).toFixed(1)+'  MHz';$('radio').classList.toggle('found',hit);
 $('radioHint').textContent=tokyo?(hit?'两长，一短。玻璃那边传来敲击声。':'调到车票上的日期。八月十七，81.7。'):
  hit?'「……是我。你终于听见了。」':'拖动刻度寻找她的声音。她说过，八月十七，81.7。';
 $('connect').disabled=!hit;soundscape();write('auto',saveData());
}
function souvenir(after){
 const note=after?'明天的车票我买好了。<br>老规矩，海在左边。<br>这次换我拍你。':'照片里有我。<br>我看着的地方有你。<br>所以是合照。';
 const card='<div class="postcard"><div class="cardFront"><img draggable="false" src="'+Edition.src('Img_HuiliyiCard')+'" alt="绘梨衣的海边留影"><b>七 里 滨</b></div>'+
  '<div class="cardBack"><img alt="" src="'+Edition.src('HuiLiYi_Icon_Normal')+'"><time>八月十七日　·　'+(after?'一年后':'七里滨')+'</time><p>'+note+'</p><i>绘梨衣</i></div></div>'+
  '<span class="cardHint">翻看背面　↻</span>';
 return button('turnPhoto',card,'souvenir','aria-label="翻看照片背面" aria-pressed="false"');
}
function flipPhoto(){
 const card=document.querySelector('#finish .souvenir');
 if(!card||screen!=='finish')return;
 const turned=card.classList.toggle('turned');
 card.setAttribute('aria-pressed',String(turned));
 card.setAttribute('aria-label',turned?'看照片正面':'翻看照片背面');
 card.querySelector('.cardHint').textContent=turned?'看看正面　↻':'翻看背面　↻';
}
function finish(id){
 halt();screen='finish';show('play',false);show('finish');utility();
 if(id!=='extra'){ends[id]=saveData();write('ends',ends)}
 const e=ENDINGS[id]||{bg:'cover',title:tokyo?'去程以外':'夏天的背面',label:'AFTER STORY',desc:tokyo?'明天开始，我来接你。':'明天见。往后的每一个明天，都见。',hint:''};
 const photo=tokyo&&!Characters.personal()&&(id==='true'||id==='extra');
 paint(photo?(id==='true'?'shore':'tower'):e.bg);music(id==='bad'?'storm':'dawn');soundscape();
 $('finish').innerHTML='<article><span>✦　 '+e.label+'　 ✦</span><h2>'+e.title+'</h2><p>'+e.desc+'</p><div>'+e.hint+'</div><footer class="actionRow">'+
 (id==='true'?button('extra','播放后日谈','flat primary'):id==='bad'?button('again',tokyo?'给昨天写回信':'把广播送回昨天','flat primary'):'')+(id!=='extra'?button('branches','重选分歧','flat'):'')+button('memories','夏日回忆','flat')+button('home','返回标题','flat')+'</footer></article>'+(photo?souvenir(id==='extra'):'');
}
function confirmBox(txt,fn,ok='确定'){
 confirmFn=fn;show('ask');$('ask').innerHTML='<div class="paper"><p>'+txt+'</p><div class="actionRow">'+button('no','取消','flat')+button('yes',ok,'flat primary')+'</div></div>';
}
function closePanel(){if(modal==='character')Characters.cancel();modal='';show('modal',false);show('ask',false);show('viewer',false);confirmFn=null;$('modal').replaceChildren()}
function panel(id,name,content,note=''){
 clearTimeout(toastTimer);show('toast',false);
 modal=id;setRun('');show('modal');$('modal').innerHTML='<article class="paper sheet"><header>'+icon('bloom')+'<h2>'+name+'</h2><span>'+note+'</span>'+orb('close','close','关闭 · Esc')+'</header><div class="inside">'+content+'</div></article>';
}
function slotPanel(isSave){
 let html='<div class="slots">';
 for(let i=0;i<9;i++){
  const k=i?'slot'+i:'auto',x=read(k),s=valid(x)&&current(x),d=s&&new Date(x.at);
  let stamp=s?pad(d.getMonth()+1)+' / '+pad(d.getDate())+'　'+pad(d.getHours())+':'+pad(d.getMinutes()):'';
  html+=button((isSave?'saveTo:':'loadFrom:')+k,'<div class="slotLabel"><b>'+(i?'存档　'+pad(i):'自动存档')+'</b><time>'+stamp+'</time></div>'+
  (s?'<div class="saveText">'+Characters.art(frameFor(s,x.n),undefined,s.lines[x.n].pose)+'<div><b>'+s.place+'</b><p>'+(x.step==='line'?s.lines[x.n].text:x.step==='tune'?'调频接收机':s.to.title)+'</p></div></div>':'<div class="empty">—　空　—</div>'),'slot',(!i&&isSave)||(!isSave&&!s)?'disabled':'');
 }
 const q=read('quick'),has=valid(q),date=has&&new Date(q.at);
 const quickLabel=isSave?'F5　快速保存':has?'F9　快速读取　'+pad(date.getHours())+':'+pad(date.getMinutes()):'暂无快速存档';
 const quick=button(isSave?'quickSave':'quickLoad',quickLabel,'quickSlot',isSave||has?'':'disabled');
 panel(isSave?'save':'load',isSave?'保存进度':'读取存档',html+'</div>',Edition.titles[Edition.id]+'　·　'+(isSave?'选择一个手动存档位':'选择要继续的进度')+quick);
}
function quickSave(){
 if(screen!=='play'||!valid(state))return;
 setRun('');write('quick',saveData());
 if(modal==='save')closePanel();
 toast('已快速保存　·　'+current().place);
}
function quickLoad(){
 const x=read('quick');
 if(!valid(x))return toast('本篇还没有快速存档');
 setRun('');
 const when=new Date(x.at),info=pad(when.getMonth()+1)+' 月 '+pad(when.getDate())+' 日　'+pad(when.getHours())+':'+pad(when.getMinutes());
 confirmBox('读取「'+current(x).place+'」的快速存档？<br><small>'+info+'　·　自动存档将更新</small>',()=>resume(x),'读取');
}
function historyPanel(){
 let str='<div id="logs">';
 state.path.forEach((id,j)=>{
  const s=STORY[id],last=j===state.path.length-1;
  if(!j||s.ch!==STORY[state.path[j-1]].ch)str+='<h3>◇　'+CHAPTER[s.ch]+'　◇</h3>';
  s.lines.slice(0,last?state.n+1:undefined).forEach((l,n)=>str+=button('jump:'+j+':'+n,'<b>'+(l.who||'')+'</b><span>'+l.text+'</span>','log'));
  if(!last&&s.to.options)str+=button('rewind:'+j,'<b>选择</b><span>'+s.to.options.find(x=>x[1]===state.path[j+1])[0]+'</span>','log picked');
 });
 panel('history','对白回看',str+'</div>','点击任意一句，从那里重新开始');$('logs').scrollTop=$('logs').scrollHeight;
}
function branches(){
 let html='<div class="routes">';
 state.path.forEach((id,j)=>{
  const s=STORY[id];if(!s.to.options)return;
  const c=s.to.options.find(x=>x[1]===state.path[j+1]);
  html+=button('rewind:'+j,Characters.art(s.bg)+'<div><small>'+s.time+'　'+s.place+'</small><h3>'+s.to.title+'</h3><p>上次选择　'+c[0]+'</p></div>'+icon('rewind'),'route');
 });
 panel('branches','重选分歧',html+'</div>','保留此前的选择，从这里改写故事');
}
function jump(j,n){
 const x=snapshot(state);x.path=x.path.slice(0,j+1);x.n=n??current(x).lines.length-1;x.step=n==null?'pick':'line';resume(x);
}
function memories(page='art'){
 const options=[['art','场景画廊'],...(tokyo?[['journal',Characters.personal()?'随身手记':'绘梨衣手记']]:[]),['end','结局回放'],['song','音乐鉴赏']];
 let tabs='<nav class="tabs">'+options.map(([k,t])=>button('tab:'+k,t,k===page?'selected':'','aria-pressed="'+(k===page)+'"')).join('')+'</nav>',html='';
 if(page==='art'){
  html='<div class="photos'+(tokyo?' tokyoPhotos':'')+'">'+Object.keys(GALLERY).map((k,i)=>button('view:'+i,gallery[k]?Characters.art(k)+'<span>'+GALLERY[k]+'</span>':icon('lock'),'photo',gallery[k]?'':'disabled aria-label="未解锁的场景"')).join('')+'</div>';
 }else if(tokyo&&page==='journal'){
  html=Journal.html();
 }else if(page==='end'){
  html='<div class="endingList">'+Object.entries(ENDINGS).map(([k,e])=>button('replay:'+k,ends[k]?Characters.art(e.bg)+'<div><small>'+e.label+'</small><b>'+e.title+'</b></div>':icon('lock')+'　尚未解锁','endCard',ends[k]?'':'disabled')).join('')+'</div>'+
    button('extra',ends.true?'后日谈　·　'+CHAPTER[5]:icon('lock')+'　达成真结局后解锁后日谈','flat wide',ends.true?'':'disabled');
 }else{
  html='<div class="songs">'+[['day','有风的石阶','town'],['storm','龙潮警报','storm'],['dawn','明日放晴','sunrise']].map(([k,t,b],i)=>button('song:'+k,Characters.art(gallery[b]?b:'cover')+'<i>0'+(i+1)+'</i><b>'+t+'</b>'+icon('auto'),'song '+(k===audioKey?'selected':''))).join('')+'</div>';
 }
 const artKeys=Object.keys(GALLERY);
 panel('memories','夏日回忆',tabs+html,'画廊　'+artKeys.filter(k=>gallery[k]).length+' / '+artKeys.length+(tokyo?'　　 手记　'+Journal.count()+' / '+Journal.total:'')+'　　 结局　'+Object.keys(ends).length+' / 3');
 soundscape();
}
function view(i){
 const k=Object.keys(GALLERY)[i];if(!gallery[k])return;viewIndex=i;
 show('viewer');$('viewer').innerHTML=Characters.art(k)+orb('leaveView','close','关闭')+orb('prevImage','right','上一张')+orb('nextImage','right','下一张');
}
function rotateView(dir){let i=viewIndex,keys=Object.keys(GALLERY);do{i=(i+dir+keys.length)%keys.length}while(!gallery[keys[i]]);view(i)}
function replay(k){
 const x=snapshot(ends[k]);let i=x.path.findIndex(id=>id==='open'||id==='off');
 if(i>=0)x.path=x.path.slice(0,i+1);x.n=0;x.step='line';resume(x);
}
const pct=n=>n+'%';
const fmt={vol:pct,bgm:pct,sfxVol:pct,rate:n=>n?n+' 毫秒':'瞬间',delay:n=>(n/10).toFixed(1)+' 秒',scale:n=>n+' 号'};
function settings(){
 let rows=[['vol','游戏音量',0,100],['bgm','背景音乐',0,100],['sfxVol','环境音效',0,100],['rate','单字间隔',0,70],['delay','自动等待',5,60],['scale','文字大小',24,34]].map(([k,t,a,b])=>
  '<label>'+t+'<input type="range" data-option="'+k+'" min="'+a+'" max="'+b+'" value="'+cfg[k]+'"><span id="v'+k+'">'+fmt[k](cfg[k])+'</span></label>').join('');
 const switches=[['sfx','音效'],['effect','动效'],['mute','静音'],['readOnly','仅跳已读']].map(([k,t])=>button('switch:'+k,t+' '+(cfg[k]?'开':'关'),'flat '+(cfg[k]?'selected':''),'aria-pressed="'+!!cfg[k]+'"')).join('');
 panel('settings','系统设置','<div class="prefs"><div>'+rows+'<div class="actionRow">'+switches+'</div><div id="sample">八月十七日，晴。明天也约我吧。</div></div><div class="keys"><h3>操作说明</h3>'+
 [['左键 / 空格 / 回车','继续对白'],['滚轮向上 / ←','回到上一句'],['右键 / H','隐藏界面'],['A / S','自动 / 快进'],['L / Esc','回看 / 菜单'],['1 / 2','选择分支'],['F5 / F9','快速保存 / 读取'],['F','切换全屏']].map(([a,b])=>'<div><span>'+a+'</span>'+b+'</div>').join('')+
 '<div class="actionRow">'+button('default','恢复默认','flat')+button('full','全屏切换','flat primary')+'</div></div></div>','修改后自动保存');
}
function toggleMute(){cfg.mute=!cfg.mute;write('config',cfg);utility();music(audioKey||'day',true);soundscape();toast(cfg.mute?'已静音':'声音已开启')}
function exitPanel(){
 if(modal==='character'&&Characters.busy())return;
 if(!$('ask').hidden){confirmFn=null;Characters.closeClip();return show('ask',false)}
 if(!$('viewer').hidden)return show('viewer',false);
 const leaveMusic=modal==='memories';
 if(leaveMusic)music(screen==='title'?'day':screen==='finish'&&current().id!=='bad'?'dawn':current().music);
 closePanel();if(leaveMusic)soundscape();$('stage').focus();
}
function homeAction(){
 if(screen==='play'){setRun('');confirmBox('进度已自动保存。回到标题画面吗？',home,'返回标题')}
 else home();
}
function action(str){
 const [a,b,c]=str.split(':');
 switch(a){
 case 'start':if(valid(read('auto')))confirmBox('开始新故事会更新自动存档。手动存档和回忆会保留。',()=>startAt('first'),'开始故事');else startAt('first');break;
 case 'continue':resume(read('auto'));break;
 case 'home':homeAction();break;
 case 'sound':toggleMute();break;
 case 'exit':confirmBox('要离开'+(tokyo?'东京':'雾浦')+'吗？',()=>window.chrome?.webview?.postMessage('quit'),'退出游戏');break;
 case 'full':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>toast('当前窗口无法全屏'));break;
 case 'settings':settings();break;
 case 'character':Portraits.open();break;
 case 'portraits':Portraits.action(b,c);break;
 case 'otherbook':Edition.switchTo(Edition.other);break;
 case 'costume':Characters.action(b,c);break;
 case 'switch':cfg[b]=!cfg[b];write('config',cfg);apply();music(audioKey||'day',true);soundscape();fx(imageKey);settings();break;
 case 'default':cfg={...defaults};write('config',cfg);apply();music(audioKey||'day',true);soundscape();fx(imageKey);settings();break;
 case 'load':case 'save':slotPanel(a==='save');break;
 case 'quickSave':quickSave();break;
 case 'quickLoad':quickLoad();break;
 case 'loadFrom':if(screen==='play')confirmBox('读取后将更新当前自动存档。继续吗？',()=>resume(read(b)),'读取');else resume(read(b));break;
 case 'saveTo':{
   let done=()=>{write(b,saveData());closePanel();toast('已保存到存档 '+pad(b.slice(4)))};
   if(valid(read(b)))confirmBox('要覆盖这个手动存档吗？',done,'覆盖');else done();break;
 }
 case 'close':case 'no':case 'leaveView':exitPanel();break;
 case 'yes':{const fn=confirmFn;show('ask',false);confirmFn=null;fn?.();break}
 case 'choice':if(state.step==='pick'&&current().to.options.some(x=>x[1]===b))go(b);break;
 case 'tune':$('freq').value='817';updateFreq();break;
 case 'connect':if(state.freq===817)go(current().to.tune);break;
 case 'back':back();break;
 case 'hide':clean(!hiddenUI);break;
 case 'history':historyPanel();break;
 case 'skip':case 'auto':setRun(running===a?'':a);break;
 case 'jump':jump(+b,+c);break;
 case 'rewind':jump(+b);break;
 case 'branches':branches();break;
 case 'memories':case 'tab':memories(b);break;
 case 'note':Journal.action(b,c);break;
 case 'view':view(+b);break;
 case 'prevImage':case 'nextImage':rotateView(a==='prevImage'?-1:1);break;
 case 'replay':replay(b);break;
 case 'extra':startAt('extra');break;
 case 'turnPhoto':flipPhoto();break;
 case 'again':startAt('again');break;
 case 'song':
  if(!cfg.bgm||!cfg.vol)return toast('请先在设置中调高游戏音量和背景音乐');
  if(cfg.mute)toggleMute();music(b);memories('song');break;
 }
}
function activate(){if(!activated){activated=true;music(screen==='title'?'day':current().music)}}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(b?.disabled)return;
 activate();
 if(b){if(e.detail)b.blur();if(b.dataset.do!=='sound')clickFX();action(b.dataset.do);return}
 if(e.target.closest('#viewer')||['ask','modal'].includes(e.target.id))return exitPanel();
 if(e.target.closest('#play')&&!e.target.closest('#branch'))advance();
});
document.addEventListener('input',e=>{
 let k=e.target.dataset.option;if(!k)return;cfg[k]=+e.target.value;$('v'+k).textContent=fmt[k](cfg[k]);write('config',cfg);apply();
 if(k==='vol'||k==='bgm'||k==='sfxVol'){music(audioKey||'day',true);soundscape()}
});
function escapeMenu(){
 if(locked())return exitPanel();
 if(hiddenUI)return clean(false);
 if(running)return setRun('');
 if(screen==='finish')return home();
 settings();
}
document.addEventListener('contextmenu',e=>{
 e.preventDefault();
 if(locked())return exitPanel();
 if(screen==='play'&&state.step==='line')clean(!hiddenUI);
});
document.addEventListener('keydown',e=>{
 if(e.isComposing||e.keyCode===229)return;
 let k=e.key.toLowerCase();
 if(e.ctrlKey||e.altKey||e.metaKey||k==='tab')return;
 if(k==='f5'||k==='f9'){
  e.preventDefault();
  if(e.repeat||!$('ask').hidden||!$('viewer').hidden||modal&&modal!=='save'&&modal!=='load')return;
  if(k==='f5'&&screen==='play'&&modal!=='load')quickSave();
  if(k==='f9'&&modal!=='save')quickLoad();
  return;
 }
 if(k==='escape'){e.preventDefault();return escapeMenu()}
 if(e.target.matches('input[type=text]'))return;
 if(e.target.closest('input')&&['arrowleft','arrowright','arrowup','arrowdown','home','end'].includes(k))return;
 if(e.target.closest('button')&&(k===' '||k==='enter'))return;
 if(e.repeat)return;
 activate();
 if(!$('viewer').hidden){
  if(['arrowleft','arrowright'].includes(k))(modal==='portraits'?Portraits.move:Journal.viewing()?Journal.move:rotateView)(k==='arrowleft'?-1:1);
  else if(k===' '||k==='enter')exitPanel();return;
 }
 if((modal==='portraits'||Journal.isOpen())&&['arrowleft','arrowright'].includes(k)){
  e.preventDefault();(modal==='portraits'?Portraits.move:Journal.move)(k==='arrowleft'?-1:1);return;
 }
 if(locked())return;
 if(k==='f'){action('full');return}
 if(screen==='title'&&k==='enter'){action('start');return}
 if(screen!=='play')return;
 if([' ','enter','arrowright'].includes(k)){
  e.preventDefault();if(state.step==='tune'&&state.freq===817)action('connect');else advance();return;
 }
 if(k==='arrowleft'||k==='backspace'){e.preventDefault();return back()}
 if(k==='l')return historyPanel();
 if(state.step==='pick'&&['1','2'].includes(k))return action('choice:'+current().to.options[+k-1][1]);
 if(state.step==='line'&&['a','s','h'].includes(k)){if(hiddenUI)return clean(false);action({a:'auto',s:'skip',h:'hide'}[k])}
});
let wheel=0;
document.addEventListener('wheel',e=>{
 if(locked()||screen!=='play'||performance.now()-wheel<200||Math.abs(e.deltaY)<5)return;
 wheel=performance.now();e.deltaY<0?back():advance();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)setRun('')});
$('tools').innerHTML=[['auto','自动'],['skip','快进'],['log','回看','history'],['save','存档'],['book','读档','load'],['settings','设置'],['hide','隐藏']].map(([i,t,a])=>button(a||i,icon(i)+t)).join('');
function warmArt(){
 const batch=assets;
 const keys=new Set([...Object.keys(ART),...Edition.all,...(tokyo?[...Object.keys(Edition.fallback),'shore','Img_HuiliyiCard','HuiLiYi_Icon_Light','HuiLiYi_Icon_Normal']:[])]);
 for(const k of keys)batch[k]??=new Image();
 for(const k of tokyo?['cover','town','front','HuiLiYi_Icon_Light']:['cover','town','s'])cache(k,'high');
 const order=[...new Set([...Object.values(STORY).flatMap(s=>[s.bg,...s.lines.map(l=>l.pose)]),...keys])].filter(k=>keys.has(k));
 function pump(){
  if(batch!==assets)return;
  let pending=0;
  for(const im of Object.values(batch))if(im.getAttribute('src')&&!im.complete)pending++;
  while(order.length&&pending<3){
   const k=order.shift();
   if(!batch[k].getAttribute('src')){cache(k,'low');pending++}
  }
  if(order.length)setTimeout(pump,75);
 }
 batch.cover.decode().catch(()=>{}).finally(()=>setTimeout(pump,160));
}
function refreshArt(){
 ++paintSeq;avatar='';imageKey='';assets={};$('girl').replaceChildren();
 $('front').style.backgroundImage='none';$('back').style.backgroundImage='none';
 home();warmArt();
}
Reading.restore();
apply();
Characters.restore().then(()=>{home();warmArt()});

