import base64
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

assets = Path.cwd() / "public"
dest = Path(sys.argv[1])
dest.mkdir(exist_ok=True, parents=True)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium')
    page = browser.new_page()
    page.route('**/*', lambda r: r.fulfill(path=assets/r.request.url.removeprefix('https://localhost/').split('?')[0]) if r.request.url != 'https://localhost/' else r.fulfill(content_type='text/html',body='<canvas width="1536" height="672"></canvas>'))
    page.goto('https://localhost/')
    for name in ['cinema-fx.js','cinema-orbit.js','cinema.js']:
        page.add_script_tag(url='/'+name)
    page.evaluate("""async ()=>{
       await cinemaOrbit.prepare()
       const m=await WebAssembly.instantiate(await (await fetch('/cinema.wasm')).arrayBuffer())
       const hull=await (await fetch('/hull.bin')).arrayBuffer()
       window.canvas=document.querySelector('canvas')
       window.module=m.instance.exports;window.paint=gamoraRenderer(canvas,m.instance.exports,hull)
    }""")
    page.evaluate("async()=>{window.logo=new Image();logo.src='/no-mans-craft.webp';await logo.decode()}")
    for folder,n in [('intro',168),('reel',384),('end',96)]:
        root=dest/folder
        root.mkdir(exist_ok=True)
        for i in range(n):
            if folder=='intro':
                t=5.45+6.13*i/144 if i<144 else 12.87+(i-144)*.04
            elif folder=='reel':
                t=23+14.7*i/288 if i<288 else 16.7+(i-288)*.06
            else:
                t=23+i/38
            path=root/f'{i:04d}.jpg'
            if path.exists() and not (folder=='intro' and i>=144):
                continue
            data=page.evaluate("""([t,end])=>{
              if(!end)paint(t)
              else{
                const ctx=canvas.getContext('2d')
                cinemaOrbit.sky(ctx,t,1536,672,gamoraCamera(t,1536,672,module).project)
                ctx.fillStyle='rgba(0,5,19,.44)'
                ctx.fillRect(0,0,1536,672)
                ctx.drawImage(logo,338,145,860,382)
              }
              return canvas.toDataURL('image/jpeg',.96).split(',')[1]
            }""",[t,folder=='end'])
            path.write_bytes(base64.b64decode(data))
    browser.close()
