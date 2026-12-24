import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {game,frame,draw,stems,data,restore,wasm,c} from './timber-fixture.mjs'

const {geo,shop,beams}=Function(readFileSync('public/makings.js','utf8')+readFileSync('public/joinery.js','utf8')+`
 const geo=createJoinery(),beams=new Map()
 return {geo,beams,shop:timberWorkshop(geo,{beams,fallen:new Map(),timberId:a=>a.join(':')})}
`)()
const y=-32
const reset=(saved=new Map())=>{wasm.resetWorld();restore(saved);game.at(0,y-4)}
const add=(x,kind=0,z=.18)=>assert(game.forge.campEdit(0,0,[4,kind,300,18,0x70432a,1000*x,y*1000,Math.round(z*1000),0,0,0],234))
const floor=x=>game.kit.timberFloor(x,y,0,1)
const drops=()=>JSON.parse(data.get('perigee.pack.v1')).drops
const collect=()=>{game.at(6.75,y);frame(.7);frame(.7)}
const recipe=key=>geo.recipes.findIndex(row=>row[0]===key)+1

// A beam's centre can be outside the blast while its end crosses it.
// Do not leave an invisible bridge or working table over the hole.
reset()
add(0);add(7,recipe('craftTable'));add(-4,recipe('signpost'));add(25);add(44)
game.forge.campEdit(0,y,0,51)
game.kit.stumpLog(6,y,53)
frame();draw()
const old=game.forge.history().map(({op})=>JSON.stringify(op))
assert(floor(0)>.3&&floor(25)>.3&&floor(44)>.3)
assert(game.kit.timberNear(7,y,1))
assert.equal(game.kit.signPlaces().length,1)
assert.equal(c[192],1)
const token=game.forge.godEdit(0,y,24,44)
assert(token)
function destroyed(){
 frame();draw()
 assert.equal(floor(0),0)
 assert.equal(floor(25),0,'beam entering the crater must be cut away')
 assert(floor(44)>.3)
 assert.equal(stems[0],42.5,'the first visible stem is the surviving one')
 assert(!game.kit.timberNear(7,y,1))
 assert.equal(game.kit.signPlaces().length,0)
 assert.equal(c[192],0)
 assert.deepEqual(game.forge.history().slice(0,old.length).map(({op})=>JSON.stringify(op)),old)
}
destroyed()
assert.equal(drops()[0].blast,token)
assert.equal(game.kit.logs,0)
reset(new Map(data));destroyed()
// New building and loose wood in the very same crater survive reloading.
game.kit.stumpLog(6,y,53)
add(0,0,wasm.elevation(0,y)+.18)
reset(new Map(data))
assert(game.kit.timberNear(0,y,1))
assert.equal(floor(0),0)
collect()
assert.equal(game.kit.logs,1)
game.forge.undo()
collect()
assert.equal(game.kit.logs,2)
assert(floor(0)>.3&&floor(25)>.3)
assert.equal(game.kit.signPlaces().length,1)
assert.equal(c[192],1)

// Buried blasts do not destroy surface furniture through solid rock.
reset()
add(0);add(9)
game.forge.campEdit(0,y,-14,8)
assert(floor(0)>.3&&floor(9)>.3)
game.forge.campEdit(0,y,-1,8)
assert.equal(floor(0),0)
assert(floor(9)>.3)
reset(new Map(data))
assert.equal(floor(0),0)
assert(floor(9)>.3)

// Removing the middle of a joined assembly leaves independent intact
// fragments, including the original nail on each surviving side.
const logs=Array.from({length:6},(_,i)=>{
 const t={ids:[i,0],key:i+':0',pose:[2*i,0,0,2*i+2,0,0,.2,0,4],stage:3,placed:true,cm:200}
 beams.set(t.key,t)
 return t
})
for(let i=1;i<logs.length;i++)shop.replay(logs[i-1].ids,shop.bind(logs[i-1],logs[i]),'join')
assert.equal(shop.parts(logs[0]).length,6)
shop.shatter(logs.slice(2,4),'blast')
assert.equal(shop.lookup([2,0]),null)
assert.equal(shop.lookup([3,0]),null)
for(const i of [0,4]){
 assert.deepEqual(shop.parts(logs[i]),logs.slice(i,i+2))
 assert.equal(shop.links(logs[i]).length,1)
}

// Drive the same native wind field as the visible tornado, then let it
// subside. A lifted log turns without stretching or moving distant drops.
reset()
game.kit.stumpLog(.5,y,53);game.kit.stumpLog(105,y,53)
const [near,far]=drops()
const length=p=>Math.hypot(p[3]-p[0],p[4]-p[1],p[5]-p[2])
const tick=n=>{for(let i=0;i<n;i++)game.kit.woodStep(game.s.time+=.02);game.kit.flush()}
game.s.eventStorm={kind:6,power:5}
c[134]=6;c[136]=-4;c[137]=y;c[244]=5
tick(9)
const p=drops()[0].pose
assert(p[2]>near.pose[2]+.1)
assert(Math.abs(p[4]-p[1]-(near.pose[4]-near.pose[1]))>.01)
assert(Math.abs(length(p)-length(near.pose))<1e-6)
assert.deepEqual(drops()[1],far)
c[134]=0;delete game.s.eventStorm
reset(new Map(data)) // a midair save must resume falling even without wind
tick(100)
const q=drops()[0].pose
assert(Math.abs(q[2]-.2-wasm.elevation((q[0]+q[3])*.5,(q[1]+q[4])*.5))<.001)
console.log('Crater, surviving joints, pickups, lamps, collisions, rebuild, undo, reload and tornado lift passed')
