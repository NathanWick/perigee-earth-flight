// Village cabins, cartoon-town houses and farm buildings take blows like
// anything else, come down as one small edit, leave a heap, and come back.
import assert from 'node:assert/strict'
import {m,cityFixture} from './city-fixture.mjs'
m.seedPark()
const lib=cityFixture(true),{s,at,forge,collapse,local}=lib
const all=()=>Array.from({length:512},(_,i)=>collapse.house(i)).filter(Boolean),list=all()
const edits=()=>forge.history().filter(e=>e.op[4]===236)
const near=(b,x,y,r)=>Math.hypot(b.x-x,b.y-y)<r
assert(list.length>60,'buildings that can fall: '+list.length)
assert(list.every(b=>!b.lost&&b.height>.3&&b.w>.5&&b.d>.5&&b.kind))
const village=list.filter(b=>near(b,0,0,80)),towns=list.filter(b=>near(b,townland.lot.x,townland.lot.y,200)),farms=list.filter(b=>b.x>-122&&b.x<134&&b.y>72&&b.y<324)
assert(village.length>=14&&towns.length>=30&&farms.length>=8,'village, towns, farms '+[village.length,towns.length,farms.length])
assert(!list.some(b=>civic.plots.some(p=>p.type>=0&&near(b,p.x,p.y,4)&&b.w>20)),'a zoo habitat is not a house')

// A swing at the first wall seen from outside.
function wall(b){
 for(let k=0;k<72;k++){
  const a=k*Math.PI/36,c=Math.cos(a),n=Math.sin(a)
  for(let r=Math.hypot(b.w,b.d)/2+2;r>1;r-=.5){
   const x=b.x+c*r,y=b.y+n*r,z=m.terrainLevel(x,y)+1.6
   at(x,y,0,z-1.6)
   const o=collapse.aim([x,y,z],[-c,-n,0],2.4)
   if(o?.house===b.house)return {o,from:[x,y,z]}
  }
 }
}
let felled=0,tops=[]
const sample=[...village.slice(0,5),...towns.filter((_,i)=>i%4===0),...farms.slice(0,4)]
for(const b of sample){
 const hit=wall(b);if(!hit)continue
 const tool=b.kind.tool,part=5,holds=Math.round(Math.max(5,Math.min(24,3+b.height*.55+b.w*b.d*.02)))
 const before=edits().length;let n=0
 while(!collapse.house(b.house).lost&&n++<60)assert(collapse.strike({...hit.o},things.hit(tool)),'a blow counts')
 assert.equal(n,holds,b.kind.name+' of '+[b.w,b.d,b.height].map(v=>v.toFixed(1)))
 assert.equal(edits().length,before+1,'one entry')
 assert.equal(m.houseAt(...hit.o.point),0,'nothing solid is left of the wall')
 assert(!collapse.strike({...hit.o},things.hit(tool)),'down is down')
 let top=0
 for(let x=b.x-b.w/2;x<b.x+b.w/2;x+=.3)for(let y=b.y-b.d/2;y<b.y+b.d/2;y+=.3){
  const z=m.terrainLevel(x,y);top=Math.max(top,m.footing(x,y,z+4)-z)
 }
 tops.push(top);assert(top>.05&&top<2.6,'a heap one can climb '+top)
 felled++
}
assert(felled>=sample.length*.7,'only '+[felled,sample.length])
// The journal is a place and nothing else, replays to the same houses, and undo restores.
const lost=()=>all().filter(b=>b.lost).map(b=>b.house).join(),was=lost()
assert.equal(was.split(',').length,felled)
for(const {op} of edits()){assert.equal(op.length,5);assert.equal(op[3],0);assert(JSON.stringify(op).length<70)}
forge.resetExperiment();assert.equal(lost(),was,'replayed')
civic.sync('c7de00000000000000000000000000c1');civic.sync('');assert.equal(lost(),was,'towns laid out again')
forge.undo('remove');assert.equal(lost().split(',').length,felled-1,'undo brings back one')

// A truck at speed does it too, a slow one doesn't, and shared worlds stay whole.
const home=towns.find(b=>!collapse.house(b.house).lost&&wall(b)),w=wall(home).o.point
const ram=v=>{s.time+=1;collapse.ram(s,w[0],w[1],w[2]-1,Math.sign(home.x-w[0])*.01,Math.sign(home.y-w[1]),v,2400)}
ram(5);assert.equal(collapse.share?.('x')||0,0);assert(!collapse.house(home.house).lost)
for(let i=0;i<30&&!collapse.house(home.house).lost;i++)strikeRam()
function strikeRam(){s.time+=1;const [x,y]=wall(home)?.o.point||w,d=Math.hypot(home.x-x,home.y-y);collapse.ram(s,x,y,w[2],(home.x-x)/d,(home.y-y)/d,30,2400)}
assert(collapse.house(home.house).lost,'a fast truck wrecks a house')
console.log(list.length+' buildings of single members, '+felled+' knocked down, heaps up to '+Math.max(...tops).toFixed(1)+' m, '+edits().length+' entries')
