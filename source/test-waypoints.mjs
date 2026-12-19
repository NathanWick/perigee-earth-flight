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
const mesh={memory:{buffer:new ArrayBuffer(2048*1536*2)},climateGrid:()=>0,flowTiles:()=>1,soilChange:()=>0,waterDepth:()=>{painted++;return 1},mapTerrain:()=>0}
const setup=src('chart').replace('return {load,attach,','return {test(m){mesh=m;enabled=true;mat=new Uint8Array(4194304);lines=[]},load,attach,')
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
assert(Math.abs(east-800*310/360)<.01&&south>316&&south<632)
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
assert($('miniOut').disabled)
$('miniOpen').onclick()
assert.deepEqual(markers.at(-1),[east,south])
$('miniScale').onclick()
$('miniOpen').onclick()
assert.deepEqual(markers.at(-1),[400,316])
for(let i=0;i<15;i++)$('miniOut').onclick()
assert($('miniOut').disabled)
$('miniScale').onclick()
$('miniOpen').onclick()
for(let i=0;i<3;i++)$('geoZoomIn').onclick()
assert($('geoZoomIn').disabled,'Nearby must return to local scale after zooming out in steps')
game.q.body=2
$('openChart').onclick()
assert($('geoHere').disabled)
assert.equal($('geoRange').textContent,'Player is away from Earth')
console.log('Live Earth coordinates, projection round trip, minimap zoom, recenter and off-world state passed')
