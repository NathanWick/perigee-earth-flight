// Load the game survey, geology, climate and river network for surface tests.
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync as read} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {started} from './start-cache.mjs'
// The land recipe of new worlds has to be chosen before the chart opens.
const natural=!!globalThis.naturalLand,pictures=['earth-land','basin-land','islands','district','watershed'].map(n=>'public/'+n+'.png')
export const m=started(m=>{
 if(natural)m.worldLand(1)
 const mono=(name,mode='L')=>execFileSync('python3',['-c','from PIL import Image;import sys;sys.stdout.buffer.write(Image.open("public/"+sys.argv[1]).convert(sys.argv[2]).tobytes())',name,mode],{maxBuffer:12e6})
 const coast=Buffer.concat(['earth-land.png','basin-land.png'].map(name=>mono(name)))
 const islands=mono('islands.png')
 new Uint8Array(m.memory.buffer,m.coast(),coast.length).set(coast)
 m.enableCoast();m.prepare()
 new Uint8Array(m.memory.buffer,m.islands(),islands.length).set(islands)
 const net=gunzipSync(read('public/drainage.bin'))
 new Uint8Array(m.memory.buffer,m.lineIndex(),net.length).set(net)
 const dem=mono("district.png","RGB").filter((v,i)=>i%3===0)
 new Uint8Array(m.memory.buffer,m.cityDEM(),dem.length).set(dem)
 const grid=mono('watershed.png','RGB').filter((v,i)=>i%3!==0)
 new Uint8Array(m.memory.buffer,m.climateGrid(),grid.length).set(grid)
 assert(m.openChart(net.length))
 m.bake();m.seedVillage()
},[...pictures,'public/drainage.bin'],natural?'natural':'')
