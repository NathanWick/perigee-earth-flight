import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const src=name=>read('public/'+name+'.js','utf8')
const ctx=new Proxy({measureText:()=>({width:40}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get:(o,k)=>o[k]??(()=>{})})
const noop=()=>{}
let bind
const el={},buttons=[]
const tag=()=>({children:buttons,setAttribute:noop,getContext:()=>Object.create(ctx,{canvas:{value:{width:800,height:632}}}),append:b=>buttons.push(b)})
const $=id=>el[id]??=tag()
const doc={addEventListener:(k,f)=>bind=f,createElement:tag}
let painted=0
const mesh={memory:{buffer:new ArrayBuffer(2048*1536*2)},climateGrid:()=>0,flowTiles:()=>1,flowOrigin:(i,axis)=>axis?-8:7192,impounded:()=>{painted++;return 1},mapTerrain:()=>0}
const setup=src('chart').replace('return {load,attach,','return {travelZoom,test(m){mesh=m;enabled=true;mat=new Uint8Array(4194304);lines=[]},load,attach,')
const game=Function('document','$','requestAnimationFrame','Path2D','notify',src('physics')+src('universe')+setup+`
let s=home(),pendingFlight,keys,drag,firstPerson,joyX,joyY
const displays=()=>{},openPanel=()=>{},forge={settle(){},soilTiles:f=>f(7192,-8)},habitat={waterways:()=>new Uint8Array(2048*1536)},alpine={coast:()=>new Uint8Array(2048*1024),local:q=>[(q.lon-HOME_LON)*R*Math.cos(HOME_LAT),(q.lat-HOME_LAT)*R]}
return {chart:earthChart,get q(){return s},local:alpine.local}
`)(doc,$,f=>f(),class{moveTo(){} lineTo(){}},noop)
game.chart.test(mesh)
bind()
for(const stop of game.chart.stops.slice(-3)){
 const [name,x,y]=stop
 buttons.find(b=>b.textContent===name).onclick()
 assert.equal($('geoGo').textContent,'Travel to '+name)
 $('geoGo').onclick()
 const q=game.q,[a,b]=game.local(q)
 assert(Math.hypot(a-x,b-y)<.01)
 if(name.endsWith('approach'))assert(q.h===10900&&q.hold&&!q.walk&&q.v===0)
 else assert(q.walk&&painted===64)
}
console.log('Earth map shortcuts, ship hold, lagoon placement and water overlay passed')

// Reopen far from Arizona after selecting a named stop. The live position
// and the travel target must never impersonate one another.
const rad=Math.PI/180
Object.assign(game.q,{lat:-23*rad,lon:130*rad})
const map=$('cityMap'),markers=[]
ctx.translate=(x,y)=>markers.push([x,y])
$('openChart').onclick()
assert.equal($('geoYou').textContent,'You · 23.0000°S  130.0000°E')
assert.match($('geoRange').textContent,/km from Gilbert/)
assert($('geoGo').hidden)
assert.deepEqual(markers.at(-1),[400,316])
$('geoWorld').onclick()
assert($('geoZoomOut').disabled)
const [east,south]=markers.at(-1)
assert.deepEqual([east,south],[400,316],'the world view scrolls under a centered cursor')
map.getBoundingClientRect=()=>({left:0,top:0,width:800,height:632})
map.setPointerCapture=noop
function select(clientX,clientY){
 map.onpointerdown({clientX,clientY})
 map.onpointerup({clientX,clientY})
}
select(400,2)
assert($('geoGo').hidden,'polar margin must not be a destination')
select(east,south)
assert.equal($('geoLoc').textContent,'Map point · 23.0000°S  130.0000°E')
$('geoHome').onclick()
assert.equal($('geoGo').textContent,'Travel to Gilbert')
assert.match($('geoRange').textContent,/Off map/)
$('geoHere').onclick()
assert.deepEqual(markers.at(-1),[400,316])
assert($('geoGo').hidden)
$('miniMap').hidden=true
game.chart.showWorld()
assert(!read('source/shell.html','utf8').includes('id="miniTools"'))
$('miniOpen').onclick()
assert.deepEqual(markers.at(-1),[east,south])
$('miniOpen').onclick({shiftKey:true})
$('miniOpen').onclick()
assert.deepEqual(markers.at(-1),[400,316])
for(let i=0;i<15;i++)$('miniMap').onwheel({deltaY:1,preventDefault(){}})
$('miniOpen').onclick()
assert.deepEqual(markers.at(-1),[east,south])
$('miniOpen').onclick({shiftKey:true})
$('miniOpen').onclick()
for(let i=0;i<3;i++)$('geoZoomIn').onclick()
assert($('geoZoomIn').disabled,'Nearby must return to local scale after zooming out in steps')
game.q.body=2
$('openChart').onclick()
assert($('geoHere').disabled)
assert.equal($('geoRange').textContent,'Player is away from Earth')
console.log('Live Earth coordinates, projection round trip, minimap zoom, recenter and off-world state passed')

// Sample the same camera timeline used by map pins and random destinations.
// At the hottest part of a pull the view should still advance continuously.
for(const [range,from,to] of [[35,1.72,1.72],[17500,1.72,1.72],[19900000,1.72,1.72],[3400,1.72,91],[50,1700,1.72],[5e6,1250006,91]]){
 const {at,duration,peak}=game.chart.travelZoom(range,from,to)
 assert(peak>=Math.max(from,to)&&peak<=16e6)
 assert(duration>=7000&&duration<14000)
 assert.equal(at(0).height,from)
 assert.equal(at(duration).height,to)
 const phases=[]
 let prev=at(0)
 for(let ms=1;ms<duration;ms+=5){
  const sample=at(ms),{height,pan,part,label}=sample
  assert(pan>=prev.pan&&pan<=1,'pan moves only toward the target')
  if(pan>0&&pan<1)assert.equal(height,peak)
  assert((pan<1?height>=prev.height-1e-6:height<=prev.height+1e-6))
  assert(Math.abs(Math.log2(height/prev.height))<.04)
  if(from===to)assert(Math.abs(height-at(duration-ms).height)<1e-6)
  if(phases.at(-1)?.label!==label)phases.push({label,ms,part,height})
  prev=sample
 }
 assert.equal(phases.length,13)
 for(const i of [1,3,5,7,9,11]){
  assert(phases[i+1].ms-phases[i].ms>=315,'a full pause on each side')
  assert.equal(phases[i].part,Math.min(i+1,13-i)/2)
 }
 if(from===1.72){
  assert(Math.abs(phases[1].height-from-6.096)<1e-6)
  assert(Math.abs(phases[3].height-from-60.96)<1e-6)
 }
}
console.log('Three zoom pulses, reverse stops, level crossing, local, intercontinental, ship and sea endpoints passed')
