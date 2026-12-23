import assert from 'node:assert/strict'
import {game,frame,stems,data,restore,wasm} from './timber-fixture.mjs'
const y=-32
const dock=()=>game.tools
const tap=key=>{dock().onclick({target:{closest:()=>({dataset:{key}})}});frame()}
const close=(a,b)=>assert(Math.abs(a-b)<.002,`${a} vs ${b}`)
const at=(x=0,d=3)=>{
 wasm.resetWorld();restore(new Map())
 game.at(x,y-d);game.s.feet=0;game.s.tilt=0;game.trials.materials=true
}
const place=(x,kind=2,z=0,len=300,yaw=0)=>assert(game.forge.campEdit(0,0,[4,kind,len,18,0x70432a,x*1000,y*1000,Math.round(z*1000),yaw,0,0],234))
function point(x,z){
 game.kit.buildPointer(x/(3*1.235),(z-1.72)/(3*1.235))
 frame()
}
const label=re=>assert.match(dock().innerHTML,re)
at(-.8,2)
place(0,0,.18,300,22)
game.s.tilt=Math.atan2(1.54,2.32);frame()
assert(game.kit.padMove());frame()
close((stems[0]+stems[3])/2,-.8);close(stems[1],stems[4])
for(const key of ['post','upright','post','upright']){
 tap('KeyR');tap(key)
 assert(!game.kit.adjusting&&game.kit.placing)
 close(Math.abs(stems[5]-stems[2]),key==='post'?3:0)
 const start=stems[0]
 game.s.yaw+=.12;frame()
 assert(Math.abs(stems[0]-start)>.15)
}
tap('face')
const {yaw}=game.s
close((stems[3]-stems[0])*Math.sin(yaw)+(stems[4]-stems[1])*Math.cos(yaw),0)
close((.8+(stems[3]+stems[0])/2)*Math.cos(yaw)-(2-y+(stems[4]+stems[1])/2)*Math.sin(yaw),0)
assert(!game.kit.adjusting)
{
 // Back lets go of the piece where it is, once.
 const [x,z]=[stems[0],stems[1]]
 tap('cancel');assert(!game.kit.placing)
 assert.equal(JSON.parse(data.get('pg10:solo')).length,2)
 assert(Math.hypot(stems[0]-x,stems[1]-z)<.3)
}
console.log('Off-axis lift, stand, lay flat, re-centre, drag and let go passed')
at()
place(-1.67);place(1.67);frame()
tap('build')
point(1.22,1.32);label(/Between posts/)
close(stems[2],1.32);close(Math.abs(stems[0]-stems[3]),3)
point(1.91,1.32);label(/Aim between posts/)
assert(!dock().innerHTML.includes('Fit both'))
point(-1.31,1.54);label(/Fit both/)
close(stems[2],1.54)
tap('mode-Off');assert(!dock().innerHTML.includes('Fit both'))
tap('mode-Auto');label(/Fit both/)
tap('KeyF')
assert.equal(JSON.parse(data.get('pg10:solo')).at(-1)[3][0],18)
console.log('Pointer enters and leaves opening, both ends match the preview')
for(const reversed of [false,true]){
 at()
 if(!reversed)place(.72,2,0,135)
 else assert(game.forge.campEdit(0,0,[4,0,135,17,0x70432a,720,y*1000,675,0,-90,0],234))
 frame();tap('build');tap('form-Post')
 point(.72,.6);label(/Side face/)
 close(stems[2],0);close(Math.hypot(stems[0]-.72,stems[1]-y),.17+stems[6])
 point(.72,1.35);label(/Top face/)
 close(stems[0],.72);close(stems[1],y);close(stems[2],1.35);close(stems[5],4.35)
 tap('joinPlace')
 const saved=new Map(data)
 wasm.resetWorld();restore(saved);game.at(.72,y-2);game.s.tilt=0;frame()
 assert.equal(game.kit.target.wood.group.size,2)
 close(stems[16+2],1.35);close(stems[16+5],4.35)
}
console.log('Side and top targets for upright and reversed posts, join and replay passed')
// A second upright carried from the ground should be able to use the rim
// of a post above eye level, then release immediately on leaving it.
at(0,2)
place(.91);place(0,0,.18)
game.s.tilt=Math.atan2(1.54,2);frame()
assert(game.kit.padMove());frame()
game.kit.padBuild('stand')
game.s.tilt=0;frame()
game.kit.buildPointer(.91/(2*1.235),(2.92-1.72)/(2*1.235));frame()
label(/Top face/);close(stems[2],3);close(stems[5],6)
game.kit.buildPointer(0,0);frame()
assert(!dock().innerHTML.includes('Top face'))
game.kit.padBuild('cancel');frame()
// Check a flat sawn plank with separate top and side faces.
at()
place(0,1,.65);frame();tap('build')
point(.32,.65);label(/Side face/);close(stems[1],y-.36)
point(.32,.715);label(/Top face/);close(stems[2],.715+stems[6])
console.log('High post rim, release and plank face selection passed')

// A carried upright should continue the picked axis on both the cap and
// side, even when the target was made by turning a log upside down.
for(const reversed of [false,true]){
 at()
 const angle=20*Math.PI/180,L=1.5
 const dx=L*Math.sin(angle),dz=L*Math.cos(angle)
 assert(game.forge.campEdit(0,0,[4,0,150,17,0x70432a,
  Math.round(dx*500),y*1000,Math.round(dz*500),0,reversed?-110:70,0],234))
 frame();tap('build');tap('form-Post')
 point(dx/2,dz/2);label(/Side face/)
 close(stems[3]-stems[0],2*dx);close(stems[5]-stems[2],2*dz)
 point(dx,dz);label(/Top face/)
 close(stems[0],dx);close(stems[2],dz)
 close(stems[3],3*dx);close(stems[5],3*dz)
 tap('joinPlace')
 const saved=new Map(data)
 wasm.resetWorld();restore(saved);game.at(0,y-3);frame()
 close(stems[16+3],3*dx);close(stems[16+5],3*dz)
}
console.log('Leaning and reversed post axes continue through the side and cap, including replay')

// A lock can arrive between pickup and the next frame. Do not rely on
// rendering, dropping the rail or adopting it into a second journal edit.
at()
place(-1.67);place(1.67);place(0,0,.18)
game.s.tilt=Math.atan2(1.54,3);frame()
assert(game.kit.padMove())
game.kit.padBuild('adjust')
assert(game.kit.postLocked,'R3 on first grip must lock both posts')
game.kit.padBuild('up');frame()
assert(stems[2]>.26)
game.kit.padBuild('place');frame()
assert.equal(JSON.parse(data.get('pg10:solo')).length,4)
const firstHold=new Map(data)
wasm.resetWorld();restore(firstHold);game.at(0,y-3);game.s.tilt=Math.atan2(1.44,3);frame()
assert.equal(game.kit.target.wood.group.size,3)
console.log('First-grip lock, raise, place and replay passed')

at()
place(0,0,.18)
game.s.third=true;game.s.tilt=Math.atan2(1.54,3);frame()
assert(game.kit.padMove(true))
const lens=()=>{
 const p=frame()
 game.kit.buildView(p,1.4)
 assert.equal(p.buildThird,false)
 return p.buildLens
}
assert(lens()<1)
game.s.tilt=-1
assert(lens()>1)
game.kit.padBuild('cancel')
assert.equal(game.kit.selectionView(),undefined)
assert(game.s.third)
console.log('Nudge focuses the floor, opens up for ceilings and preserves third person')

at()
place(-1.67);place(1.67);place(5.01);place(0,0,.18)
game.s.tilt=Math.atan2(1.54,3);frame()
assert(game.kit.padMove());frame()
const center=()=>.5*(stems[0]+stems[3])
close(center(),0)
assert(game.kit.cycleSnap(1));frame();frame()
close(center(),3.34)
assert(game.kit.cycleSnap(-1));frame()
close(center(),0)
console.log('Two adjacent openings can be selected in either direction without regripping')
