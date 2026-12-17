import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const data=new Map()
const stub=()=>({children:[],setAttribute(){},after(){},append(b){this.children.push(b);els[b.id]=b},querySelector(){return stub()},showModal(){},close(){},style:{},firstChild:{style:{}},lastChild:{}})
const els={},$=id=>els[id]??=stub()
const lib=['physics','universe','wild','trail'].map(n=>read('public/'+n+'.js','utf8')).join('\n').replace('return {attach,frame,draw,key:keyDown','return {state,aim,sites:()=>sites,readAnimals,attach,frame,draw,key:keyDown')
const results=Function('m','c','$','document','localStorage','assert',lib+`
let s=home(),panel='',joined=false,forge={enabled:false},audio=false,paused=false,stowed=0,log=''
const fieldcraft={lit:false,reward(n){stowed+=n},swish(){}}
function notify(v){log=v}
function menu(v){paused=v}
const alpine={local:p=>[(p.lon-HOME_LON)*R*Math.cos(HOME_LAT),(p.lat-HOME_LAT)*R],scout(i,t){m.scout(i,t);return c.slice(150,162)}}
trail.attach(m,c)
function frame(x,y,dt=.3){
 s.time+=dt;s.lat=HOME_LAT+y/R;s.lon=HOME_LON+x/(R*Math.cos(HOME_LAT))
 const p=view(s)
 c.set([x,y,1.72,s.time,0,0,p.fov,...p.basis.flat()])
 c[20]=1;c[21]=m.terrainLevel(x,y);c[128]=1
 trail.frame(p,x,y)
 m.render(480,272,1,0)
 assert(m.triangles()<333333)
}
function talk(x,y){
 frame(x,y)
 assert(trail.key('KeyF'),'no giver '+x+','+y);$('takeJob').onclick()
}
frame(0,0)
talk(2,4)
let q=trail.state.quest
assert.equal(q.job,0)
const spring=trail.aim(q,2,4)
console.log('Nearest water at',spring.x,spring.y)
frame(spring.x,spring.y);trail.key('Digit3');trail.key('KeyX')
assert(q.ready&&trail.state.full)
talk(2,4);assert.equal(stowed,3)
$('armor1').onclick()
assert.equal(trail.state.armor,2)
talk(6,0);q=trail.state.quest;assert.equal(q.job,2)
const arch=trail.aim(q,6,0);frame(arch.x,arch.y)
assert(q.ready)
talk(6,0);assert.equal(stowed,6)
talk(-4,5);q=trail.state.quest
assert.equal(q.job,1)
let deer=trail.aim(q,-4,5)
for(let i=0;i<5;i++){
 frame(deer.x,deer.y-2)
 deer=trail.aim(q,deer.x,deer.y-2)
 if(deer.type===0)break
}
assert.equal(deer.type,0)
const id=deer.id
trail.key('Digit2')
for(let j=0;j<6&&!q.ready;j++){
 const animal=trail.readAnimals().find(o=>o.id===id)
 if(!animal)break
 s.yaw=0
 frame(animal.x,animal.y-1.6)
 trail.key('KeyX')
 frame(animal.x,animal.y-1.6,.22)
}
assert(q.ready,log)
assert(!trail.readAnimals().some(o=>o.id===id))
talk(-4,5)
assert.equal(stowed,9)
trail.key('Digit2');frame(2.65,4.1);trail.action();frame(2.65,4.1,.22)
assert(log.includes('Mira')&&log.includes('HP'),log)
console.log('Wild deer defeated, ranger hit, armor equipped, three quests returned, rewards '+stowed)
`)(m,c,$,{createElement:stub,body:stub()},{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)},assert)
assert.deepEqual(JSON.parse(data.get('perigee.rangers.1')).done,[1,1,1])
