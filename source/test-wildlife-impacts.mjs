// Live wildlife, quest actors and deliberate spawns against actual terrain
// edits. Use the same coast and elevation survey as a saved Earth.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'

const c=new Float32Array(m.memory.buffer,m.config(),256)
c[20]=c[128]=c[170]=c[174]=1;c[173]=.44;c[177]=.6;c[178]=.8;c[144]=2
function frame(t,x=0,y=0){
 c.set([x,y,1.72,t,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
 c[21]=m.elevation(x,y)
 m.prepareFrame(320,180,1,0);m.visualPass(1)
 const targets=new Float32Array(m.memory.buffer,m.trailTargets(),5*m.trailCount())
 const ids=new Uint32Array(targets.buffer,targets.byteOffset,targets.length)
 const list=new Map()
 for(let j=0;j<targets.length;j+=5)list.set(ids[j],{type:ids[j+1],x:targets[j+2],y:targets[j+3],z:targets[j+4]})
 return list
}
function reset(){m.resetWorld();m.seedVillage()}
const first=frame(2)
const [elk,original]=[...first].find(([,o])=>o.type===1&&Math.hypot(o.x+11,o.y-6)<2)
const [deer]=[...first].find(([,o])=>o.type===0&&Math.hypot(o.x+7,o.y-16)<3)
assert(m.needs(elk))
assert(m.edit(-11,6,4,44))
const hit=frame(2.1)
assert(!hit.has(elk)&&!m.needs(elk),'live animal stayed in the perception or contact list')
assert(hit.has(deer),'a neighbouring herd was destroyed')
assert(!frame(8).has(elk),'herd reappeared after the AI cache expired')
reset()
assert(m.edit(-11,6,4,44))
assert(!frame(2).has(elk),'revisiting an impacted territory respawned its residents')
reset()
assert(frame(2).has(elk),'undo lost the original animal')

// A second blast can hit a moving animal even when it misses its shelter.
// The tornado must physically lift the same target registered for combat.
c[134]=6;c[136]=original.x+8;c[137]=original.y;c[244]=5
let lifted
for(let i=1;i<=12;i++)lifted=frame(2+i/20).get(elk)
assert(lifted.z>original.z+1,'the funnel failed to lift the elk')
assert(Math.hypot(lifted.x-original.x,lifted.y-original.y)>4)
c[134]=1
assert(m.edit(Math.round(lifted.x),Math.round(lifted.y),5,44))
assert(!m.impactArea(original.x,original.y,0),'test blast also hit the home')
assert(!frame(2.65).has(elk),'blast missed a displaced target')
reset()

// A surface strike can affect the near-surface patrol but must not erase
// distant deep-sea life. Sonar and the renderer share marine::each.
const [tx,ty]=new Float64Array(m.memory.buffer,m.oceanSites()+48,2)
function marine(x,y,z,t,r=1800){return new Float32Array(m.memory.buffer,m.marineSearch(x,y,z,t,r),6).slice()}
const whale=marine(tx,ty,-10,140)
const deep=marine(tx,ty,-80,141)
assert.equal(whale[0],140)
assert.equal(deep[0],141)
for(const p of [whale,deep])assert(m.edit(Math.round(p[1]),Math.round(p[2]),100,44))
assert.equal(marine(whale[1],whale[2],whale[3],140,4)[0],-1)
assert.equal(marine(deep[1],deep[2],deep[3],141,4)[0],141)
reset()

// Use the production live-spawn listener and trail API. Only the DOM
// and co-op transport are test doubles.
const src=file=>read('public/'+file+'.js','utf8')
const mock=()=>({children:[],setAttribute(){},after(){},append(b){this.children.push(b);nodes[b.id]=b},querySelector:mock,style:{},firstChild:{style:{}},lastChild:{}})
const nodes={},$=id=>nodes[id]??=mock()
const callbacks={}
const liveWorld={now:()=>1,on:(id,f)=>callbacks[id]=f}
const expedition=src('expedition')
const code=['physics','universe','wild','lives','spawn','characters','jobs','trail'].map(src).join('\n')+expedition.slice(expedition.indexOf('function family(i)'),expedition.indexOf('// These are the same homes'))
const trials={}
const game=Function('m','c','$','document','liveWorld','trials',src('reserves').split('function reservePoint')[0]+code+`
 let s=home(),panel='',joined=false,forge={enabled:false},audio=false,paused=false,room=''
 const fieldcraft={lit:false,swish(){}}
 function notify(){}
 const alpine={local:()=>[0,0]}
 trail.attach(m,c);spawnLife.attach(m)
 return {trail,spawnLife,step(){s.time+=.05;trail.frame(view(s),0,0)}}
`)(m,c,$,{body:mock(),createElement:mock},liveWorld,trials)
const place=(id,x,y)=>callbacks[5]([5,0,x,y,m.elevation(x,y),0,id],{time:1,age:0})
function visitors(){
 const ids=[]
 game.spawnLife.populate(0,0,r=>ids.push(r.id))
 return ids
}
game.step()
const ranger=game.trail.guideJobs()[0].destination()
place(8001,0,0);place(8002,20,0)
assert.deepEqual(visitors(),[8001,8002])
const pet={id:8004,type:0,scale:1,visualZ:m.elevation(0,0),x:0,y:0}
game.trail.listMember(pet,-1)
assert(m.edit(0,0,15,44))
game.trail.impact(0,0,15)
assert(!pet.down,'the default pet safety was bypassed')
trials.risk=true
game.trail.impact(0,0,15)
assert(pet.down,'opt-in pet chase mode ignored a live impact')
trials.risk=false
game.trail.option('risk',false)
assert(!pet.down,'reset lost a bonded companion')
game.step()
assert.deepEqual(visitors(),[8002])
const relocated=game.trail.guideJobs()[0].destination()
assert.equal(relocated.id,ranger.id)
assert(!m.impactArea(relocated.x,relocated.y,0),'quest giver still in the crater')
place(8003,0,0)
assert.deepEqual(visitors(),[8002,8003],'a spent crater killed a later spawn')
reset();game.step()
assert.equal(game.trail.guideJobs()[0].destination().x,ranger.x)
console.log('Crater wildlife, airborne hits, replay, undo, ocean depth, live spawns and ranger routing passed')
