// The drawn dust front, the lost visibility and the plain picture of it for
// slow computers all stand where the storm stands.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
m.resetWorld();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const pose=(x,y,h,ahead,power=3,kind=5)=>{
 c.fill(0);c[20]=c[128]=c[170]=c[174]=1;c[173]=.44;c[177]=.6;c[178]=.8
 c.set([x,y,h,3.2,0,.24,1.1,1,0,0,0,0,1,0,1,0,0],0);c[21]=m.elevation(x,y)
 // Look north, into a front that moves south. It starts from (-11,-20).
 c.set([1,0,0,0,0,1,0,1,0],7)
 c.set([kind,ahead,-11,-20,0],134);c[244]=power
}
const view=()=>new Float32Array(m.memory.buffer,m.dustView(),17)
const storm=(strength=1,shelter=0)=>m.dustFront(-11,-20,c[135],0,(c[244]-1)*.25,strength,shelter)
const haze=()=>[...new Float32Array(m.memory.buffer,m.walkHaze(),3)]
const triangles=()=>{m.render(640,360,1,0);return m.triangles()}
// Without the volume the sheets are drawn and dust stays in the haze.
m.dustVolume(0);pose(-11,-20,2,200);storm()
const sheets=triangles()
assert.equal(view()[0],0)
const clear=haze();pose(-11,-20,2,-90);triangles();const thick=haze()
assert(thick[2]<clear[2]-.1,'the plain haze turns to dust inside')
// Walking around the front counts. Its place is not tied to the player.
pose(-11,-400,2,-90);triangles();assert(haze()[2]>thick[2]+.1,'air is clear before the front')
pose(-11,90,2,200);triangles();const early=haze();pose(-11,400,2,200);triangles()
assert(haze()[2]<early[2],'walking into the storm finds dust')
// The volume replaces both.
m.dustVolume(1);pose(-11,-20,2,200);storm()
const light=triangles(),v=[...view()]
assert(light<sheets-500,'the volume replaces the sheets: '+[sheets,light])
assert.equal(v[0],1)
assert(Math.abs(v[1])<.01&&Math.abs(v[2]-200)<.01,'measured from the eye')
assert(Math.abs(v[3]-(m.terrainLevel(-11,-20)-c[21]-c[2]))<.05,'stands on the ground')
assert(Math.abs(v[4])<.001&&Math.abs(v[5]-1)<.001&&v[6]===180&&v[7]===.5)
assert(v.every(Number.isFinite)&&v.slice(9,16).every(n=>n>=0&&n<=1.3))
const before=haze();pose(-11,-20,2,-90);storm();triangles()
assert(Math.abs(haze()[2]-before[2])<.001,'scenery is painted in clear air')
// It eases with the page, reaches higher when strong, and ends.
pose(-11,-20,2,200,5);storm(.4,1);triangles()
assert(view()[6]===240&&Math.abs(view()[0]-.4)<.001&&view()[16]===1)
pose(-11,-20,2,200,3,1);storm(.5);triangles();assert(view()[0]>0,'a fading storm outlives its forecast')
storm(0);triangles();assert.equal(view()[0],0)
pose(-11,-9000,2,200);storm();triangles();assert.equal(view()[0],0)
m.dustVolume(0);m.dustFront(0,0,0,0,0,0,0)
const shell=read('source/shell.html','utf8'),alpine=read('public/alpine.js','utf8')
const at=['twister','haboob','alpine'].map(n=>shell.indexOf(`./${n}.js`))
assert(at[0]>0&&at[0]<at[1]&&at[1]<at[2],'scripts load in order')
assert(/dustVolume\?\.\(\+!!frontView\)/.test(alpine))
// A browser that cannot build the pass, or copy the depth, must fall back.
const box={};for(const n of ['twister','haboob'])Function('globalThis',read(`public/${n}.js`,'utf8'))(box)
const gl=over=>new Proxy({},{get:(o,k)=>k==='stormKit'||k in o?o[k]:k in over?over[k]:/^[A-Z0-9_]+$/.test(k)?String(k):()=>k==='getProgramParameter'?0:k==='getError'?0:({}),set:(o,k,v)=>(o[k]=v,true)})
for(const phone of [false,true])
 assert.throws(()=>box.haboobPass(gl({getShaderParameter:()=>false,getShaderInfoLog:()=>'no'}),phone),/^Error: no$/)
let calls=0
assert.throws(()=>box.haboobPass(gl({getProgramParameter:(p,k)=>k==='LINK_STATUS'?true:0,getError:()=>calls++===1?1282:0})),/depth/)
console.log('Dust front place, haze, easing and fallbacks passed')
