"""Render the game's browser effects over the native frames."""
from pathlib import Path
import base64,json,sys
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1])
city=root/sys.argv[2]
out=root/('terrain' if sys.argv[2]=='sculpt' else 'effects')
out.mkdir(exist_ok=True)
cameras={} if sys.argv[2] in ('dig','sculpt') else json.loads((city/'cameras.json').read_text())
def section(name,start,end):
 s=Path('public/'+name+'.js').read_text()
 a=s.index(start)
 return s[a:s.index(end,a)]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
 page=browser.new_page()
 page.set_content('<canvas width="1536" height="672"></canvas>')
 page.evaluate('''()=>{
 const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
 const W=canvas.width,H=canvas.height,entryRange=110000,softFlash=false,brightness=q=>1
 const toBasis=(b,v)=>b.map(row=>row.reduce((s,x,i)=>s+x*v[i],0))
 const alpine={local:p=>p.xy,height:p=>0}
 '''+section('expedition','function pointInView','function dropHUD')+section('world-events','let clouds,veil','function wake(')+section('world-events','const plumeLife','function kick(')+section('world-events','function vapor(','return {get canStage')+'''
 const q={kind:2,direction:[0,0,0],range:0,r:350,water:0}
 window.drawShot=async ([src,pose,frame])=>{
  const img=new Image()
  img.src='data:image/jpeg;base64,'+src;await img.decode()
  ctx.drawImage(img,0,0)
  if(pose){
   const [x,y,z,a,b,d,fov]=pose.cam
   const yaw=Math.atan2(a-x,b-y),tilt=Math.atan2(z-d,Math.hypot(x-a,y-b))
   const r=Math.cos(yaw),s=Math.sin(yaw),u=Math.cos(tilt),v=Math.sin(tilt)
   const p={basis:[[r,-s,0],[s*v,r*v,u],[s*u,r*u,-v]],h:z,xy:[x,y],fov}
   const layer=vapor(p,Object.assign(q,pose))
   if(layer)ctx.drawImage(layer.canvas,0,0,W,H)
  }else{
   const p={fov:1.12},s={time:frame/24},age=((frame+2)%6)/24,scale=1.3
   '''+section('camp','const x=W/2,y=H/2,heat=age','if(target?.sculpt)return')+'''
  return canvas.toDataURL('image/jpeg',.96).split(',')[1]
 }
}''')
 for directory,frames in [(city,cameras),(city,range(48)) if sys.argv[2]=='sculpt' else (root/'dig2',range(120)) if sys.argv[2] in ('dig','sculpt') else (root/'finaldig',range(72))]:
  for i in frames:
   img=directory/f'{int(i):04d}.jpg'
   data=page.evaluate('drawShot',[base64.b64encode(img.read_bytes()).decode(),cameras.get(i),int(i)])
   (out/img.name).write_bytes(base64.b64decode(data))
 browser.close()
