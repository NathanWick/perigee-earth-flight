// Exercise the regular axe, inventory, snap buttons and journal. Position
// the test walker between actions, never mint supplies or place raw edits.
import assert from 'node:assert/strict'
import {game,cut,key,frame,stems,restore,wasm,c,data} from './timber-fixture.mjs'
const stem=i=>Array.from(stems.slice(16*i,16*i+16))
const swing=()=>{assert(cut());frame(.25);frame(.32)}
const trees=new Map()
for(let y=-70;y<80;y+=4)for(let x=-80;x<=80;x+=4)for(let j=0;j<4;j++){
 if(!wasm.findTree(x,y,j*Math.PI/2,wasm.elevation(x,y),1)||c[164]<10)continue
 const [a,b,h]=c.slice(162,165)
 if(Math.abs(wasm.terrainLevel(a,b))<.02)trees.set(a+','+b,[a,b,h])
}
let count=0
for(const [a,b,h] of [...trees.values()].sort((a,b)=>b[2]-a[2])){
 if(game.kit.logs>=36)break
 game.at(a,b-2.2)
 if(game.kit.target?.x!==a||game.kit.target?.y!==b)continue
 for(let n=0;n<10&&game.kit.target?.h===h;n++)swing()
 frame(4)
 const p=stem(0)
 if(p[8]!==0||!p[6])continue
 for(let i=0;i<3;i++){
  const x=p[0]*.39+p[3]*.61,y=p[1]*.39+p[4]*.61
  game.at(x-1.9,y);game.s.yaw=Math.PI/2;game.s.tilt=.54;frame(.02)
  assert(game.kit.target?.wood,'strip '+[a,b,p])
  swing()
 }
 assert(game.kit.beamKey('Slash'));frame(.26);frame(.32)
 const pile=JSON.parse(data.get('perigee.pack.v1')).drops
 for(const {pose:[x,y]} of pile){game.at(x,y);frame(.6);frame(.6)}
 count++
}
console.log(count,'trees harvested,',game.kit.logs,'logs')
assert(game.kit.logs>=34)
const Y=-34
function at(x,y,z,yaw=0,d=2){
 game.s.feet=undefined;game.s.jump=0
 game.at(x-Math.sin(yaw)*d,Y+y-Math.cos(yaw)*d)
 game.s.yaw=yaw;game.s.tilt=Math.atan2(1.72-z,d);frame(.05)
}
function tap(k){
 const dock=game.$('hud').children.find(el=>el.id==='joinTools')
 assert(!dock.hidden&&dock.innerHTML.includes('data-key="'+k+'"'),k+' missing '+dock.innerHTML.replace(/<[^>]*>/g,' '))
 dock.onclick({target:{closest:()=>({dataset:{key:k}})}})
 frame(.045)
}
function use(recipe){
 key('Z');const btn=game.$('make'+recipe)
 assert(!btn.disabled);btn.onclick();frame(.05)
}
const close=(a,b)=>assert(Math.abs(a-b)<.008,[a,b,game.notice])
let mode='Auto',flipped=false
function snap(want,flip=flipped){
 if(mode!==want||flipped!==flip){
  if(mode!==want){tap('snap');tap('mode-'+want);mode=want}
  if(flipped!==flip){if(!game.$('hud').children.find(el=>el.id==='joinTools').innerHTML.includes('data-key="flip"'))tap('snap');tap('flip');flipped=flip}
 }
}
function place(i,x,y,z,join=true){
 const preview=stem(0)
 assert.equal(preview[8],5)
 close((preview[0]+preview[3])/2,x)
 close((preview[1]+preview[4])/2-Y,y)
 close((preview[2]+preview[5])/2,z)
 tap(join?'joinPlace':'KeyF')
 for(let j=0;j<5;j++)frame(.1)
 assert.equal(stem(i)[8],4)
 for(let j=0;j<6;j++)close(stem(i)[j],preview[j])
}
at(0,1.68,.04);tap('build');place(0,0,1.68,.18,false)
function wall(i,x,y,yaw){
 for(let j=1;j<7;j++){
  at(x,y,.18+(j-1)*.36,yaw)
  tap('build');snap('Stack')
  place(i+j,x,y,.18+j*.36)
 }
}
wall(0,0,1.68,0)
// Four independent copies from real supplies. Preview and cancellation
// leave both the original wall and inventory alone.
{
 const built=new Map(data),budget=game.kit.logs
 if(process.env.WALL_FIXTURE){
  const {writeFileSync}=await import('node:fs')
  writeFileSync(process.env.WALL_FIXTURE,JSON.stringify(Object.fromEntries(built)))
 }
 at(0,1.68,1.26)
 tap('KeyC')
 assert.equal(stem(7)[8],4)
 tap('cancel')
 assert.equal(game.kit.logs,budget)
 at(0,1.68,1.26)
 assert(game.kit.beamKey('KeyC'));frame(.045)
 tap('KeyC');tap('KeyC');tap('KeyC')
 snap('Off')
 for(let j=0;j<4;j++){
  const y=-2.5,x=3.6*j-5.4
  at(x,y,.04)
  place((j<3?14:7)+7*j,x,y,2.34,false)
  assert.equal(game.kit.logs,budget-7*(j+1))
 }
 assert(!game.kit.placing)
 const copySave=new Map(data)
 restore(copySave);at(-1.8,-2.5,1.26)
 assert.equal(game.kit.target.wood.group.size,7)
 assert.equal(game.kit.logs,budget-28)
 assert(game.kit.beamKey('KeyC'));frame(.045)
 assert(!game.kit.placing)
 assert.match(game.notice,/needs 7 logs/)
 for(let j=0;j<35;j++){
  const p=stem(j)
  assert.equal(p[8],4);close(p[2],j<7?.18+.36*j:2.34-.36*(j%7));close(p[5],p[2])
  close(p[1],Y+(j<7?1.68:-2.5))
 }
 // A single axe stroke trims all seven courses of just one copy.
 swing()
 for(let i=0;i<8;i++)frame(.08)
 at(-2.5,-2.5,1.26)
 assert.equal(game.kit.target.wood.group.size,7)
 const lengths=[...game.kit.target.wood.group].map(t=>t.cm)
 assert.equal(new Set(lengths).size,1)
 assert(lengths[0]<170)
 at(0,1.68,1.26)
 assert([...game.kit.target.wood.group].every(t=>t.cm===300))
 restore(built);mode='Auto'
 console.log('Cancelled, copied four walls, reloaded, refused overspend and trimmed seven courses independently')
}
for(const side of [-1,1]){
 const i=side===-1?7:14
 at(side*1.35,1.68,.18)
 tap('build');snap('Corner',false)
 place(i,side*1.32,0,.18)
 wall(i,side*1.32,0,-side*Math.PI/2)
}
console.log('Three square walls, 21 logs')
at(0,-1.58,.04);use('door');snap('Off')
place(21,-.685,-1.58,1.16,false)
// Fill either side of the jambs with vertical logs. Trim them to the
// same height as the seven courses before fitting the roof.
for(const side of [-1,1]){
 at(.95*side,-1.62,.04);tap('build');tap('shape');tap('form-Post')
 const i=side<0?33:34
 place(i,.95*side,-1.62,1.50,false)
 at(.95*side,-1.62,2.60)
 const post=game.kit.target
 assert(post?.wood&&Math.abs(post.cm-252)<2,'cut guide '+post?.cm)
 swing()
 for(let n=0;n<8;n++)frame(.08)
 const left=stem(i)
 assert(Math.abs(left[5]-2.52)<.025)
 at(left[0]+.055,left[1]-Y,2.88);assert(game.kit.beamKey("KeyF"));frame(.05)
}
for(let j=0;j<8;j++){
 if(!j)at(0,1.68,2.34)
 else at(0,1.68-.48*(j-1),2.585,j>=4?Math.PI:0,1.2)
 use('sawn');snap(j?'Side':'Stack',j>=4)
 place(35+j,0,1.68-.48*j,2.585)
}
console.log('Two trimmed posts and eight roof planks')
const assembled=Array.from({length:43},(_,i)=>stem(i).slice(0,13))
const saved=new Map(data)
wasm.resetWorld();restore(saved);at(.1,-1.58,1.2)
for(let i=0;i<43;i++)assert.deepEqual(stem(i).slice(0,13),assembled[i])
const walk=()=>{for(let i=0;i<120;i++)game.step({forward:1});return game.local()[1]-Y}
assert(walk()<-1.8,'door should block entry')
at(.1,-1.58,1.2)
assert(game.kit.beamKey('Enter'))
frame(.1)
assert(walk()>-.9,'walk through open door')
console.log('Reloaded all 43 pieces, opened the door and walked inside')
if(process.env.HOUSE_FIXTURE){
 const {writeFileSync}=await import('node:fs')
 writeFileSync(process.env.HOUSE_FIXTURE,JSON.stringify(Object.fromEntries(saved)))
}
