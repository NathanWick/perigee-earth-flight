// Verify that the sonar reads real water columns, the same moving targets
// are available for interaction, and wreck waypoints need an approach.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const src=name=>read('public/'+name+'.js','utf8')
const context={}
const alpine={hydro:()=>m,local:s=>[s.x,s.y]}
const ui={hidden:true,setAttribute(){}}
const player={walk:true,swim:true,dive:10,yaw:0}
Function('globalThis','alpine','document','$','s',src('wild')+';\n'+src('ocean')+';\n'+
 'const paused=false,hidden=false,panel=null;\n'+src('marine-life'))(context,alpine,{createElement:()=>ui},()=>({append(){}}),player)
const {marineLife:marine,ocean}=context
const {titanic,reef}=ocean.sites
const depth=(x,y)=>m.oceanDepth(x,y)
assert(!marine.locate(m,0,0,0,-1))
const c=new Float32Array(m.memory.buffer,m.config(),256)
const before=m.trailCount()
const whale=marine.locate(m,titanic.x,titanic.y,-10,140)
assert(whale?.type===140&&whale.scale>8)
assert.equal(before,m.trailCount())
for(const type of [140,141,142,143]){
 const p=marine.locate(m,titanic.x,titanic.y,-80,type)
 assert.equal(p?.type,type)
 assert(p.z<0&&depth(p.x,p.y)>-p.z)
 console.log(p.name,Math.round(p.d)+' m away',Math.round(-p.z)+' m deep')
}
Object.assign(player,{x:whale.x,y:whale.y,dive:-whale.z})
marine.frame({})
assert(marine.nearbyWhale?.d<2&&!ui.hidden)
assert(ui.textContent.includes('Blue whale'))
assert(!marine.locate(m,reef.x,reef.y,0,141,10))
assert(!marine.locate(m,reef.x,reef.y,0,50),'Beluga outside northern seas')
for(const card of marine.cards()){
 const site=ocean.sites[card.wreck]
 const a=marine.course(card,site.x,site.y,site.z+9)
 assert(a.d>45&&a.d<140)
 assert(depth(a.x,a.y)+a.z>2)
 assert.equal(marine.course(card,a.x,a.y,a.z).d,0)
 if(m.oceanStructure)assert(!m.oceanStructure(a.x,a.y,a.z,1.6))
}
c.set([0,0,1.7,5,0,0,1.23,1,0,0,0,0,1,0,1,0])
m.render(160,90,1,0)
assert.notDeepEqual(marine.locate(m,titanic.x,titanic.y,-10,140),whale)
console.log('Whale proximity and motion, deep species, ocean depths and both wreck courses passed')
