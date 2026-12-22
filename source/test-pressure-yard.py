"""Exercise the playable pressure yard. Usage: python3 source/test-pressure-yard.py URL OUTPUT"""
from math import isclose, isfinite
from pathlib import Path
import sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

url, output = sys.argv[1:3]
out = Path(output)
out.mkdir(exist_ok=True, parents=True)
yard = urlsplit(url)._replace(query='sandbox=pressure', fragment='').geturl()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--disable-webgl'])
    page = browser.new_page(viewport={'width':1280,'height':800})
    errors = []
    page.on('pageerror', lambda error: (print(error,flush=True),errors.append(str(error))))
    page.add_init_script("""
        localStorage.setItem('perigee.surface','cpu')
        localStorage.setItem('perigee.quality1','1')
        const raf=window.requestAnimationFrame
        window.requestAnimationFrame=f=>{if(f.name!=='loop')return raf(f);mapsStarted=true}
    """)

    def ready():
        page.wait_for_function("typeof started!=='undefined'&&started&&!paused",timeout=120000)
        page.evaluate("""()=>{
          // Drive the normal game tick at fixed intervals. Only draw the
          // end of each sequence, leaving the player's inputs unmodified.
          const game={index:0,id:'Xbox',mapping:'standard',buttons:[],axes:[0,0,0,0]}
          Object.defineProperty(navigator,'getGamepads',{value:()=>[game]})
          window.yardChord=direction=>{
            function poll(...buttons){
              game.buttons=Array.from({length:18},(_,i)=>({pressed:buttons.includes(i),value:+buttons.includes(i)}))
              pad.poll(performance.now())
            }
            poll();poll(2);poll(2,direction);poll(2);poll()
            if(panel||paused)throw Error('Controller chord opened another surface')
          }
          const paint=draw
          window.stepYardFrames=n=>{
            draw=()=>{}
            try{
              for(let i=0;i<n-1;i++)loop(lastTime+100)
            }finally{draw=paint}
            loop(lastTime+100)
          }
          stepYardFrames(2)
        }""")
        assert page.evaluate("fieldSession==='pressure'&&s.walk&&!panel")
        page.wait_for_function("!$('note').textContent")
        assert page.locator('#station').is_visible()
        assert page.locator('#stationList [data-site=pressure]').get_attribute('aria-current')=='true'
        assert page.locator('#stationTitle').inner_text()==page.locator('#stationList [data-site=pressure] strong').text_content()

    def shot(name, ticks=1):
        page.evaluate('n=>stepYardFrames(n)',ticks)
        text = page.locator('#stationMeter').inner_text()
        print(name, text, flush=True)
        assert text and 'NaN' not in text and 'undefined' not in text, text
        assert page.locator('#stationRun').is_enabled()
        page.screenshot(path=out/(name+'.png'))
        assert not errors, errors
        return text

    def lanes():
        data = page.evaluate("""()=>{
          const m=alpine.hydro()
          return Array.from(new Float32Array(m.memory.buffer,m.stationData(),48))
        }""")
        assert data[0]==3 and data[4]==5, data[:8]
        assert all(map(isfinite,data))
        return int(data[5]), [data[i:i+8] for i in range(8,48,8)]

    def chord(direction):
        page.evaluate('d=>yardChord(d)',direction)

    page.goto(yard,wait_until='domcontentloaded',timeout=90000)
    ready()
    shot('01-ready')
    selected, full = lanes()
    assert selected==2 and len(full)==5
    for lane,depth,diameter in zip(full,(.5,2,4,2,2),(.22,.22,.22,.11,.32)):
        assert lane[0]==lane[5]==depth and lane[1]==lane[2]==lane[4]==0, lane
        assert isclose(lane[3],diameter,rel_tol=1e-5),lane

    # Operate the first two valves through the HUD and keyboard. Use
    # controller chords for the others and verify that each lane stays live.
    page.locator('#stationRun').click()
    shot('02-first-jet',12)
    assert lanes()[1][selected][4]==1
    assert page.evaluate('skyTime.speed')==1
    normal=lanes()[1][selected]
    page.evaluate("()=>{garden.clock('clockStop',true);stepYardFrames(6)}")
    assert lanes()[1][selected]==normal
    page.evaluate("()=>{garden.clock('clockDouble',true);stepYardFrames(6)}")
    fast=lanes()[1][selected]
    assert isclose(fast[6]-normal[6],1.2,abs_tol=.002) and fast[1]>normal[1]
    page.evaluate("garden.clock('clockNormal',true)")
    page.locator('#stationTool').click()
    assert lanes()[0]==(selected+1)%5
    page.keyboard.press('Shift+Enter')
    page.keyboard.press('Shift+e')
    assert lanes()[0]==(selected+2)%5
    for offset in range(2,5):
        assert lanes()[0]==(selected+offset)%5
        chord(15)
        if offset<4:
            chord(14)
    shot('03-all-open',20)
    current, flowing = lanes()
    for row in flowing:
        depth,collected,speed,diameter,opened,initial,elapsed,flow = row
        assert opened==1 and 0<depth<initial and collected>0 and speed>0 and elapsed>0, row
        assert isclose(speed**2,2*9.81*depth,rel_tol=1e-5), row
        assert isclose(4*depth+14.4*collected,4*initial,rel_tol=1e-5), row
    assert flowing[0][2]<flowing[1][2]<flowing[2][2],flowing
    # Equal initial head and three different outlet diameters.
    rates = [row[7] for row in flowing]
    assert rates[3]<rates[1]<rates[4],rates
    print('Jet speeds (m/s)',[round(row[2],3) for row in flowing],flush=True)

    chord(15)
    shot('04-closed',10)
    stopped = lanes()[1][current]
    assert stopped[4]==stopped[2]==stopped[7]==0,stopped
    chord(13)
    shot('05-controller-reset',4)
    restored = lanes()[1]
    assert restored[current][:6]==full[current][:6]
    assert all(row[4]==1 for i,row in enumerate(restored) if i!=current)
    chord(14)
    assert lanes()[0]==selected
    page.locator('#stationReset').click()
    shot('06-pointer-reset',4)
    after = lanes()[1]
    assert after[selected][:6]==full[selected][:6]
    assert sum(row[4] for row in after)==3

    page.keyboard.press('Shift+e')
    assert lanes()[0]==(selected+1)%5
    page.keyboard.press('Shift+r')
    page.set_viewport_size({'width':900,'height':540})
    shot('07-compact',4)
    index, result = lanes()
    assert result[index][:6]==full[index][:6] and sum(row[4] for row in result)==2
    assert page.locator('#station').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    page.set_viewport_size({'width':1280,'height':800})
    page.locator('#stationChoose').click()
    page.locator('#dialChoices').get_by_role('button',name='Field tests').click()
    title = page.locator('#stationTitle').text_content()
    choice = page.locator('#dialChoices').get_by_role('button',name=title)
    assert choice.is_visible()
    page.screenshot(path=out/'08-dial.png')
    with page.expect_navigation(wait_until='domcontentloaded'):
        choice.click()
    ready()
    shot('09-restart')
    assert lanes()==(selected,full)

    # Approach the centre pedestal on foot after selecting a different
    # valve. Entering its range should select it once, leaving the player
    # free to cycle again even while standing beside the same pedestal.
    page.keyboard.press('Shift+e')
    assert lanes()[0]!=selected
    for key,axis,target in [('d',0,401.7),('w',1,68.5)]:
        page.keyboard.down(key)
        page.evaluate("""([axis,target])=>{
          const paint=draw
          draw=()=>{}
          try{
            for(let i=0;i<80&&alpine.local(s)[axis]<target;i++)loop(lastTime+50)
          }finally{draw=paint}
        }""",[axis,target])
        page.keyboard.up(key)
    shot('10-pedestal',4)
    assert lanes()[0]==selected, page.evaluate('alpine.local(s)')
    page.keyboard.press('Shift+Enter')
    shot('11-near-jet',10)
    assert lanes()[1][selected][2]>0
    page.evaluate('''()=>{
      const [x,y]=alpine.local(s),m=alpine.hydro()
      const z=new Float32Array(m.memory.buffer,m.stationData(),8)[3]
      s.yaw=Math.atan2(402.16-x,70-y)
      s.tilt=Math.atan2(s.feet+1.72-z-1.17,Math.hypot(402.16-x,70-y))
    }''')
    page.keyboard.press('Enter')
    assert lanes()[1][selected][2]==0, lanes()
    page.keyboard.press('Shift+e')
    page.evaluate('stepYardFrames(4)')
    assert lanes()[0]==(selected+1)%5
    # The actual clock control must pass every simulated second through
    # the play loop, even when an entire tank empties in a single frame.
    lane,initial=lanes()
    page.locator('#stationRun').click()
    page.evaluate("garden.clock('clockRush',true)")
    elapsed=page.evaluate("""()=>{
      const start=alpine.waterTime,utc=skyTime.utc
      stepYardFrames(1)
      return [alpine.waterTime-start,(skyTime.utc-utc)/1000]
    }""")
    assert elapsed[0]>1000 and isclose(*elapsed,abs_tol=.01),elapsed
    drained=lanes()[1][lane]
    assert drained[0]==0 and isclose(drained[1]*14.4,initial[lane][5]*4,abs_tol=.001),drained
    page.evaluate("garden.clock('clockNormal',true)")
    print('Calendar speed, water and sky seconds',elapsed,flush=True)
    with page.expect_navigation(wait_until='domcontentloaded'):
        page.locator('#stationClose').click()
    assert not urlsplit(page.url).query and not page.evaluate('globalThis.fieldSession')
    assert not errors,errors
    browser.close()
