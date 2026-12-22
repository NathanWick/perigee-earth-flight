"""Replay the stock Earth render passes with a fixed camera in disposable Chromium.

Usage: python3 source/bench-continuity.py http://127.0.0.1:3000/ ../before
Repeat with --extended to test the engine's maximum range and detail settings.
Requires Playwright and system Chromium. No gameplay state is persisted.
One warm frame per height precedes the measured frames. Synchronous single-pixel
readback includes the WebGL work in each sample. This deliberately prevents
the browser from overlapping multiple frames and excludes the gameplay loop.
For the software surface only, use --heights 1000 --cpu-surface --frames 100.
"""
import argparse
import base64
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('url')
parser.add_argument('output', type=Path)
parser.add_argument('--extended', action='store_true')
parser.add_argument('--cpu-surface', action='store_true', help='Use built-in software surface pass and WebGL orbit')
parser.add_argument('--seasons', action='store_true', help='Hold sun direction at --date and vary the climate clock')
parser.add_argument('--landscapes', action='store_true', help='Visit other terrain and burn a forest in the disposable world')
parser.add_argument('--heights', type=float, nargs='+', default=[1.72,10,30,100,500,1000,2000,3000,5000,6500,8000,10000,50000,100000,500000,1000000,15000000])
parser.add_argument('--frames', type=int, default=3)
parser.add_argument('--date', default='2026-10-15T18:00:00Z')
parser.add_argument('--xy', type=float, nargs=2, default=[3600,-140])
args = parser.parse_args()
if args.frames<1:
    parser.error('--frames must be positive')
local_only = not args.landscapes and args.cpu_surface and max(args.heights) <= 4750
args.output.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    page = browser.new_page(viewport={'width':960,'height':540})
    errors = []
    page.on('pageerror', lambda e: (print(e,flush=True),errors.append(str(e))))
    page.on('console',lambda msg: print(msg.text[:300],flush=True) if msg.type=='error' else None)
    mode = 'cpu' if args.cpu_surface else 'gpu'
    page.add_init_script(f"""
        localStorage.setItem('perigee.quality1','1')
        localStorage.setItem('perigee.surface','{mode}')
        const raf=window.requestAnimationFrame
        window.requestAnimationFrame=f=>{{
          if(f.name!=='loop')return raf(f)
          // Suppress the gameplay tick and any unused orbital downloads.
          if({json.dumps(local_only)})mapsStarted=true
        }}
    """)
    page.goto(args.url,wait_until='domcontentloaded',timeout=90000)
    page.wait_for_function("typeof started!=='undefined'&&started&&!paused"+('' if local_only else '&&!!gpuRender'),timeout=240000)
    page.wait_for_timeout(300)
    setup=page.evaluate("""([extended,date])=>{
      hidden=true;firstPerson=true;s=home();s.walk=false;s.landed=false
      s.rain=0;s.cover=0;s.climate=1;s.yaw=0;s.bank=0
      skyTime.set(Date.parse(date),0)
      if(extended)Object.assign(earthBoot.state,{range:2.6,detailRange:1.8,treeRange:3.5})
      window.counts={}
      for(const name of ['drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced']){
        const proto=WebGL2RenderingContext.prototype,fn=proto[name]
        proto[name]=function(...a){
          counts.calls++
          counts.triangles+=(name.startsWith('drawArrays')?a[2]:a[1])*(name.endsWith('Instanced')?a.at(-1):1)/3
          return fn.apply(this,a)
        }
      }
      const gl=flightGL,ext=gl?.getExtension('WEBGL_debug_renderer_info')
      return {renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),date:skyTime.utc,wasmMiB:alpine.hydro().memory.buffer.byteLength/1048576,
        surface:earthBoot.state.surface,quality:earthBoot.state.level,range:earthBoot.state.range,detail:earthBoot.state.detailRange,tree:earthBoot.state.treeRange,size:[W,H]}
    }""",[args.extended,args.date])
    print(setup,flush=True)
    rows=[]
    dates = ['07-15','11-01','01-15','05-15'] if args.seasons else [None]
    route = [(h,date,args.xy,'') for h in args.heights for date in dates]
    if args.landscapes:
        town = page.evaluate("civic.places.find(t=>t.id==='city')")
        route = [
            (240,None,[town['x'],town['y']-65],'city'),
            (2000,None,[563155,783456],'mountains'),
            (2000,None,[176000,-105000],'desert'),
            (180000,None,[-525000,0],'coast'),
            (120000,None,[2350000,500000],'forest'),
            (120000,None,[2350000,500000],'burn'),
            (1500000,None,[2350000,500000],'burn-orbit'),
            (120000,None,[2350000,500000],'return'),
        ]
    for i,(h,date,xy,scene) in enumerate(route):
        if scene == 'burn':
            assert page.evaluate("([x,y])=>!!forge.godEdit(x,y,42000,48)",xy)

        row=page.evaluate("""async ([h,frames,[x,y],date,sunDate])=>{
          setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,h)
          s.pitch=h<5?.03:h<20?.34:h<50?.72:h>1e6?Math.PI/2:1.17
          skyTime.set(Date.parse(sunDate),0)
          const p=flightView()
          if(date)skyTime.set(Date.parse('2026-'+date+'T18:00:00Z'),0)
          worldClimate.publish(alpine.hydro())
          p.h=h;p.weather=[-1,0,0,0];p.noClouds=true
          const a=alpine.weight(p),gpu=$('gpu'),surface=$('alpine')
          const sync=new Uint8Array(4)
          function render(){
            counts={calls:0,triangles:0}
            alpine.present(p,a)
            if(a<1)gpuRender(p,W,H,false)
          }
          function flush(){
            for(const el of a===0?[gpu]:a===1?[surface]:[surface,gpu]){
              if(el===surface&&earthBoot.state.surface==='cpu')continue
              const gl=el.getContext('webgl2')
              if(!gl)throw Error('Missing WebGL2 on '+el.id)
              gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,sync)
              if(gl.getError())throw Error('GL error on '+el.id)
            }
          }
          const start=performance.now()
          render();flush()
          const first=performance.now()-start,ms=[],submit=[]
          let previous=performance.now()
          const intervals=[]
          for(let i=0;i<frames;i++){
            await new Promise(resolve=>requestAnimationFrame(resolve))
            const t=performance.now()
            render();submit.push(performance.now()-t)
            flush()
            const end=performance.now()
            ms.push(end-t);intervals.push(end-previous);previous=end
          }
          const c=document.createElement('canvas'),ctx=c.getContext('2d')
          c.width=W;c.height=H
          if(a<1)ctx.drawImage(gpu,0,0,W,H)
          if(a){ctx.globalAlpha=a;ctx.drawImage(surface,0,0,W,H)}
          return {h,a,date,first,ms,intervals,submit,...counts,jsHeap:performance.memory?.usedJSHeapSize,shot:c.toDataURL()}
        }""",[h,args.frames,xy,date,args.date])
        if scene:
            row.update(scene=scene, xy=xy)
        name=f'{i:02d}-{h:g}m'+(f'-{scene}' if scene else '')+(f'-{date}' if date else '')+'.png'
        (args.output/name).write_bytes(base64.b64decode(row.pop('shot').split(',')[1]))
        periods=sorted(row['intervals'], reverse=True)
        row['fps']=1000*len(periods)/sum(periods)
        if len(periods)>=100:
            slow=periods[:round(len(periods)*.01)]
            row['lowFps']=1000*len(slow)/sum(slow)
        print(name,{k:v for k,v in row.items() if not isinstance(v,list)},flush=True)
        rows.append(row)
        (args.output/'data.json').write_text(json.dumps(dict(setup=setup,xy=args.xy,rows=rows),indent=2))
    browser.close()
    assert not errors,errors
