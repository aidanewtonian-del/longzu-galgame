"""Run as a normal player using a fresh, isolated browser. Never reads the live WebView2 profile."""
from pathlib import Path
import sys,json
D=Path(__file__).resolve().parent
root=D.parents[1]
out=D.parent/'work'/'journal'
out.mkdir(parents=True,exist_ok=True)
sys.path.insert(0,str(D/'lib'))
from playwright.sync_api import sync_playwright
url=(root/'game'/'index.html').as_uri()
fixture=json.loads((D/'v04-save.json').read_text(encoding='utf8'))
with sync_playwright() as pl:
 b=pl.chromium.launch(executable_path=r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',headless=True,args=['--mute-audio','--disable-extensions'])
 p=b.new_page(viewport={'width':1600,'height':900})
 p.set_default_timeout(24000)
 e=p.evaluate
 errors=[]
 p.on('pageerror',lambda err:errors.append(str(err)))
 p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 p.on('requestfailed',lambda r:errors.append(r.url))
 def ready():
  p.wait_for_function("document.querySelector('#mainMenu button')&&assets.seaPhoto&&Object.values(assets).every(i=>i.complete&&i.naturalWidth>0)")
 def click(s):
  p.locator('[data-do="'+s+'"]:visible').last.click()
 def shot(name):
  p.mouse.move(10,10);p.wait_for_timeout(280)
  e('Promise.all(Array.from(document.images).map(i=>i.decode()))')
  p.screenshot(path=str(out/(name+'.png')),animations='disabled')
 def key(k):
  p.keyboard.press(k)
 def no_overlap():
  return e("""()=>{
   const selectors=['.leafTabs','.handwriting','.leafBook section','.keys','.prefs label','.prefs .actionRow','.sheet header','.tabs','.quickSlot'];
   const bad=[...document.querySelectorAll(selectors.join(','))].filter(n=>n.scrollWidth>n.clientWidth+4||n.scrollHeight>n.clientHeight+4).map(n=>[n.className,n.scrollWidth,n.clientWidth,n.scrollHeight,n.clientHeight]);
   const end=document.querySelector('#sample')?.getBoundingClientRect().bottom;
   if(end&&end>document.querySelector('.sheet').getBoundingClientRect().bottom-5)bad.push('sample');
   return bad;
  }""")
 try:
  p.goto(url);ready()
  assert e("Journal.count()===0&&Object.keys(gallery).length===1")
  click('memories');click('tab:journal')
  shot('empty')
  assert e("$('journal').querySelectorAll('.leafTab.earned').length===0&&!$('journal').querySelector('img.cast-standard')")
  key('Escape')
  click('settings')
  e("""()=>{for(let [k,v] of Object.entries({vol:68,bgm:35,sfxVol:45,rate:0,scale:34})){
   const x=document.querySelector('[data-option="'+k+'"]');x.value=v;x.dispatchEvent(new Event('input',{bubbles:true}))
  }}""")
  click('switch:readOnly');shot('settings')
  assert e('cfg.readOnly&&cfg.rate===0&&Math.abs(tracks.day.volume-.238)<.001')
  assert not no_overlap(),no_overlap()
  key('Escape')
  click('start')
  assert e("current().id==='first'&&state.n===0")
  # Rewind during the very first line must reveal the full text without leaving the scene.
  e("()=>{cfg.rate=95;typeLine();back();cfg.rate=0}")
  assert e("typed&&$('sentence').textContent===line().text&&state.n===0&&!running")
  key('s')
  assert e("running===''&&state.n===0")
  for i in range(7):key('ArrowRight')
  key('F5')
  assert e('read("quick").n===7')
  key('ArrowRight');click('load');shot('quick')
  assert not no_overlap(),no_overlap()
  click('quickLoad');click('no');key('Escape')
  assert e('state.n===8')
  key('F9');click('yes')
  assert e("state.n===7&&state.step==='line'")
  key('ArrowLeft');key('ArrowLeft');key('s')
  p.wait_for_function("!running&&state.n===8")
  assert e("!Reading.has('first',8)&&Journal.count()===1")
  p.reload();ready()
  assert e('cfg.readOnly&&cfg.bgm===35&&cfg.sfxVol===45&&Journal.count()===1')
  key('F9');click('yes')
  assert e('state.n===7')
  e('home()')
  print('PASS volume groups, persistence, quick slots and read-only skip cutoff',flush=True)
  # Load isolated fixture recorded from the previous release, with no new metadata.
  e("""save=>{localStorage.clear();for(let [k,v] of Object.entries(save))localStorage.setItem(k,v)}""",fixture)
  p.reload();ready()
  print('old fixture leaves',e('Journal.count()'),flush=True)
  assert e("gallery.shore&&Journal.count()===7&&valid(ends.true)&&!read('quick')&&cfg.bgm===100&&cfg.readOnly===false")
  for i,(id,n,step) in enumerate([('first',3,'line'),('apple',9,'pick'),('call',12,'tune'),('true',19,'line')],1):
   click('load');click('loadFrom:slot'+str(i))
   q=e("[current().id,state.n,state.step]")
   expected=json.loads(fixture['shiosai.tokyo.v1.slot'+str(i)])
   assert q==[id,expected['n'],step],(q,id,n,step)
   if i==1:assert e("line().pose==='front'")
   if i==3:assert e("!$('connect').disabled&&state.freq===817")
   if i==4:assert e("line().pose==='seaPhoto'&&imageKey==='shore'")
   e("home()")
  assert e("!Object.keys(localStorage).some(k=>k.startsWith('shiosai.v1.slot'))")
  print('PASS 0.4 migration at line, branch, tune, ending, album and diary; saves are isolated',flush=True)
  e("""()=>{
   cfg.rate=0;cfg.effect=false;cfg.mute=true;cfg.sfx=false;apply();
   for(const mask of [0,2,7]){
    startAt('first');let j=0,c=0;
    while(screen==='play'&&j++<300){
     if(state.step==='pick')action('choice:'+current().to.options[(mask>>c++)&1][1]);
     else if(state.step==='tune'){action('tune');action('connect')}
     else advance();
    }
   }
   startAt('again');let j=0;
   while(screen==='play'&&j++<340){
    if(state.step==='pick')action('choice:'+current().to.options[0][1]);
    else if(state.step==='tune'){action('tune');action('connect')}
    else advance();
   }
   action('extra');while(screen==='play'&&j++<420)advance();
   home();
  }""")
  assert e('Journal.count()===12')
  before=e('JSON.stringify(read("auto"))')
  click('memories');shot('gallery')
  assert p.locator('.tokyoPhotos button').count()==10
  click('view:9')
  assert e("$('viewer').querySelector('img').src.endsWith('/shore.png')")
  key('Escape');click('tab:journal')
  for i in range(12):
   click('note:open:'+str(i))
   assert e("!!$('journal').querySelector('.leafPrint:not(.absent)')")
   if i in (0,1,5,6,9,11):shot('p'+str(i+1))
   assert not no_overlap(),(i,no_overlap())
  key('ArrowRight');assert e("document.querySelector('.leafBook h3').innerText==='飞到哪里去'")
  click('note:zoom');key('ArrowRight')
  assert e("document.querySelector('#journalFrame .cast-standard').src.endsWith('cherry.png')")
  click('note:prev');key('Escape')
  for w,h in [(860,484),(1280,720),(1920,1080),(1024,768)]:
   p.set_viewport_size({'width':w,'height':h})
   for i in range(12):
    e('i=>Journal.action("open",i)',i)
    assert not no_overlap(),(i,w,h,no_overlap())
   key('Escape');click('settings')
   assert not no_overlap(),(w,h,no_overlap())
   key('Escape');click('memories');click('tab:journal')
  assert e('JSON.stringify(read("auto"))')==before
  p.reload();ready()
  assert e('Journal.count()===12')
  assert not errors,errors
  print('PASS all twelve leaves, spoiler locks, restored progress, gallery, photo zoom and dimensions',flush=True)
 finally:
  if errors or sys.exc_info()[0]:
   print('errors',errors,flush=True)
   p.screenshot(path=str(out/'failure.png'))
  b.close()
