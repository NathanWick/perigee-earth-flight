"""Probe live orbital depth in a disposable Chromium world, with no user saves."""
import base64
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/'
shots = Path(sys.argv[2]) if len(sys.argv)>2 else None
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    page = browser.new_page(viewport={'width':960,'height':540})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console',lambda msg: print(msg.text[:300]) if msg.type=='error' else None)
    page.add_init_script("""
        localStorage.setItem('perigee.quality1','1')
        localStorage.setItem('perigee.surface','cpu')
        const raf=window.requestAnimationFrame
        window.requestAnimationFrame=f=>{if(!window.frozen||f.name!=='loop')return raf(f)}
    """)
    page.goto(url,wait_until='domcontentloaded',timeout=90000)
    page.wait_for_function("typeof started!=='undefined'&&started&&!paused&&!!gpuRender",timeout=120000)
    page.evaluate('window.frozen=true')
    page.wait_for_timeout(200)
    result=page.evaluate("""()=>{
      hidden=true;firstPerson=false;s=home();s.walk=false;s.pitch=1.18
      s.rain=0;s.cover=0;s.climate=1;s.yaw=0;s.bank=0
      setGeo(s,HOME_LAT-18000/R,HOME_LON,0,82000)
      const p=flightView(),gl=flightGL,air=globalThis.atmosphere
      const original=air.layer,texture=document.createElement('canvas')
      texture.width=texture.height=32
      const pen=texture.getContext('2d');pen.fillStyle='#fb00de';pen.fillRect(0,0,32,32)
      function sample(ship,d){
        air.layer=()=>d?[{canvas:texture,inverse:1/d}]:undefined
        gpuRender(p,640,360,ship)
        const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
        const pixels=new Uint8Array(w*h*4)
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        return new Uint32Array(pixels.buffer)
      }
      const bg=sample(false),ship=sample(true),far=sample(true,3000),near=sample(true,2)
      let hull=0,covered=0,obscured=0,visible=0
      for(let i=0;i<ship.length;i++){
        if(ship[i]===bg[i]){if(ship[i]!==far[i])visible++;continue}
        hull++
        if(far[i]!==ship[i])covered++
        if(near[i]!==ship[i])obscured++
      }
      air.layer=original
      const m=alpine.hydro()
      air.emit('fallout',0,0,m.terrainLevel(0,0),5700,5)
      air.step(92,s,m)
      let duplicates=0
      const overlay=air.airborne
      air.airborne=()=>duplicates++
      draw()
      air.airborne=overlay
      window.frameShot=$('gpu').toDataURL('image/jpeg',.95)
      return {hull,covered,obscured,visible,duplicates,particles:air.state().visible,error:gl.getError()}
    }""")
    print(result,flush=True)
    if shots:
        (shots/'orbit-smoke.jpg').write_bytes(base64.b64decode(page.evaluate('window.frameShot').split(',')[1]))
    assert result['hull']>300 and result['visible']>10000 and result['particles']>0
    assert result['covered']==0 and result['obscured']>.95*result['hull']
    assert not result['duplicates'] and not result['error'] and not errors, errors
    browser.close()
