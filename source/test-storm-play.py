"""Run two successive God mode events against the built solo game."""
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--disable-webgl'])
    page = browser.new_page(viewport={'width':960,'height':540})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url,wait_until='domcontentloaded',timeout=90000)
    page.wait_for_function("typeof started!=='undefined'&&started&&!paused",timeout=120000)
    result = page.evaluate("""()=>{
      const m=alpine.hydro(),events=worldEvents,air=globalThis.atmosphere
      const x=415,y=0,z=m.terrainLevel(x,y)
      const initial=m.impactCount()
      const plot={type:1,x,y,z,born:garden.days,g:.2,wet:.6,damage:0,issue:0,ripe:-1,picked:false}
      garden.beds().push(plot)
      function start(which){
        events.setup(true);events.select(which)
        const fail=message=>{throw Error(message)}
        events.pick([x,y],fail,()=>{})
        if(!events.locked)fail('target missing')
        events.pick([x,y-250],fail,()=>{})
        events.arrival()
        if(!events.active)fail('event did not start')
      }
      start(1)
      garden.pass(15)
      const count=m.impactCount()-initial,depth=z-m.terrainLevel(x,y)
      const lost=plot.picked&&!!plot.impact
      events.stop()
      start(5)
      for(let i=0;i<45;i++)garden.pass(.1)
      const plume=air.state().clouds.some(c=>c.kind==='fallout'&&c.loft&&c.dust>0)
      const streak=new Float32Array(m.memory.buffer,m.stormLoad(x,y,1,0,0,0,0),5)[4]
      events.stop()
      forge.undo()
      return {count,depth,lost,plume,streak,restored:!plot.picked&&m.impactCount()===initial}
    }""")
    print(result,flush=True)
    assert result['count']==1 and result['depth']>0 and result['lost']
    assert result['plume'] and result['streak']>0
    assert result['restored'] and not errors,errors
    browser.close()
