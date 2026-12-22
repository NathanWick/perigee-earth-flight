from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,base64
dest=Path(sys.argv[1]).resolve()
assets=Path.cwd()/'public'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page()
 p.route('**/*',lambda r:r.fulfill(path=dest/'eva.wasm' if 'eva.wasm' in r.request.url else assets/r.request.url.split('/')[-1].split('?')[0]) if r.request.url!='https://localhost/' else r.fulfill(content_type='text/html',body='<canvas width="1536" height="672"></canvas>'))
 p.goto('https://localhost/')
 for f in ['cinema-fx.js','cinema-orbit.js','cinema.js']:
  p.add_script_tag(content=(assets/f).read_text().replace("'What?'","''"))
 p.evaluate("""async()=>{
 await cinemaOrbit.prepare()
 const m=(await WebAssembly.instantiate(await (await fetch('/eva.wasm')).arrayBuffer())).instance.exports
 const hull=await (await fetch('/hull.bin')).arrayBuffer(),canvas=document.querySelector('canvas')
 const paint=gamoraRenderer(canvas,m,hull),ctx=canvas.getContext('2d'),stage=document.createElement('canvas')
 stage.width=1536;stage.height=672
 const pixels=new ImageData(new Uint8ClampedArray(m.memory.buffer,m.framebuffer(),1536*672*4),1536,672)
 window.render=([folder,i])=>{
 if(folder==='reaction')paint(11.61+.036*i)
 else{
 const u=i/96,t=23+3*u
 const {project}=gamoraCamera(t,1536,672,m)
 cinemaOrbit.sky(ctx,t,1536,672,project)
 const v=Math.min(1,u*1.55),move=v*v*(3-2*v)
 const x=-4-6*u,y=5.9-7.5*u,z=3.6+u*.36
 const a=Math.atan2(-5.1*move-x,1.3+u*1.9-y),b=Math.atan2(z-(1.45+u*2.1),Math.hypot(-5.1*move-x,1.3+u*1.9-y))
 const r=Math.cos(a),s=Math.sin(a),j=Math.cos(b),k=Math.sin(b)
 const params=[x,y,z,0,0,0,805,r,-s,0,s*k,r*k,j,s*j,r*j,-k,...Array(14).fill(0),155000]
 new Float32Array(m.memory.buffer,m.camera(),31).set(params)
 m.eva(1536,672,hull.byteLength/16,t)
 stage.getContext('2d').putImageData(pixels,0,0);ctx.drawImage(stage,0,0)
 }
 return canvas.toDataURL('image/jpeg',.96).split(',')[1]
 }
 }""")
 for name,n in [('reaction',24),('eva',96)]:
  (dest/name).mkdir(exist_ok=True)
  for i in range(n):
   (dest/name/f'{i:04d}.jpg').write_bytes(base64.b64decode(p.evaluate('render',[name,i])))
 b.close()
