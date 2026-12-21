import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const wasm=new WebAssembly.Module(readFileSync('public/earth3d.wasm'))
const heights=new Set()
for(const [id,kind] of [[1,1],[2,2],[3,3],[4,4],[5,5],[6,6],[7,7],[8,8],[101,11],[102,13]]){
 const m=new WebAssembly.Instance(wasm).exports
 m.surfaceWorld(id,kind,180,135,110)
 m.prepare()
 const x=31855,y=127
 const z=m.terrainLevel(x,y)
 assert(Number.isFinite(z))
 heights.add(z)
 assert.equal(m.waterDepth(x,y),0,'no Earth waters on '+id)
 assert(m.edit(x,y,150,44))
 assert(m.terrainLevel(x,y)<z-5,'regional crater on '+id)
 assert(m.regionCover(x,y))
 const next=m.terrainLevel(x+500,y)
 assert(m.edit(x+500,y,0,24))
 assert(m.terrainLevel(x+500,y)<next,'hand brush on '+id)
}
assert.equal(heights.size,10)
console.log('Planet surfaces · independent geology, dry initial state, regional and hand tools')
