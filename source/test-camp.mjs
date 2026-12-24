// Replay the actual game systems against isolated local storage.
import {stumpNear} from './aiming-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const wasm=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
wasm.prepare();wasm.bake()
const c=new Float32Array(wasm.memory.buffer,wasm.config(),256)
const data=new Map(),storage={setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)}
const stub=()=>({children:[],style:{},dataset:{},classList:{add(){},remove(){}},append(b){this.children.push(b)},firstChild:{},setAttribute(){},addEventListener(){},showModal(){this.open=true},close(){this.open=false}})
const code=['physics','universe','alpine','forge','kinds','makings','things','aiming','camp'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const run=(online=false)=>{
 const el={},$=id=>el[id]??=stub()
 const stream=online?`const room='a'.repeat(32),liveWorld={on(id,fn){if(id===1)this.handler=fn},post(row){this.last=row;this.handler(row,{age:0,id:crypto.randomUUID().replaceAll('-',''),mine:true})}}`:''

 $('toolTabs').children=[stub(),stub(),stub()]
 return Function('wasm','c','$','document','window','canvas','localStorage','handlers',`
 ${stream}
 let audio=false,panel='',paused=false,joined=false,festive=true,pad={using:false},s,notice
 function notify(t){notice=t}
 function menu(v){paused=v}
 `+code.replace('let m,config,nHull','let m=wasm,config=c,nHull')+`
 campTimeShift=8*3600;s=home();fieldcraft.attach(wasm,c);forge.attach(wasm)
 function frame(dt=0){
  s.time+=dt
  const p=view(s),[x,y]=alpine.local(s)
  c.set([x,y,p.h,p.time,0,0,p.fov,...p.basis.flat(),0])
  c[20]=1;c[21]=wasm.elevation(x,y);c[128]=1
  c.set([1,...p.sun,smooth(-.155,.235,p.sun[2]),(p.solar.days%1)*TAU,-.62,-.55,.56,0],170)
  fieldcraft.frame(p,x,y)
  if(s.third)p.shoulder=p.basis[0].map((v,i)=>v*.64+p.basis[1][i]*.36-p.basis[2][i]*4)
  return p
 }
 function at(x,y){setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0);s.tilt=.38;return frame()}
 return {last:()=>liveWorld.last,s,skyRules,kit:fieldcraft,forge,at,frame,$,step:(ctrl={})=>run(s,1/120,ctrl),get notice(){return notice}}
 `)(wasm,c,$,{...stub(),body:stub(),createElement:stub},stub(),stub(),storage,{})
}
let game=run()
const cut=()=>game.kit.chop()
const key=k=>game.kit.key('Key'+k)
const frame=t=>game.frame(t)
function draw(gpu=1){
 let v=wasm.render(420,280,gpu,0)
 assert(wasm.triangles()<333334)
 return v
}
function brightness(){
 draw(0)
 let pix=new Uint8Array(wasm.memory.buffer,wasm.framebuffer(),420*280*4),total=0
 for(let i=0;i<pix.length;i+=4)total+=pix[i]+pix[i+1]+pix[i+2]
 return total/(420*280*3)
}
assert(game.at(0,0).sun[2]>.5)
assert(!cut())
key('V');assert.match(game.notice,/needs 3/)
game.at(-10,5.8)
assert(game.kit.target&&game.kit.target.h===14)
wasm.solidSlide(-10,7,wasm.terrainLevel(-10,7),1.8,.62,0,.85);const blocked=c[121];assert(blocked<.8)
let lastDepth=0
for(let i=1;i<=3;i++){
 assert(cut());frame(.24);draw()
 if(i<3){
  assert.equal(game.kit.logs,0)
  assert.equal(c[188],1)
  assert.equal(game.kit.target.hits,i,'a blow at another height must count too')
  // Let the shake end. Read the inside V of the wound from the actual
  // stationary mesh in world coordinates. Each hit must remove more wood.
  const p=frame(.66);draw()
  const verts=new Float32Array(wasm.memory.buffer,wasm.geometry(),wasm.stillEnd()*4)
  let depth=0
  for(let j=0;j<verts.length;j+=4){
   if(Math.abs(verts[j])>.001||verts[j+2]>3)continue
   const y=5.8+verts[j+1]*p.basis[1][1]+verts[j+2]*p.basis[2][1]
   const z=p.h+verts[j+1]*p.basis[1][2]+verts[j+2]*p.basis[2][2]+c[21]
   if(Math.abs(z-wasm.cutHeight(-10,8))<.036&&y<8&&y>7.65)depth=Math.max(depth,y-7.65)
  }
  console.log('Notch '+i,depth)
  if(i===2)assert.equal(wasm.cutLayers(-10,8),2,'Moved cut erased earlier strike')
  else assert(depth>lastDepth+.012,'Trunk did not recede')
  lastDepth=depth
  if(i===1)game.s.tilt+=.12
 }
 frame(.31)
}
assert.equal(c[188],2)
assert(game.kit.target?.stump,'Stump should target during the fall, even before impact')
assert.equal(game.kit.logs,0)
wasm.solidSlide(-10,7,wasm.terrainLevel(-10,7),1.8,.62,0,.85);assert(c[121]<.8,'the stump still stands');assert(!wasm.treeNear(-10,8,.3))
frame(.6);draw()
frame(.64);draw()
assert(c[187]>1.45&&c[190]===4)
assert(game.kit.target?.stump,'stump must be selectable on impact while the logs are still splitting')
assert.match(game.$('chopText').textContent,/Chop stump/)
const beforeStump=new Map(data)
assert(cut());frame(.22);draw()
assert.equal(c[188],2,'stump hit cancelled log animation')
assert.equal(JSON.parse(data.get('perigee.pack.v1')).drops.length,5)
assert.match(game.notice,/First log/)
frame(.31);frame(.01)
assert(cut());frame(.22);draw()
assert.equal(JSON.parse(data.get('perigee.pack.v1')).drops.length,6)
assert(!stumpNear(wasm,-10,5.8,c[21]))
console.log('Both stump hits landed before the original trunk log bounce ended')
data.clear();for(const [k,v] of beforeStump)data.set(k,v)
reload();game.at(-10,5.8)
frame(4);draw();assert.equal(game.kit.logs,0)
function reload(){
 wasm.resetWorld();wasm.clearGrove();c.fill(0);game=run()
}
const bag=()=>JSON.parse(data.get('perigee.pack.v1'))
function gather(){
 for(const {pose:[a,b,,u,v]} of bag().drops){game.at((a+u)/2,(b+v)/2);frame(.5)}
 assert.equal(bag().drops.length,0)
}
assert.equal(bag().drops.length,4)
reload();game.at(-10,5.8);assert.equal(game.kit.logs,0)
gather();assert.equal(game.kit.logs,4)
console.log('All four logs persisted through reload and collected only at close range')
reload();game.at(-10,5.8)
assert(game.kit.target?.stump)
game.at(0,0);key('V');frame(.02)
assert.equal(game.kit.logs,1,game.notice)
assert.equal(c[192],1)
const fx=c[193],fy=c[194]
reload();game.at(fx,fy-1.85)
assert.equal(c[192],1)
assert.equal(game.kit.logs,1)
assert(game.skyRules.dayLock&&frame(.05).sun[2]>.4)
game.skyRules.set(game.s,'dayLock',false)
key('Z');game.$('waitFire').onclick()
assert(frame(.05).sun[2]<0)
const ember=brightness()
key('V');frame(.025)
assert.equal(c[192],0)
const dark=brightness()
key('T');frame(.025);assert(c[180]>1)
const lit=brightness()
assert(ember>dark+4&&lit>dark+4)
const dawn=frame(43200)
assert(dawn.sun[2]>.42)
console.log('Saved cuts, fire placement, rest, night light, extinguish, torch and sunrise passed',{ember,dark,lit})
reload();game.at(fx,fy-1.85);assert.equal(c[192],0)
assert.equal(game.kit.logs,1);frame(.025);assert.equal(c[180],0,'the torch starts put away')
// As a tool it goes away with the next tool. From its own button it stays.
game.kit.toolTorch(true);assert(game.kit.lit);game.kit.toolTorch(false);assert(!game.kit.lit)
key('T');game.kit.toolTorch(true);game.kit.toolTorch(false);assert(game.kit.lit,'a torch lit by hand stays beside other tools')
game.forge.world('room');game.at(-10,5.8);assert(game.kit.target)
game.forge.world('');game.at(-10,5.8);assert(game.kit.target?.stump)
console.log('World isolation and persistent inventory passed')

// Seasonal pines by the manor share the same input and persistence.
game.at(6.18,7.5);assert.equal(game.kit.target.need,2);assert(!game.kit.target.stump)
assert(!cut());assert.match(game.notice,/Step closer/)
game.at(6.18,9.5);game.s.yaw=Math.PI;frame(.1)
assert(!cut());assert.match(game.notice,/Turn/)
game.s.yaw=0;frame(.1);key('X')
for(let j=0;j<370;j++)frame(1/60)
assert.equal(game.kit.logs,1);gather()
assert.equal(game.kit.logs,4)
reload();game.at(6.18,9.5);assert.equal(game.kit.logs,4)
assert(game.kit.target?.stump??true)
console.log('Seasonal fir, reach, wrong direction, hold X, log count and reload passed')
game.at(-10,5.8)
assert(game.kit.target?.stump)
assert(cut())
for(let i=0;i<40;i++)frame(1/60)
assert.equal(game.kit.logs,4)
assert.equal(bag().drops.length,1)
reload();game.at(-10,5.8);assert.equal(game.kit.target.hits,1)
assert.equal(bag().drops.length,1)
assert(cut());frame(.27);frame(.89);draw()
assert.equal(game.kit.logs,4)
assert.equal(bag().drops.length,2)
assert.notEqual(bag().drops[0].pose[0],bag().drops[1].pose[0])
reload();gather();assert.equal(game.kit.logs,6)
reload();game.at(-10,5.8)
assert(!game.kit.target?.stump)
game.kit.reward(4)
for(const name of ['axe','torches','pick','sword'])game.$('make'+name).onclick()
assert.equal(game.kit.logs,0)
reload()
assert.equal(game.kit.goods.torches,2)
for(const name of ['axe','pick','sword'])assert(game.kit.goods[name])
console.log('Two separate stump logs, workbench costs and tools after reload passed')
game.at(0,0);game.kit.useCraft(7)
assert.equal(game.kit.goods.torches,1,game.notice)
reload();game.at(0,0);frame(.1)
assert.equal(c[192],1)
const anchors=new Float32Array(wasm.memory.buffer,wasm.torchBuffer(),193)
assert.equal(anchors[0],1)
assert(Math.abs(anchors[3]-wasm.footing(anchors[1],anchors[2],1.2))<.015)
assert(anchors[6]>.82)
// The three-mode shovel can also build above the original ground plane.
game.at(0,0)
const originalSoil=wasm.terrainLevel(0,3)
game.kit.useCraft(6,'Fill')
assert(wasm.terrainLevel(0,3)>originalSoil)
game.kit.useCraft(6,'Level')
assert(Math.abs(wasm.terrainLevel(0,3)-wasm.terrainLevel(0,0))<.01)
game.forge.undo();game.forge.undo()
game.at(-3516,0);draw()
assert(wasm.oreCount()>0)
const veins=new DataView(wasm.memory.buffer,wasm.oreList(),4096)
const shapes=()=>Array.from({length:wasm.oreCount()},(_,i)=>[
 veins.getInt32(i*16,true),veins.getInt32(i*16+4,true),veins.getInt32(i*16+8,true),wasm.oreCrystals(i),wasm.oreScale(i)])
const initialShapes=shapes()
assert(initialShapes.every(row=>row[4]>=1.38&&row[4]<1.84),'large ore-bearing boulders')
assert(initialShapes.every(row=>row[3]>=6&&row[3]<=9)&&new Set(initialShapes.map(row=>row[3])).size>1,'many ores to each bed, and not always the same number')
game.at(40,165);draw();game.at(-3516,0);draw()
assert.deepEqual(shapes(),initialShapes,'Revisiting must preserve ore positions, types and crystals')
// Steep slopes should host most surface clusters. Include actual
// lowlands and flatter uplands, where occasional loose finds are valid.
{
let face=0,flat=0,count=0
for(const [a,b] of [[-3516,0],[-3750,250],[-3400,-900],[0,3580],[0,3800],[200,100],[3600,0]]){
 game.at(a,b);draw()
 for(const [i,j] of shapes()){
  const x=i+.5,y=j+.5,z=wasm.terrainLevel
  const slope=Math.hypot(z(x+2,y)-z(x-2,y),z(x,y+2)-z(x,y-2))/4
  count++;if(slope>.33)face++;if(slope<.15)flat++
 }
}
assert(count>10&&face/count>.75&&flat>0&&flat/count<.12,{count,face,flat})
game.at(-3516,0);draw()
assert.deepEqual(shapes(),initialShapes)
console.log('Stable ore and crystal counts', {count,face,flat})
}
let lode
for(let j=0;j<wasm.oreCount()&&!lode;j++){
 const x=veins.getInt32(16*j,true),y=veins.getInt32(16*j+4,true)
 const primary=veins.getInt32(16*j+8,true),total=wasm.oreTotal(j)
 game.at(x+.5,y-1.55);draw();game.kit.useCraft(5);frame(.23)
 if(game.notice.includes('knocked loose'))lode={x,y,primary,total}
}
assert(lode)
const taken=()=>Array.from({length:lode.total},(_,k)=>wasm.oreTaken(lode.x,lode.y,k+1))
const strike=()=>{frame(.28);draw();game.kit.useCraft(5);frame(.24)}
assert.equal(taken().filter(Boolean).length,1,'one strike frees one ore')
strike()
assert.equal(taken().filter(Boolean).length,2)
assert.equal(bag().drops.length,2)
// The holes stay where they were after a reload.
{
 const holes=taken()
 reload();game.at(lode.x+.5,lode.y-1.55);draw()
 assert.deepEqual(taken(),holes)
}
for(let n=2;n<lode.total;n++)strike()
assert(game.notice.includes('mined out'),game.notice)
assert(taken().every(Boolean))
frame(1);draw()
assert(!shapes().some(r=>r[0]===lode.x&&r[1]===lode.y),'the empty bed breaks up')
// Pieces that land within reach are already in the pack. Walk to the rest.
assert(bag().drops.every(d=>d.pose[8]===lode.primary+1),'each ore yields its own mineral')
gather()
reload()
assert.equal(game.kit.goods[['copper','iron','quartz'][lode.primary]],lode.total)
assert.equal(game.kit.goods.copper+game.kit.goods.iron+game.kit.goods.quartz,lode.total)
console.log('One ore per strike, reload, last ore, proximity pickup')

reload()
const dig=()=>game.kit.useCraft(6,'Dig')
game.at(0,0);game.s.tilt=1.25
dig()
assert.equal(wasm.terrainLevel(0,0),-.5,game.notice)
assert.equal(game.s.feet,-.5)
assert.equal(game.s.jump,.5)
for(let i=0;i<80;i++)game.step()
assert.equal(game.s.jump,0)
reload()
assert.equal(wasm.terrainLevel(0,0),-.5)
game.forge.undo()
assert.equal(wasm.terrainLevel(0,0),0)
game.at(0,0)
dig()
assert.equal(wasm.terrainLevel(0,3),-.5)
for(let i=0;i<80;i++)game.step()
// Aim back down at the lowered centre. At the old angle the now
// unbounded laser passes over it and lands one cell farther away.
game.s.tilt=Math.atan2(1.72+.5,4)
game.kit.useCraft(6,'Fill')
assert.equal(wasm.terrainLevel(0,4),0)
assert.equal(wasm.terrainLevel(0,3),0)
console.log('Underfoot scoop, gravity, save reload, undo, aimed scoop and refill passed')
// Follow actual controls and 120 Hz gravity through previously sampled rock.
reload()
let hole,base,bed
for(let i=34;i<160&&!hole;i++){
 const h=wasm.terrainLevel(i,76)
 if(Math.abs(h)>3||wasm.shoreDistance(i,76)<3||wasm.modified(i,76))continue
 const z=wasm.footing(i,76,-14)
 if(z<-14&&z>-25&&wasm.ceiling(i,76,z)<-6){hole=i;base=h;bed=z}
}
assert(hole)
game.at(hole,76)
game.s.tilt=1.3
game.forge.settle(game.s)
let drop=0,initial=game.s.feet
console.log('deep cave',hole,base,bed,initial)
for(let i=0;i<64;i++){
 const h=game.s.feet
 dig()
 if(game.s.jump>2)drop++
 for(let t=0;t<240&&(game.s.jump>0||t<3);t++)game.step()

 assert(game.s.feet<h-.3,'Stuck at '+h+' '+game.notice)
}
assert(game.s.feet<bed-5&&drop>=1)
const deep=game.s.feet
game.s.tilt=0
dig()
console.log('wall',game.notice)
assert.equal(game.notice,'Passage cut · T for torch')
assert(Math.abs(wasm.footing(hole,77.5,deep+.6)-deep)<.01)
assert(wasm.ceiling(hole,77.5,deep)>deep+2)
assert(wasm.ceiling(hole,77.5,deep)<deep+3)
c[21]=deep
game.kit.useCraft(7)
assert.equal(game.kit.goods.torches,0,game.notice)
reload()
game.at(hole,76);c[21]=deep
game.kit.frame({sun:[0,0,1],solar:{},h:1.72,walk:true,body:0},hole,76)
assert(anchors[0]>=1)
let arm=Array.from(anchors.slice(1,7))
console.log('Wall mount',arm)
assert(arm[4]<-.4&&arm[5]>.35)
assert(wasm.torchSolid(arm[0],arm[1]+.05,arm[2]))
assert(!wasm.torchSolid(arm[0],arm[1]-.05,arm[2]))
assert(Math.abs(c[194]-(arm[1]+arm[4]))<.01)
reload()
assert(Math.abs(wasm.footing(hole,77.5,deep+.3)-deep)<.01)
game.at(hole,76)
Object.assign(game.s,{feet:deep,jump:0,jv:0})
// A face-aligned 2 m cut starts at the first solid column (77).
// Walk into the intact end wall at 79 and verify shoulder clearance.
assert(wasm.rockStep(hole,78.5,deep,.04)<=deep+.05)
assert(wasm.rockStep(hole,79.5,deep,.04)>deep+.5)
for(let i=0;i<40;i++)game.forge.move(game.s,0,.1)
game.frame()
assert(c[1]>78.4&&c[1]<78.7,'walk into saved passage and stop before end wall')
for(let i=0;i<12;i++)game.forge.move(game.s,.1,0)
game.frame()
assert(c[0]>hole+.45&&c[0]<hole+.7,'camera clearance along side wall')
for(let i=0;i<22;i++)game.forge.move(game.s,0,-.1)
game.frame()
assert(c[1]<76.6,'can back out alongside a curved wall')
console.log('Fall, deep continuation, lateral excavation, replay and wall clearance passed')

// Dig a real shaft and aim up to cut stairs without leaving Dig.
reload()
game.at(0,0)
game.s.tilt=1.25
for(let swipe=0;swipe<10;swipe++){
 dig()
 for(let i=0;i<85;i++)game.step()
}
const bottom=game.s.feet
assert(bottom===-5)
console.log('Stairwell bottom',bottom)
let climbed=0
for(let n=0;n<12;n++){
 game.s.tilt=-.26
 game.kit.useCraft(6,'Dig')
 assert.match(game.notice,/Step cut/)
 for(let j=0;j<104;j++)game.step({forward:1})
 game.frame()
 const height=game.s.feet??wasm.footing(c[0],c[1],0)
 climbed++
 assert(height>=bottom+.52*climbed-.02)
 if(height>=-.01)break
}
// Seven 52 cm treads leave a reachable 1.36 m lip. The next forward
// step now scrambles out instead of requiring two more shovel cuts.
assert.equal(climbed,7)
assert(Math.abs(game.s.ledgeRise-1.36)<.01)
assert(c[1]>15&&game.s.feet==null&&wasm.footing(c[0],c[1],0)===0)
assert(!game.s.jump&&!game.s.wings)
reload()
assert(Math.abs(wasm.footing(0,1.5,bottom+.7)-(bottom+.52))<.02)
console.log('Cut stairs, climbed out on foot, reloaded treads')

// Two clients can queue the same swing before they see each other's edits.
// Award the collectible to the first cut in journal order, once per half.
game.forge.world('wood-test')
const n=bag().drops.length
const cutOp=(token,mat)=>[token,-10,8,1,mat]
const accept=(...edits)=>game.forge.receive({edits,cursor:edits.length,reject:[]})
accept(['fell',-10,8,99,50])
assert(game.forge.campEdit(-10,8,1,57,'local-half'))
assert.equal(bag().drops.length,n)
accept(cutOp('remote-half',57),cutOp('local-half',57))
assert.equal(bag().drops.length,n)
assert(!game.forge.campEdit(-10,8,1,57,'duplicate'))
assert(game.forge.campEdit(-10,8,1,53,'local-base'))
accept(cutOp('local-base',53),cutOp('remote-base',53))
assert.equal(bag().drops.length,n+1)
game.forge.world('wood-test')
accept(['fell',-10,8,99,50],cutOp('remote-half',57),cutOp('local-half',57),cutOp('local-base',53))
assert.equal(bag().drops.length,n+1)
// The durable tree edit can arrive before its live axe event. The server
// deduplicates IDs, so replaying it must never leave an unacknowledgeable edit.
const lateStem=['late-stem',6*512+100,1100,24*2097152+742*1024,61]
accept(lateStem)
assert(game.forge.campEdit(...lateStem.slice(1),lateStem[0]))
assert.equal(game.forge.payload().edits.length,0)
assert.equal(game.forge.history().filter(r=>r.op[0]===lateStem[0]).length,1)
console.log('Concurrent stump hits and journal replay passed')
// A half-chopped solo tree must survive a complete WASM marks reset,
// an unrelated world load and a return to solo, exactly once.
game.forge.world('')
// Reference pale-bark stand after mixed-species distribution.
game.at(171.334564,353.013794-2.23)
const selected=game.kit.target
assert(selected&&selected.h>12)
assert(cut());frame(.25);frame(.64)
const {x:bx,y:by}=selected
assert.equal(wasm.cutLayers(bx,by),1)
const firstCut=wasm.cutHeight(bx,by)
assert.equal(wasm.logBark(bx,by,selected.h,selected.lo,selected.hi),0xcac6aa)
wasm.clearNotches();reload()
game.at(bx,by-2.23)
assert.equal(game.kit.target.hits,1)
assert.equal(wasm.cutHeight(bx,by),firstCut)
game.forge.world('isolated');assert.equal(wasm.cutLayers(bx,by),0)
game.forge.world('');game.at(bx,by-2.23)
assert.equal(wasm.cutLayers(bx,by),1)
assert.equal(game.kit.target.hits,1)
game.s.tilt=.29
for(let j=0;j<selected.need;j++){
 assert(cut());frame(.25);draw();frame(.65)
}
assert.equal(c[188],2)
assert(wasm.cutLayers(bx,by)>=2)
assert(bag().drops.some(d=>d.bark===0xcac6aa))
const count=wasm.cutLayers(bx,by)
wasm.clearNotches();reload();game.at(bx,by-2.23)
assert(game.kit.target.stump)
assert.equal(wasm.cutLayers(bx,by),count)
console.log('Persistent pale bark, partial strokes, felling and stump replay passed')

// Shallow marks on distinct parts of the trunk must not add to one cut.
for(let i=0;i<18;i++){
 wasm.setCut(117,120,.24+.087*i)
 assert(wasm.notch(117,120,i*.36,.2)<.201)
}
assert.equal(wasm.cutLayers(117,120),18)
wasm.setCut(117,120,.24)
assert(wasm.notch(117,120,Math.PI,-.055)<.06)
assert(wasm.notch(117,120,0,.2)>.39)
console.log('Independent strikes and shallow engraving passed')
const meet=(x,y,eye,tilt,t)=>new Float32Array(wasm.memory.buffer,wasm.trunkAim(x,y,eye,0,tilt,t.x,t.y,t.h,t.lo,t.hi,0),1)[0]
game.at(-28,36.8);game.s.yaw=0;game.s.jump=0;frame()
const pine=game.kit.target
assert(pine&&!pine.stump)
let low=0
for(let tilt=.1;tilt<1.5;tilt+=.005){
 const h=meet(-28,36.8,c[21]+1.72,tilt,pine)
 if(h>.22&&h<.44){low=tilt;break}
}
assert(low>0)
game.s.tilt=low;frame(.1)
for(let i=0;i<pine.need;i++){assert(cut());frame(.25);frame(.64)}
frame(4);frame(.02)
assert(game.kit.target?.stump&&game.kit.target.need===1)
assert(cut());frame(.25);frame(.64)
assert(!game.kit.target?.stump)
console.log('Low cut left a single removable stump section')

 // Aim the over-shoulder reticle exactly at a trunk. A straight swing
 // from the player's centre misses it even though it is within reach.
data.clear();wasm.resetWorld();wasm.clearGrove();c.fill(0)
 game=run(true)
 game.s.third=true
 game.at(-10.64,5.8);frame(.04)
 assert.equal(game.kit.target.x,-10)
 assert(!aiming.judge(aiming.ray(-10.64,5.8,1.72,0,.38),{x:-10,y:8,z:0,h:3.6,r:.3}))
 assert(cut());frame(.24)
 assert.equal(game.last()[0],1)
 assert.equal(game.last()[1],-10)
 assert(wasm.cutLayers(-10,8)>0)
 frame(.6)
 const previousHit=game.last()
 game.at(-10.64,4);frame(.04);cut();frame(.24)
 assert.equal(game.last(),previousHit,'camera must never extend reach')
 console.log('Shared over-shoulder axe contact, replayed notch and out-of-range miss passed')
