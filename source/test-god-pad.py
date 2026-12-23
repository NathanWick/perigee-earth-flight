"""Exercise the real survey, calendar and controller with a disposable standard pad."""
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:3000/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--disable-webgl'])
    page = browser.new_page(viewport={'width':1120, 'height':720})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script("""
        localStorage.setItem('perigee.surface','cpu')
        const raf=window.requestAnimationFrame
        window.requestAnimationFrame=f=>{if(f.name!=='loop')return raf(f)}
    """)
    page.goto(url,wait_until='domcontentloaded',timeout=90000)
    page.wait_for_function("typeof started!=='undefined'&&started&&!paused",timeout=120000)
    page.evaluate("""()=>{
      const game={index:0,id:'DualSense',mapping:'standard',buttons:[],axes:[0,0,0,0]}
      Object.defineProperty(navigator,'getGamepads',{value:()=>game.connected===false?[]:[game]})
      window.device=game
      window.check=(ok,msg)=>{if(!ok)throw Error(msg)}
      // Step the real camera with a fixed clock. Render selected frames only.
      const render=draw
      window.paint=()=>render()
      draw=()=>{}
      let stamp=performance.now()
      window.step=(...buttons)=>{
        game.buttons=Array.from({length:18},(_,i)=>({pressed:buttons.includes(i),value:+buttons.includes(i)}))
        pad.poll(stamp+=50)
        if(godMode.active)godMode.frame(.05)
      }
      window.tap=(...buttons)=>{step(...buttons);step()}
      window.run=(n,...buttons)=>{for(let i=0;i<n;i++)step(...buttons)}
      window.alt=()=>godMode.camera.h
      step()
      check(godMode.enter(),'enter editor')
      run(40)
      check(Math.abs(alt()-85)<.01,'entry complete')
      const modes=['wheel','grid','hotbar','deck','quick','trek']
      for(const mode of modes){
        check($('godBar').dataset.menu===mode,'layout '+mode)
        if(mode!=='quick')tap(0)
        tap(15);tap(14);tap(0)
        check(!worldEvents.picking&&!worldEvents.active&&!worldEvents.locked,'choose without firing '+mode)
        tap(1)
        check($('godBar').hidden,'holster '+mode)
        tap(4)
        check(!$('godTabs').hidden,'return to root '+mode)
        tap(5)
      }
      tap(4,11)
      check(godMode.camera.noClouds,'clouds off')
      tap(4,11)
      check(!godMode.camera.noClouds,'clouds on')
      paint()
    }""")
    if len(sys.argv)>2:
        page.screenshot(path=sys.argv[2])
    page.keyboard.press('Tab')
    page.evaluate("""()=>{
      const start=alt()
      run(8,6)
      check($('padWheel').hidden&&alt()>start,'Tab left a hidden wheel over the survey')
      run(12)
      const settled=alt()
      window.dispatchEvent(new Event('blur'))
      device.axes[0]=.23
      run(10,6)
      check(alt()>settled,'stick drift blocked the trigger after blur')
      device.axes[0]=0
      step()
      const slider=$('godZoom')
      slider.value=0;slider.oninput();run(92)
      check(alt()===5,'minimum height')
      run(5,7)
      device.connected=false
      run(20)
      check(godMode.active&&alt()===5,'disconnect must cancel hold-to-enter')
      device.connected=true
      step()
      run(10,6)
      check(alt()>5,'pull away from the lower stop')
      $('earthTools').click()
      tap(0)
      check($('godSection').textContent==='Dig','terrain brush')
      $('godScale').querySelector('[data-alt="5500000"]').click()
      run(3)
      tap(0)
      check($('godMessage').textContent.includes('zoom'),'guard against editing while zooming')
      const moving=alt()
      device.axes[3]=-1;step(6);device.axes[3]=0
      check(alt()<moving,'immediate reversal during preset zoom')
      step()
      tap(2)
      const locating=alt()
      device.axes[3]=1;step(6);device.axes[3]=0
      check(alt()>locating,'interrupt Locate')
      step()
      $('godScale').querySelector('[data-alt="5500000"]').click()
      run(160)
      check(Math.abs(alt()-5500000)<1,'space view')
      check(!$('godClock').hidden&&$('godClock').dataset.keys.includes('R1'),'controller labels')
      run(6,5,15)
      step()
      check(skyTime.speed===2&&$('godSection').textContent==='Dig','change rate once without changing brush')
      const utc=skyTime.utc
      run(10)
      check(Math.abs(skyTime.utc-utc-1000)<1,'calendar advanced at 2x')
      tap(5,14)
      check(skyTime.speed===1,'slower')
      tap(5)
      check($('godSection').textContent==='Fill','RB alone still changes brush')
    }""")
    page.keyboard.press('PageUp')
    page.evaluate("()=>check(skyTime.speed===2,'PageUp in survey')")
    page.keyboard.press('PageDown')
    page.evaluate("()=>check(skyTime.speed===1,'PageDown in survey')")
    page.locator('#godClock button').last.click()
    page.evaluate("()=>check(skyTime.speed===2,'pointer faster')")
    page.locator('#godClock button').nth(1).click()
    page.evaluate("""()=>{
      check(skyTime.speed===1,'pointer normal')
      step()
      device.axes[3]=-1;run(4,6)
      const inward=alt()
      device.axes[3]=1;run(4,6);device.axes[3]=0
      check(alt()>inward,'zoom out after clock control')
      tap(9)
      run(58)
      check(!godMode.active,'Start always returns')
      s.walk=false;s.landed=false
      setGeo(s,HOME_LAT,HOME_LON,0,15000000)
      step()
      tap(5,15)
      check(skyTime.speed===2&&!s.auto&&$('landingSpeed').hidden,'flight rate without landing')
      tap(5,14)
      check(skyTime.speed===1,'flight slower')
      check(godMode.map(),'map from space')
      run(42)
      tap(5,15)
      check(skyTime.speed===2&&$('godBar').hidden,'clock while viewing map')
      tap(5,14)
      tap(9);tap(9)
      check(!godMode.active,'skip return to ship')
    }""")
    page.keyboard.press('PageUp')
    page.evaluate("()=>check(skyTime.speed===2,'PageUp while flying')")
    page.keyboard.press('PageDown')
    page.evaluate("""()=>{
      check(skyTime.speed===1,'PageDown while flying')
      playControls.toggle('clockPanel')
      playControls.command('next')
      check(skyTime.speed===2,'pinned calendar')
      playControls.close()
      check(skyTime.speed===1,'unpin')
      const original=room
      try{
        room={}
        check(!playControls.clockStep(1)&&skyTime.speed===1,'shared clock protected')
      }finally{room=original}
    }""")
    assert not errors, errors
    print('Survey zoom, focus recovery, time controls, brush taps and room lock passed')
    browser.close()
