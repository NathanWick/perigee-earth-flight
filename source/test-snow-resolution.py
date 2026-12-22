"""Replay the wings/torch view at 27 m, then open a distant river basin."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
url,out=sys.argv[1:3]
out=Path(out)
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--disable-webgl'])
    page=browser.new_page(viewport={'width':2048,'height':1152})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("""localStorage.setItem('perigee.surface','cpu')
    localStorage.setItem('perigee.quality1','0')
    const raf=window.requestAnimationFrame
    window.requestAnimationFrame=f=>{if(f.name!=='loop')return raf(f);mapsStarted=true}""")
    page.goto(url+'?sandbox=mill',wait_until='domcontentloaded')
    page.wait_for_function("typeof started!=='undefined'&&started&&!paused",timeout=180000)
    page.evaluate("""()=>{
      const m=alpine.hydro()
      s=home();firstPerson=true;trials.noClouds=true
      skyTime.set(Date.UTC(2026,2,15,2),1,false)
      $('station').style.display='none'
      setGeo(s,HOME_LAT+3455502.79/R,HOME_LON+22782994.55/(R*Math.cos(HOME_LAT)),-.065,0)
      Object.assign(s,{feet:m.terrainLevel(...alpine.local(s)),time:90,wings:true,jump:27,tilt:.21,v:3})
      trail.select(3);displays();expeditionHUD()
      // Repeat identical slow frames to isolate adaptation from machine load.
      let now=performance.now()+2000
      performance.now=()=>now
      window.advanceView=(frames,flow)=>{
        for(let j=0;j<frames;j++){
          s.yaw=-.065+.05*Math.sin(2*Math.PI*(j+1)/frames)
          now+=65
          if(flow)alpine.flowStep(.065,s)
          draw()
        }
        return [earthBoot.state.surfaceSize,earthBoot.state.adaptive,m.waterWork(),fieldcraft.lit,m.waterDepth(...alpine.local(s))]
      }
    }""")
    def view(name,n,flow=False):
        data=page.evaluate('([n,flow])=>advanceView(n,flow)',[n,flow])
        print(name,data,flush=True)
        page.screenshot(path=out/(name+'.jpg'),quality=95,timeout=90000)
        return data
    view('initial',1)
    a=view('moving',20)
    page.evaluate("""()=>{const m=alpine.hydro()
      if(!m.edit(-239700,355000,12000,44))throw Error('crater')
    }""")
    b=view('filling',20,True)
    assert a[:2]==b[:2] and b[2]&1 and b[3] and b[4]>0,(a,b)
    page.evaluate("()=>{trail.select(14);advanceView(3,true)}")
    view('phone',1,True)
    if int(a[0].split()[0])>=920:
        assert 'km course' in page.locator('#fieldPhone').inner_text()
        page.evaluate("()=>{trail.select(14);earthBoot.state.level=1;displays()}")
        high=view('high',3,True)
        assert high[1]==1 and int(high[0].split()[0])>=1500
    print(errors,flush=True)
    assert not errors,errors
    assert int(b[0].split()[0])>=920
    browser.close()
