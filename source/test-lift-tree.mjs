// Pick up a whole felled tree, walk with it, turn it and set it down at every
// stage of trimming. Its shape, stump and saved history must survive the trip.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {game,cut,frame,draw,stems,restore,wasm,data} from './timber-fixture.mjs'
const log=()=>JSON.parse(data.get('pg10:solo'))
const reload=()=>{restore(new Map(data));game.at(-10,5.8);frame(.05);draw()}
const row=()=>Array.from(stems.slice(0,16))
const length=p=>Math.hypot(p[0]-p[3],p[1]-p[4],p[2]-p[5])
const settle=()=>{for(let i=0;i<20;i++)frame(.05);draw()}
const close=(a,b,e,note)=>assert(Math.abs(a-b)<e,note+' '+a+' '+b)
function approach(f=.61){
 const p=row(),x=p[0]+f*(p[3]-p[0]),y=p[1]+f*(p[4]-p[1]),len=Math.hypot(p[3]-p[0],p[4]-p[1])
 let u=(p[4]-p[1])/len,v=-(p[3]-p[0])/len
 // From the other side when a village roof is over this one.
 if(wasm.elevation(x+1.9*u,y+1.9*v)>wasm.terrainLevel(x,y)+1){u=-u;v=-v}
 game.at(x+1.9*u,y+1.9*v);game.s.yaw=Math.atan2(-u,-v);game.s.tilt=.54;frame(.02);draw()
}
game.at(-10,5.8)
for(let i=game.kit.target.need;i--;){assert(cut());frame(.25);frame(.32)}
assert(!game.kit.beamKey('KeyF'),'a falling tree is not in anybody’s hands yet')
frame(2);draw()
const felled=row(),span=length(felled),stump=wasm.cutHeight(-10,8)
assert.equal(felled[8],0)

// Any tool may pick it up. Nothing is saved until it is set down.
approach();assert(game.kit.canMove);assert.equal(game.kit.liftable,'Felled tree')
let before=log().length
assert(game.kit.beamKey('KeyF'));assert(game.kit.hauling&&game.kit.placing)
settle()
assert.equal(log().length,before,'a lift alone is not journalled')
let held=row()
close(length(held),span,.01,'length in hand')
assert.equal(held[8],0,'branches stay on')
assert.deepEqual(held.slice(9,14),felled.slice(9,14),'same root, height and identity')
// The trunk is at the waist just ahead, not left on the ground.
const near=p=>{let best=[9];for(let i=0;i<=200;i++){const q=[0,1,2].map(j=>p[j]+(p[j+3]-p[j])*i/200),[x,y]=game.local(),d=Math.hypot(q[0]-x,q[1]-y);if(d<best[0])best=[d,q[2]]}return best}
let [gap,height]=near(held),feet=wasm.elevation(...game.local())
assert(gap>.4&&gap<1.1,'at arm’s length '+gap);assert(height-feet>.9&&height-feet<2.4,'waist high '+(height-feet))
// Back lets it drop from the arms. It does not return to where it fell.
assert(game.kit.beamKey('Backspace'));assert(!game.kit.hauling);assert.equal(game.notice,'Let go')
frame(.05);draw();assert(row()[2]>wasm.terrainLevel(row()[0],row()[1])+row()[6]+.05,'still falling')
settle();const dropped=row()
assert(Math.hypot(dropped[0]-held[0],dropped[1]-held[1])<.05,'straight down')
close(length(dropped),span,.01,'length after the drop');assert.equal(log().length,before+1)
// Walking or boarding something, it goes on in the same direction.
for(const leave of ['back','ride']){
 approach();assert(game.kit.beamKey('KeyF'));settle()
 let [x,y]=game.local()
 for(let i=0;i<20;i++){x-=.2;game.at(x,y);Object.assign(game.s,{east:-4,north:0});frame(.05)}
 draw();const p=row()
 if(leave==='back')assert(game.kit.beamKey('Backspace'))
 else{game.s.rover={};frame(.05);game.s.rover=null}
 assert(!game.kit.hauling,leave);game.s.east=0;settle()
 const q=row();assert(p[0]-q[0]>.5&&p[0]-q[0]<4.2&&Math.abs(q[1]-p[1])<.4,leave+' '+(p[0]-q[0]))
}
before=log().length

// Walk 40 m with it, turn it, set it down.
approach();assert(game.kit.beamKey('KeyF'));settle()
const [ax,ay]=game.local()
for(let i=1;i<=40;i++){game.at(ax-i,ay);frame(.05)}
draw();held=row();close(length(held),span,.01,'length on the move')
const bearing=p=>Math.atan2(p[4]-p[1],p[3]-p[0]),b0=bearing(held)
assert(game.kit.beamKey('KeyX'));settle()
close(Math.abs(Math.atan2(Math.sin(bearing(row())-b0),Math.cos(bearing(row())-b0))),Math.PI/2,.05,'quarter turn')
assert(game.kit.beamKey('KeyF'),game.notice);assert(!game.kit.hauling)
settle()
const moved=row(),last=log().at(-1)
assert.equal(log().length,before+1);assert.equal(last[4],234);assert.equal(last[3][0],32)
assert(Math.hypot(moved[0]-felled[0],moved[1]-felled[1])>30)
close(length(moved),span,.01,'length after landing')
assert.deepEqual(moved.slice(9,14),felled.slice(9,14))
for(let i=1;i<20;i++){
 const [x,y,z]=[0,1,2].map(j=>moved[j]+(moved[j+3]-moved[j])*i/20)
 assert(z>wasm.terrainLevel(x,y)+moved[6]-.02,'trunk rests on the ground')
}
close(wasm.cutHeight(-10,8),stump,1e-6,'the stump stays')
// The world file and the co-op server both accept the move.
const vault=read('public/world-vault.js','utf8')
const valid=Function(vault.slice(vault.indexOf(' function validEdit('),vault.indexOf(' function unpack('))+';return validEdit')()
assert(valid(last));assert(!valid([...last.slice(0,3),[32,1,2,99999],234]))
const server=read('worker/session.js','utf8'),from=server.indexOf('const join='),rule=server.slice(from,server.indexOf('if(edit.length!==5',from))
const accepts=Function('x','y','z','m',rule+';return join')
assert(accepts(...last.slice(1)));assert(!accepts(last[1],last[2],[32,1,2,99999],234))
reload();game.at(ax-40,ay);frame(.05);draw()
moved.forEach((v,i)=>close(row()[i],v,.002,'reload '+i))

// Trim it where it lies. Carry it again between passes.
for(let stage=1;stage<=3;stage++){
 approach();assert(game.kit.target?.wood,'aim after move '+stage)
 assert(cut());frame(.24);frame(.32);draw();settle()
 assert.equal(row()[8],stage);assert.equal(log().filter(e=>e[4]===62).length,stage)
 close(length(row()),span,.01,'length trimmed '+stage)
 if(stage===3)break
 approach();assert(game.kit.padMove());settle();assert.equal(row()[8],stage)
 const [x,y]=game.local()
 // Village walls and posts refuse a tree. It stays in hand until it fits.
 for(let i=1;i<=30&&game.kit.hauling;i++){
  game.at(x-i,y-i);frame(.05)
  if(i>4){const n=log().length;game.kit.padMove();if(game.kit.hauling){assert.match(game.notice,/in the way/);assert.equal(log().length,n)}}
 }
 assert(!game.kit.hauling,game.notice);settle()
 const at=row(),[u,v]=game.local();reload();game.at(u,v);frame(.05);draw()
 at.forEach((n,i)=>close(row()[i],n,.002,'trimmed reload'))
}
// The bare stem goes on to the usual timber tools from its new place.
const bare=row();approach()
assert(game.kit.beamKey('KeyF'));assert(game.kit.goods.beam)
close(game.kit.goods.beam.len,span,.02,'stem length')
assert(Math.hypot(bare[0]-felled[0],bare[1]-felled[1])>25)
console.log('Whole tree: lift, cancel, walk, turn, set down, trim, reload and strip OK')
