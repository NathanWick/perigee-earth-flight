// Exercise the real gamepad actions, preview buffer and journal replay.
import assert from 'node:assert/strict'
import {game,frame,stems,data,restore,wasm} from './timber-fixture.mjs'
const y=-32,ops=()=>JSON.parse(data.get('pg10:solo'))
const stem=i=>Array.from(stems.slice(i*16,i*16+16))
const dock=()=>game.tools
const tap=key=>{dock().onclick({target:{closest:()=>({dataset:{key}})}});frame()}
const near=(a,b)=>assert(Math.abs(a-b)<.002,[a,b])
function reset(x=0){
 wasm.resetWorld();restore(new Map())
 game.at(x,y-2);game.s.feet=0;game.trials.materials=true
 game.s.tilt=Math.atan2(1.72-.18,2)
}
function place(x,d=0,z=.18,kind=0,len=300){
 assert(game.forge.campEdit(0,0,[4,kind,len,18,0x70432a,Math.round(1000*x),Math.round((d+y)*1000),Math.round(1000*z),0,0,0],234))
 const id=ops().at(-1)[0]
 return [parseInt(id.slice(0,8),16)&0x7fffffff,parseInt(id.slice(8,16),16)|0]
}
function slide(x,d=0){
 const [a,b]=game.local()
 game.s.lon+=(x-a)/(6371000*Math.cos(33.31*Math.PI/180));game.s.lat+=(y-2+d-b)/6371000;game.s.yaw=0;frame()
}
for(const wall of [false,true]){
 reset(-1.25)
 const a=place(0)
 if(wall){
  const b=place(0,0,.54)
  assert(game.forge.campEdit(...a,[0,...b,0,0,0,0,0,0],234))
 }
 place(4)
 frame()
 const start=stem(0),n=ops().length
 assert(game.kit.padMove());frame()
 assert.equal(stem(0)[8],5)
 for(let i=0;i<6;i++)near(stem(0)[i],start[i]-(i%3===0?1.25:0))
 assert.equal(n,ops().length)
 game.s.yaw+=.09;frame()
 assert(stem(0)[0]>-2.68&&stem(0)[0]<-2.35)
 slide(.8);near(stem(0)[3],2.3)
 slide(.95);near(stem(0)[3],2.5);assert.equal(stem(0)[15],1)
 slide(.89);near(stem(0)[3],2.5)
 slide(.79);near(stem(0)[3],2.29);assert.equal(stem(0)[15],0)
 slide(.95);tap('mode-Off');near(stem(0)[3],2.45)
 tap('mode-Auto')
 {
  const x=stem(0)[3]
  game.kit.padBuild('cancel');frame()
  assert.equal(n+1,ops().length)
  near(stem(0)[3],x)
 }
}
console.log('Centred pickup, stick drag, magnetic end, release, Snap off and cancel passed for loose and bound logs')
for(const gap of [2,2.49,2.5,2.727,2.728,3,3.333,3.334,3.75,3.76,5]){
 reset()
 const x=(gap+.34)/2
 place(-x,0,0,2);place(x,0,0,2)
 game.s.tilt=Math.atan2(1.72-.9,2);frame()
 tap('build')
 // A new log that is too long for the opening is cut to it.
 const fits=gap*1.1>=3&&gap*.9<=3,short=gap*.9>3
 const label=short?'Attach end':'Fit both'
 assert(dock().innerHTML.includes(label),gap+' '+dock().innerHTML)
 const start=-gap/2,end=start+(short?3:gap)
 // The cut is recorded in whole centimetres.
 const close=(a,b)=>assert(Math.abs(a-b)<.0051,a+' '+b)
 close(stems[0],start);close(stems[3],end)
 tap('mode-Off');assert(!dock().innerHTML.includes(label))
 tap('mode-Auto');assert(dock().innerHTML.includes(label))
 game.kit.padBuild('place');frame()
 assert.equal(ops().at(-1)[3][0],fits?18:short?19:0)
 const saved=new Map(data)
 wasm.resetWorld();restore(saved);game.at(0,y-2);game.s.tilt=Math.atan2(1.72-.9,2);frame()
 assert.equal(game.kit.target.wood.group.size,short?2:3)
 close(stem(2)[0],start);close(stem(2)[3],end)
}
console.log('90–110% fit, one-end support, new logs cut to length and journal replay passed')
reset(-1.25)
game.pad.using=true
place(0);frame()
assert(game.kit.padMove());frame()
game.s.yaw=Math.PI/2;frame()
near(stem(0)[0],stem(0)[3]);near(stem(0)[1]-stem(0)[4],3)
assert(game.kit.padRotate(0,-1,.5));frame()
assert(stem(0)[5]-stem(0)[2]>2&&stem(0)[2]>.1)
game.kit.padRotate(0,0,0);frame()
assert(game.kit.placing&&!game.kit.adjusting&&stem(0)[2]>.1)
game.kit.padBuild('cancel')
game.pad.using=false
reset()
const a=place(0),b=place(0,0,.54)
assert(game.forge.campEdit(...a,[0,...b,0,0,0,0,0,0],234))
frame();tap('only');assert(dock().innerHTML.includes('Copy one'))
const rack=game.$('toolRack').children.map(el=>el.id)
for(const id of ['bindDock','joinTools','chop','removeBar'])assert(rack.includes(id),id)
game.$('controlDock').scrollTop=90
tap('KeyC')
assert.equal(game.$('controlDock').scrollTop,0,'placement starts with the active controls in view')
tap('mode-Off');slide(4)
game.kit.padBuild('place');frame()
assert.equal(ops().at(-1)[3][0],20)
const saved=new Map(data)
wasm.resetWorld();restore(saved);game.at(0,y-2);game.s.tilt=Math.atan2(1.72-.18,2);frame()
assert.equal(game.kit.target.wood.group.size,2)
near(stem(2)[3]-stem(2)[0],3)
assert.equal(stem(3)[8],0)
console.log('Stick turn and one-piece copy from a group passed')

// With the saw equipped a horizontal member can also be stacked. Copy
// must still carry both members after explicitly switching back to Group.
game.trials.materials=true
game.setTool({axe:true,saw:true})
frame();tap('only');tap('through')
assert.match(dock().innerHTML,/Copy group/)
tap('KeyC');assert(game.kit.placing,game.notice)
tap('mode-Off');slide(-4)
game.kit.padBuild('place');frame()
assert.equal(ops().at(-1)[3][0],7,game.notice)
assert.equal(ops().at(-1)[3].at(-1),2)
assert.equal(stem(4)[8],4)
console.log('Joined horizontal logs copied as a group with the saw equipped')

// A v92 rail at the former 80% limit must keep its length and both joins.
reset()
const legacyLeft=place(-2.045,0,0,2),legacyRight=place(2.045,0,0,2)
assert(game.forge.campEdit(0,0,[18,...legacyLeft,...legacyRight,900,0,300,18,0x70432a],234))
const oldWorld=new Map(data)
wasm.resetWorld();restore(oldWorld);game.at(0,y-2);game.s.tilt=Math.atan2(1.72-.9,2);frame()
assert.equal(game.kit.target.wood.group.size,3)
near(stem(2)[3]-stem(2)[0],3.75)
console.log('Legacy 80% fit replays without shrinking or detaching')

// A global metre coordinate can consume an entire log's diameter in
// float32. Keep the residuals at both ends for the local mesh builder.
{
 const x=12599972.235
 reset(x)
 place(x)
 frame()
 const t=stem(0),fraction=new Float32Array(wasm.memory.buffer,wasm.stemFractions(),4)
 assert.equal(t[8],4)
 assert.equal(t[12],0)
 near(t[0]+fraction[0],x-1.5)
 near(t[3]+fraction[2],x+1.5)
 console.log('Round timber retained both sub-metre endpoints beyond 12,000 km')
}

// Single beam carried up to two multi-course walls, offset by more than
// the old 30 cm limit. Both real posts and all their links must replay.
for(const lean of [0,5]){
 reset()
 const rail=place(0)
 for(const sign of [-1,1]){
  const a=place(sign*1.77,.45,0,2)
  if(lean)assert(game.forge.campEdit(...a,[3,sign*1770,-31550,1500,0,0,lean],234))
  for(let j=0;j<8;j++){
   assert(game.forge.campEdit(0,0,[4,0,300,18,0x70432a,sign*1770,-29880,180+j*360,-90,0,0],234))
   const id=ops().at(-1)[0]
   assert(game.forge.campEdit(...a,[0,parseInt(id.slice(0,8),16)&0x7fffffff,parseInt(id.slice(8,16),16)|0,0,0,0,0,0,0],234))
  }
 }
 frame()
 assert(game.kit.padMove());frame()
 slide(.12,.04)
 assert(dock().innerHTML.includes('Fit both'),dock().innerHTML)
 near(Math.abs(stem(0)[3]-stem(0)[0]),3.2)
 const height=stem(0)[2],north=stem(0)[1]
 tap('mode-Off')
 assert(!dock().innerHTML.includes('Fit both'))
 tap('mode-Auto')
 slide(.1,-1)
 assert(!dock().innerHTML.includes('Fit both'))
 slide(.12,.04)
 assert(dock().innerHTML.includes('Fit both'))
 game.kit.padBuild('place');frame()
 const op=ops().at(-1)
 assert.equal(op[3][0],18)
 assert.deepEqual(op.slice(1,3),rail)
 const file=new Map(data)
 wasm.resetWorld();restore(file);game.at(0,north-2)
 game.s.tilt=Math.atan2(1.72-height,2);frame()
 const fitted=game.kit.target.wood
 assert.equal(fitted.group.size,19)
 assert.equal(fitted.group.joints.filter(j=>j.a===fitted||j.b===fitted).length,2)
}
console.log('Offset beam seated between two joined walls, snap release and both saved joints passed')

// An old eye-level pickup used to reach up to eight metres away while
// looking straight down, because the drag plane stayed at the old yaw.
for(const third of [false,true])for(const using of [false,true]){
 reset()
 game.at(0,y-3.15)
 game.pad.using=using
 Object.assign(game.s,{third,yaw:0,tilt:Math.atan2(.12,3.15),feet:0})
 place(0,0,1.6)
 place(2.4,-3.15,.18,2)
 frame()
 assert(game.kit.padMove())
 frame()
 game.s.tilt=Math.atan2(1.72,.305)
 const records=ops().length
 for(let a=0;a<=365;a+=5){
  const yaw=game.s.yaw=a*Math.PI/180
  frame()
  near((stems[0]+stems[3])/2,.305*Math.sin(yaw))
  near((stems[1]+stems[4])/2,y-3.15+.305*Math.cos(yaw))
 }
 assert.equal(ops().length,records)
 game.kit.padBuild('cancel')
}
console.log('One-foot orbit through 365° held in both camera views with mouse and stick')

// The shoulder grab keeps an off-centre grip, even beside a magnet.
for(const using of [true,false]){
 reset(-1.12)
 game.pad.using=using
 Object.assign(game.s,{third:false,yaw:0})
 const a=place(0),b=place(0,0,.54)
 assert(game.forge.campEdit(...a,[0,...b,0,0,0,0,0,0],234))
 place(3.06);frame()
 const journal=ops().length
 const start=[stem(0),stem(1)]
 if(using){assert(game.kit.padMove(true));frame()}
 else tap('nudge')
 assert(game.kit.placing&&dock().innerHTML.includes('Nudge'))
 for(let i=0;i<2;i++)for(let j=0;j<6;j++)near(stem(i)[j],start[i][j])
 game.s.yaw=.026;frame()
 for(let i=0;i<2;i++){
  const p=stem(i)
  near(p[0],start[i][0]+.052);near(p[3],start[i][3]+.052)
  near(p[4]-p[1],0);near(p[5]-p[2],0)
 }
 assert.equal(journal,ops().length)
 game.kit.padBuild('cancel');frame()
 assert.equal(journal,ops().length)
 game.s.yaw=0;frame()
 assert(game.kit.padMove(true));frame()
 game.kit.padBuild('place');frame()
 assert.equal(journal,ops().length)
 assert(game.kit.padMove(true));frame()
 slide(-1.15);game.kit.padBuild('place');frame()
 assert.equal(ops().length,journal+1)
 near(stem(0)[0],-1.53)
 const save=new Map(data)
 wasm.resetWorld();restore(save);game.at(-1.15,y-2);frame()
 near(stem(0)[0],-1.53)
}
console.log('Nudge keeps both original poses, slides without snapping, cancels and replays')

// Nudge starts on the original storey. The first press is reversible,
// the second reuses the structural fit with two detachable contacts.
for(const using of [true,false]){
 reset(0);game.pad.using=using
 place(0,0,.18)
 place(-1.97,0,0,2)
 const a=.42
 place(-1.97+3.34*Math.cos(a),3.34*Math.sin(a),0,2)
 frame()
 const before=ops().length
 assert(game.kit.padMove(true));frame()
 game.s.tilt+=.22;frame()
 near(stem(0)[2],.18)
 game.s.tilt-=.22
 slide(-.23)
 assert(dock().innerHTML.includes('Pin end'),dock().innerHTML)
 near(stem(0)[0],-1.8)
 game.kit.padBuild('place');frame()
 assert(game.kit.placing&&dock().innerHTML.includes('Pinned'))
 assert.equal(ops().length,before)
 game.s.yaw=-.2;game.s.tilt-=.27;frame()
 near(Math.hypot(stem(0)[0]+1.97,stem(0)[1]-y),.17)
 near(stem(0)[2],.18);near(stem(0)[5],.18)
 game.s.yaw=-a+.04;frame()
 assert(dock().innerHTML.includes('Join both'),dock().innerHTML)
 game.kit.padBuild('place');frame()
 assert(!game.kit.placing)
 assert.equal(ops().length,before+1)
 assert.equal(ops().at(-1)[3][0],19)
 const placed=stem(0),snapshot=new Map(data)
 wasm.resetWorld();restore(snapshot);game.at(0,y-2);frame()
 for(let i=0;i<6;i++)near(stem(0)[i],placed[i])
}
console.log('Locked-height nudge, end pin, swing, two-post fit and reload passed')

// Seven stacked logs seen from the air, approaching a slightly wider
// opening between two corner posts, with the camera turned off square.
for(const [gap,mode] of [[3.31,'move'],[2.74,'move'],[4.5,'wide'],[2.44,'narrow'],[3.2,'lifted'],[3.15,'copy'],[3,'crossing'],[3.05,'walk']]){
 reset()
 game.pad.using=true
 const a=place(0)
 for(let i=1;i<7;i++){
  const b=place(0,0,.18+i*.36)
  game.forge.campEdit(...a,[0,...b,0,0,0,0,0,0],234)
 }
 for(const sign of [-1,1]){
  const x=sign*(gap/2+.17),post=place(x,1,0,2)
  const wall=place(x,2.67,.18)
  // A real perpendicular wall starts on the far face of the post.
  game.forge.campEdit(...wall,[3,Math.round(x*1000),Math.round((y+2.67)*1000),180,90,0,0],234)
  game.forge.campEdit(...post,[0,...wall,0,0,0,0,0,0],234)
 }
 if(mode==='crossing')place(0,1,0,2)
 const flight=mode!=='walk',copy=mode==='copy'
 Object.assign(game.s,{wings:flight,jump:flight?2:0,tilt:Math.atan2((flight?3.72:1.72)-1.26,2),yaw:0})
 frame()
 assert(copy?game.kit.beamKey('KeyC'):game.kit.padMove());frame()
 if(mode==='lifted')game.s.jump+=.94
 slide(.18,.63);game.s.yaw=.107;frame()
 const label=dock().innerHTML
 if(['wide','narrow'].includes(mode)){
  assert(!label.includes('Fit wall'));game.kit.padBuild('cancel');continue
 }
 assert(label.includes('Fit wall'),mode+' '+label)
 for(let i=0;i<7;i++){
  const [x1,y1,z1,x2,y2,z2]=stem(i)
  if(copy)continue
  near(Math.abs(x1),gap/2);near(Math.abs(x2),gap/2)
  near(y1,y+1);near(y2,y+1);near(z1,z2)
 }
 game.kit.padBuild('place');frame()
 assert.equal(ops().at(-1)[3][0],23)
 const snap=new Map(data)
 wasm.resetWorld();restore(snap);game.at(0,y-2);frame()
 if(copy)near(Math.abs(stem(0)[0]),1.5)
 const rows=Array.from({length:copy?18:mode==='crossing'?12:11},(_,i)=>stem(i)).filter(p=>Math.abs(p[1]-y-1)<.002&&Math.abs(p[4]-y-1)<.002&&Math.abs(p[0]-p[3])>1)
 assert.equal(rows.length,7,mode)
 near(Math.abs(rows[0][0]),gap/2)
 near(Math.max(...rows.map(p=>p[2])),2.34)
}
console.log('Seven-log wall fitted between both corners in flight, size tolerance and reload passed')

// A new wall kit can fill the opening directly, paid once and with no
// temporary wall or dangling joint left in the journal.
reset()
game.trials.materials=false
game.kit.reward(7)
for(const s of [-1,1])place(s*1.73,1,0,2)
game.s.tilt=Math.atan2(1.72,3)
game.$('makewallKit').onclick();frame()
assert.match(dock().innerHTML,/Fit wall/)
game.kit.padBuild('place');frame()
assert.equal(game.kit.logs,0)
assert(!game.kit.goods.beam)
assert.equal(ops().length,3)
assert.deepEqual(ops().at(-1)[3].slice(6),[7,2,0x70432a])
const built=new Map(data)
wasm.resetWorld();restore(built);game.at(0,y-2);frame()
near(Math.abs(stem(2)[0]),1.56)
near(stem(8)[2],2.34)
console.log('Crafted wall fitted and saved as one assembly between two posts')

// A connected return must stay put while a short stack meets one pillar.
for(const mode of ['left','right','far','blocked','off']){
 reset()
 game.pad.using=true
 const sign=mode==='right'?1:-1
 const bind=(a,b)=>game.forge.campEdit(...a,[0,...b,0,0,0,0,0,0],234)
 const root=place(0)
 for(let i=1;i<7;i++)bind(root,place(0,0,.18+.36*i))
 const corner=place(-sign*1.67,0,0,2)
 bind(root,corner)
 for(let i=0;i<7;i++){
  const side=place(-sign*1.67,-1.67,.18+.36*i)
  game.forge.campEdit(...side,[3,-sign*1670,Math.round((y-1.67)*1000),180+i*360,90,0,0],234)
  bind(corner,side)
 }
 place(sign*(mode==='far'?2.4:1.91),0,0,2)
 if(mode==='crossing')place(sign*1.66,0,0,2)
 frame()
 assert(game.kit.padMove(true));frame()
 if(mode==='off')game.kit.padBuild('snap')
 slide(sign*.1)
 const label=dock().innerHTML
 if(mode==='far'||mode==='off'||mode==='crossing'){
  assert(!label.includes('Fit ends'),mode)
  game.kit.padBuild('cancel')
  continue
 }
 assert(label.includes('Fit ends'),label)
 for(let i=0;i<7;i++){
  const p=stem(i)
  near(p[sign<0?0:3],sign*1.74)
  near(p[sign<0?3:0],-sign*1.4)
  near(p[2],.18+i*.36);near(p[2],p[5])
 }
 near(stem(7)[0],-sign*1.57)
 const before=ops().length
 game.kit.padBuild('place');frame()
 assert.equal(ops().length,before+1)
 assert.equal(ops().at(-1)[3][0],25)
 const snapshot=new Map(data)
 wasm.resetWorld();restore(snapshot);game.at(0,y-2);frame()
 for(let i=0;i<7;i++)near(stem(i)[sign<0?0:3],sign*1.74)
 near(stem(7)[0],-sign*1.57)
}
console.log('Nudged L closed the pillar gap on either end without moving the corner, saved and reloaded')

// One movement can cross a complete wall between display frames. Test on
// both sides, with uneven heading, tangent motion and a small withdrawal.
for(const sign of [-1,1]){
 reset()
 const post=place(0,sign*1.45)
 for(let i=1;i<6;i++){
  const next=place(0,sign*1.45,.18+i*.36)
  game.forge.campEdit(...post,[0,...next,0,0,0,0,0,0],234)
 }
 const root=place(0)
 game.forge.campEdit(...root,[3,0,y*1000,180,16,0,0],234)
 if(sign<0){game.at(0,y+2);game.s.yaw=Math.PI}
 game.s.tilt=Math.atan2(1.54,2)
 frame()
 assert(game.kit.padMove(true));frame()
 const move=(x,d)=>{
  const [a,b]=game.local()
  game.s.lon+=(x-a)/(6371000*Math.cos(33.31*Math.PI/180))
  game.s.lat+=(y+sign*(d-2)-b)/6371000
  frame()
 }
 move(0,1.94)
 assert.match(dock().innerHTML,/Against wall/)
 near(stem(0)[1],y+sign*1.09);near(stem(0)[4],stem(0)[1])
 move(.2,2.12)
 near(stem(0)[0],-1.3);near(stem(0)[1],y+sign*1.09)
 move(.2,1.89)
 near(stem(0)[1],y+sign*.86);near(stem(0)[4],stem(0)[1])
 game.kit.padBuild('place');frame()
 const edit=ops().at(-1)[3]
 assert.deepEqual(edit.slice(0,4),[3,200,y*1000+sign*860,180])
 near(edit[4]/(edit[7]||1),-16)
}
console.log('Wall sweep stops on the near side, slides along it and pulls away parallel')
// A recipe is still an inventory reservation. Never put references to a
// wall in the pack, or lift the furniture onto a wall as it approaches.
reset()
const wall=place(0,1.5)
for(let i=1;i<6;i++)game.forge.campEdit(...wall,[0,...place(0,1.5,.18+i*.36),0,0,0,0,0,0],234)
game.$('areaHome').onclick()
game.$('makedresser').onclick();frame()
assert.doesNotThrow(()=>JSON.stringify(game.kit.goods))
slide(0,1.7)
assert.match(dock().innerHTML,/Against wall/)
near(stem(0)[1],y+.97);near(stem(0)[2],0)
slide(.18,1.5)
near(stem(0)[1],y+.77);near(stem(0)[2],0)
assert.doesNotThrow(()=>JSON.stringify(game.kit.goods))
game.kit.padBuild('place');frame()
near(stem(6)[1],y+.77)
console.log('New dresser slides flush without climbing the stacked wall')

// The first frame after pickup can already be against two faces. Do not
// teleport back to the pickup pose, or eat the first pull away.
for(const sign of [-1,1]){
 reset()
 const id=place(0)
 place(0,1.5)
 const side=place(sign*2.5,1.25)
 assert(game.forge.campEdit(...side,[3,2500*sign,-30750,180,90,0,0],234))
 frame()
 const n=ops().length
 assert(game.kit.padMove(true));frame()
 for(const [x,d] of [[1.2,1.9],[1.4,2.1],[1.4,2.1]]){
  slide(sign*x,d)
  assert(game.kit.placing)
  near(stems[0]+1.5,sign*.82);near(stems[1],y+1.14)
  assert.equal(ops().length,n)
 }
 slide(sign*1.3,2)
 near(stems[0]+1.5,sign*.72);near(stems[1],y+1.04)
 game.kit.padBuild('place');frame()
 assert(!game.kit.placing)
 assert.deepEqual(ops().at(-1).slice(1,3),id)
 assert.deepEqual(ops().at(-1)[3].slice(0,4),[3,sign*720,-30960,180])
}
console.log('Both inside corners hold at contact and release on the first reverse input')

// Walking through loose wood collects the offcuts. Recording a fall
// during collection or page hide reconstructs the original pose arrays.
for(const group of [false,true]){
 reset()
 const scrap=place(4,-2)
 assert(game.forge.campEdit(...scrap,150,232))
 const a=place(0,0,.8)
 if(group){
  const b=place(0,0,1.16)
  assert(game.forge.campEdit(...b,[0,...a,0,0,0,0,0,0],234))
 }
 game.s.tilt=Math.atan2(1.72-.77,2)
 frame(.075)
 assert(game.kit.padMove());frame()
 assert.equal(game.kit.selectionView(),true)
 const n=ops().length
 slide(3.25)
 const ghost=stem(0)
 assert(ops().slice(n).some(op=>op[4]===234&&op[3][0]===6),'fall checkpoint missing')
 assert(ops().slice(n).some(op=>op[4]===232),'offcuts missing')
 game.leave()
 for(let i=0;i<30;i++){
  frame(.033)
  assert(game.kit.placing&&game.kit.selectionView())
  for(let j=0;j<6;j++)near(stems[j],ghost[j])
  if(group)assert.equal(stems[24],5)
 }
 slide(4)
 near(stems[0]+1.5,4)
 game.kit.padBuild('place');frame()
 assert.equal(game.kit.placing,false)
 assert.equal(ops().at(-1)[3][0],3)
 const saved=new Map(data),count=ops().length
 wasm.resetWorld();restore(saved);game.at(4,y-2);frame()
 near(stems[0]+1.5,4)
 if(group)near(stems[16]+1.5,4)
 assert.equal(ops().length,count)
}
console.log('Falling timber held through offcut collection, checkpoint, continued drag, placement and replay')

// A stripped tree derives its pose from the terrain. Snap scans used
// to replace that pose while the source was still in the player's hand.
reset()
assert(game.forge.campEdit(-150*512+22,-3200,322*1024,61))
for(let stage=1;stage<=3;stage++)assert(game.forge.campEdit(-2,-32,stage,62))
game.s.tilt=Math.atan2(1.64,2);frame()
assert(game.kit.padMove());frame()
slide(1);game.kit.padBuild('snap')
for(let i=0;i<6;i++){frame(.02);assert(game.kit.placing)}
game.kit.padBuild('cancel');frame()
assert.equal(game.kit.placing,false)
near(stems[0],-.5);assert.equal(ops().length,5)
console.log('Freshly stripped trunk survives support queries until it is let go')

// Free placement allows intersecting timber. Deletion still invalidates a grip.
reset()
const heldId=place(0)
place(4);frame()
assert(game.kit.padMove());frame()
tap('mode-Off');slide(4)
assert.doesNotMatch(dock().innerHTML,/overlap|Wood in the way/)
game.kit.padBuild('place');frame()
assert(!game.kit.placing)
assert.equal(ops().length,3)
const clipping=new Map(data)
wasm.resetWorld();restore(clipping);game.at(4,y-2);frame()
near(stems[0]+1.5,4);near(stems[16]+1.5,4)
reset()
const removedId=place(0);place(4);frame()
assert(game.kit.padMove());frame()
tap('mode-Off');slide(.5);near(stems[0]+1.5,.5)
assert(game.forge.campEdit(...removedId,[0],235))
frame()
assert(!game.kit.placing)
assert.equal(ops().length,3)
console.log('Intersecting wood replays and removal invalidates a grip')
