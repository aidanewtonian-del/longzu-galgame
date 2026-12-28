from pathlib import Path
import sys
R=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(Path(__file__).resolve().parent/'lib'))
from playwright.sync_api import sync_playwright
game=R.parent/'game'
url=(game/'index.html').as_uri()
with sync_playwright() as pl:
 b=pl.chromium.launch(executable_path=r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',headless=True,args=['--mute-audio','--disable-extensions'])
 for edition in ['classic','coral','tokyo']:
  errors=[]
  pg=b.new_page(viewport={'width':1360,'height':765})
  pg.on('pageerror',lambda x:errors.append(str(x)))
  pg.on('requestfailed',lambda r:errors.append(r.url))
  pg.add_init_script("localStorage.setItem('shiosai.v3.edition','"+edition+"');")
  pg.goto(url)
  pg.wait_for_function("document.querySelector('#mainMenu button') && Object.values(assets).every(i=>i.complete&&i.naturalWidth)")
  e=pg.evaluate
  print(edition, e('''()=>{
   cfg.rate=0;cfg.effect=false;cfg.sfx=false;cfg.mute=true;cfg.scale=34;apply();
   let visited=new Set(), count={},poses=new Set(),gaps=[],clipped=[], imgURLs=new Set();
   for(let n=0;n<16;n++){
    startAt('first');let loops=0,branches=0;
    while(screen==='play'&&loops++<400){
     visited.add(current().id);
     if(state.step==='pick')action('choice:'+current().to.options[n>>branches++&1][1]);
     else if(state.step==='tune'){action('tune');action('connect')}
     else advance();
    }
    if(branches!==4||loops>=400)throw Error('branch');
    let target=n&8?'bad':[0,1,2,4].includes(n)?'true':'good';
    if(current().id!==target)throw Error('ending');
    count[target]=(count[target]||0)+1;
   }
   startAt('again');let j=0;
   while(screen==='play'&&j++<420){
    visited.add(current().id);
    if(state.step==='pick')action('choice:'+current().to.options[0][1]);
    else if(state.step==='tune'){action('tune');action('connect')}
    else advance();
   }
   if(current().id!=='true'||!visited.has('reply'))throw Error('reply');
   action('extra');
   while(screen==='play'&&j++<480){visited.add(current().id);advance()}
   if(!Object.keys(STORY).every(k=>visited.has(k)))throw Error('unreachable scene');
   for(const [id,s] of Object.entries(STORY)){
    for(let n=0;n<s.lines.length;n++){
     const l=s.lines[n];if(l.pose)poses.add(l.pose);
     const im=l.pose&&assets[l.pose];
     if(l.pose&&(!im||!im.naturalWidth))gaps.push(id+'-'+n);
     if(im)imgURLs.add(im.src);
     if(!l.text||l.text.includes('undefined')||l.text.includes('{')||l.text.includes('|'))throw Error(l.text);
    }
   }
   if(gaps.length)throw Error(gaps.join(','));
   if(Edition.tokyo&&(imgURLs.size!==30||poses.size!==30))throw Error('Missing distinct expression');
   if(Object.keys(gallery).length!==(Edition.tokyo?10:9))throw Error('gallery count');
   if(Edition.tokyo&&Journal.count()!==Journal.total)throw Error('Unreachable leaf '+Journal.count()+'/'+Journal.total);
   if(Object.keys(ends).length!==3)throw Error('end count');
   return {count,visited:visited.size,poses:poses.size,files:imgURLs.size,cg:Object.keys(gallery).length};
  }'''),flush=True)
  for w in (860,1360,1920):
   pg.set_viewport_size({'width':w,'height':int(w*9/16)+1})
   e("""()=>{
     startAt('first');let over=[];
     for(const s of Object.values(STORY)){
      for(const l of s.lines){
       $('talk').classList.toggle('notebook',tokyo&&l.who===CAST.h);
       $('speaker').textContent=l.who||'';
       $('sentence').textContent=l.text;
       if($('sentence').getBoundingClientRect().bottom>$('tools').getBoundingClientRect().top)over.push(l.text);
      }
     }
     if(over.length)throw Error('lines overflow '+over.join(' '));
     home();Portraits.open();
     if($('facegrid').scrollWidth>$('facegrid').clientWidth+3)throw Error('gallery overflow');
     exitPanel();
   }""")
  assert not errors,errors
  pg.close()
 b.close()
 print('PASS all 48 choices, all scenes, distinct PNGs, all galleries, all 3 display sizes.')
