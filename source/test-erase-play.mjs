// Play the Clear laser with a pad, keys and a joint pin in a private
// browser profile, against a running local game:
// node source/test-erase-play.mjs [http://127.0.0.1:3000] [screenshot directory]
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const base=(process.argv[2]||'http://127.0.0.1:3000').replace(/\/$/,''),shots=process.argv[3]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1120,height:680}}),errors=[]
page.on('pageerror',e=>errors.push(String(e)))
await page.addInitScript(()=>{
 localStorage.setItem('perigee.quality1','1')
 const raf=requestAnimationFrame
 window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)
})
const shot=async name=>{if(shots)await page.screenshot({path:shots+'/'+name+'.png'})}
await page.goto(base+'/?sandbox=mill',{waitUntil:'domcontentloaded',timeout:90000})
await page.waitForFunction("typeof started!=='undefined'&&started&&!paused",null,{timeout:120000})
await page.evaluate(()=>{
 $('station').hidden=true;fieldSession=null;s=home();s.rain=s.cover=0;s.climate=1;firstPerson=true
 skyTime.set(Date.UTC(2026,5,26,19),1,false)
 const game={index:0,id:'DualSense',mapping:'standard',buttons:[],axes:[0,0,0,0]}
 Object.defineProperty(navigator,'getGamepads',{value:()=>[game]})
 let now=performance.now()
 window.poll=(...keys)=>{
  game.buttons=Array.from({length:18},(_,i)=>({pressed:keys.includes(i),value:+keys.includes(i)}))
  pad.poll(now+=35)
 }
 window.tap=(...keys)=>{poll(...keys);poll()}
 window.show=(n=1,dt=.016)=>{for(let i=0;i<n;i++){s.time+=dt;displays();expeditionHUD();$('station').hidden=true;draw()}}
 window.stand=(x,y,yaw,tilt)=>{
  setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0)
  Object.assign(s,{feet:alpine.hydro().terrainLevel(x,y),jump:0,yaw,tilt,time:s.time+1});show(4)
 }
 window.gone=()=>forge.history().filter(({op})=>op[4]===235).length
})
// Two posts and a rail, joined the way a player joins them.
const built=await page.evaluate(()=>{
 trail.select(0,'Axe')
 const m=alpine.hydro(),x=-90,y=60
 for(const sign of [-1,1])if(!forge.campEdit(0,0,[4,2,320,18,0x70432a,x*1000+sign*1670,y*1000,Math.round(m.terrainLevel(x+sign*1.67,y)*1000),0,0,0],234))throw Error('post')
 stand(x,y-3,0,Math.atan2(1.49,3))
 document.querySelector('#joinTools [data-key="build"]').click();show()
 fieldcraft.padBuild('adjust')
 for(let i=0;i<8;i++)fieldcraft.padBuild('down')
 show();fieldcraft.padBuild('place');show(3)
 trail.select(8);show(3)
 return {mode:trail.beamMode,radius:fieldcraft.eraseRadius,label:$('shovelRadius').textContent,pins:[...document.querySelectorAll('#jointPins button')].filter(b=>!b.hidden).length}
})
assert.equal(built.mode,'Clear');assert.equal(built.radius,0);assert.equal(built.label,'One');assert(built.pins>=2,'joint pins show')
const pad=await page.evaluate(()=>{
 poll();tap(12);tap(12);show(3)
 const grown=[fieldcraft.eraseRadius,$('shovelRadius').textContent];tap(13);const back=fieldcraft.eraseRadius
 tap(12);tap(12);show(3)
 return {grown,back,n:fieldcraft.eraseArea?.list.length,kinds:fieldcraft.eraseArea?.list.map(o=>o.label)}
})
assert.deepEqual(pad.grown,[2,'2 m']);assert.equal(pad.back,1);assert(pad.n>=3,JSON.stringify(pad))
await shot('range-on-a-frame')
// One gold pin is one joint, even with a wide range.
const pin=await page.evaluate(()=>{
 const n=gone(),b=[...document.querySelectorAll('#jointPins button')].find(b=>!b.hidden)
 b.click();show(3)
 const last=forge.history().at(-1).op
 const out={added:gone()-n,kind:last[3][0]};forge.undo('remove');show(3)
 return {...out,after:gone()-n}
})
assert.deepEqual(pin,{added:1,kind:6,after:0})
const fired=await page.evaluate(()=>{
 const want=fieldcraft.eraseArea.list.length,n=gone()
 s.tilt+=.12;show(3)
 const area=fieldcraft.eraseArea.list.length
 poll(7);show(2);const first=gone()-n;poll();show(2)
 const note=$('note').textContent
 tap(2);show(3)
 return {want,area,first,note,after:gone()-n,back:fieldcraft.eraseArea.list.length}
})
assert(fired.first>1&&fired.first===fired.area,JSON.stringify(fired))
assert.equal(fired.after,0,'X restores the whole group');assert.equal(fired.back,fired.area)
// Sweep a hillside with the button held. The stroke is one undo.
const swept=await page.evaluate(()=>{
 stand(300,900,0,.12);const n=gone()
 poll(7);show(1);const first=gone()-n
 for(let i=0;i<24;i++){s.yaw+=.03;show(1,.05)}
 const held=gone()-n;poll();show(2)
 forge.undo('remove');show(2)
 return {first,held,after:gone()-n}
})
assert(swept.held>swept.first,JSON.stringify(swept));assert.equal(swept.after,0)
// Back to one object. One press takes one.
const single=await page.evaluate(()=>{
 for(let i=0;i<6;i++)trail.key('BracketLeft')
 stand(0,0,.6,.1);let n=gone(),label
 for(let i=0;i<30&&gone()===n;i++){s.yaw+=.06;if(!trail.removing)trail.select(8);show(2);label=fieldcraft.eraseRadius;poll(7);poll()}
 const added=gone()-n;forge.undo('remove');return {label,added,after:gone()-n}
})
assert.deepEqual(single,{label:0,added:1,after:0})
await page.evaluate(()=>{for(let i=0;i<4;i++)trail.key('BracketRight');stand(0,0,.6,.1);show(3)})
await shot('range-in-town')
await page.evaluate(()=>{stand(300,900,.9,.12);show(3)})
await shot('range-in-the-forest')
// With no room for another cleared tree, a press says so and saves nothing.
const full=await page.evaluate(()=>{
 const m=alpine.hydro();stand(-90,57,0,.35)
 for(let i=0;m.treeRoom()>0;i++)m.fell(100000+i%400,100000+Math.floor(i/400))
 show(3)
 const aimed=fieldcraft.eraseArea.list.filter(o=>o.data[0]===2),before=aimed.length
 poll(7);show(2);poll();show(3)
 const text=$('note').textContent,entries=forge.history().filter(({op})=>op[4]===235&&op[3][0]===2).length
 return {before,after:aimed.filter(o=>!m.treeCut(...o.ids)).length,text,entries}
})
await shot('tree-limit')
assert(full.before>0&&full.after===full.before,JSON.stringify(full));assert.match(full.text,/Tree limit reached/);assert.equal(full.entries,0)
assert.deepEqual(errors,[])
console.log('Range, joint pin, sweep and single picks passed',pad.kinds.join(', '),fired,swept)
await browser.close()
