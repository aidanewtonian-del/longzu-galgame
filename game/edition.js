'use strict';
// Two story universes. Progress stays with its story, while audio / reading preferences are shared.
const Edition=(()=>{
 const choices={tokyo:'绘梨衣',coral:'汐音',classic:'汐音'};
 const titles={tokyo:'东京篇',coral:'雾浦篇',classic:'雾浦篇'};
 const sets={tokyo:'东京 · 夕映',coral:'雾浦 · 纸舟',classic:'雾浦 · 金鱼'};
 const keys={s:'gentle',q:'quiet',l:'laugh',t:'cry',shy:'shy',tease:'tease',surprise:'surprise',pout:'pout',resolve:'resolve',relief:'relief'};
 const names={s:'微笑',q:'沉思',l:'欢笑',t:'泪目',shy:'害羞',tease:'俏皮',surprise:'惊讶',pout:'赌气',resolve:'坚定',relief:'释然',rainSurprise:'隔窗',rainCry:'敲击',rainResolve:'抉择'};
 // 新姿势可独立导入。旧的角色包缺少这些图片时，沿用语义最接近的表情。
 const facing={front:'s',listen:'surprise',peek:'shy',tickets:'l',pencil:'shy'};
 const gestures={cherry:'pout',breeze:'q',bow:'s',reach:'l',safe:'t'};
 const rain={rainSurprise:'surprise',rainCry:'t',rainResolve:'resolve',rainTicket:'resolve',rainHeart:'shy'};
 const sea={seaLook:'s',seaWave:'tease',seaSmile:'l',seaRun:'l',seaPhoto:'s'};
 const fallback={...facing,...gestures,...rain,...sea};
 Object.assign(names,{front:'相视',listen:'侧耳',peek:'掩笑',tickets:'双票',pencil:'递笔',
  cherry:'樱桃',breeze:'听风',bow:'鞠躬',reach:'牵手',safe:'余悸',rainTicket:'举票',rainHeart:'比心',
  seaLook:'远眺',seaWave:'招手',seaSmile:'晴笑',seaRun:'踏浪',seaPhoto:'赠照'});
 const extra={shy:'s',tease:'l',surprise:'s',pout:'q',resolve:'q',relief:'s'};
 const all=['s','l','shy','tease','pout','surprise','q','resolve','t','relief'];
 const read=(key)=>{try{return localStorage.getItem('shiosai.v3.'+key)}catch{return null}};
 const current=read('edition'),id=Object.hasOwn(choices,current)?current:'tokyo';
 const tokyo=id==='tokyo',book=tokyo?'tokyo':'coast';
 const other=tokyo?(read('coast')==='classic'?'classic':'coral'):'tokyo';
 const profile=k=>k==='tokyo'?'tokyo':'coast';
 const src=(key,which=id)=>{
  if(which==='tokyo'&&key==='cover')return 'art/tokyo/update02.png';
  if(which!=='classic'){
   if(keys[key])return 'art/'+which+'/'+keys[key]+'.png';
   if(which==='tokyo'||['cover','date','rescue','sunrise'].includes(key))return 'art/'+which+'/'+key+'.png';
  }
  return 'art/'+ART[extra[key]||key];
 };
 const preload=document.createElement('link');
 preload.rel='preload';preload.as='image';
 preload.href=id==='classic'?'art/cover.png':src('cover');
 document.head.append(preload);
 function switchTo(which){
  if(!Object.hasOwn(choices,which))return;
  try{
   if(which!=='tokyo')localStorage.setItem('shiosai.v3.coast',which);
   localStorage.setItem('shiosai.v3.edition',which);
  }catch{toast('无法切换，请检查本机存储权限。');return}
  location.reload();
 }
 return {id,book,tokyo,choices,titles,sets,names,extra,all,facing,gestures,rain,sea,fallback,other,profile,src,switchTo};
})();

