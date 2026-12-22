"""Exercise the belt and live instrument in a disposable browser world."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--disable-webgl'])
    page = browser.new_page(viewport={'width':1280,'height':760})
    errors = []
    page.on('pageerror', lambda e: (print(e,flush=True),errors.append(str(e))))
    page.add_init_script("""
        localStorage.setItem('perigee.surface','cpu')
        const raf=window.requestAnimationFrame
        window.requestAnimationFrame=f=>{if(f.name!=='loop')return raf(f);mapsStarted=true}
    """)
    page.goto(sys.argv[1],wait_until='domcontentloaded',timeout=90000)
    page.wait_for_function("typeof started!=='undefined'&&started&&!paused",timeout=120000)
    page.evaluate("""()=>{
      hidden=false;firstPerson=true;s=home()
      s.walk=true;s.landed=false;s.third=false
      const x=719,y=-383
      setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,1.72)
      s.feet=alpine.hydro().walkHeight(x,y);s.yaw=0;s.tilt=.35
      window.paintPhone=()=>{draw();pacing.sample(performance.now(),0,'Test frame');return $('fieldPhone').innerText}
      paintPhone()
    }""")
    page.keyboard.press('Shift+p')
    for i in range(3):
        page.wait_for_timeout(220)
        print(page.evaluate('paintPhone()'),flush=True)
    if len(sys.argv)>2:
        page.screenshot(timeout=120000,path=sys.argv[2]+'/zoo.png')
    assert page.locator('#fieldPhone #pacing').is_visible()
    assert 'Finite' in page.locator('#fieldPhone').inner_text()
    page.evaluate("""()=>{
        s.tilt=-1.22
        atmosphere.emit('front',719,225,0,700,3,'Test front',atmosphere.state().time-30)
    }""")
    for i in range(2):
        page.wait_for_timeout(225)
        print(page.evaluate('paintPhone()'),flush=True)
    if len(sys.argv)>2:
        page.screenshot(timeout=120000,path=sys.argv[2]+'/cloud.png')
    assert 'liquid equivalent' in page.locator('#fieldPhone').inner_text()
    page.keyboard.press('Shift+p')
    page.evaluate('paintPhone()')
    assert page.locator('#pacing').is_hidden() and page.locator('#fieldPhone').is_hidden()
    assert not errors,errors
    browser.close()
