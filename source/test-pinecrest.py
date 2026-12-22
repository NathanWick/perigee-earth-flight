"""Capture the actual Earth Map zoom at Pinecrest. Supply URL and output directory."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

out = Path(sys.argv[2])
out.mkdir(exist_ok=True, parents=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--disable-webgl'])
    page = browser.new_page(viewport={'width':1440,'height':870})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("""
        localStorage.setItem('perigee.surface','cpu')
        localStorage.setItem('perigee.quality1','1')
        const raf=window.requestAnimationFrame
        window.requestAnimationFrame=f=>{if(f.name!=='loop')return raf(f);mapsStarted=true}
    """)
    page.goto(sys.argv[1],wait_until='domcontentloaded',timeout=90000)
    page.wait_for_function("typeof started!=='undefined'&&started&&!paused",timeout=120000)
    page.evaluate("""()=>{
      skyTime.set(Date.parse('2026-11-01T18:00:00Z'),0)
      s=home();s.walk=true;s.landed=false;s.feet=alpine.hydro().walkHeight(0,0)
      setGeo(s,HOME_LAT,HOME_LON,0,1.72)
      if(!godMode.map())throw Error('Map failed to open')
      const paint=draw
      draw=()=>{}
      window.surveyShot=h=>{
        const slider=$('godZoom')
        slider.value=Math.round(1000*Math.log(h/5)/Math.log(11000000/5))
        slider.oninput()
        for(let i=0;i<80;i++)godMode.frame(.05)
        worldClimate.publish(alpine.hydro())
        paint()
        return [godMode.camera.h,alpine.hydro().triangles()]
      }
    }""")
    for step,h in enumerate((155,500,155)):
        height,count=page.evaluate('h=>surveyShot(h)',h)
        print(h,height,count,flush=True)
        assert abs(height/h-1)<.01
        page.screenshot(path=out/f'map-{step}-{h}.png',timeout=90000)
    from PIL import Image, ImageChops, ImageStat
    frames=[Image.open(out/f"map-{step}-{h}.png").convert("RGB") for step,h in enumerate((155,500,155))]
    def difference(a,b):
        return sum(ImageStat.Stat(ImageChops.difference(a,b).crop((70,130,550,700))).mean)/3
    away=difference(frames[0],frames[1])
    back=difference(frames[0],frames[2])
    print("Pinecrest mean channel change on zoom and return",away,back)
    assert away>8 and back<away*.4
    assert not errors,errors
    browser.close()
