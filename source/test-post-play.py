"""Stack real timber on two slopes in a disposable solo Chromium world."""
from math import hypot, radians, tan
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:3000/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--disable-webgl'])
    page = browser.new_page(viewport={'width': 1120, 'height': 720})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    # Drive frames explicitly to hold the camera steady between actions.
    page.add_init_script("""
      localStorage.setItem('perigee.surface','cpu')
      localStorage.setItem('perigee.quality1','1')
      const raf=window.requestAnimationFrame
      window.requestAnimationFrame=f=>{if(f.name!=='loop')return raf(f)}
    """)
    page.goto(url+'?sandbox=mill', wait_until='domcontentloaded', timeout=90000)
    page.wait_for_function("typeof started!=='undefined'&&started&&!paused", timeout=180000)
    page.evaluate("""()=>{
      $('station').hidden=true;fieldSession=null;s=home()
      s.rain=s.cover=0;s.climate=1;firstPerson=true
      skyTime.set(Date.UTC(2026,8,26,18),1,false);trail.select(0,'Axe')
    }""")
    for angle, y in [(20, 60), (0, 84)]:
        result = page.evaluate("""([angle,y])=>{
          const m=alpine.hydro(),x=-90
          const heights=[-1,1].map(sign=>{
            const z=m.terrainLevel(x+sign*1.67,y)
            if(!forge.campEdit(0,0,[4,2,320,18,0x70432a,x*1000+sign*1670,y*1000,
               Math.round(z*1000),0,0,-angle],234))throw Error('Post placement failed')
            return z
          })
          const high=Math.max(...heights)
          function camera(dx,dy,h){
            setGeo(s,HOME_LAT+(y+dy)/R,HOME_LON+(x+dx)/(R*Math.cos(HOME_LAT)),0,0)
            const feet=m.terrainLevel(x+dx,y+dy)
            Object.assign(s,{feet,wings:!!dx,jump:dx?high+h-feet-1.72:0,
              tilt:dx?.24:Math.atan2(feet+1.72-high-.23,3),yaw:Math.atan2(-dx,-dy),time:90})
            displays();expeditionHUD();$('station').hidden=true;draw();draw()
          }
          camera(0,-3,0)
          document.querySelector('#joinTools [data-key="build"]').click();draw()
          fieldcraft.padBuild('adjust')
          if(!fieldcraft.postLocked)throw Error('No fitted opening')
          for(let i=0;i<8;i++)fieldcraft.padBuild('down')
          draw()
          const ghost=new Float32Array(m.memory.buffer,m.stemData(),6)
          const aim=Array.from(ghost)
          fieldcraft.padBuild('place')
          s.tilt=Math.atan2(s.feet+1.72-aim[2],3+(aim[1]+aim[4])/2-y)
          draw();draw()
          for(let row=1;row<=6;row++){
            if(!fieldcraft.beamKey('ArrowUp'))throw Error('Lost course '+row)
            draw()
            const before=Array.from(ghost)
            fieldcraft.padBuild('place');draw();draw()
            const rail=fieldcraft.target.wood
            if(rail?.group?.size!==row+3||before.some((n,i)=>Math.abs(n-rail.pose[i])>.001))
              throw Error('Stack did not match preview on row '+row)
          }
          const rows=[...fieldcraft.target.wood.group].map(t=>t.pose)
            .filter(p=>Math.abs(p[5]-p[2])<.001).sort((a,b)=>a[2]-b[2])
          camera(3,-3,2.85)
          return {heights,rows}
        }""", [angle, y])
        rows = result['rows']
        assert abs(result['heights'][0]-result['heights'][1]) > .1
        assert len(rows) == 7
        for row in rows:
            # Check the actual seam. Unequal foot heights give the rail
            # a slight yaw, so the inside face and post axis differ in Y.
            for k in (0, 3):
                right = row[k] > -90
                foot = result['heights'][right]
                post_x = -90 + (1.67 if right else -1.67)
                post_y = y + (row[k+2]-foot)*tan(radians(angle))
                on_axis = row[k+1] + (post_x-row[k])*(row[4]-row[1])/(row[3]-row[0])
                assert abs(on_axis-post_y) < .001, row
                assert abs(hypot(row[k]-post_x, row[k+1]-post_y)-.17) < .001, row
        print(angle, 'degrees, seven joined rows on footings', result['heights'], flush=True)
        if len(sys.argv) > 2:
            out = Path(sys.argv[2])
            out.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=out/f'wall-{angle}.png')
    # Hold Triangle on the existing rail, without lifting the entire
    # wall first. Verify camera and controls using the real input path.
    page.evaluate("""()=>{
      const game={index:0,id:'DualSense',mapping:'standard',buttons:[],axes:[0,0,0,0]}
      Object.defineProperty(navigator,'getGamepads',{value:()=>[game]})
      let stamp=performance.now()
      function poll(down){
        game.buttons=Array.from({length:18},(_,i)=>({pressed:down===i,value:+(down===i)}))
        pad.poll(stamp+=50)
      }
      poll()
      if(!fieldcraft.canNudge)throw Error('No selected rail')
      s.third=true
      for(let i=0;i<8;i++)poll(3)
      poll()
      draw();draw()
      const camera=flightView()
      if(!fieldcraft.placing||camera.buildThird!==false||!(camera.buildLens<1))
        throw Error('Unexpected view '+JSON.stringify([fieldcraft.placing,camera.buildThird,camera.buildLens]))
      window.cancelNudge=()=>{poll(1);poll();draw();draw()}
    }""")
    if len(sys.argv)>2:
        page.screenshot(path=out/'nudge.png')
    page.evaluate("""()=>{
      cancelNudge()
      if(fieldcraft.placing||!s.third)throw Error('Lost prior camera on cancel')
    }""")
    assert not errors, errors
    browser.close()
