import {readFileSync as read} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
const mono=(name,mode='L')=>execFileSync('python3',['-c','from PIL import Image;import sys;sys.stdout.buffer.write(Image.open("public/"+sys.argv[1]).convert(sys.argv[2]).tobytes())',name,mode],{maxBuffer:12e6})
const coast=Buffer.concat(['earth-land.png','basin-land.png'].map(name=>mono(name)))
const islands=mono('islands.png'),rivers=mono('waterways.png')
new Uint8Array(m.memory.buffer,m.coast(),coast.length).set(coast)
m.enableCoast();m.prepare()
const src=n=>read('public/'+n+'.js','utf8'),world=src('world'),flight=src('flight')
const test=src('physics')+'\n'+src('universe')+'\n'+world.slice(world.indexOf('function blend('),world.indexOf('function map(lon'))+
 flight.slice(flight.indexOf('function driveStatus'),flight.indexOf('function displays()'))
Function('assert','m','shore','chart','water','field',test+`
const planet=0
coastData=shore;islands=chart;rivers=water;valleys=field
const x=(14.794434*RAD-HOME_LON)*R*Math.cos(HOME_LAT),y=(44.39502*RAD-HOME_LAT)*R
assert.equal(m.soilAt(x,y),0)
new Uint8Array(m.memory.buffer,m.islands(),chart.length).set(chart)
assert.equal(m.soilAt(x,y),1)
// Sample convex corners in the base atlas away from the detailed inset.
// Keep the single-texel headlands while rounding their old grid kinks.
let capes=0,turns=0
islands=null
for(let j=85;j<900;j+=2)for(let i=2;i<2046;i+=2){
 if(i>828&&i<1360)continue
 const k=j*2048+i
 if(shore[k]!==255||shore[k+1]||shore[k+2048]||shore[k+2049]||shore[k-1]!==255||shore[k-2048]!==255)continue
 const cover=(u,v)=>coverage((i+.5+u)*360/2048-180,90-(j+.5+v)*180/1024)
 assert(cover(0,0)>.99&&cover(1,1)<.01)
 let px,py,angle,peak=0
 for(let n=-18;n<=18;n++){
  const t=Math.PI/4+n*.045,c=Math.cos(t),s=Math.sin(t)
  let lo=0,hi=.85
  for(let step=0;step<14;step++){
   const radius=(lo+hi)/2
   if(cover(radius*c,radius*s)>.5)lo=radius
   else hi=radius
  }
  const x=lo*c,y=lo*s
  if(n>-18){
   const a=Math.atan2(y-py,x-px)
   if(n>-17)peak=Math.max(peak,Math.abs(Math.atan2(Math.sin(a-angle),Math.cos(a-angle))))
   angle=a
  }
  px=x;py=y
 }
 capes++;turns+=peak
}
assert(capes>300&&turns/capes<.06)
console.log(capes,'headlands, mean peak turn', (turns/capes/RAD).toFixed(2),'degrees')
islands=chart
let total=0,worst=0
for(const [lat,lon] of [[44.39502,14.794434],[44.5,12.297],[38.696777,1.391113],[35.935547,14.376953],[-19.7,179.995]]){
 for(let i=-70;i<=70;i++)for(let j=-70;j<=70;j++){
  const a=lat+i*.00047,b=lon+j*.00058
  const u=m.soilAt((b*RAD-HOME_LON)*R*Math.cos(HOME_LAT),(a*RAD-HOME_LAT)*R)
  const v=coverage(b,a)
  worst=Math.max(worst,Math.abs(u-v));total++
 }
}
assert(worst<.013,worst)
const waterAt=(x,y)=>water[Math.round((x+6144)/8)+2048*Math.round((y+6144)/8)]
assert(m.shoreDistance(-3533,137)<-10)
assert(waterAt(-3533,137)>245)
assert.equal(waterAt(-3400,137),0)
assert(Math.abs(((terrainField(-3533,137)>>>24)-32)*5-m.terrainLevel(-3533,137))<5)
assert(Math.abs(((terrainField(0,1550)>>>24)-32)*5-m.terrainLevel(0,1550))<8)
for(let side=2;side<=64;side*=2){
 const i=Math.floor((6144-3533)/8/side)*side,j=Math.floor((6144+137)/8/side)*side
 let area=0
 for(let u=0;u<side;u++)for(let v=0;v<side;v++)area+=water[i+u+2048*(j+v)]
 assert(area/(side*side)>1)
}
let q=initial();q.auto=q.coast=q.launch=q.landed=q.hold=false
setGeo(q,.6,.2,.1,79000);q.vel=mul(unit(q.pos),5200);q.v=5200
fly(q,1,{lift:1,boost:true})
assert(!q.brake&&q.v>5200&&driveStatus(q)==='BOOST')
const coastSpeed=q.v
fly(q,.03,{});assert.match(driveStatus(q),/Coasting/);assert(q.free&&q.v>coastSpeed*.99)
console.log(total,'coastal samples, max disagreement',worst.toFixed(5),'river coverage through 512 m cells, ground elevations, boost and coasting passed')
`)(assert,m,coast,islands,rivers,new Uint32Array(mono('valleys.webp','RGBA').buffer))
