"""Render the in-game film at a fixed frame rate for editing or visual QA.

python3 source/render-cinema.py /tmp/gamora  # all frames
python3 source/render-cinema.py /tmp/stills 1 10 18.3 24 30
"""
import base64
from pathlib import Path
import sys
import subprocess
from playwright.sync_api import sync_playwright

assets = Path(__file__).resolve().parents[1] / 'public'
dest = Path(sys.argv[1])
dest.mkdir(exist_ok=True, parents=True)
stills = sys.argv[2:]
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
       window.paint=gamoraRenderer(canvas,m.instance.exports,hull)
    }""")
    for i,t in enumerate(stills or [i/24 for i in range(50*24)]):
        data = page.evaluate("t=>{paint(t);return canvas.toDataURL('image/jpeg',.96).split(',')[1]}", float(t))
        (dest / (f'{t}.jpg' if stills else f'{i:04d}.jpg')).write_bytes(base64.b64decode(data))
        if i%120 == 0:
            print('Frame',i,flush=True)
    browser.close()
if not stills:
    subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','24','-i',str(dest/'%04d.jpg'),
        '-i',str(assets/'gamora.mp3'),'-c:v','libx264','-preset','fast','-pix_fmt','yuv420p','-crf','17',
        '-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',str(dest/'gamora.mp4')],check=True)
