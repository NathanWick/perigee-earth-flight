import assert from 'node:assert/strict'
import {game,cut,key,frame,draw,stems,restore,wasm,c,data} from './timber-fixture.mjs'
// Fell it aslant, so that later views along +y cross the timber.
game.at(-8.63,6.28);game.s.yaw=Math.atan2(-1.37,1.72);game.s.tilt=.31;frame()
for(let i=game.kit.target.need;i--;){assert(cut());frame(.25);frame(.32)}
assert.equal(c[188],2);assert.equal(c[190],0)
frame(2);draw()
assert.equal(JSON.parse(data.get('perigee.pack.v1')??'{}').drops?.length??0,0)
assert.equal(stems[8],0)
const [a,b,z,u,v,w]=stems
const length=Math.hypot(u-a,v-b,w-z)
console.log('rest axis',a,b,z,u,v,w,'length',length)
assert(Math.abs(length-(14-wasm.cutHeight(-10,8)))<.05)
function approach(){
 const x=a+.61*(u-a),y=b+.61*(v-b)
 game.at(x-1.9,y);game.s.yaw=Math.PI/2;game.s.tilt=.54;frame(.02);draw()
}
for(let i=1;i<=3;i++){
 approach();assert(game.kit.target?.wood)
 assert(cut());frame(.24);frame(.32);draw()
 assert.equal(stems[8],i);assert.equal(game.kit.goods.kindling,i)
 if(i===1){restore(new Map(data));approach();assert.equal(stems[8],1)}
}
// The crown supports its end until the branches are stripped. Aim
// the remaining tests at the actual stripped stem on the ground.
const stripped=Array.from(stems.slice(0,6))
assert(w>stripped[5]+.5)
assert(Math.abs(Math.hypot(...stripped.slice(3).map((k,j)=>k-stripped[j]))-length)<.01)
const cleared=new Map(data)
assert(game.kit.beamKey('Slash'));frame(.24);frame(.32);draw()
const pile=JSON.parse(data.get('perigee.pack.v1')).drops
assert.equal(pile.length,4);assert(!game.kit.target?.wood)
for(const {pose:[x,y]} of pile){game.at(x,y);frame(.6);frame(.6)}
assert.equal(game.kit.logs,4)
game.at(0,0);key('V');assert.equal(game.kit.logs,2);assert.equal(game.kit.goods.kindling,2)
for(const post of [false,true]){
 restore(cleared);approach()
 assert(game.kit.beamKey('KeyF'));assert(game.kit.goods.beam)
 restore(new Map(data));game.at(0,0);frame(.05);draw();assert.equal(stems[8],5)
 if(post)assert(game.kit.beamKey('Slash'))
 assert(game.kit.chop());assert(!game.kit.goods.beam)
 restore(new Map(data));game.at(0,0);frame(.05);draw()
 assert.equal(stems[8],4)
 assert.equal(stems[5]>stems[2],post)
 const [dx,dy]=game.kit.timberBlock(game.s,stems[0],stems[1]-.7,0,.44)
 assert(dy<.44)
}
console.log('Trim, reload, split, kindle, carry, place, collision and replay OK')
// Cut wherever the preview is on a stripped log. Move both halves,
// click one on top of the other, and re-cut the upper member in place.
restore(cleared)
function aim(p,f,d=1.98){
 const X=p[0]+(p[3]-p[0])*f,Y=p[1]+(p[4]-p[1])*f,Z=p[2]+(p[5]-p[2])*f
 game.at(X,Y-d)
 game.s.yaw=0;game.s.tilt=Math.atan2(c[21]+1.72-Z,d);frame(.05);draw()
}
const stem=(k=0)=>Array.from(stems.slice(16*k,16*k+16))
const size=p=>Math.round(100*Math.hypot(p[0]-p[3],p[1]-p[4],p[2]-p[5]))
function swing(){
 const part=game.kit.target.cm
 assert(cut());frame(.24);frame(.32);draw()
 return part
}
aim(stripped,.42)
const pin=stems[14]
assert(pin>.39&&pin<.45)
const start=swing()
assert.equal(start,Math.round(pin*length*100))
const left=stem(),right=stem(1)
assert.equal(size(left),start);assert.equal(size(left)+size(right),Math.round(100*length))
const gap=(a,b)=>Math.hypot(...b.slice(0,3).map((v,i)=>v-a[i+3]))
assert(Math.abs(gap(left,right)-.062)<.001)
const cutSave=new Map(data)
restore(cutSave);approach()
assert.deepEqual(stem().slice(0,6),left.slice(0,6))
assert.deepEqual(stem(1).slice(0,6),right.slice(0,6))
// Old worlds must never acquire a gap when loaded by a newer client.
const oldCuts=JSON.parse(cutSave.get('pg10:solo'))
oldCuts.at(-1).splice(3,2,start,232)
const oldSave=new Map(cutSave);oldSave.set('pg10:solo',JSON.stringify(oldCuts))
restore(oldSave);approach();assert.equal(gap(stem(),stem(1)),0)
restore(cutSave)
aim(left,.5);assert(game.kit.beamKey('KeyF'))
assert.equal(game.kit.goods.beam.len,start/100)
game.at(0,0);frame(.05);assert(cut());frame(.1);draw()
const rail=stem(1)
aim(right,.55);assert(game.kit.beamKey('KeyF'))
aim(rail,.5)
assert.equal(stems[15],1,'no support snap')
assert(cut());frame(.05);draw()
const top=stem(1)
assert(Math.abs((top[2]-rail[2])-rail[6]-top[6])<.015)
assert(Math.abs(top[1]-rail[1])<.005)
restore(new Map(data));aim(top,.38)
assert.equal(stem(1)[8],4);assert(stem(1)[14]>.34&&stem(1)[14]<.42)
const second=swing()
assert.equal(size(stem(1)),second)
assert.equal(size(stem(1))+size(stem(2)),size(top))
assert.equal(size(stem()),size(rail))
aim(stem(1),.45);assert(game.kit.beamKey('KeyF'))
game.at(0,-8);game.s.tilt=.6;assert(game.kit.beamKey('Slash'));assert(cut())
frame(.06);draw()
const upright=stem(2)
assert(upright[5]>upright[2])
aim(upright,.5);assert(stem(2)[14]>.3&&stem(2)[14]<.7)
const postCut=swing()
assert.equal(size(stem(2)),postCut);assert(Math.abs(size(stem(3))+postCut-second)<=1,'an odd post halves to half a centimetre')
console.log('Cut lengths, stack, reload, upper crosscut and upright cut passed',start,second,postCut)
// Short crosscuts are available immediately and give a single item.
// Test both pickup paths and durable removal on the very same saved cut.
restore(cleared)
aim(stripped,.107)
const short=swing(),bit=stem()
assert(short>50&&short<=200)
const halves=new Map(data)
for(const walk of [false,true]){
 restore(halves)
 aim(bit,.5)
 assert(game.kit.target?.wood?.loose)
 if(walk)game.at(bit[0],bit[1])
 else assert(game.kit.beamKey('KeyF'))
 frame(.11);draw()
 assert.equal(game.kit.logs,1);assert(!game.kit.goods.beam)
 restore(new Map(data));game.at(bit[0],bit[1]);frame(.5);draw()
 assert.equal(game.kit.logs,1);assert.equal(size(stem()),Math.round(length*100)-short)
}
for(const input of ['key','p9','pad']){
 restore(new Map())
 game.at(-10,5.8)
 assert(game.kit.holdAxe(input))
 frame(.23);draw()
 game.kit.releaseAxe(input)
 for(let i=0;i<7;i++){frame(.15);draw()}
 assert.equal(game.kit.target.hits,1)
 assert(game.kit.holdAxe(input))
 game.kit.releaseAxe('other')
 for(let i=0;i<26;i++){game.s.tilt=.38+.005*Math.sin(i);frame(.09);draw()}
 assert.equal(c[188],2)
 frame(2);draw()
 assert.equal(stems[8],0)
}
console.log('Single reward for F and proximity pickup, hold/release for key, pointer and pad passed')

{
// Craft, place and lash actual inventory boards on Ember Canyon water.
restore(new Map())
game.at(-3600,-2);game.s.feet=17;game.s.tilt=.73;game.kit.reward(3)
game.$('makeplank').onclick()
frame(.03);draw()
assert.equal(stem()[8],7)
assert(cut())
frame(.1);draw()
assert.equal(stem()[8],6)
assert(game.kit.target?.wood?.board)
for(let i=0;i<2;i++){
 assert(cut());frame(.05);draw()
}
assert.equal(game.kit.logs,0)
assert.equal(game.kit.target.wood.raft.parts.size,3)
const origin=stem()
const here=()=>[(game.s.lon+111.7462*Math.PI/180)*6371000*Math.cos(33.31*Math.PI/180),(game.s.lat-33.31*Math.PI/180)*6371000]
game.at((origin[0]+origin[3])/2,(origin[1]+origin[4])/2)
game.s.feet=15.74;game.s.swim=true;game.s.dive=-.46
for(let i=0;i<120*14;i++){
 game.step()
 if(i%240===0)frame(.01)
 assert(!game.s.swim)
}
frame(.02);draw()
assert(stem()[1]<origin[1]-8)
assert(Math.abs(game.s.feet-stem()[2]-.12)<.015)
for(const k of [1,2])assert(Math.abs(Math.abs(stem(k)[1]-stem()[1])/.735-Math.round(Math.abs(stem(k)[1]-stem()[1])/.735))<.02)
const [rx,ry]=here(),before=stem()
game.leave()
restore(new Map(data));game.at(rx,ry);game.s.feet=17
frame(.02);draw()
assert(Math.hypot(stem()[0]-before[0],stem()[1]-before[1])<.04)
const wall=Math.floor(ry)-5
for(let x=Math.floor(rx)-15;x<rx+15;x++)assert(wasm.edit(x,wall,17,2))
for(let i=0;i<120*8;i++)game.step()
frame(.02);draw()
console.log('wall',wall,ry,here(),stem().slice(0,3))
assert(here()[1]>wall+.8)
for(let i=0;i<160;i++)game.step({side:1})
assert(game.s.swim)
wasm.resetWorld()
restore(cleared);approach()
assert(game.kit.beamKey('KeyF'))
game.at(-3600,-2);game.s.feet=17;game.s.tilt=.73
frame(.02);draw();assert.equal(stem()[8],7)
assert(cut());frame(.02);draw();assert.equal(stem()[8],6)
console.log('Floating timber, lashing, boarding, drift, reload, obstacle and dismount passed')
}
// Both authored sites expose structural stock to the very same hand-tool
// interactions, centi­metre journal and cut replay as a felled tree.
wasm.resetWorld();restore(new Map())
assert(wasm.stockCount()>1000)
function piece(i){
 const ptr=wasm.stockData(i)
 return ptr&&Array.from(new Float32Array(wasm.memory.buffer,ptr,10))
}
function findStock(zoo){
 for(let i=wasm.stockBase();i<wasm.stockBase()+wasm.stockCount();i++){
  const p=piece(i)
  if(!p||p[0]>200!==zoo||p[9]!==1||p[5]-p[2]<3||p[2]<(zoo?9:0))continue
  if(!zoo&&Math.abs(p[0])>38)continue
  const v=Math.min(.5,1.65/(p[5]-p[2]))
  aim(p,v,2.1)
  if(game.kit.target?.wood?.stock&&game.kit.target.wood.ids[1]===i)return i
 }
 assert.fail('Aim must find a removable '+(zoo?'zoo':'town')+' upright')
}
const house=findStock(false)
assert(game.kit.beamKey('KeyF'));assert(game.kit.goods.beam)
assert(!piece(house))
game.at(0,0);game.s.tilt=.62;frame(.02)
assert(game.kit.adjust('KeyR'));assert(game.kit.adjust('ArrowRight',true))
assert(game.kit.adjust('BracketRight',true));assert(game.kit.adjust('Period',true))
frame(.04)
const pinned=stem()
assert(game.kit.beamKey('KeyF'));assert(!game.kit.goods.beam)
const all=JSON.parse(data.get('pg10:solo'))
assert.equal(all.at(-1)[4],233)
wasm.resetWorld();restore(new Map(data));game.at(0,0);frame();draw()
assert(!piece(house))
for(let k=0;k<6;k++)assert(Math.abs(pinned[k]-stem()[k])<.006,[k,pinned,stem()])
// Under the covered pavilion the walking camera uses the deck, not the canopy.
game.s.testFloor=15
const pen=findStock(true)
const post=piece(pen),len=size(post)
const ids=game.kit.target.wood.ids
// Losing aim must cancel the cut, even if another member comes into view.
const tilt=game.s.tilt
assert(cut());game.s.yaw=Math.PI;frame(.24);frame(.32)
assert(piece(pen))
assert.equal(JSON.parse(data.get('pg10:solo')).filter(e=>e[4]!==234||e[3][0]!==6).length,all.length)
game.s.yaw=0;frame(.05)
const atCut=game.kit.target.cm
assert(cut());game.s.tilt=tilt+.1;frame(.1)
assert.equal(game.kit.target.cm,atCut,'Hold the cut mark through the backswing')
frame(.14);frame(.32);draw()
assert(atCut>0&&atCut<len);assert(!piece(pen))
const edits=JSON.parse(data.get('pg10:solo')).filter(e=>e[4]!==234||e[3][0]!==6)
assert.equal(edits.length,all.length+1)
assert.deepEqual(edits.at(-1).slice(1),[...ids,[2,atCut,1],234])
wasm.resetWorld();restore(new Map(data));assert(!piece(pen))
assert(!piece(house))
game.s.testFloor=15;game.at(post[0],post[1]-2.1);frame(.03)
// The expanded timber draw range can include the town post in this frame.
const postHalves=[0,1,2].map(i=>stem(i)).filter(p=>Math.hypot(p[0]-post[0],p[1]-post[1])<.1)
assert.deepEqual(postHalves.map(size),[atCut,len-atCut])
console.log('Lifted town post, nudged by 1 cm, turned and tilted by 1°, crosscut zoo post, reloaded both sites')

// Build with real journal addresses. Two parallel logs face opposite ways.
// A perpendicular sill touches their ends but misses the common saw plane.
wasm.resetWorld();restore(new Map())
game.at(0,-2)
function logAt(x,y,z,degrees){
 assert(game.forge.campEdit(x*512+degrees,y*256+90,z*16777216+(16<<16)+400,233))
}
logAt(0,0,16,0)
logAt(0,0,48,180)
logAt(216,0,16,90)
logAt(0,550,16,0)
frame(.05)
const beamKey=k=>assert(game.kit.beamKey(k),k)
function target(p,f=.5){
 aim(p,f)
 assert(game.kit.target?.wood,JSON.stringify(p))
 return game.kit.target.wood
}
const [lower,upper,corner,far]=[0,1,2,3].map(i=>stem(i))
const low=target(lower)
beamKey('KeyB')
target(far);beamKey('KeyB')
assert(!low.group,'a gap cannot be bound')
assert.notEqual(target(upper).key,low.key)
beamKey('KeyB')
assert.equal(low.group.size,2)
target(lower);beamKey('KeyB')
target(corner,.83);beamKey('KeyB')
assert.equal(low.group.size,3)
const wallSave=new Map(data)
restore(wallSave)
const bound=target(upper,.32)
assert.equal(bound.group.size,3)
assert.equal(game.kit.target.crossings,2)
assert(Math.abs(stem()[14]+stem(1)[14]-1)<.001)
assert.equal(stem(2)[14],0)
const at=swing()
assert.equal(JSON.parse(data.get('pg10:solo')).filter(e=>e[4]!==234||e[3][0]!==6).length,7)
const halves75=[2,3,4,5].map(i=>stem(i))
assert.deepEqual(halves75.map(size),[400-at,at,at,400-at])
// The second rail runs in reverse. Both new edges on each side stay flush.
assert(Math.abs(halves75[0][3]-halves75[3][0])<.001)
assert(Math.abs(halves75[1][0]-halves75[2][3])<.001)
assert(Math.abs(gap(halves75[0],halves75[1])-.062)<.001)
restore(new Map(data))
assert.equal(target(halves75[1]).group.size,3)
assert.equal(target(halves75[0]).group.size,2)
console.log('Opposite logs, corner joint, gap rejection, common cut and replay passed')

restore(wallSave)
target(lower);beamKey('only')
assert.equal(game.kit.moveGroupSize,3)
assert(game.kit.padMove())
game.at(0,4);frame(.06)
assert.deepEqual([0,1,2].map(i=>stem(i)[8]),[5,5,5],'cut scope cannot break a group lift')
beamKey('Backspace')
assert(!game.kit.placing)
assert(Math.abs((stem()[1]+stem()[4])/2-4)>.5&&gap(stem(0),stem(1))<.5,'let go as one piece')
restore(wallSave)
target(lower);beamKey('through')
const tool={axe:false,select(i){this.axe=i===0}}
game.setTool(tool)
aim(lower,.5)
assert.equal(game.kit.moveGroupSize,3)
assert.equal(game.kit.harvestTarget()?.hand,0)
assert(game.kit.padMove()&&tool.axe)
game.setTool(undefined)
game.at(0,4);frame(.06)
beamKey('Backspace')
restore(wallSave)
assert.equal(target(lower).group.size,3)
beamKey('KeyF')
game.at(-8,2);game.s.tilt=.8;frame(.03)
for(const k of ['KeyR','BracketRight','Period','Quote','PageUp','ArrowRight'])assert(game.kit.adjust(k))
frame(.05)
const ghost=[0,1,2].map(i=>stem(i))
assert(ghost.every(p=>p[8]===5))
assert(Math.abs(ghost[0][5]-ghost[0][2])>.3)
assert(Math.abs(ghost[2][5]-ghost[2][2])>.3)
const distance=(a,b)=>Math.hypot(...a.slice(0,3).map((v,i)=>v-b[i]))
assert(Math.abs(distance(ghost[0],ghost[2])-distance(lower,corner))<.001)
beamKey('KeyF');restore(new Map(data));game.at(-8,2);frame()
for(const i of [0,1,2])assert.deepEqual(stem(i).slice(0,6),ghost[i].slice(0,6))
const moved=target(stem(1))
beamKey('Backspace')
assert(!moved.group)
console.log('Cancel, three-axis rigid move, pin, raise, reload and detach passed')

for(const [name,count,cost] of [['sawn',1,1],['pillar',1,1],['fence',4,3],['door',12,3],['gate',14,4],['tracks',7,4]]){
 wasm.resetWorld();restore(new Map())
 game.at(0,-2);game.s.tilt=.70;game.kit.reward(cost)
 game.$('make'+name).onclick();frame(.02)
 assert.equal(game.kit.logs,0)
 assert.equal(stem(count-1)[8],5)
 beamKey('KeyF')
 restore(new Map(data));game.at(0,-2);frame(.05);draw()
 assert.equal(stem(count-1)[8],4)
 if(name==='door'||name==='gate'){
  const leaf=stem(4),post=stem(0)
  const t=target(leaf)
  assert(t.hinge);beamKey('Enter');frame(.55)
  assert(t.hinge.open)
  assert.deepEqual(stem(0).slice(0,6),post.slice(0,6))
  const open=stem(4)
  assert(distance(open,leaf)>.45)
  restore(new Map(data));game.at(0,-2);frame()
  assert.deepEqual(stem(4).slice(0,6),open.slice(0,6))
  game.at(open[0]+1.9,open[1]);game.s.yaw=-Math.PI/2
  game.s.tilt=Math.atan2(c[21]+1.72-(open[2]+open[5])/2,1.9);frame()
  beamKey('Enter');frame(.55)
  assert(distance(stem(4),leaf)<.001)
 }
}
console.log('Plank, pillar, fence, hinged door and gate, rail and sleeper recipes passed')

// Pinecrest foothills. Verify the actual ghost and journal, not just the
// grade calculation. Neither endpoint should float above the hillside.
for(const plank of [false,true]){
 wasm.resetWorld();restore(new Map())
 game.at(534,98);game.s.tilt=Math.atan(1.68/2)
 game.kit.reward(1);game.$('makesawn').onclick()
 if(!plank)beamKey('KeyB')
 frame(.05)
 const slope=stem()
 assert(slope[5]-slope[2]>.5)
 assert.equal(size(slope),300)
 for(const i of [0,3]){
  const bed=wasm.footing(slope[i],slope[i+1],c[21]+2)
  assert(Math.abs(slope[i+2]-bed-(plank?.065:.24))<.07,[slope,bed])
 }
 beamKey('KeyF');restore(new Map(data));game.at(534,98);frame()
 assert.deepEqual(stem().slice(0,6),slope.slice(0,6))
}
console.log('Log and sawn plank followed slope and retained length through replay')

// Bind two independently made walls. Contact can be anywhere along the
// joined assemblies, even when the selected rails aren't immediate neighbours.
wasm.resetWorld();restore(new Map())
game.at(0,-2)
for(let i=0;i<4;i++)logAt(0,0,16+i*32,0)
frame(.04)
const rails=[0,1,2,3].map(i=>stem(i))
for(const i of [0,1,2,3,0,3]){target(rails[i]);beamKey('KeyB')}
assert.equal(target(rails[1]).group.size,4)
assert.equal(game.kit.target.crossings,4)
swing();restore(new Map(data));game.at(0,-2);frame(.03)
assert.equal(target(stem(0)).group.size,4)
assert.equal(target(stem(1)).group.size,4)
console.log('Wall to wall binding and a four-piece cut passed')

// Bind a perpendicular round rail on top of an existing floating deck.
wasm.resetWorld();restore(new Map())
game.at(-3600,-2);game.s.feet=17;game.s.tilt=.73;game.kit.reward(1)
game.$('makeplank').onclick();frame(.03)
beamKey('KeyF');frame(.03)
const deck=stem()
assert.equal(deck[8],6)
beamKey('KeyB')
const deckY=(deck[1]+deck[4])/2
logAt(-360000,Math.round(deckY*100),Math.round((deck[2]+.28)*100),90)
game.at(-3602,deckY+1.2);game.s.feet=17;game.s.yaw=Math.PI/2
game.s.tilt=Math.atan2(c[21]+1.72-deck[2]-.28,2);frame(.04)
assert.equal(game.kit.target.wood.board,undefined)
beamKey('KeyB');frame(.04)
assert.equal(game.kit.target.wood.group.size,2)
const apart=distance(stem(0),stem(1))
for(let i=0;i<120*10;i++)game.step()
frame(.04);draw()
assert(stem()[1]<deck[1]-4)
assert(Math.abs(apart-distance(stem(0),stem(1)))<.002)
const drift=stem(1)
game.leave();restore(new Map(data));game.at(-3600,deckY);frame(.04)
assert(distance(drift,stem(1))<.01)
console.log('Perpendicular boat rail followed deck drift and reload')

// Drive the on-screen buttons without keyboard shortcuts. Check every stem
// slot because a sparse array becomes NaN in the renderer's float buffer.
function tap(key){
 const dock=game.tools
 assert(!dock.hidden&&dock.innerHTML.includes('data-key="'+key+'"'),key+' unavailable')
 dock.onclick({target:{closest:()=>({dataset:{key}})}})
 frame(.04)
}
for(const mode of ['Auto','Stack','Side','Extend','Corner','Off']){
 wasm.resetWorld();restore(new Map())
 game.at(0,-2);logAt(0,0,16,0);game.kit.reward(1);frame(.05)
 const first=stem()
 aim(first,mode==='Auto'?.95:.5)
 tap('build');tap('snap');tap('mode-'+mode)
 const ghost=stem()
 assert(ghost.every(Number.isFinite))
 assert.equal(ghost[8],5)
 assert.equal(ghost[15],+(mode!=='Off'))
 if(mode==='Off'){
  tap('cancel');assert.equal(game.kit.logs,0)
  assert(!game.kit.goods.beam);continue
 }
 if(mode==='Stack')assert(Math.abs(ghost[2]-.50)<.005)
 if(mode==='Corner')assert(Math.abs(ghost[4]-ghost[1])>2.99)
 if(mode==='Extend'||mode==='Auto')assert(Math.abs((ghost[0]+ghost[3])*.5)>3.49)
 if(mode==='Side'){
  assert(Math.abs(ghost[1]+.34)<.005)
  tap('flip');assert(Math.abs(stem()[1]-.34)<.005)
  tap('flip')
 }
 tap('joinPlace')
 assert(!game.kit.goods.beam)
 assert.equal(game.kit.logs,0)
 restore(new Map(data));game.at(0,-2);frame(.05)
 assert.deepEqual(stem(1).slice(0,6),ghost.slice(0,6))
 assert.equal(target(first).group.size,2)
}
console.log('All snap modes, placement floats, flip, cancel, one-tap joint and reload passed')

// A group grabbed at its bottom rail turns as a unit at the corner.
wasm.resetWorld();restore(new Map())
game.at(0,-2)
logAt(0,0,16,0);logAt(0,0,48,0);logAt(0,600,16,0)
frame(.05)
const block=[0,1,2].map(i=>stem(i))
target(block[0]);tap('KeyB');target(block[1]);tap('KeyB')
target(block[0]);tap('KeyF')
aim(block[2],.2)
tap('snap');tap('mode-Corner')
const previewWall=[stem(),stem(1)]
assert(previewWall.every(p=>p[15]===1&&Math.abs(p[4]-p[1])>3.99))
assert(Math.abs(distance(...previewWall)-.32)<.002)
tap('joinPlace')
restore(new Map(data))
assert.equal(target(block[2]).group.size,3)
console.log('Lifted a wall, snapped its lower rail to a corner and reloaded all three pieces')
// Lift a tilted two-log wall by the top rail, align to a lower course,
// enter precision mode and join. Neither end should float on reload.
wasm.resetWorld();restore(new Map())
game.at(0,-2)
logAt(0,0,16,0);logAt(0,0,48,0);logAt(0,520,16,0)
frame(.05)
const base=stem(2),pair=[stem(0),stem(1)]
const railPair=target(pair[0]);tap('KeyB');target(pair[1]);tap('KeyB')
game.forge.campEdit(...railPair.ids,[3,0,0,1300,0,15,0],234)
frame(.02)
target(stem(1));tap('KeyF');aim(base,.5)
tap('snap');tap('mode-Stack');tap('KeyR')
const checkPair=()=>{
 for(let i=0;i<2;i++){
  const a=stem(i)
  assert(Math.abs(a[2]-a[5])<.001)
  assert(Math.abs(a[2]-(.48+i*.32))<.002)
 }
}
checkPair()
tap('joinPlace')
restore(new Map(data));game.at(0,3.2);checkPair()
console.log('Pinned a tilted pair flush to the base and reloaded both courses')

// A stripped natural tree works immediately, before collecting the log.
// Preview and cancel never change the harvest. Every tool commits once.
for(const tool of [0,1,2]){
 wasm.resetWorld();restore(cleared);approach()
 const before=data.get('pg10:solo')
 assert(game.kit.beamKey('KeyG'));frame(.05)
 game.kit.padBuild('cancel');frame(.05)
 assert.equal(data.get('pg10:solo'),before)
 approach()
 assert(game.kit.beamKey('KeyG'))
 for(let i=0;i<tool;i++)game.kit.padBuild('right')
 game.kit.padBuild('down');frame(.05);draw()
 const count=tool===0?3:1,preview=Array.from({length:count},(_,i)=>stem(i).slice(0,13))
 assert(preview.every(p=>p[8]===4&&p[7]===7357226))
 if(tool===2)assert.equal(stem()[9],-1)
 else assert(stem()[12]>0)
 game.kit.padBuild('join');frame(0)
 const ops=JSON.parse(data.get('pg10:solo'))
 assert.deepEqual(ops.at(-1)[3].slice(0,3),[16,tool,1])
 assert.equal(game.kit.logs,0)
 restore(new Map(data));approach()
 preview.forEach((p,i)=>assert.deepEqual(stem(i).slice(0,13),p))
 if(tool===2){
  aim(stem(),.5);swing()
  assert.equal(stem(0)[9],-1);assert.equal(stem(1)[9],-1)
  assert(Math.abs(stem(1)[10]-stem(1)[11]/2)<.01)
 }
}
console.log('A felled pine became three boards, a beam and a cut spindle in separate replays')
