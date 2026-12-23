"""Render a Colorado River impact from several player viewpoints with WebGL."""
from pathlib import Path
import sys
from statistics import mean
from PIL import Image
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:3000/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page = browser.new_page(viewport={'width': 900, 'height': 580})
    page.set_default_timeout(180000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: print(m.text[:300],flush=True) if m.type in ('error','warning') else None)
    # Drive frames explicitly to hold the camera steady between actions.
    page.add_init_script("""
      localStorage.setItem('perigee.surface','gpu')
      localStorage.setItem('perigee.quality1','1')
      const raf=window.requestAnimationFrame
      window.requestAnimationFrame=f=>{if(f.name!=='loop')return raf(f)}
    """)
    page.goto(url+'?sandbox=mill', wait_until='domcontentloaded', timeout=90000)
    page.wait_for_function("typeof started!=='undefined'&&started&&!paused", timeout=180000)
    out=Path(sys.argv[2])
    out.mkdir(exist_ok=True,parents=True)
    page.evaluate("""()=>{
      $('station').hidden=true;fieldSession=null;s=home()
      s.rain=s.cover=0;s.climate=1;firstPerson=true
      skyTime.set(Date.UTC(2026,8,26,18),1,false)
      const m=alpine.hydro()
      m.worldStreams(1);m.liveFlow(1)
      if(!forge.godEdit(-239700,355000,12000,44))throw Error('impact')
      for(let i=0;i<180;i++)m.flowStep(.25)
      window.overBasin=(x,y,h,tilt,yaw)=>{
        x-=Math.sin(yaw)*h/Math.tan(tilt)
        y-=Math.cos(yaw)*h/Math.tan(tilt)
        setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0)
        const feet=m.terrainLevel(x,y)
        Object.assign(s,{feet,wings:true,jump:h+89-feet,tilt,yaw,time:90,third:false})
        displays();expeditionHUD();$('station').hidden=true;draw();draw()
      }
      document.getElementById('hud').style.visibility='hidden'
      if(!alpine.accelerated)throw Error('WebGL surface renderer required')
      if(Math.abs(m.terrainLevel(-237825,357625)-89)>.1||m.waterDepth(-237825,357625)<100)
       throw Error('Basin has not filled')
    }""")
    for h,angle,yaw in [(2600,.74,0),(1100,1.41,0),(4800,1.16,-.5),(1700,.72,3.14)]:
        page.evaluate('args=>overBasin(...args)',[-244250,346500,h,angle,yaw])
        page.screenshot(path=out/f'basin-{h}.png')
        print(h,errors,flush=True)
    page.evaluate("overBasin(-242500,343400,2300,1.12,1.1)")
    page.screenshot(path=out/'basin-mouth.png')
    page.evaluate("""()=>{
      overBasin(-244250,346500,12,.2,3.14)
      Object.assign(s,{jump:0,wings:false,swim:true,dive:3,tilt:-.18})
      draw();draw()
    }""")
    page.screenshot(path=out/'basin-dive.png')
    # Compare patches either side of the former seam at the same
    # distance. Five-pixel contrast distinguishes texture from fog.
    with Image.open(out/'basin-2600.png') as view:
        pixels=view.load()
        def patch(left):
            values=[(pixels[x,y][1],pixels[x+5,y][1])
                    for y in range(208,340) for x in range(left,left+119)]
            return mean(a for a,b in values),mean(abs(a-b) for a,b in values)
        lake,channel=patch(245),patch(540)
        print('Lake and channel brightness and contrast',lake,channel)
        assert abs(lake[0]-channel[0])<12
        assert min(lake[1],channel[1])>.45*max(lake[1],channel[1])
    assert page.evaluate("alpine.accelerated")
    assert not errors,errors
