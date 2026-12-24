// Clear several objects with one press, undo them as one step and reload.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {game,wasm,data,restore} from './timber-fixture.mjs'
let {forge,kit}=game
const X=-90,Y=60
const posts=()=>game.forge.history().filter(({op})=>op[4]===234)
const erased=()=>game.forge.history().filter(({op})=>op[4]===235)
for(let i=0;i<6;i++){
 const x=X+i*1.5,z=wasm.terrainLevel(x,Y)
 assert(forge.campEdit(0,0,[4,2,320,18,0x70432a,Math.round(x*1000),Y*1000,Math.round(z*1000),0,0,0],234))
}
assert.equal(posts().length,6)
game.at(X,Y-3);game.frame(.05)
const m=wasm
// The same surface objects the beam lists around the player.
const sites=()=>{
 const v=new Float32Array(m.memory.buffer,m.beamNear(300,900,0),1+768*8),list=[]
 for(let k=0;k<v[0];k++){
  const n=1+8*k,type=v[n]
  list.push({ids:[v[n+1],v[n+2]],data:type<2?[2]:[7,type%2]})
 }
 return list
}
const before=sites()
assert(before.length>20)
const one=forge.strokeId(),two=forge.strokeId()
assert.equal(one.length,28)
const unique=[...new Map(before.map(o=>[o.data+'@'+o.ids,o])).values()]
const revision=game.forge.activityRevision
assert(forge.eraseMany(unique.slice(0,12),one))
assert.equal(game.forge.activityRevision,revision+1,'one save for the whole group')
assert(forge.eraseMany(unique.slice(12,16),one,12),'a held press keeps its stroke')
assert(forge.eraseMany(unique.slice(16,18),two))
assert(forge.campEdit(...unique[18].ids,unique[18].data,235))
assert.equal(erased().length,19)
assert(erased().every(({op})=>/^[a-f0-9]{32}$/.test(op[0])),'identities stay valid for shared worlds')
assert.equal(new Set(erased().map(({op})=>op[0])).size,19)
const left=sites().length
assert(left<=before.length-19)
// Reload, then undo a single pick, the short stroke and the long one.
restore([...data])
forge=game.forge
assert.equal(erased().length,19)
assert.equal(sites().length,left)
forge.undo('remove');assert.equal(erased().length,18);assert.equal(game.notice,'Edit undone')
forge.undo('remove');assert.equal(erased().length,16);assert.equal(game.notice,'2 objects restored')
forge.undo('remove');assert.equal(erased().length,0);assert.equal(game.notice,'16 objects restored')
assert.equal(sites().length,before.length)
assert.equal(posts().length,6,'undo leaves the build alone')
assert(!forge.eraseMany([],one))
// At the engine's limit nothing is saved without effect, and it says so.
const trees=()=>sites().filter(o=>o.data[0]===2)
const standing=trees(),entries=()=>game.forge.history().length,size=entries()
assert(standing.length>4)
for(let i=0,n=m.treeRoom()-2;i<n;i++)m.fell(100000+i%400,100000+Math.floor(i/400))
assert.equal(m.treeRoom(),2)
assert.equal(forge.eraseMany(standing,forge.strokeId()),2,'the last two fit')
assert.match(game.notice,/Tree limit reached/)
assert.equal(entries(),size+2);assert.equal(trees().length,standing.length-2)
const next=trees()[0]
assert.equal(forge.eraseMany([next],forge.strokeId()),0)
assert(!forge.campEdit(...next.ids,next.data,235))
assert(!forge.campEdit(...next.ids,150,50),'the axe stops too')
assert.equal(entries(),size+2)
const bush=sites().find(o=>o.data[0]===7)
assert(forge.campEdit(...bush.ids,bush.data,235),'bushes and rocks have their own limit')
// A tree cut before the limit can still lose its stump.
assert(forge.campEdit(100000,100000,[2],235))
forge.undo('remove');forge.undo('remove');forge.undo('remove')
assert.equal(entries(),size)
m.clearBrush()
for(let i=0;m.brushRoom()>0;i++)m.harvestBrush(200000+i%400,100000+Math.floor(i/400),0)
const rock=sites().find(o=>o.data[0]===7)
assert(!forge.campEdit(...rock.ids,rock.data,235));assert.equal(entries(),size)
restore([...data]);forge=game.forge
// The range steps from one object upward and stops at each end.
kit=game.kit
assert.equal(kit.eraseRadius,0,'starts on one object')
kit.sizeEraser(-1);assert.equal(kit.eraseRadius,0)
for(const r of forge.sizes('clear').slice(1)){kit.sizeEraser(1);assert.equal(kit.eraseRadius,r)}
kit.sizeEraser(1);assert.equal(kit.eraseRadius,forge.sizes('clear').at(-1))
// Wider than an arm's work, a whole forest goes as one edit that carries the
// day, so it grows back. Undo and reload treat it like any other removal.
const forest=()=>{
 let n=0
 for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++)n+=m.standFill(0,i,j)
 return n
}
globalThis.garden={days:400};m.standOn(1);m.natureDate(400)
const vault=Function(readFileSync('public/world-vault.js','utf8')+';return openWorldVault({})')()
const wood=forest(),journal=entries()
const press=forge.strokeId()
assert(forge.clearLand(0,0,800,press,0)&&forge.clearLand(500,0,800,press,1))
const cleared=game.forge.history().slice(-2).map(({op})=>op)
assert(wood>2000&&forest()<.5*wood,wood+' trees, '+forest()+' left')
assert.equal(entries(),journal+2,'one edit each');assert.equal(m.treeRoom(),98304)
for(const op of cleared){assert.match(op[0],/^[a-f0-9]{32}$/);assert.equal(forge.clearedOn(op),400)}
vault.unpack(vault.portable({name:'Cleared',entries:{'pg10:solo':JSON.stringify(cleared)}}))
assert.equal(cleared[0][0].slice(0,28),cleared[1][0].slice(0,28))
restore([...data]);forge=game.forge;m.natureDate(400)
const open=forest();assert(open<.5*wood,'still open after a reload')
m.natureDate(490);assert(forest()>.95*wood,'the forest came back')
m.natureDate(400);forge.undo('remove')
assert.equal(game.notice,'Plants restored');assert.equal(entries(),journal);assert.equal(forest(),wood)
assert.equal(forge.clearedOn(['ab'.repeat(16),0,0,800,47]),-1,'an older clearing has no day')
delete globalThis.garden;m.standOn(0);m.natureDate(0)
// A shared world sends ordinary edits, and undo names each of them.
forge.world('3'.repeat(32))
const room=sites().slice(0,20),group=forge.strokeId()
assert(forge.eraseMany([...new Map(room.map(o=>[o.data+'@'+o.ids,o])).values()],group))
const sent=forge.payload().edits,count=sent.length
assert(count>5&&sent.every(op=>op.length===5&&op[4]===235))
forge.undo('remove')
assert.equal(game.notice,count+' objects restored')
assert.equal(erased().length,0)
assert.equal(forge.queued(),count*2,'every removal is withdrawn by name')
console.log('Range clearing, one-step undo and reload passed',before.length,'objects')
