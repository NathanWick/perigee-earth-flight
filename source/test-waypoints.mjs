import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const src=name=>read('public/'+name+'.js','utf8')
const ctx=new Proxy({measureText:()=>({width:40}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get:(o,k)=>o[k]??(()=>{})})
const noop=()=>{}
let bind
const el={},buttons=[]
const tag=()=>({children:buttons,setAttribute:noop,getContext:()=>ctx,append:b=>buttons.push(b)})
const $=id=>el[id]??=tag()
const doc={addEventListener:(k,f)=>bind=f,createElement:tag}
let painted=0
const mesh={flowTiles:()=>1,soilChange:()=>0,waterDepth:()=>{painted++;return 1},mapTerrain:()=>0}
const setup=src('chart').replace('return {load,attach,','return {test(m){mesh=m;enabled=true;mat=new Uint8Array(4194304);lines=[]},load,attach,')
const game=Function('document','$','requestAnimationFrame','Path2D','notify',src('physics')+src('universe')+setup+`
let s=home(),pendingFlight,keys,drag,firstPerson,joyX,joyY
const displays=()=>{},openPanel=()=>{},forge={settle(){},soilTiles:f=>f(7192,-8)},habitat={waterways:()=>new Uint8Array(2048*1536)},alpine={local:q=>[(q.lon-HOME_LON)*R*Math.cos(HOME_LAT),(q.lat-HOME_LAT)*R]}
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

