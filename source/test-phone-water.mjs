// Real exhibit plan and native water authorities in an isolated world.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m,cityFixture} from './city-fixture.mjs'
const {civic}=cityFixture()
m.liveFlow(1)
const alpine={hydro:()=>m,local:p=>[p.x,p.y],height:p=>p.feet,waterTime:0}
const chart=readFileSync('public/chart.js','utf8')
const earthChart=Function('mesh',chart.slice(chart.indexOf(' function lakeSpacing'),chart.indexOf(' const waterShader='))+`
 const lines=new Int32Array(mesh.memory.buffer,mesh.lineIndex()+16,new Uint32Array(mesh.memory.buffer,mesh.lineIndex(),1)[0]*5)
 const enabled=true
 buildBins()
 return {mappedWater,lines,routeOffset}`)(m)
const phone=Function('alpine','earthChart',readFileSync('public/phone-water.js','utf8')+';return phoneWater')(alpine,earthChart)
const pose=(x,y,tilt=Math.PI/2,h=10)=>({
 x,y,feet:m.terrainLevel(x,y),walk:true,h,fov:1,
 basis:[[1,0,0],[0,Math.sin(tilt),Math.cos(tilt)],[0,Math.cos(tilt),-Math.sin(tilt)]]
})
function draw(p){
 const calls=[]
 const ctx=new Proxy({}, {get:(o,k)=>(...args)=>{
  assert(args.every(v=>typeof v==='string'||Number.isFinite(v)),k)
  calls.push([k,...args])
 }})
 phone.draw(ctx,p,960,540)
 return calls
}
const inspect=p=>phone.inspect(p,960,540)
const before=m.floodVolume(),work=m.waterWork()
for(const {x,y} of civic.byType.filter(q=>q?.swim).slice(0,2)){
 const p=pose(x,y)
 const panel=inspect(p)
 assert.match(panel.title,/Finite/)
 let volume=0,cells=0
 for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
  const d=m.waterDepth(x+i,y+j)
  if(d>0){volume+=d;cells++}
 }
 const line=panel.lines[0]
 assert(Math.abs(Number(line.split(' · ')[1].replaceAll(',','').split(' ')[0])-264.17205236*volume)<1,line)
 assert(panel.lines.some(s=>s.startsWith(cells+' m²')))
 assert(panel.lines.some(s=>/^In +0 gpm/.test(s))&&panel.lines.some(s=>/^Out +0 gpm/.test(s)))
 const overlay=draw(p)
 assert(overlay.some(a=>a[0]==='closePath'))
 assert(overlay.some(a=>a[0]==='fillRect'))
 assert(overlay.filter(a=>a[0]==='closePath').length<cells)
 const chase={...p,shoulder:[0,-10,0],basis:pose(x,y,Math.PI/4).basis}
 assert.equal(inspect(chase).lines[0],line)
 assert.equal(inspect(pose(x,y,-.4)),null)
 assert.equal(draw(p).length,0)
}
assert.equal(m.floodVolume(),before)
assert.equal(m.waterWork(),work)
const river=pose(0,3600)
const readout=inspect(river)
assert.match(readout.title,/River/)
assert.match(readout.lines[0],/reach.*US gal/)
assert(readout.lines.some(l=>l.includes('5 m radius')))
assert(draw(river).some(a=>a[0]==='lineTo'))
phone.reset()
assert.equal(draw(river).length,0)
const lagoon=pose(7200,130)
assert.match(inspect(lagoon).title,/Finite/)
const rows=draw(lagoon).filter(a=>a[0]==='fillRect').length
assert(rows>0&&rows<1000,'lagoon should batch ripples into strips, got '+rows)
assert.match(inspect(pose(7201,130)).title,/Finite/)
assert.match(inspect(pose(-3000000,0)).title,/Ocean/)
assert.equal(inspect({...river,body:1}),null)
assert.equal(inspect(pose(54,140)),null)
assert(m.spillTin(54,140))
assert.match(inspect(pose(54,140)).lines[0],/3.17 US gal/)
assert(m.scoopTin(54,140))
assert.equal(inspect(pose(54,140)),null)
console.log('Phone · two Wildhaven bodies, volume, flow, projected strips, chase aim, river route, ocean, reset and 12 L pour passed')

const ocean=inspect(pose(-3000000,0,Math.PI/2,10000))
assert.match(ocean.lines[0],/World ocean .*quintillion US gal/)
assert.equal(inspect(pose(-3000000,0)).lines[0],ocean.lines[0])
console.log(ocean.lines)
const {lines,routeOffset}=earthChart
let lake=false,course=false
for(let i=0;i<lines.length&&!(lake&&course);i+=5){
 const [a,b,c,d,code]=lines.subarray(i,i+5)
 if(code<=0||Math.hypot(a,b)<100000)continue
 const r=code&2047,L=Math.hypot(c-a,d-b)
 const row=b===d&&[70,186,418,835].includes(code)
 if(!L||r<70||(row?lake:course))continue
 const s=routeOffset(code,.5,L,a)/L,x=(a+c)/2-(d-b)*s,y=(b+d)/2+(c-a)*s
 if(m.waterDepth(x,y)<.1)continue
 const result=inspect(pose(x,y))
 if(!result||result.title.includes('Ocean'))continue
 console.log(x,y,result.title,result.lines.slice(0,2))
 if(row&&/Mapped lake/.test(result.lines[0]))lake=true
 if(!row&&/km course/.test(result.lines[0]))course=true
 if(i>1000000)break
}
assert(lake&&course)
