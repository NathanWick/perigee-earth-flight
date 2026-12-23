// The drawn funnel, the wind and the software picture share one storm.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
m.resetWorld();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const pose=(x,y,h,power,kind=6)=>{
 c.fill(0);c[20]=c[128]=c[170]=c[174]=1;c[173]=.44;c[177]=.6;c[178]=.8
 c.set([x,y,h,3.2,.12,.24,1.1,1,0,0,0,0,1,0,1,0,0],0);c[21]=m.elevation(x,y)
 // Look north: right, up and front rows of the camera.
 c.set([1,0,0,0,0,1,0,1,0],7)
 c.set([kind,117,-9,160,0],134);c[244]=power
}
const view=()=>new Float32Array(m.memory.buffer,m.twisterView(),21)
const triangles=()=>{m.render(640,360,1,0);return m.triangles()}
// Without the volume pass the mesh funnel stays, and nothing is described.
pose(-11,-20,2,4)
m.twisterVolume(0)
const mesh=triangles()
assert.equal(view()[0],0)
m.twisterVolume(1)
const light=triangles(),v=[...view()]
assert.equal(v[0],1)
assert(light<mesh-300,'the volume replaces the funnel mesh: '+[mesh,light])
assert(Math.abs(v[1]-2)<.01&&Math.abs(v[2]-180)<.01,'base is measured from the eye')
const eye=c[21]+c[2]
assert(Math.abs(v[3]-(m.terrainLevel(-9,160)-eye))<.01,'base stands on the ground')
assert.equal(v[4],94+88*.75)
assert(v.every(Number.isFinite)&&v.slice(8,11).every(n=>n>0&&n<=1.3)&&v.slice(16,20).every(n=>n>=0&&n<=1.01))
// A stronger storm is wider and taller.
pose(-11,-20,2,1);triangles();const weak=[...view()]
pose(-11,-20,2,5);triangles();const strong=[...view()]
assert(weak[4]<strong[4]&&weak[5]<strong[5]&&weak[6]===0&&strong[6]===1)
// It switches off with the storm, with height and with distance.
pose(-11,-20,2,4,1);triangles();assert.equal(view()[0],0)
// God mode looks down on it, until the globe takes over at 8.2 km.
pose(-11,-20,1500,4);triangles();assert.equal(view()[0],1)
pose(-11,-20,9500,4);triangles();assert.equal(view()[0],0)
pose(-11,-9000,2,4);triangles();assert.equal(view()[0],0)
m.twisterVolume(0)
// A browser that cannot build the pass must fall back, and the script has
// to load before the surface renderer that asks for it.
const shell=read('source/shell.html','utf8'),alpine=read('public/alpine.js','utf8')
assert(shell.indexOf('./twister.js')>0&&shell.indexOf('./twister.js')<shell.indexOf('./alpine.js'))
assert(/twisterVolume\?\.\(\+!!funnelView\)/.test(alpine))
const box={};Function('globalThis',read('public/twister.js','utf8'))(box)
assert.throws(()=>box.twisterPass(new Proxy({},{get:(_,k)=>k==='getShaderParameter'?()=>false:k==='getShaderInfoLog'?()=>'no':()=>({})})),/no/)
console.log('Tornado volume shape, ground contact, limits and fallback passed')
