from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,base64
root=Path(sys.argv[1])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--disable-webgl'])
 page=b.new_page(viewport={'width':1536,'height':672})
 page.add_init_script("""localStorage.setItem('perigee.surface','cpu')
 const raf=window.requestAnimationFrame
 window.requestAnimationFrame=f=>{if(f.name!=='loop')return raf(f)}""")
 page.goto('http://localhost:3000/?sandbox=mill',wait_until='domcontentloaded')
 page.wait_for_function('typeof started!=="undefined"&&started&&ready&&!rendering',timeout=90000)
 page.evaluate("""()=>{
 hidden=true;firstPerson=false;s=home();board(s);s.body=1;s.landed=false
 W=1536;H=672;canvas.width=W;canvas.height=H
 window.paint=async ([name,i])=>{
 let q
 s.time=20+i/24
 if(name==='moon'){
 let u=i/143,h=20*Math.exp(u*11.65)
 setGeo(s,.35,.2+u*.14,.24,h)
 s.thrust=1;s.v=540;s.pitch=.04;s.orbitPitch=.16+1.26*u**3;s.auto=false;s.launch=false
 s.bank=.21*Math.sin(u*6)
 q=mountView(s,false,W/H)
 }else{
 let u=i/143,h=1.72*Math.exp((1-u)*15.6)
 s.body=0;s.walk=true
 q=earthSurvey.camera(HOME_LAT-30/R,HOME_LON,h,0,Math.min(1.570796,.04+(h-1.72)*.054),true)
 }
 const f=document.createElement('canvas');f.width=W;f.height=H
 const pen=f.getContext('2d')
 const alpha=alpine.weight(q)
 if(alpha<1){
 let pic=await new Promise((resolve,reject)=>{
 worker.onmessage=e=>e.data.img?resolve(e.data.img):reject(new Error(e.data.error))
 worker.postMessage({...q,solar:undefined,w:W,hgt:H})
 })
 pen.drawImage(pic,0,0,W,H);pic.close()
 }
 if(alpha>0){
 alpine.present(q,alpha);let land=$('alpine')
 pen.globalAlpha=alpha;pen.drawImage(land,0,0,W,H);pen.globalAlpha=1
 }
 if(name==='moon'){
 ctx.clearRect(0,0,W,H);jet(q.buffet);pen.drawImage(canvas,0,0,W,H)
 }
 return [q.h,alpha,f.toDataURL('image/jpeg',.96).split(',')[1]]
 }
 }""")
 for name in sys.argv[2:]:
  out=root/name
  out.mkdir(exist_ok=True)
  for i in (range(144) if 'test' not in str(root) else [0,24,48,72,96,120,143]):
   h,a,jpg=page.evaluate('paint',[name,i])
   print(name,i,h,a,flush=True)
   (out/f'{i:04d}.jpg').write_bytes(base64.b64decode(jpg))
