// Climb, vault and step down with the live walking solver, terrain and timber.
import assert from 'node:assert/strict'
import {game,wasm as m} from './timber-fixture.mjs'
const s=game.s,near=(a,b,e=.02,why='')=>assert(Math.abs(a-b)<e,why+' '+a+' is not '+b)
const eye=()=>{s.accumulator=0;const p=game.walkingView(s);return game.alpine.height(p)+p.h}
const spot=()=>game.alpine.local(s)
const place=(x,y,feet,yaw=0)=>{game.at(x,y);Object.assign(s,{walk:true,third:false,yaw,feet,jump:0,jv:0,v:0,east:0,north:0,stride:0,falling:false,wings:false,ducking:false,crouch:0,skid:0});parkour.stop(s);for(let i=0;i<12;i++)game.walkStep(s,{})}
// Returns the moves made. The lens never jumps, whatever the walker does.
function go(seconds,c,each){
 const moves=[];let last=eye(),was
 for(let i=0;i<seconds*120;i++){
  game.walkStep(s,{forward:0,side:0,...c})
  if(s.scramble&&s.scramble!==was){was=s.scramble;moves.push(was)}
  const now=eye()
  assert(Math.abs(now-last)<.13,'the lens jumped '+(now-last))
  last=now;if(each?.()===true)break
 }
 return moves
}
const F={forward:1},R={forward:1,boost:true}
// Placed blocks: one metre is climbed, two are a wall, a ladder of single
// steps is still walked.
const X=-20.5,Y=-62,G=m.elevation(X,Y)
const slab=(y,high,deep,x=X)=>{for(let i=-2;i<=2;i++)for(let j=0;j<deep;j++)for(let k=0;k<high;k++)assert(m.edit(Math.floor(x)+i,y+j,Math.round(G)+k,1))}
slab(Y,1,4);slab(Y,2,4,X-10)
place(X,Y-1.5)
let held=0,moves=go(1.5,F,()=>{
 if(!s.scramble)return
 const v=game.pose(),full=new Float32Array(m.memory.buffer,m.playerPose(),64)
 assert(full.every(Number.isFinite));assert.equal(full[48],1);assert.equal(v[23],1)
 // A planted hand stays on the edge while the body moves past it.
 if(s.scramble.t>.25&&s.scramble.t<.6){
  held++
  assert(full[54]>.8&&full[58]>.8,'both hands hold')
  near(game.alpine.height(s)+game.view(s).h+full[53],G+1+.045,.02,'left palm on the edge')
  near(spot()[1]+full[52],s.scramble.y+s.scramble.edge+.09,.02,'left palm stays put')
 }
})
assert.deepEqual(moves.map(a=>a.kind),['climb']);assert(held>10)
near(eye(),G+1+1.72);assert(spot()[1]>Y+.3&&!s.jump&&!s.scramble)
assert(moves[0].time<1.1,'a climb stays quick: '+moves[0].time)
place(X-10,Y-1.5);assert.equal(go(1.5,F).length,0);assert(spot()[1]<Y,'two metres is a wall')
// Backing or sidling into it does nothing new.
place(X,Y-1.5,undefined,Math.PI);assert.equal(go(1.2,{forward:-1}).length,0)
// Walking off the far side leaves a hand on the edge, and lands softly.
place(X,Y+2.4,G+1);let lowered=0,low=0
moves=go(1.6,F,()=>{if(s.lower){lowered++;game.pose();const p=new Float32Array(m.memory.buffer,m.playerPose(),64);assert(p[48]===1&&p.every(Number.isFinite))}low=Math.max(low,s.jump)})
assert.equal(moves.length,0);assert(lowered>15&&low>.6,[lowered,low]+'');assert(!s.lower&&!s.jump);near(eye(),m.footing(...spot(),eye()-1)+1.72,.03)
// A rail at waist height is vaulted without stopping on it, and a run keeps
// most of its speed. Crouched, or with the flight pack on, it stays shut.
const rail=y=>assert(game.forge.campEdit(0,0,[4,0,400,14,0x70432a,0,y*1000,Math.round((m.elevation(0,y)+1.1)*1000),0,0,0],234))
rail(-32)
for(const [c,back] of [[F,1.3],[R,6]]){
 place(0,-32-back);const at=spot()[1]
 moves=go(2,c,()=>{
  const a=s.scramble
  // Hips and boots pass above the rail, never through it.
  if(a&&a.go>a.edge-.14&&a.go<a.far+.14){
   assert(a.lift+.86>a.crest-a.feet+.12,'hips clear the rail '+a.lift)
   for(const b of parkour.limbs(s).boots)if(a.go+b[0]>a.edge-.1&&a.go+b[0]<a.far+.1)assert(a.lift+1.72+b[2]>a.crest-a.feet+.05,'boots clear the rail '+b)
  }
  return spot()[1]>-31&&!a
 })
 assert(moves[0].time>.6,'a vault takes its time '+moves[0].time)
 assert.deepEqual(moves.map(a=>a.kind),['vault'],c.boost?'run':'walk')
 assert(spot()[1]>-31.3);near(eye(),m.footing(...spot(),eye()-1)+1.72,.12);assert(s.v>(c===F?2.5:5),'speed after the vault '+s.v)
}
place(0,-33.3);s.ducking=true;for(let i=0;i<60;i++)game.walkStep(s,{});assert.equal(go(1,F).length,0);s.ducking=false;s.crouch=0 // goes under it
// Flight cuts in halfway without losing height.
place(0,-33.3);while(!(s.scramble?.t>.5))game.walkStep(s,F)
const z=eye();s.wings=true;s.jv=2;game.walkStep(s,{lift:1});assert(!s.scramble);near(eye(),z,.1);s.wings=false
// A log on the ground is thicker than a step. A roof over it keeps it shut.
const log=y=>assert(game.forge.campEdit(0,0,[4,0,400,34,0x70432a,14000,y*1000,Math.round((m.elevation(14,y)+.34)*1000),0,0,0],234))
log(-32);place(14,-33.4);moves=go(1.8,F);assert.equal(moves.length,1);assert(spot()[1]>-31)
// Boulders carry the walker instead of letting them pass through.
let stone
for(let x=-300;x<300&&!stone;x+=14)for(let y=-300;y<300&&!stone;y+=14){
 const v=new Float32Array(m.memory.buffer,m.contactSites(x,y,0),8*768+1)
 for(let i=1;i<=8*v[0];i+=8)if(v[i]===3&&v[i+6]>.5&&!m.petTrunk(v[i+3],v[i+4],3)){stone=[...v.slice(i,i+8)];break}
}
place(stone[3],stone[4]-stone[7]-.6);let top=-9
go(1.3,F,()=>{top=Math.max(top,(s.feet??game.alpine.height(s))-stone[5])})
assert(top>stone[6]*.85,'rose '+top+' over a stone '+stone[6])
// Saves hold plain values only, so a move in progress never reaches one.
place(X,Y-1.2);while(!s.scramble)game.walkStep(s,F)
assert.equal(typeof s.scramble,'object')
console.log('Climbed 1 m, refused 2 m, stepped down with a hand on the edge, vaulted walking and running, and stood on a stone')
