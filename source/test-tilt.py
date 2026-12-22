"""Replay right-stick tilt in solo God mode. Usage: python3 source/test-tilt.py URL OUTPUT [--baseline | --menus | --trees]"""
import json
import math
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url, target = sys.argv[1:3]
out = Path(target)
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--disable-webgl'])
    trees = '--trees' in sys.argv
    page = browser.new_page(viewport={'width':1600,'height':1000} if trees else {'width':1120,'height':720})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script("""
        localStorage.setItem('perigee.quality1','1')
        localStorage.setItem('perigee.surface','cpu')
        const raf=window.requestAnimationFrame
        window.requestAnimationFrame=f=>{if(f.name!=='loop')return raf(f);mapsStarted=true}
    """)
    page.goto(url,wait_until='domcontentloaded',timeout=90000)
    page.wait_for_function("typeof started!=='undefined'&&started&&!paused",timeout=120000)
    page.evaluate("""trees=>{
      const game={index:0,id:'DualSense',mapping:'standard',buttons:[],axes:[0,0,0,0]}
      Object.defineProperty(navigator,'getGamepads',{value:()=>[game]})
      let stamp=performance.now(),minClearance
      function clearance(p){
        return alpine.height(p)+p.h-alpine.hydro().terrainLevel(...alpine.local(p))
      }
      function input(n,turn=0,look=0,button=-1,dt=.05){
        game.axes=[0,0,turn,look]
        game.buttons=Array.from({length:18},(_,i)=>({pressed:button===i,value:+(button===i)}))
        for(let i=0;i<n;i++){
          pad.poll(stamp+=1000*dt)
          if(godMode.active)godMode.frame(dt)
          if(godMode.active&&(turn||look))minClearance=Math.min(minClearance,clearance(godMode.camera))
        }
      }
      const paint=draw
      draw=()=>{}
      window.visit=id=>{
        if(godMode.active){
          input(1,0,0,9);input(1);input(1,0,0,9)
          if(godMode.active)throw Error('Return failed')
        }
        const {x,y}=id==='pineWoods'?{x:110,y:195}:id==='forest'?{x:3600,y:-140}:civic.places.find(a=>a.id===id)
        s=home()
        Object.assign(s,{walk:true,third:false,landed:false,tilt:.04,feet:alpine.hydro().walkHeight(x,y),jump:0,
          time:0,rain:0,charge:0,cover:0})
        firstPerson=true
        setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,1.72)
        input(1)
      }
      window.capture=(angle,height=85)=>{
        if(trees&&angle==='down'&&godMode.active){
          input(1,0,0,11);input(1)
          const zoom=$('godZoom')
          zoom.step='any'
          zoom.value=1000*Math.log(height/5)/Math.log(11000000/5)
          zoom.oninput()
          input(80)
        }
        minClearance=Infinity
        if(angle==='down'&&!godMode.active){
          if(!godMode.enter())throw Error('Survey entry failed')
          if(trees)$('godSight').click()
          input(40)
        }
        if(angle==='oblique')input(17,0,-1,-1,trees?Math.PI/4/.95/17:.05)
        if(angle==='low')input(14,0,-1)
        if(angle==='turn')input(20,1)
        input(1)
        skyTime.set(Date.parse(trees?'2026-11-01T19:00:00Z':'2026-07-15T19:00:00Z'),0)
        worldClimate.publish(alpine.hydro())
        if(!godMode.active)displays()
        const p=godMode.camera||view(s),start=performance.now()
        paint()
        const ms=performance.now()-start
        const [x,y]=alpine.local(p),[tx,ty]=alpine.local(s)
        const dz=alpine.hydro().terrainLevel(tx,ty)-alpine.height(p)-p.h
        const ray=[tx-x,ty-y,dz]
        const [u,v,w]=p.basis.map(axis=>axis.reduce((sum,k,i)=>sum+k*ray[i],0))
        const miss=godMode.active?Math.hypot(u,v)/w:0
        if(godMode.active&&(!(w>0)||!(miss<.001)))throw Error('Camera moved off target: '+miss)
        return {h:p.h,pitch:p.pitch,yaw:p.yaw,xy:[x,y],miss,clearance:clearance(p),
                minClearance:Math.min(minClearance,clearance(p)),ms,triangles:alpine.hydro().triangles()}
      }
    }""",trees)
    if trees:
        page.add_style_tag(content='#godView{visibility:hidden!important}')
        page.evaluate("visit('pineWoods')")
        rows = {}
        for height in (85,155,400,900):
            for angle in ('down','oblique','low'):
                key = f'{height:03d}m-{angle}'
                row = page.evaluate('args=>capture(...args)',[angle,height])
                print(key,row,flush=True)
                assert 0<row['h']<=height+.01 and row['minClearance']>0 and not errors,errors
                if angle=='down': assert abs(row['h']-height)<.01
                assert row['miss']<.001 and row['h']/max(.01, math.sin(row['pitch']))<1600
                rows[key] = row
                page.screenshot(path=out/(key+'.png'))
        (out/'results.json').write_text(json.dumps(rows,indent=2)+'\n')
        browser.close()
        sys.exit()
    if '--menus' in sys.argv:
        page.evaluate("visit('forest');capture('down')")
        page.evaluate("""()=>{
          const p=godMode.camera,[x,y]=alpine.local(p)
          if(p.noClouds) throw Error('God view disabled clouds')
          atmosphere.emit('fallout',x,y,0,225,4)
          atmosphere.step(40,s,alpine.hydro())
          const high={...p,h:10000,anchor:0}
          if(!atmosphere.layer(high,960,540)?.length)throw Error('No drifting fallout')
          if(atmosphere.layer({...high,noClouds:true},960,540))throw Error('Cloud filter failed')
        }""")
        page.keyboard.press('v')
        assert page.evaluate("godClouds.getAttribute('aria-pressed')==='false'")
        page.keyboard.press('v')
        page.locator('#disasters').click()
        for mode in ('wheel','grid','hotbar','deck','quick','trek'):
            assert page.locator('#godBar').get_attribute('data-menu')==mode
            page.screenshot(path=out/(mode+'.png'))
            print(mode,page.locator('#godBar').bounding_box(),flush=True)
            if mode=='quick':
                page.locator('#godPath button').nth(1).click()
            elif mode=='hotbar':
                page.keyboard.press('2')
            else:
                page.evaluate("worldEvents.highlight(1)")
                page.keyboard.press('Enter')
            assert page.evaluate("worldEvents.index===1&&!worldEvents.picking&&!worldEvents.locked")
            if mode=='trek':
                page.screenshot(path=out/'trek-detail.png')
            page.keyboard.press('Escape')
            assert page.evaluate("worldEvents.picking")
            page.keyboard.press('m')
        page.keyboard.press('Enter')
        page.locator('#eventWatch').click()
        assert page.evaluate("worldEvents.locked")
        for i in range(6):
            page.locator('#godLayout').click()
            assert page.evaluate("worldEvents.locked&&!worldEvents.active")
        page.keyboard.press('x')
        assert page.evaluate('godMode.active&&worldEvents.active&&!worldEvents.locked')
        page.evaluate("""()=>{
          const count=atmosphere.state().clouds.filter(c=>c.kind==='fallout').length
          worldEvents.step(s,45)
          if(atmosphere.state().clouds.filter(c=>c.kind==='fallout').length<=count)throw Error('Missing fallout after map launch')
          atmosphere.step(42,s,alpine.hydro())
          const zoom=$('godZoom')
          zoom.value=1000*Math.log(4650/5)/Math.log(11000000/5)
          zoom.oninput()
          for(let i=0;i<90;i++)godMode.frame(.05)
          capture('clouds')
        }""")
        page.screenshot(path=out/'clouds.png')
        assert not errors,errors
        browser.close()
        sys.exit()
    report = {}
    for site in ('city','pineZoo','wildpark','oldTown','forest'):
        page.evaluate('id=>visit(id)',site)
        for angle in ('eye','down','oblique','low','turn'):
            name = site+'-'+angle
            row = page.evaluate('angle=>capture(angle)',angle)
            report[name] = row
            print(name,row,flush=True)
            assert row['triangles']>0 and not errors,errors
            page.screenshot(path=out/(name+'.png'))
        assert report[site+'-eye']['h']==1.72
        assert report[site+'-down']['pitch']>1.55
        assert .65<report[site+'-oblique']['pitch']<1.4
        assert report[site+'-low']['pitch']<report[site+'-oblique']['pitch']
        assert report[site+'-turn']['yaw']>1.45
    assert not errors,errors
    (out/'results.json').write_text(json.dumps(report,indent=2)+'\n')
    browser.close()
    failures = {key: row['minClearance'] for key,row in report.items() if row['minClearance']<=0}
    if '--baseline' in sys.argv:
        print('Below ground during tilt', failures)
    else:
        assert not failures, failures
