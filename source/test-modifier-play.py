"""Use the timber wheel in an isolated solo game."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:3000/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--disable-webgl'])
    page = browser.new_page(viewport={'width': 1120, 'height': 720},has_touch=True)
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
    page.evaluate("""()=>{
      window.aimAtWood=(x=0,z=.23)=>{
        setGeo(s,HOME_LAT-34/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0)
        Object.assign(s,{feet:0,tilt:Math.atan2(1.72-z,2),yaw:0,time:90})
        displays();expeditionHUD();$('station').hidden=true;draw();draw()
      }
      forge.campEdit(0,0,[4,0,300,23,0x70432a,0,-32000,230,0,0,0],234)
      aimAtWood()
    }""")
    wheel=page.locator('#padWheel')
    def choose(label):
        wheel.get_by_text(label,exact=True).first.click(timeout=3500)
    page.keyboard.press('Backquote')
    assert wheel.is_visible(),(errors,page.evaluate("fieldcraft.modifiers()?.title"))
    choose('Plane')
    choose('2 planks')
    assert not wheel.is_visible()
    page.evaluate('aimAtWood(-1,.25)')
    page.locator('#joinTools [data-key=modify]').tap(timeout=7000)
    wheel.get_by_text('Saw',exact=True).first.tap(timeout=7000)
    if len(sys.argv)>2:
        page.screenshot(path=Path(sys.argv[2])/'saw-wheel.png')
    page.keyboard.press('Escape')
    page.keyboard.down('Backquote')
    wheel.get_by_text('+45°',exact=True).first.hover(timeout=3500)
    page.keyboard.up('Backquote')
    assert not wheel.is_visible()
    page.evaluate('aimAtWood(-1,.25)')
    assert page.evaluate("fieldcraft.target.wood.pose[13]")>=10
    page.keyboard.press('Tab')
    assert wheel.is_visible() and not wheel.locator('[data-action^=modify]').count()
    page.keyboard.press('Escape')
    page.evaluate("""()=>{
      const game={index:0,id:'Xbox',mapping:'standard',buttons:[],axes:[0,0,0,0]}
      Object.defineProperty(navigator,'getGamepads',{value:()=>[game]})
      window.buttons=(...ids)=>{
       game.buttons=Array.from({length:18},(_,i)=>({pressed:ids.includes(i),value:+ids.includes(i)}))
       pad.poll(performance.now())
      }
      forge.campEdit(0,0,[4,0,380,62,0x863f2a,8000,-32000,620,0,0,0],234)
      aimAtWood(8,.62)
      buttons();buttons(11)
    }""")
    assert wheel.is_visible() and wheel.get_attribute('data-page')=='modify'
    page.evaluate('buttons();buttons(1);buttons()')
    assert not wheel.is_visible()
    page.keyboard.press('Backquote')
    choose('Adze')
    choose('Dugout')
    page.evaluate('aimAtWood(8,.35)')
    assert page.evaluate('fieldcraft.target.wood.group.size')==5
    if len(sys.argv)>2:
        page.evaluate("s.wings=true;s.jump=2.3;s.tilt=1;draw();draw()")
        page.screenshot(path=Path(sys.argv[2])/'dugout.png')
    assert not errors,errors
    print('Keyboard, wheel button, cancel, release to miter, normal Tab, R3, B and dugout passed')
