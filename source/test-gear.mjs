import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import vm from 'node:vm'
const m=new WebAssembly.Instance(new WebAssembly.Module(read(process.argv[2]||'public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256),p=new Float32Array(m.memory.buffer,m.playerPose(),41)
const store=new Map()
const localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
let selected=-1,armor=0,x,y
function load(){
 const events={}
 const env=vm.createContext({localStorage,Event,s:{walk:true,body:0},panel:'',paused:false,alpine:{local:()=>[x,y]},notify(){},
  addEventListener:(k,f)=>events[k]=f,dispatchEvent:e=>events[e.type]?.()})
 for(const f of ['content-registry','gear-packs','gear'])vm.runInContext(read('public/'+f+'.js','utf8'),env)
 env.gear.connect({legacy:5,save(){},armor:b=>armor=b,select:i=>selected=i,hand:()=>selected})
 env.gear.attach(m,c)
 return env
}
const {gear:g,attachments:a,worldContent:k}=load()
assert.equal(armor,5)
assert.equal(g.armor,25)
assert.equal(g.catalog().length,28)
assert(!g.wear('boots','set-pioneer.torso'))
assert(!g.wear('head','set-glacier.head'))
assert(g.wear('torso','set-pioneer.torso'))
assert.equal(armor,7)
assert.equal(g.armor,55)
assert.equal(g.reward('quest','first').id,'set-glacier.torso')
assert.equal(g.reward('quest','first'),null)
assert(g.wear('torso','set-glacier.torso'))
assert.equal(g.armor,57)
k.toggle('outfit-glacier')
assert.equal(g.armor,25)
k.toggle('outfit-glacier')
assert.equal(g.armor,57)
assert(g.wear('blade','set-pioneer.blade'))
assert.equal(selected,1);assert.equal(g.power,3)
assert(g.grant('set-ember.head'));assert(!g.grant('set-ember.head'))
// Custom content uses the same generic resolver on a plant, vehicle and limb.
k.add(JSON.stringify({id:'user.tool',name:'Test',version:1,records:[{kind:'gear',id:'user.tool.fixture',name:'Fixture',shape:1,
 color:'#61cdda',trim:'#cdcaca',slots:[{id:'node',name:'Module',source:'starter',stats:{output:4}}]}]}))
const catalog=a.library(k.list('gear'))
for(const socket of ['branch','engine','elbow']){
 const entity={slots:{[socket]:'node'}}
 assert(a.set(entity,socket,catalog.get('user.tool.fixture.node')))
 const restored=JSON.parse(JSON.stringify(entity))
 let called=0
 assert.equal(a.resolve(restored,catalog,(key,item,parent)=>{
  assert.equal(key,socket);assert.equal(item.id,'user.tool.fixture.node');assert.equal(parent,restored);called++
 }).output,4)
 assert.equal(called,1)
 assert(a.set(entity,socket,null));assert.equal(a.resolve(entity,catalog).output,undefined)
}
console.log('Gear migration, ownership, isolated rewards, portable slots and add-on restoration passed')
function portrait(style,angle=-.37){
 const frame=m.gearPortrait(style,2,1,angle)
 return Buffer.from(new Uint8Array(m.memory.buffer,frame,480*600*4))
}
function absent(box){
 return !g.chests(box.x,box.y).find(b=>b.id===box.id)
}
assert.equal(g.chests(0,0).length,0)
for(const east of [-131072,-98304]){
 const chest=g.chests(east,-8)[0]
 assert(chest&&chest.z<m.terrainLevel(chest.x,chest.y))
 assert(!g.frame(true,chest.x+4,chest.y,chest.z))
 assert(!g.frame(true,chest.x,chest.y,chest.z+4))
 x=chest.x;y=chest.y-2
 c.set([x,y,1.72,1,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
 c[20]=c[128]=c[170]=c[174]=c[178]=1;c[21]=chest.z
 assert.equal(g.frame(true,x,y,chest.z).id,chest.id)
 m.prepareFrame(320,180,1,0)
 const start=m.triangles();m.visualPass(9)
 assert(m.triangles()>start+150,'chest omitted from world geometry')
 const config=c.slice(),pose=p.slice(),tris=m.triangles()
 const first=portrait(1)
 assert(first.some(v=>v!==0))
 assert(!first.equals(portrait(0)))
 assert(!first.equals(portrait(1,2.9)))
 assert.deepEqual(config,c);assert.deepEqual(pose,p);assert.equal(m.triangles(),tris)
 assert(g.collect());assert(!g.collect())
 assert(absent(chest))
 const restored=load().gear
 assert(!restored.chests(x,y).some(b=>b.id===chest.id))
 assert(restored.catalog().some(item=>item.id===chest.item.id&&item.owned))
 assert.equal(restored.power,3)
 assert.equal(restored.armor,57)
}
for(const slot of ['head','torso','hands','boots','blade','guard','back']){
 const angle=slot==='back'?2.9:-.37
 assert(g.wear(slot,null))
 const bare=portrait(0,angle)
 assert(g.wear(slot,'set-pioneer.'+slot))
 assert(!bare.equals(portrait(0,angle)),slot+' should change rendered geometry')
}
console.log('Two cave systems, real chest geometry, range, one-shot loot, reload, isolated live portraits and seven visible slots passed')
// The picture of a person is the same wherever the player stands. Far from the
// start its corners used to round to a 2 m grid, and faces came out as stripes.
{
 const picture=(x,y)=>{c.set([x,y]);m.prepareFrame(320,180,1,0);return Buffer.from(m.memory.buffer,m.gearPortrait(11,0,2.2,-.25),480*600*4).toString('base64')}
 const home=picture(0,0);assert(home.length>1e5&&/[^A]/.test(home))
 for(const [x,y] of [[2074704,492399],[22694928,120479]])assert(picture(x,y)===home,'a portrait changes with the place')
}
