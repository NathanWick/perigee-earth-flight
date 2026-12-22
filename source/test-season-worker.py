"""Exercise both software flight paths in a disposable Chromium profile."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--disable-dev-shm-usage', '--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':960,'height':540})
    page.add_init_script("""
      localStorage.setItem('perigee.surface','cpu')
      const raf=requestAnimationFrame
      window.requestAnimationFrame=f=>{
        if(f.name!=='loop')return raf(f)
        mapsStarted=true
      }
    """)
    page.goto(sys.argv[1], wait_until='domcontentloaded', timeout=90000)
    page.wait_for_function("typeof started!=='undefined'&&started&&!paused",timeout=180000)
    page.evaluate("async ()=>{hidden=true;s=home();s.walk=s.landed=false;await software()}")
    page.wait_for_function("ready&&!rendering",timeout=180000)
    page.set_default_timeout(90000)
    for h in (12000,15000000):
        rgb = page.evaluate("""async h=>{
          setGeo(s, HOME_LAT+1180000/R, HOME_LON+1800000/(R*Math.cos(HOME_LAT)),0,h)
          s.pitch=Math.PI/2
          skyTime.set(Date.parse('2026-10-15T18:00:00Z'),0)
          const p={...flightView(),h,solar:undefined,w:480,hgt:270,weather:[-1,0,0,0],noClouds:true}
          const canvas=document.createElement('canvas')
          canvas.width=p.w;canvas.height=p.hgt
          const ctx=canvas.getContext('2d',{willReadFrequently:true}),samples=[]
          for(const month of [6,0,6]){
            const img=await new Promise((resolve,reject)=>{
              const timeout=setTimeout(()=>reject(Error('Worker timeout')),45000)
              worker.onmessage=e=>{
                clearTimeout(timeout)
                if(e.data.error)reject(Error(e.data.error))
                else resolve(e.data.img)
              }
              worker.postMessage({...p,snowState:worldClimate.snowState(Date.UTC(2026,month,15,18))})
            })
            ctx.drawImage(img,0,0);img.close()
            const data=ctx.getImageData(224,119,32,32).data
            const rgb=[0,0,0]
            for(let i=0;i<data.length;i+=4)for(let j=0;j<3;j++)rgb[j]+=data[i+j]/1024
            samples.push(rgb)
          }
          return samples
        }""",h)
        print(h, rgb, flush=True)
        summer, winter, thaw = rgb
        assert winter[2] > summer[2]+20
        assert abs(thaw[2]-summer[2]) < 10
    browser.close()
