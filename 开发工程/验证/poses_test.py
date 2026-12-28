"""Verify Tokyo edition gallery, comparisons, every pose in the script, legacy line addresses, and per-pose imports."""
from pathlib import Path
import sys,os,json
D=Path(__file__).resolve().parent
s=D.parent/'work'/'posecheck'
s.mkdir(exist_ok=True,parents=True)
root=D.parents[1]
sys.path.insert(0,str(D/'lib'))
from playwright.sync_api import sync_playwright
url=(root/'game'/'index.html').as_uri()
order=['front','listen','peek','tickets','pencil','cherry','breeze','bow','reach','safe','rainTicket','rainHeart','seaRun','seaPhoto']
with sync_playwright() as pl:
 browser=pl.chromium.launch(executable_path=r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",headless=True,args=['--mute-audio','--disable-extensions'])
 p=browser.new_page(viewport={'width':1600,'height':900})
 p.set_default_timeout(18000)
 e=p.evaluate;errors=[]
 p.on('pageerror',lambda ex:errors.append(str(ex)))
 p.on('requestfailed',lambda r:errors.append(r.url))
 p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 def ready():
  p.wait_for_function("document.querySelector('#mainMenu button')&&assets.seaPhoto&&Object.values(assets).every(i=>i.complete&&i.naturalWidth>0)")
  e("()=>{cfg.rate=0;cfg.effect=false;cfg.mute=true;cfg.sfx=false;apply()}")
 def snap(name,ms=100):
  p.mouse.move(5,5)
  p.wait_for_timeout(ms)
  e('Promise.all(Array.from(document.images).map(i=>i.decode()))')
  p.screenshot(path=str(s/(name+'.png')),animations='disabled')
 def click(cmd):p.locator('[data-do="'+cmd+'"]:visible').last.click()
 def fit():
  bad=e("""()=>Array.from(document.querySelectorAll('.albumRight,.albumMeta,.albumPlaces,#poseGroups,#facegrid,#castTabs,#castSlots,#suits,.castRight,.albumPlaces button,#poseGroups button,#castTabs button,.albumRight footer')).filter(el=>el.scrollWidth>el.clientWidth+3||el.scrollHeight>el.clientHeight+4).map(el=>[el.id||el.className||el.textContent,el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight])""")
  if bad:print('layout',bad,flush=True)
  return bad
 try:
  p.goto(url);ready()
  print(e("[Object.keys(assets).length,Object.keys(STORY).length,Object.values(STORY).flatMap(s=>s.lines).length,Edition.id,CAST.h]"),flush=True)
  result=e("""()=>{
   const poses={};for(const [id,s] of Object.entries(STORY))for(const [n,l] of s.lines.entries())if(l.pose){
    if(!Edition.names[l.pose]||!assets[l.pose])throw Error(id+' '+l.pose+' '+n);
    if(['date','rescue','sunrise','cover'].includes(frameFor(s,n)))throw Error('CG overlap '+id+' '+n);
    if(!poses[l.pose])poses[l.pose]=[];poses[l.pose].push([id,n,l.text]);
   }
   return poses
  }""")
  (s/'poses.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
  print({k:len(v) for k,v in result.items()},flush=True)
  assert len(result)==30 and all(k in result for k in order)
  for k in order:
   id,n,txt=result[k][0]
   e("([id,n])=>{startAt(id);state.n=n;render();complete()}",[id,n])
   assert e("k=>line().pose===k&&$('girl').firstElementChild.src.endsWith(Edition.src(k))",k)
   snap(k)
  e("home()");click('character')
  assert e("$('portraitHero').src.endsWith('front.png')")
  errors.extend(fit())
  snap('album')
  click('portraits:compare');snap('front-compare')
  p.keyboard.press('ArrowRight');assert e("$('comparePose').src.endsWith('listen.png')")
  p.keyboard.press('Escape')
  for group,n in [('acting',10),('daily',10),('storm',5),('shore',5)]:
   click('portraits:group:'+group)
   errors.extend(fit())
   snap('g-'+group)
   keys=e("Array.from($('facegrid').children,b=>b.dataset.do.split(':')[2])")
   assert len(keys)==n
   for key in keys:
    click('portraits:pose:'+key)
    assert e("k=>$('portraitHero').src.endsWith(Edition.src(k))&&$('portraitText').textContent.length>4&&!$('portraitText').textContent.includes('undefined')",key)
   clicked=keys[-1]
   for bg in ('tower','fair','night','town','storm','shore'):
    click('portraits:scene:'+bg)
    assert e("([k,b])=>$('portraitHero').src.endsWith(Edition.src(k))&&$('portraitBack').src.endsWith(Edition.src(b))",[clicked,bg])
   click('portraits:compare')
   assert e("document.querySelector('.originPhoto').src").endswith('Img_HuiliyiCard.png' if group=='shore' else 'update02.png')
   p.keyboard.press('ArrowRight')
   assert e("k=>$('comparePose').src.endsWith(Edition.src(k))",keys[0])
   p.keyboard.press('Escape')
   click('portraits:zoom');p.keyboard.press('ArrowLeft')
   assert e("k=>$('portraitLightbox').lastElementChild.src.endsWith(Edition.src(k))",keys[-1])
   p.keyboard.press('Escape')
  print('PASS all 30 poses, 4 groups, 6 backgrounds, comparison and full-screen preview',flush=True)
  click('portraits:import')
  for tab,n in [('s',5),('pout',5),('front',5),('cherry',5),('rainSurprise',5),('seaLook',5),('cover',4)]:
   click('costume:tab:'+tab)
   assert p.locator('#castSlots button').count()==n
   if tab in ['front','cherry']:snap('import-'+tab)
   errors.extend(fit())
  for w,h in [(860,484),(1280,720),(1920,1080),(1024,768),(2520,1080)]:
   p.set_viewport_size({'width':w,'height':h})
   click('costume:tab:front');errors.extend(fit())
   p.keyboard.press('Escape');click('character')
   for g in ('acting','shore','storm','daily'):
    click('portraits:group:'+g)
    errors.extend(fit())
   if w==860:snap('small')
   click('portraits:import')
  print('PASS local input and dimensions',flush=True)
  assert not errors,errors
 finally:
  if errors or sys.exc_info()[0]:snap('failure')
  browser.close()

