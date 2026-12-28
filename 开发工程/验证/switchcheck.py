from pathlib import Path
import sys
R=Path(__file__).resolve().parents[1]/'work'
R.mkdir(exist_ok=True)
sys.path.insert(0,str(Path(__file__).resolve().parent/'lib'))
from playwright.sync_api import sync_playwright
with sync_playwright() as pl:
 b=pl.chromium.launch(executable_path=r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',headless=True,args=['--mute-audio'])
 p=b.new_page(viewport={'width':1600,'height':900})
 p.set_default_timeout(15000)
 p.on('pageerror',lambda err: print(str(err)))
 p.goto((R.parents[1]/'game'/'index.html').as_uri())
 p.wait_for_function("document.querySelector('#mainMenu button') && Object.values(assets).every(i=>i.complete&&i.naturalWidth)")
 p.evaluate("""()=>{window.tape=[];for(const evt of ['mousedown','mouseup','click'])document.addEventListener(evt,e=>tape.push([evt,e.target.closest('button')?.dataset.do,e.clientX,e.clientY]),true)}""")
 def click(cmd):
  p.locator('[data-do="'+cmd+'"]:visible').last.click()
 for width in (1600,1280,860,1920):
  p.set_viewport_size({'width':width,'height':round(width*9/16)})
  for n in range(4):
   p.evaluate('()=>{cfg.rate=0;startAt("first");state.n=3;render()}')
   click('history');click('jump:0:1')
   p.evaluate('home()')
   click('character')
   assert p.evaluate("""()=>{const a=document.querySelector('.albumPlaces');return a.scrollWidth<=a.clientWidth+1 && a.firstChild.clientHeight<=a.lastChild.clientHeight}""")
   click('portraits:set:coral')
   if p.locator('[data-do="portraits:apply"]').is_disabled():
    print('failure',width,n,p.evaluate('[modal,Edition.id,Characters.busy(),tape.slice(-10)]'),flush=True)
    p.screenshot(path=str(R/'flow-failure.png'))
    raise Exception('miss')
   click('portraits:set:tokyo')
   click('portraits:group:shore')
   click('portraits:set:classic')
   p.keyboard.press('Escape')
  print('PASS',width,flush=True)
 b.close()
