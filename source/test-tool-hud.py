from playwright.sync_api import sync_playwright
import sys
from pathlib import Path
url=sys.argv[1]
out=Path(sys.argv[2])
out.mkdir(exist_ok=True)

errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--disable-webgl'])
 page=b.new_page(viewport={'width':1280,'height':800},has_touch=True)
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda m:print(m.text[:380],flush=True) if m.type in ('error','warning') else None)
 page.add_init_script("""localStorage.setItem('perigee.surface','cpu');localStorage.setItem('perigee.quality1','1')
 const raf=window.requestAnimationFrame
 window.requestAnimationFrame=f=>{if(f.name!=='loop')return raf(f);mapsStarted=true}""")
 page.goto(url+'?sandbox=mill',wait_until='domcontentloaded')
 page.wait_for_function("typeof started!=='undefined'&&started&&!paused",timeout=180000)
 page.evaluate("""()=>{ $('station').hidden=true; fieldSession=null;s=home();setGeo(s,HOME_LAT-38/R,HOME_LON,0,0);Object.assign(s,{feet:alpine.hydro().terrainLevel(0,-38),wings:true,jump:14,tilt:.86,yaw:1.5,time:90});s.rain=s.cover=0;s.climate=1; firstPerson=true;s.third=true; skyTime.set(Date.UTC(2026,8,26,18),1,false);trail.select(8,'Dig'); displays();expeditionHUD();waterLab.monitor(performance.now());$('station').hidden=true; draw();draw(); }""")
 page.evaluate("""()=>{
  const game={index:0,id:'Xbox',mapping:'standard',buttons:[],axes:[0,0,0,0]}
  Object.defineProperty(navigator,'getGamepads',{value:()=>[game]})
  window.trigger=()=>{
   for(const down of [false,true,false]){
    game.buttons=Array.from({length:18},(_,i)=>({pressed:down&&i===6,value:+(down&&i===6)}))
    pad.poll(performance.now())
   }
  }
  const proto=CanvasRenderingContext2D.prototype,stroke=proto.stroke
  proto.stroke=function(...args){
   if(this.canvas===$('space'))window.inks.add(this.strokeStyle)
   return stroke.apply(this,args)
  }
 }""")
 def check(mode,ink=None):
  badge,detail,inks=page.evaluate("""()=>{
   window.inks=new Set();draw()
   return [$('activeMode').textContent,$('activeDetail').textContent,[...inks]]
  }""")
  print(mode,badge,detail,flush=True)
  assert badge==mode and page.locator('#toolBadge').is_visible()

  if ink:
   assert ink in inks,inks[:30]
  page.evaluate("clearNotice()")
  if mode!='Trench':
   page.evaluate("$('station').hidden=true")
  page.wait_for_timeout(450)
  assert page.evaluate("""()=>{
   const b=$('toolBadge').getBoundingClientRect()
   return b.width>0 && b.top>=0 && b.bottom<innerHeight/2 &&
     ($('station').hidden || $('station').getBoundingClientRect().bottom<=b.top)
  }""")
  page.screenshot(path=out/(mode+'.png'))
  return detail
 size=check('Dig','#ffb566')
 page.keyboard.press(']')
 assert size!=page.evaluate("draw();$('activeDetail').textContent")
 page.keyboard.press('[')
 page.keyboard.press('9')
 check('Trench','#ffdc74')
 page.evaluate('trigger()')
 check('Fill','#83f6dc')
 # A regional stamp still shows the green contour from high flight.
 inks=page.evaluate('''()=>{
  Object.assign(s,{jump:9000,tilt:1.54,yaw:0,third:false,time:93})
  for(let i=0;i<99&&forge.sizeOf('fill')<5000;i++)trail.resizeShovel(1)
  displays();expeditionHUD();$('station').hidden=true
  window.inks=new Set();draw();draw()
  const at=forge.beamTrace('Fill')
  return [forge.sizeOf('fill'),[...inks],at?.distance,$('toolReason').textContent]
 }''')
 page.screenshot(path=out/'fill-flight.png')
 assert page.locator('#shovelRadius').inner_text()=='5000 m'
 assert inks[2] and inks[2]>8900,inks
 assert inks[0]==5000 and any(c.startswith('rgba(124, 255, 200,') for c in inks[1]),inks
 page.evaluate("""()=>{s.time=94;s.jump=4650;displays();expeditionHUD();$('station').hidden=true;draw();draw()}""")
 page.screenshot(path=out/'fill-terrain.png')
 page.evaluate('''()=>{
  Object.assign(s,{jump:14,tilt:.86,yaw:1.5,third:true,time:95})
  for(let i=0;i<99&&forge.sizeOf('fill')>3;i++)trail.resizeShovel(-1)
  draw()
 }''')
 page.locator('#removeBar button:first-child').tap()
 check('Level')
 page.set_viewport_size({'width':844,'height':390})
 page.evaluate("resize();trail.select(8,'Fill');draw()")
 page.evaluate("$('station').hidden=true;clearNotice()")
 assert page.locator('#toolBadge').bounding_box()['y']<100
 assert page.evaluate("document.getElementById('controlDock').getBoundingClientRect().right < innerWidth/2")
 page.screenshot(path=out/'compact.png')
 page.evaluate("""()=>{
   for(const [i,name] of [[0,'Axe'],[1,'Sword'],[2,'Water tin'],[3,'Torch'],[4,'Rifle'],[5,'Pickaxe'],[9,'Wings'],[14,'Field phone']]){
    trail.select(i);trail.toolBadge()
    if($('activeName').textContent!==name||$('toolBadge').hidden)throw Error(name)
   }
 }""")
 page.evaluate('trail.select(-1);draw()')
 assert page.locator('#toolBadge').is_hidden()
 assert not errors,errors
