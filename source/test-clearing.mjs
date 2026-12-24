import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {game,wasm,frame,restore,data} from './timber-fixture.mjs'
const sites=()=>{
 const v=new Float32Array(wasm.memory.buffer,wasm.brushNear(-28,-80),513)
 return Array.from({length:v[0]},(_,i)=>Array.from(v.slice(8*i+1,8*i+9)))
}
const before=sites(),empty=new Map(data)
for(const layer of [0,1]){
 const [i,j,,x,y,z,size]=before.find(a=>a[2]===layer&&!a[7]&&a[6]>.42)
 game.at(x,y-2);game.s.yaw=0;game.s.tilt=Math.atan2(1.72-z-.36*size,2);frame(.02)
 assert.equal(game.kit.target?.key,'site'+[i,j,layer])
 assert(game.kit.chop());frame(.25);frame(.35)
 assert(!sites().some(a=>a[0]===i&&a[1]===j&&a[2]===layer))
 assert(!game.forge.campEdit(i,j,[8,layer,1],234))
}
assert.equal(game.kit.goods.kindling,2)
const after=new Map(data)
restore(empty)
assert.equal(sites().length,before.length)
restore(after)
assert.equal(sites().length,before.length-2)
assert.equal(game.kit.goods.kindling,2)
const {shop,beams}=Function(readFileSync('public/makings.js','utf8')+readFileSync('public/joinery.js','utf8')+`
 const beams=new Map(),shop=timberWorkshop(createJoinery(),{beams,fallen:new Map(),timberId:a=>a.join(':')})
 return {beams,shop}
`)()
const logs=Array.from({length:5},(_,i)=>{
 const t={ids:[i,0],pose:[-1,0,.4*i,1,0,.4*i,.2,0,4],stage:3,placed:true,cm:200}
 beams.set(i+':0',t)
 return t
})
for(const [a,b] of [[0,1],[2,3],[3,4],[0,4]])shop.replay([a,0],shop.bind(logs[a],logs[b]),'link')
const joint=shop.links(logs[0]).at(-1)
assert.equal(joint.a,logs[1]);assert.equal(joint.b,logs[2])
assert(Math.abs(shop.jointPoint(joint)[2]-.6)<1e-6)
shop.detach([0,0],[4,0],'miss')
assert.equal(shop.parts(logs[4]).length,5)
shop.detach([1,0],[2,0],'split')
assert.equal(shop.parts(logs[0]).length,2)
assert.equal(shop.parts(logs[4]).length,3)
assert.equal(shop.links(logs[4]).length,2)
console.log('Both brush layers, single reward, isolated restore and precise joint split passed')
