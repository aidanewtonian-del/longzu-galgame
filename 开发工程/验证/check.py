from pathlib import Path
import sys
import itertools
ROOT=Path(__file__).resolve().parents[1]/'work'/'route'
ROOT.mkdir(parents=True,exist_ok=True)
sys.path.insert(0,str(Path(__file__).resolve().parent/'lib'))
from playwright.sync_api import sync_playwright
url=(Path(sys.argv[1]) if len(sys.argv)>1 else ROOT.parents[2]/'game'/'index.html').resolve().as_uri()
with sync_playwright() as lib:
 browser=lib.chromium.launch(executable_path=r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",headless=True,args=['--mute-audio','--disable-extensions'])
 p=browser.new_page(viewport={'width':1360,'height':765})
 errs=[]
 p.on('pageerror',lambda err:errs.append(str(err)))
 p.on("console",lambda v:errs.append(v.text) if v.type=='error' else None)
 p.goto(url,wait_until='load')
 p.wait_for_function("document.querySelector('#mainMenu button')&&assets.cover?.naturalWidth&&$('front').style.backgroundImage.includes('url')",timeout=15000)
 p.set_default_timeout(4000)
 def snap(name,wait=100):
  p.wait_for_timeout(wait); p.screenshot(path=str(ROOT/(name+'.png')),animations='disabled',timeout=20000)
 def press(a):
  p.locator('[data-do="'+a+'"]:visible').last.click()
 ev=p.evaluate
 snap('title',800)
 for width,height in [(860,550),(1280,720),(1536,864),(1920,1080),(1360,765)]:
  p.set_viewport_size({'width':width,'height':height})
  p.wait_for_timeout(380)
  print(width,ev("Array.from(document.querySelectorAll('#mainMenu b')).map(n=>[n.getBoundingClientRect().height,n.parentElement.getBoundingClientRect().height*.75,n.nextElementSibling.getBoundingClientRect().right,n.parentElement.getBoundingClientRect().right])"),flush=True)
  assert ev("Array.from(document.querySelectorAll('#mainMenu b')).every(n=>n.getBoundingClientRect().height<n.parentElement.getBoundingClientRect().height*.75 && n.nextElementSibling.getBoundingClientRect().right < n.parentElement.getBoundingClientRect().right)")
 press('settings')
 snap('settings')
 press('close')
 press('start')
 p.wait_for_timeout(710)
 p.keyboard.press('h'); assert ev('hiddenUI')
 p.mouse.click(520,400); assert not ev('hiddenUI')
 press('skip')
 p.wait_for_selector('.choice')
 snap('pick')
 press('save')
 press('saveTo:slot1')
 press('choice:truth')
 p.wait_for_timeout(900)
 snap('chat')
 press('history')
 snap('log')
 press('close')
 press('load')
 snap('saves')
 press('loadFrom:slot1')
 press('yes')
 assert ev("state.step==='pick'")
 p.reload()
 press('continue')
 assert ev("state.step==='pick'")
 p.keyboard.press('1')
 press('skip')
 p.wait_for_selector('.choice',timeout=10000)
 press('choice:record')
 press('skip')
 p.wait_for_selector('.choice',timeout=10000)
 press('choice:people')
 press('skip')
 p.wait_for_selector('#freq',timeout=10000)
 snap('tuner')
 assert ev("Array.from(document.querySelectorAll('#radio input')).length===1")
 assert p.locator('#connect').is_disabled()
 press('tune')
 assert not p.locator('#connect').is_disabled()
 press('connect')
 press('skip')
 p.wait_for_selector('.choice')
 press('choice:open')
 p.wait_for_timeout(850)
 snap('rescue')
 press('skip')
 p.wait_for_selector('#finish:visible',timeout=8000)
 snap('finish')
 assert 'TRUE END' in p.inner_text('#finish')
 press('branches')
 snap('rewind')
 p.locator('.route').last.click()
 press('choice:off')
 press('skip')
 p.wait_for_selector('#finish:visible')
 assert 'BAD END' in p.inner_text('#finish')
 press('again')
 assert ev("current().id==='again'")
 print(ev("""()=>{
  cfg.rate=0;
  let tally=0,found=false;
  while(screen==='play'&&tally++<320){
   if(current().id==='reply')found=true;
   if(state.step==='pick')action('choice:'+current().to.options[0][1]);
   else if(state.step==='tune'){action('tune');action('connect')}
   else advance();
  }
  if(!found||current().id!=='true')throw Error('Secret route failed');
  return 'Loop and secret scene verified.'
 }"""))
 press('memories')
 snap('gallery')
 press('view:0');press('nextImage');press('leaveView')
 press('tab:song');press('song:storm')
 p.wait_for_timeout(500)
 assert ev("tracks.storm.currentTime>0")
 press('tab:end');press('extra')
 press('skip')
 p.wait_for_selector('#finish:visible')
 assert 'AFTER STORY' in p.inner_text('#finish')
 print('Player interactions verified',flush=True)
 print(ev("""() => {
  cfg.rate=0;cfg.effect=false;cfg.sfx=false;cfg.scale=34;apply();
  const goAll=(n)=>{
    startAt('first');let i=0,j=0;
    while(screen==='play'&&i++<400) {
      if(state.step==='pick') action('choice:'+current().to.options[n>>j++&1][1]);
      else if(state.step==='tune') {action('tune');action('connect')}
      else advance();
    }
    const end=current().id,validEnd=(n&8)?'bad':([1,2,4].filter(b=>b&n).length<2?'true':'good');
    if(j!==4||end!==validEnd||i>390)throw Error('route '+n+' end '+end);
    return end
  }
  let passed=Array.from({length:16},(_,n)=>goAll(n));
  let max=0,overflows=[];
  const sample=$('sentence');
  startAt('first');
  for(const s of Object.values(STORY)){
    for(const l of s.lines){
      sample.textContent=l.text;
      max=Math.max(max,l.text.length)
      if(sample.getBoundingClientRect().bottom>$('tools').getBoundingClientRect().top) overflows.push(l.text)
    }
  }
  if(overflows.length)throw Error(overflows.join('/'));
  return {passed,max,images:Object.values(assets).every(i=>i.naturalWidth>0),overflows}
 }"""))
 ev('home()')
 press('memories')
 snap('allart',600)
 press('tab:end')
 snap('ends')
 press('replay:good')
 press('skip')
 p.wait_for_selector('#finish:visible',timeout=7000)
 assert 'GOOD END' in p.inner_text('#finish')
 print('Replay verified. Errors',errs)
 browser.close()
 assert not errs,errs


