// The same old and new pages must work in the worker and in WebGL.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const js=n=>readFileSync('public/'+n+'.js','utf8')
const src=['physics','universe','alpine'].map(js).join('\n').replace('let m,config,nHull','let m=wasm,config,nHull')
const {alpine,R,HOME_LAT,HOME_LON}=Function('wasm',src+';return {alpine,R,HOME_LAT,HOME_LON}')(m)
function settle(x,h=1900){
 const p={h,body:0,lat:HOME_LAT,lon:HOME_LON+x/(R*Math.cos(HOME_LAT))}
 let page
 for(let i=0;i<75;i++)page=alpine.survey(p)
 if(page)return [page,...page.children]
}
const first=settle(0),away=settle(100000)
const before=alpine.keyframes.sampled
settle(0,15000000)
assert.deepEqual(settle(0).map(t=>t.id),first.map(t=>t.id))
assert.equal(alpine.keyframes.sampled,before)
const rev=m.worldRevision()
assert(m.edit(96,96,64,44))
alpine.surfaceEdit(rev,96,96,64)
const fresh=settle(0)
const delta=alpine.keyframes.sampled-before
assert(delta>0&&delta<128**2)
for(const [i,t] of fresh.entries()){
 assert.notEqual(t.id,first[i].id)
 const k=64+Math.round(96/t.step)
 assert(Math.abs(t.data[129*k]/8-2048-m.terrainLevel((k-64)*t.step,(k-64)*t.step))<.063)
 assert.equal(t.data[1],first[i].data[1])
}
assert.deepEqual(settle(100000).map(t=>t.id),away.map(t=>t.id))
assert.equal(alpine.keyframes.sampled,before+delta)
const scene=js('scene')
const writes=[]
const atlas=Function('gl',scene.slice(scene.indexOf('function surfaceAtlas('),scene.indexOf('async function buildRenderer('))+';return surfaceAtlas(gl)')({
 texSubImage3D(_,level,x,y,slot,w,h,d,format,type,data){writes.push({level,slot,w,alpha:data[3]})}
})
const tile=r=>({x:0,y:0,r,pixels:new Uint32Array(4096).fill(0xffffffff)})
const a=tile(2000),b=tile(1000)
atlas.update([a]);writes.length=0
const placement=atlas.update([b,a])
assert.equal(placement[7],3)
assert.equal(writes.length,8)
assert(writes.every(({level,w,slot})=>slot===4&&w===128>>level))
assert.equal(writes.at(-1).alpha,64)
atlas.update([a,b])
assert.equal(writes.length,8)
console.log('Impact resampled',delta,'of',3*128**2,'points. Remote and orbital returns reused all data. One GPU slice updated through all 8 levels.')
