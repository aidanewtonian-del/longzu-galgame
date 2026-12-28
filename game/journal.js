'use strict';
// Only scene names and the last read line are saved. This also works with 0.4 saves.
const Reading=(()=>{
 const seen=Object.create(null);
 const has=(id,n)=>(seen[id]??-1)>=n;
 function remember(id,n){
  if(!Object.hasOwn(STORY,id)||!Number.isInteger(n)||n<0||n>=STORY[id].lines.length||has(id,n))return false;
  seen[id]=n;return true;
 }
 function visit(id,n){if(remember(id,n))write('read',seen)}
 function importPath(x,ended=false){
  if(!valid(x))return false;
  let changed=false;
  x.path.forEach((id,i)=>{
   const last=i===x.path.length-1;
   const n=last?x.n-(ended||x.step!=='line'?0:1):STORY[id].lines.length-1;
   if(remember(id,n))changed=true;
  });
  return changed;
 }
 function restore(){
  for(const [id,n] of Object.entries(read('read',{})))remember(id,n);
  let changed=false;
  for(const x of Object.values(ends))if(importPath(x,true))changed=true;
  for(let i=0;i<=8;i++)if(importPath(read(i?'slot'+i:'auto')))changed=true;
  if(changed)write('read',seen);
  if(tokyo&&(has('true',8)||valid(ends.true))&&!gallery.shore){gallery.shore=true;write('art',gallery)}
 }
 return {has,visit,restore};
})();

const Journal=(()=>{
 // Each leaf is tied to a particular moment. Entries from different routes can coexist.
 const pages=[
  ['first',5,'town','front','08.16　16:17','芝公园天台','飞到哪里去','和她在天台上说说话。',
   ['今天有一只鸟飞过铁塔。','我看着它，他也看着它。','后来我把脸转过来，','他还在看我。']],
  ['tower',5,'tower','cherry','08.16　17:02','喫茶店','樱桃的规矩','陪她喝完汽水。',
   ['两个人要同时吃掉樱桃。','这是我刚刚定的规矩。','他咬得太快了。','明天要再练习一次。']],
  ['festival',9,'fair','breeze','08.16　19:18','风铃摊前','东京的声音','去夜市听一会儿风铃。',
   ['风铃响了七下。','他的表走了二十六下。','还有一个声音，越数越快。','我没有告诉他，','我的也一样。']],
  ['record',9,'fair','tickets','08.16　19:45','旧票房','少了一片花瓣','烟花下，把两张票叠在一起。',
   ['剪坏了。','他说这样就不会认错了。','那我也有一个问题。','如果我把鸭子藏起来呢？','他说的答案，我想再听一遍。']],
  ['confess',8,'fair','pencil','08.16　19:45','旧票房','填空题','烟花下，告诉她你的心意。',
   ['今天教他写了一道填空题。','我喜欢＿＿＿＿。','他把我的名字写上去了。','另一行是我写的。','这页不许撕。']],
  ['voice2',3,'storm','rainTicket','08.16　23:59','红井 · 玻璃两侧','小小的月亮','带着有记号的车票，听完她的选择。',
   ['车票湿了，字好像要跑掉了。','我把它举起来。','玻璃那边也升起了半个月亮。','原来两张票，','真的能拼回同一朵花。']],
  ['hands',2,'storm','rainHeart','08.16　23:59','红井 · 玻璃两侧','有一点歪','留下两张完整的票，听完她的选择。',
   ['票和票一模一样。','还好，手可以做别的事。','我的心有一点歪。','他的比我的大好多。','也有一点歪。']],
  ['safe',5,'night','safe','08.17　00:06','零号站台','数到三','让两个人一起回到站台。',
   ['第一次，他还在呼吸。','第二次，我也在呼吸。','第三次他问我，','「你的手怎么这么凉？」','我就把两只都给他暖了。']],
  ['good',8,'town','reach','次年四月','芝公园天台','欠了一个春天','在樱花开的时候，再走一遍天台。',
   ['樱花落进了他的帽子里。','他说他迟到了八个月。','其实我也早到了两个钟头。','这件事先不告诉他。','要收利息的。']],
  ['true',19,'shore','seaPhoto','08.17　07:12','七里滨','第一张合照','坐上清晨的电车，去看海。',
   ['洗出来的时候，海是蓝色的。','我头上没有鸭子。','他问，为什么算合照呢？','因为我看着的地方，','刚好站着他。']],
  ['reply',7,'night','relief','08.17　00:07','零号站台 · 回信','领回来了','读完失约的夜晚，给昨天回信，再一起回来。',
   ['有人在很远的地方哭。','这次轮到我给他打电话。','小黄鸭和 Sakura 都在。','还有我。','这一次，我自己走回来了。']],
  ['extra',16,'tower','cherry','一年后　08.17','喫茶店 · 靠窗','今天算一次','读完海边照片后的那段故事。',
   ['月票有三百六十五个空格。','他在第一格剪了一朵花。','我数了两遍。','明年有二月二十九号。','还欠我一天。']]
 ];
 let index=0;
 const unlocked=i=>Reading.has(pages[i][0],pages[i][1]);
 const count=()=>pages.filter((_,i)=>unlocked(i)).length;
 const isOpen=()=>modal==='memories'&&!!$('journal');
 const viewing=()=>isOpen()&&!$('viewer').hidden&&!!$('journalFrame');
 function controls(){
  return '<div class="leafTabs">'+orb('note:prev','right','上一页')+pages.map((p,i)=>
   button('note:open:'+i,'<span>'+pad(i+1)+'</span>'+(unlocked(i)?'':icon('lock')),'leafTab '+(unlocked(i)?'earned':''),
    'aria-label="第 '+(i+1)+' 页，'+(unlocked(i)?p[6]:'未收集')+'" aria-pressed="'+(i===index)+'"')).join('')+orb('note:next','right','下一页')+'</div>';
 }
 function sheet(){
  const [id,n,bg,pose,date,place,title,hint,lines]=pages[index],got=unlocked(index);
  const mark=Characters.personal()?icon('bloom'):'<img class="noteDuck" alt="" src="'+Edition.src('HuiLiYi_Icon_Light')+'">';
  const paper=got?'<div class="leafDate">'+mark+'<time>'+date+'</time><i></i><span>'+pad(index+1)+'</span></div><h3>'+title+'</h3><div class="handwriting">'+lines.map(l=>'<p>'+l+'</p>').join('')+'</div>':
   '<div class="leafDate">'+mark+'<time>未收集</time><i></i><span>'+pad(index+1)+'</span></div><h3>还没写到这一页</h3><div class="handwriting"><p>'+hint+'</p></div>';
  const photo=got?button('note:zoom','<div class="leafPicture" data-pose="'+pose+'">'+Characters.art(bg,undefined,pose)+'</div><strong>'+place+'</strong>'+icon('full'),'leafPrint','aria-label="放大照片 · '+place+'"'):
   '<div class="leafPrint absent">'+icon('lock')+'<strong>给下一张照片留的位置</strong></div>';
  return '<div class="leafBook"><section>'+paper+'</section><aside>'+photo+'</aside></div>'+controls();
 }
 function html(){
  if(!unlocked(index))index=Math.max(0,pages.findLastIndex((_,i)=>unlocked(i)));
  return '<div id="journal">'+sheet()+'</div>';
 }
 function zoom(){
  if(!unlocked(index))return;
  const [id,n,bg,pose,date,place,title]=pages[index];
  $('viewer').innerHTML='<div id="journalFrame" data-pose="'+pose+'">'+Characters.art(bg,undefined,pose)+'</div>'+
   orb('leaveView','close','关闭')+orb('note:prev','right','上一张已收集的照片')+orb('note:next','right','下一张已收集的照片')+
   '<span id="lightboxCap">'+pad(index+1)+'　/　'+title+'　·　'+place+'</span>';
  show('viewer');
 }
 function move(dir){
  if(!isOpen())return;
  const large=viewing();
  let next=index;
  do next=(next+dir+pages.length)%pages.length;
  while(large&&!unlocked(next)&&next!==index);
  select(next);
  if(large)zoom();
 }
 function select(i){
  if(!isOpen()||!Number.isInteger(i)||!pages[i])return;
  index=i;$('journal').innerHTML=sheet();
 }
 function action(cmd,arg){
  if(!isOpen())return;
  if(cmd==='open')select(Number(arg));
  if(cmd==='zoom')zoom();
  if(cmd==='prev'||cmd==='next')move(cmd==='prev'?-1:1);
 }
 return {html,move,action,isOpen,viewing,count,total:pages.length};
})();
