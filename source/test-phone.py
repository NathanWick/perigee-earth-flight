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
        // The mill sandbox suppresses all rain fronts by default.
        skyRules.set(s,"calm",false)
        s.cover=.7;trials.noClouds=false;s.yaw=.45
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
    page.evaluate("""()=>{
      hidden=false;firstPerson=true;s=home()
      s.walk=true;s.landed=false;s.third=false
      const x=-3500,y=-3500,m=alpine.hydro()
      setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,1.72)
      s.feet=m.walkHeight(x,y);s.yaw=0;s.tilt=.18
      window.paintPhone=()=>{s.time+=.14;draw();pacing.sample(performance.now(),0,'Test frame');return $('fieldPhone').innerText}
      paintPhone()
      liveWorld.post([5,0,x,y+5,m.elevation(x,y+5),0,880010])
      trail.select(14)
    }""")
    for i in range(5):
        page.wait_for_timeout(230)
        live=page.evaluate("paintPhone()")
    for item in ('Red deer','Health','Fullness','Grass here','Water ·','Home ·'):
        assert item in live,live
    page.evaluate("""()=>{
      const m=alpine.hydro(),x=-3500,y=-3496
      spawnLife.adopt(880010)
      s.tilt=.33
      const b=trail.collapse({id:92458,type:0,x,y,z:m.terrainLevel(x,y)+.69,a:0,k:1},'Starvation')
      b.roll=1.54;b.asleep=true
    }""")
    for i in range(2):
        page.wait_for_timeout(230)
        fallen=page.evaluate('paintPhone()')
    assert 'Red deer · Dead' in fallen and 'Starvation' in fallen,fallen
    assert not errors,errors
    browser.close()
