import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {execFileSync} from 'node:child_process'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const data=new Map(),el={}
const $=id=>el[id]??={children:[],append(e){this.children.push(e)},replaceChildren(...e){this.children=e},setAttribute(){},style:{setProperty(){}},classList:{toggle(){}}}
const doc={createElement:()=>({...$('stub')}),body:$('body')}
const code=['physics','universe','alpine','wild','reserves','herd','companions'].map(name=>read('public/'+name+'.js','utf8')).join('\n').replace('let m,config,nHull','let m=wasm,config=values,nHull')
const run=()=>Function('wasm','values','$','document','window','localStorage',`
 let handlers={},keys={KeyL:true},panel='',s,canvas={getBoundingClientRect:()=>({left:0,top:0,width:900,height:600})}
 function notify(){}
 function openPanel(p){panel=p;if(p)companions.menu()}
 function lineElement(){return {...$('stub')}}
 `+code+`
 s=home();companions.attach(wasm)
 return {herd,companions,local:alpine.local,fly,view,reservePoint,get q(){return s},set q(p){s=p}} `)(m,c,$,doc,{addEventListener(){}},{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)})
// Frame the resident elk to the west and the egg to the east in one view.
function atGreen(){
 const game=run()
 game.q.yaw=-.47;game.q.tilt=.12;game.q.lens=1.5
 return game
}
let game=atGreen()
const items=()=>Array.from({length:m.itemCount()},(_,i)=>{
 let off=m.itemBuffer()+i*32
 let [id,type]=new Uint32Array(m.memory.buffer,off,2),[x,y,k,a]=new Float32Array(m.memory.buffer,off+8,4)
 return {id,type,x,y,k,a,i}
})
function frame(gpu=0){
 const q=game.q,p=game.view(q),[x,y]=game.local(q)
 c.set([x,y,p.h,p.time,0,0,p.fov,...p.basis.flat(),0])
 c[20]=1;c[21]=m.elevation(x,y);c[128]=1
 game.companions.prepare(p,c,[])
 m.render(900,600,gpu,0)
}
const find=(type)=>{
 const item=items().find(e=>e.type===type)
 assert(item,'Expected species '+type)
 const {x,y,k,i}=item,p=game.view(game.q),[u,v]=game.local(game.q)
 const raw=[x-u,y-v,m.elevation(x,y)+k-m.elevation(u,v)-p.h]
 const [a,b,z]=p.basis.map(r=>r.reduce((s,n,j)=>s+n*raw[j],0))
 const left=450+600*a/p.fov/z,top=300-600*b/p.fov/z
 for(let r=0;r<65;r+=5)for(let j=0;j<8;j++){
  let px=left+r*Math.sin(j*.7854),py=top+r*Math.cos(j*.7854)
  if(m.animalAt(px/900,py/600,.004)===i)return {button:0,clientX:px,clientY:py,preventDefault(){}}
 }
 throw Error('Missed visible animal '+JSON.stringify(item))
}
for(const gpu of [0,1,2]){
 frame(gpu)
 console.log('Hits',gpu,find(1).clientX,find(512).clientX)
}
// Frozen static mesh, moving creatures. Add an opaque wall at the egg
// then check clicks with and without an upload.
const egg=items().find(o=>o.type===512)
const dot=find(512)
for(let x=-1;x<4;x++)for(let z=0;z<5;z++)m.edit(x,4,z,2)
for(let i=0;i<2;i++){
 frame(2)
 assert.notEqual(m.animalAt(dot.clientX/900,dot.clientY/600,.004),egg.i)
}
m.resetWorld();m.seedVillage();frame(2);frame(2)
game.companions.pointer(find(512));frame();assert.equal($('eggCount').textContent,1)
assert(!items().some(e=>e.id===egg.id),'collected painted egg must stay gone')
const chosen=items().find(e=>e.type===1)
game.companions.pointer(find(1));$('petName').value='Willow';$('bands').children[1].onclick()
$('petEdit').onsubmit({preventDefault(){}})
for(let i=0;i<40;i++){game.fly(game.q,.05,{});frame(1)}
assert(!items().some(e=>e.id===chosen.id))
function verify(){
 const [x,y]=game.local(game.q),[id,t,k,name,color,a,b]=game.companions.packet()[0]
 assert.equal(name,'Willow');assert.equal(id,chosen.id);assert.equal(color,1)
 console.log('Trail',Math.hypot(a-x,b-y),game.q.v);assert(Math.hypot(a-x,b-y)<10,'pet fell behind')
}
verify()
if(process.argv.includes('--photos')){
 frame()
 execFileSync('convert',['-size','900x600','-depth','8','rgba:-','-alpha','off','/tmp/pet.jpg'],{input:new Uint8Array(m.memory.buffer,m.framebuffer(),900*600*4)})
}
for(const cmd of [{forward:1},{forward:1,look:.43},{forward:1,boost:true},{}]){
 for(let i=0;i<25;i++){game.fly(game.q,.05,cmd);game.companions.prepare(game.view(game.q),c,[])}
 verify()
}
game.q=game.reservePoint(3);frame();verify()
game=atGreen();frame();verify();assert.equal($('eggCount').textContent,1)
assert(!items().some(e=>e.id===egg.id),'collected painted egg must stay gone')
game.companions.menu();$('petRelease').onclick();frame()
assert.equal(game.companions.packet().length,0)
assert(items().some(e=>e.id===chosen.id))
console.log('Picking, saved collar, naming, follow, fast travel, eggs, release passed')
game.q.lat+=1550/6371000
game.q.yaw=1.16
game.q.tilt=Math.atan2(m.elevation(0,1550)-m.elevation(21,1558),22)
frame(1)
game.companions.pointer(find(26))
assert.equal(game.companions.packet()[0][1],26)
console.log('Aurora reindeer found and adopted near the north summit')
game.q=game.reservePoint(3)
for(const type of [27,31,79,104,101,104,58])game.companions.adopt(type)
frame(1)
const positions=()=>game.companions.packet().map(p=>p.slice(5,7))
const before=positions()
assert.equal(before.length,8)
game.q.yaw+=2
const tick=()=>game.companions.prepare(game.view(game.q),c,[])
tick()
assert.deepEqual(positions(),before)
for(let i=0;i<130;i++){game.fly(game.q,.05,{});tick()}
assert.notDeepEqual(positions(),before)
game.companions.call()
for(let i=0;i<75;i++){game.fly(game.q,.05,{});tick()}
const [cx,cy]=game.local(game.view(game.q))
for(const [x,y] of positions())assert(Math.hypot(x-cx,y-cy)<9)
game=run();frame(1);assert.equal(positions().length,8)
console.log('Roaming, camera independence, recall and saving duplicate pets passed')
game.q=game.reservePoint(9);game.fly(game.q,2,{forward:1});frame(1)
for(const row of game.companions.packet())if([27,31,58].includes(row[1]))assert(m.waterDepth(row[5],row[6])>.5)
const still=positions()
game.q.yaw+=1.1;tick()
assert.deepEqual(still,positions())
game.q=game.reservePoint(0);frame(1)
console.log('Three saved aquatic companions returned to water, stable while turning')
assert.equal(game.herd.count,0)
game.herd.set(500,-1)
frame(1)
const packed=()=>game.herd.packet()
const offsets=()=>packed().slice(1).map(v=>[((v&2047)-1024)/16,((v>>>11&2047)-1024)/16])
assert.equal(packed().length,501)
assert.equal(c[130],508)
game.q=game.reservePoint(3);frame(1)
const march=(cmd,n)=>{for(let i=0;i<n;i++){game.fly(game.q,.05,cmd);tick()}}
march({forward:1},140)
const ahead=([x,y])=>x*Math.sin(game.q.yaw)+y*Math.cos(game.q.yaw)
const following=offsets().filter(p=>ahead(p)<0).length
console.log(following,'of 500 trailing the player')
assert(following>420)
march({forward:1,boost:true},40)
march({},45)
assert(offsets().every(p=>Math.hypot(...p)<52))
game.companions.call()
march({},125)
const reached=offsets().filter(p=>ahead(p)>0).length
console.log(reached,'of 500 recalled in front')
assert(reached>450)
frame(1)
console.log('Herd triangles',m.triangles())
assert(m.triangles()<310000)
const old=packed(),q=game.q
const state=[0,q.lat,q.lon,...Array(14).fill(0),[],old]
game.companions.prepare(game.view(q),c,[[{a:state,from:state},0,1]])
assert.equal(c[130],1008)
m.render(900,600,1,0)
console.log('Two nearby herds',m.triangles(),'triangles')
assert(m.triangles()<320000)
game.companions.menu()
$('herdMatch').onclick();frame(1);assert.equal(packed()[0],26)
game=run();frame(1);assert.equal(packed().length,501);assert.equal(packed()[0],26)
$('herd0').onclick();frame(1)
assert.equal(c[130],8);assert.equal(positions().length,8);assert.equal(packed().length,0)
console.log('Herd settings preserved and named companions retained')
