// Whatever comes down on the ground is one dated record. Every tree, bush and
// blade of grass under it works out from the date what is left of it.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
m.standOn(1)
const X=3736,Y=652
const sites=()=>new Float32Array(m.memory.buffer,m.standSites(),16*4096)
// Trees of the dense and the canopy layer around the place, as the card gets them.
function stand(x=X,y=Y,span=1){
 const list=[]
 for(const [layer,side] of [[0,160],[1,320]])for(let i=-span;i<=span;i++)for(let j=-span;j<=span;j++){
  const a=Math.floor(x/side)+i,b=Math.floor(y/side)+j,n=m.standFill(layer,a,b),v=sites()
  for(let k=0;k<n;k++)list.push({x:a*side+v[16*k],y:b*side+v[16*k+1],h:v[16*k+3],turn:v[16*k+7],lies:v[16*k+12]>=4,leafy:v[16*k+13]})
 }
 return list
}
const inside=(t,r=40)=>Math.hypot(t.x-X,t.y-Y)<r
const day=d=>m.natureDate(d)
day(1000)
const before=stand(),there=before.filter(t=>inside(t))
assert(there.length>20,'a wood to walk through: '+there.length)
assert(before.every(t=>!t.lies))
const room=m.treeRoom(),revision=m.worldRevision()
m.giantStep(X-39,Y,0,1,1)
assert.equal(m.treeRoom(),room,'no tree is written down')
assert.equal(m.worldRevision(),revision,'and the ground stays as it is')
// On the day itself all of them lie there at full size, away from the foot.
let now=stand(),down=now.filter(t=>inside(t))
assert.equal(down.length,there.length);assert(down.every(t=>t.lies))
for(const t of down){const old=there.find(o=>Math.hypot(o.x-t.x,o.y-t.y)<.01);assert(Math.abs(old.h-t.h)<.02*old.h,old.h+' became '+t.h)}
const away=down.filter(t=>Math.cos(t.turn)*(t.x-X+39)*.35+Math.sin(t.turn)*(t.y-Y)>0)
assert(away.length>.85*down.length,'they fall outward')
for(const t of down)assert(!m.findTree(t.x,t.y,0,m.elevation(t.x,t.y),0)||Math.hypot(t.x-X,t.y-Y)>90,'nothing to chop')
const far=now.filter(t=>Math.hypot(t.x-X,t.y-Y)>260)
assert(far.length&&far.every(t=>!t.lies),'trees beside the foot stand')
// Weeks later the wood is gone, and seedlings come up one after another.
const count=d=>{day(d);const l=stand().filter(t=>inside(t));return [l.filter(t=>t.lies).length,l.filter(t=>!t.lies).length,Math.max(0,...l.filter(t=>!t.lies).map(t=>t.h))]}
const [l0,s0]=count(1008);assert.equal(l0,there.length);assert.equal(s0,0)
const [l1,s1]=count(1028);assert(l1>0&&l1<there.length,'some have rotted: '+l1);assert(s1>0&&s1<there.length)
const [l2,s2,h2]=count(1080);assert.equal(l2,0);assert(s2>.95*there.length&&h2<3,'seedlings: '+[s2,h2])
const [,s3,h3]=count(1080+3652);assert(s3>.95*there.length&&h3>4,'a young wood: '+[s3,h3])
// A second step on the young wood lays down young trees.
day(1100);m.giantStep(X-39,Y,0,1,1)
const young=stand().filter(t=>inside(t));assert(young.every(t=>t.lies&&t.h<3))
// Two feet on one place on one day: the first one decides.
m.resetWorld();day(1000)
m.giantStep(X-39,Y,0,1,1);const once=stand().filter(t=>inside(t));m.giantStep(X-20,Y+8,1,1,1)
const twice=stand().filter(t=>inside(t))
assert(once.every((t,i)=>t.turn===twice[i].turn&&t.h===twice[i].h))
// Grass and bushes come back sooner than trees.
m.resetWorld();day(1000)
const bushes=()=>{let n=0;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)n+=m.standFill(4,Math.floor(X/36)+i,Math.floor(Y/36)+j);return n}
const green=bushes();assert(green>10)
m.pressDown(X,Y,120);assert.equal(bushes(),0);assert(stand().filter(t=>inside(t)).every(t=>t.lies),'a fist does the same')
day(1050);assert(bushes()>.5*green,'bushes are back: '+bushes()+' of '+green)
// Ground cleared from high above: one stroke for thousands of trees, no wood left.
m.resetWorld();day(1000)
const all=stand(X,Y,6),t0=performance.now()
assert(m.edit(X,Y,900,47));m.fireDate(1000)
const stroke=performance.now()-t0,left=stand(X,Y,6),gone=all.length-left.length
assert(gone>3000&&left.every(t=>Math.hypot(t.x-X,t.y-Y)>=899),gone+' trees cleared')
assert(stroke<80,'one stroke took '+stroke)
assert.equal(m.treeRoom(),room);assert(m.brushRoom()>98000)
day(1090);assert(stand(X,Y,6).length>.95*all.length,'the wood grows again')
// The same stroke without a date is an old clearing. It stays one.
m.resetWorld();day(1000);m.edit(X,Y,90,47);day(9000)
assert.equal(stand().filter(t=>inside(t)).length,0)
// What burnt and then came down is dead wood, and a step after a clearing finds nothing.
m.resetWorld();day(1000);m.edit(X,Y,120,48);day(1010);m.giantStep(X-39,Y,0,1,1)
const coal=stand().filter(t=>inside(t));assert(coal.length&&coal.every(t=>t.lies&&t.leafy<0))
m.resetWorld();day(1000);m.edit(X,Y,120,47);m.fireDate(1000);day(1001);m.giantStep(X-39,Y,0,1,1)
assert.equal(stand().filter(t=>inside(t)).length,0)
m.resetWorld();assert.equal(stand().filter(t=>t.lies).length,0)
// A long walk stays cheap.
let slow=0
for(let i=0;i<5000;i++){const t=performance.now();m.giantStep(X+(i%70)*270,Y+Math.floor(i/70)*160,i,1,1);slow=Math.max(slow,performance.now()-t)}
const t1=performance.now();for(let i=0;i<20;i++)stand();const fill=(performance.now()-t1)/20
console.log('Pressed, rotten, sprouting and grown again passed',{trees:there.length,cleared:gone,stroke:+stroke.toFixed(1),slowestStep:+slow.toFixed(2),eighteenSquares:+fill.toFixed(1)})
// The wind of an explosion is one more record: near trees fall away from it,
// farther ones fall here and there, wither where they stand, or get away with it.
m.resetWorld();day(1000)
const R=60,wide=()=>stand(X,Y,4),far0=wide()
const ring=(list,a,b)=>list.filter(t=>{const d=Math.hypot(t.x-X,t.y-Y)/R;return d>=a&&d<b})
const room2=m.treeRoom()
assert(m.edit(X,Y,R,44));assert(m.blowDown(X,Y,R,1000));assert.equal(m.treeRoom(),room2)
const hit=wide(),share=(a,b)=>ring(hit,a,b).filter(t=>t.lies).length/ring(hit,a,b).length
assert.equal(ring(hit,2,7.6).length,ring(far0,2,7.6).length,'no tree is lost')
const shares=[share(1.9,2.4),share(2.6,4),share(4,5.2),share(6.3,8)]
assert(shares[0]>.9&&shares[1]<shares[0]&&shares[2]<shares[1]&&shares[2]>0&&shares[3]===0,'fewer fall farther out: '+shares)
for(const t of hit.filter(t=>t.lies))assert(Math.cos(t.turn)*(t.x-X)+Math.sin(t.turn)*(t.y-Y)>.9*Math.hypot(t.x-X,t.y-Y),'away from the blast')
day(1070);const later=wide(),was=new Map(far0.map(t=>[t.x+','+t.y,t.leafy<0]))
// Trees die of old age meanwhile, a few in a hundred at any time.
const newly=(a,b)=>ring(later,a,b).filter(t=>t.leafy<0&&!was.get(t.x+','+t.y)).length,dead=newly(3,6)
assert.equal(ring(later,2,7).filter(t=>t.lies).length,0,'the wood has rotted')
assert(dead>10,'some wither: '+dead);assert(newly(7.1,8.5)<.02*ring(later,7.1,8.5).length+2,'none beyond its reach')
day(1000+30*365);const again=wide()
assert(ring(again,2,7).length>.97*ring(far0,2,7).length&&ring(again,2,7).every(t=>!t.lies),'and the forest is back')
// Fire over felled trees chars them where they lie.
m.resetWorld();day(1000);m.edit(X,Y,R,44);m.blowDown(X,Y,R,1000);const n0=ring(wide(),2,3).filter(t=>t.lies).length
m.edit(X,Y,R*3.2|0,48);m.fireDate(1000)
const coals=ring(wide(),2,3).filter(t=>t.lies);assert.equal(coals.length,n0);assert(coals.every(t=>t.leafy<0))
// Far off nothing notices, and a second blast finds the first one's trees down.
m.resetWorld();day(1000);m.blowDown(X,Y,R,1000);const first=wide().filter(t=>t.lies);m.blowDown(X+500,Y,R,1000)
const both=new Map(wide().map(t=>[t.x+','+t.y,t]));assert(first.every(t=>both.get(t.x+','+t.y)?.lies&&both.get(t.x+','+t.y).turn===t.turn))
console.log('Blown down passed',{felled:hit.filter(t=>t.lies).length,shares:shares.map(v=>+v.toFixed(2)),withered:dead})
