import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {game,wasm,restore,data,frame} from './timber-fixture.mjs'
const script=read('public/workbench.js','utf8')
const describe=Function(script.slice(script.indexOf('function describeEdit'),script.indexOf('const worldEdits='))+'return describeEdit')()
const key='pg10:solo'
const id=i=>i.toString(16).padStart(32,'0')
const x=0,y=-32
const edits=Array.from({length:8300},(_,i)=>[id(i),i+500,92,[2],235])
edits.push([id(8300),x,y,0,1])
restore(new Map([[key,JSON.stringify(edits)]]))
game.at(0,y-2);frame()
assert.equal(wasm.solidAt(x,y,0),1)
assert(game.forge.campEdit(x,y,[5,0],235))
assert.equal(wasm.solidAt(x,y,0),0)
game.forge.campEdit(0,0,[4,0,300,18,0x70432a,0,-32000,180,0,0,0],234)
const before=game.forge.history().map(describe)
assert.deepEqual(before.at(-1).pos,[0,y])
assert.equal(before.at(-2).label,'Block removed')
assert.equal(before.length,8303)
const saved=new Map(data)
wasm.resetWorld();restore(saved)
assert.equal(wasm.solidAt(x,y,0),0)
assert.deepEqual(game.forge.history().map(describe),before)
game.forge.undo('remove')
assert.equal(wasm.solidAt(x,y,0),1)
assert.equal(game.forge.history().length,8302)
assert.deepEqual(describe({op:[id(1),19,20,[1,-385,733],235]},0).pos,[-3.85,7.33])
assert.equal(describe({op:[id(1),19,20,[1],235]},0).pos,null)
// The old portable format must round-trip the exact original command list,
// including histories too large for the old importer. No device data used.
const create=Function(read('public/world-vault.js','utf8')+';return openWorldVault')()
const storage={getItem(){return null},setItem(){},length:0}
const v=create({crypto,localStorage:storage,sessionStorage:storage})
await v.open()
const list=Array.from({length:65538},(_,i)=>[id(i),i,15,[2],235])
list.push([id(65539),34,43,[1,10,-45],235])
v.setJournal(list)
v.setItem('perigee.shipLights','[100,15,8,1]')
v.setItem('perigee.detailDistance','130')
const snap=v.snapshot()
list.push([id(65540),0,y,0,1])
assert.deepEqual(v.unpack(v.portable({name:'Long history',entries:snap})).entries,snap)
assert.equal(JSON.parse(snap[key]).length,65539)
console.log('8,303 edits, removal, replay, undo and 65,539-entry file round-trip passed')

// The in-world comparison must change color only. Both setting changes
// should invalidate a stationary terrain batch without adding a world edit.
wasm.resetWorld()
restore(new Map())
game.at(0,-39);frame()
game.forge.campEdit(-2,-36,-35,32)
game.forge.campEdit(1,-35,50,38)
const ground=wasm.originalHeight(1,-35),height=wasm.terrainFoot(1,-35,100)
const rev=wasm.worldRevision(),entries=game.forge.history()
assert(Math.abs(height-ground-.5)<.001)
game.forge.workShovel('Dev')
const ranges=new Int32Array(wasm.memory.buffer,wasm.batches(),12)
function paint(on){
 wasm.editView(on)
 wasm.render(760,440,2,0)
 const [start,n]=ranges.slice(2,4)
 assert(start>=0&&n>0)
 const view=new Uint32Array(wasm.memory.buffer,wasm.geometry()+16*start,n*4)
 assert.equal(wasm.worldRevision(),rev)
 assert.equal(wasm.terrainFoot(1,-35,100),height)
 assert.deepEqual(game.forge.history(),entries)
 return view.slice()
}
const normal=paint(0),highlight=paint(1)
assert.equal(normal.length,highlight.length)
let colors=0
for(let i=0;i<normal.length;i++)if(normal[i]!==highlight[i]){
 assert.equal(i%4,3,'Comparison moved terrain')
 colors++
}
assert(colors>20)
assert.deepEqual(paint(0),normal)
console.log('Shovel Dev highlights live geometry, restores original colors and never edits the world')

const {activityAreas:areas,activitySpan:span}=Function(script.slice(script.indexOf('function describeEdit'),script.indexOf('const worldEdits='))+'return {activityAreas,activitySpan}')()
wasm.resetWorld();restore(saved)
const journal=game.forge.history()
const nearby=areas(journal,[],span(300000))
assert.equal(nearby.length,1)
assert.equal(nearby[0].changes,8303)
assert(nearby[0].name.startsWith('Build')&&nearby[0].height>8800)
const local=areas(journal)
assert.deepEqual(local,areas(journal,[],span(500)))
const sites=[0,120,800,3100,9000].map(x=>({x,y:0}))
assert.deepEqual([400000,60000,13000,4000,600,4000,400000].map(h=>areas([],sites,span(h)).length),[1,2,3,4,5,4,1])
assert(local.some(a=>a.changes>=2&&Math.abs(a.x)<1&&a.name.startsWith('Build')))
const regional=[{x:-47000,y:210}]
assert.equal(areas(journal,regional,span(300000)).length,nearby.length)
assert.equal(areas(journal,regional,84).length,local.length+1)
const garden=[{x:-49000,y:210}]
assert.equal(areas(journal,garden,span(300000)).length,nearby.length+1)
assert.deepEqual(areas(journal,[{...garden[0],picked:true}]),local)
wasm.resetWorld();restore(new Map(data))
assert.deepEqual(areas(game.forge.history()),local)
assert.deepEqual(areas(game.forge.history(),[],span(300000)),nearby)
console.log('Map groups nearby building and grading, keeps distant crops separate and survives reload')
