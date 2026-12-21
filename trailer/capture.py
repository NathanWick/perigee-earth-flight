import asyncio,time,sys,base64,json
from pathlib import Path
from playwright.async_api import async_playwright
dir=Path(__file__).resolve().parent
gpu='gl' in sys.argv
label=sys.argv[1]
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'] if gpu or 'orbit' in sys.argv else ['--disable-webgl','--disable-dev-shm-usage'])
  t=await b.new_page(viewport={'width':1280,'height':720})
  t.on('pageerror',lambda e: print(str(e)[:180]))
  await t.add_init_script("""localStorage.setItem('perigee.quality1','1');localStorage.setItem('perigee.surface',%s);const raf=window.requestAnimationFrame;window.requestAnimationFrame=f=>{if(!window.frozen||f.name!=='loop')return raf(f)}"""%("'gpu'" if gpu else "'cpu'"))
  async def handle(route):
   name=route.request.url.split('3000/')[1].split('?')[0]
   path=Path('public/'+name) if name else Path('source/shell.html')
   if name=='alpine.js':
    await route.fulfill(body=path.read_text().replace("  sceneLights(p)","  sceneLights(p);if(!s.third&&s.walk&&!window.hands){config[248]=5;config[254]=1;config[182]=config[180]=0}").replace("Math.sqrt(budget/(W*H))","1").replace("1540/W,renderer?1:990/H)*adapt","1540/W,renderer?1:990/H)"),content_type='text/javascript')
   elif path.is_file():await route.fulfill(path=path)
   else:await route.fulfill(status=404,body='')
  await t.route('**/*',handle)
  await t.goto('http://localhost:3000/',wait_until='domcontentloaded')
  await t.wait_for_selector('#load',state='detached',timeout=120000)
  await t.wait_for_function('started&&!paused')
  ev=t.evaluate
  await ev('window.frozen=true')
  await t.wait_for_timeout(350)
  print(label,gpu,await ev((dir/'init.js').read_text()))
  start=time.monotonic()
  async def shot(code,name,overlay=False):
   data=await ev('()=>{'+code+';return snap('+str(int(overlay))+')}')
   (dir/(name+'.jpg')).write_bytes(base64.b64decode(data.split(',')[1]))
  async def run(name,setup,code,n=72,overlay=False):
   print(name,round(time.monotonic()-start,1),await ev('()=>{resetScene();'+setup+'}'))
   for i in range(n):
    await shot('let i=%d,t=i/%s; '%(i,n)+code,name+'%03d'%i,overlay)
  exec_code=(dir/(label+'.py')).read_text()
  await eval(compile('async def captures():\n'+''.join(' '+l+'\n' for l in exec_code.splitlines())+'\nawait captures()',label,'exec',flags=8192),{**globals(),**locals()})
  print('done',time.monotonic()-start)
  await b.close()
asyncio.run(main())
