// Cut doorways in different walls, hang doors in them and work the doors
// through the ordinary keys, journal and walking collision.
import assert from 'node:assert/strict'
import {game as first,frame as step,stems,restore,wasm,c,data} from './timber-fixture.mjs'
let game=first
const reload=async snapshot=>{restore(snapshot);({game}=await import('./timber-fixture.mjs'))}
const names=game.joinery.recipes.map(r=>r[0]),geo=game.joinery
const kind=key=>names.indexOf(key)+1
const near=(a,b,e=.002)=>assert(Math.abs(a-b)<=e,a+' vs '+b)
function put(...args){assert(game.forge.campEdit(0,0,args,234))}
const ghost=()=>{
 const list=[]
 for(let i=0;stems[16*i+8]===5;i++)list.push(Array.from(stems.slice(16*i,16*i+13)))
 return list
}
function stand(x,y,yaw,tilt=.1,dt=.02){game.s.feet=undefined;game.s.jump=0;game.at(x,y);game.s.yaw=yaw;game.s.tilt=tilt;step(dt)}
const rad=Math.PI/180
// Local wall coordinates, with -y on the builder's side.
const spot=(w,a,d)=>[w.x+a*Math.cos(w.yaw*rad)+d*Math.sin(w.yaw*rad),w.y-a*Math.sin(w.yaw*rad)+d*Math.cos(w.yaw*rad)]
function kit(x,y,yaw){
 const z=wasm.elevation(x,y)
 put(4,kind('wallKit'),300,24,0x70432a,Math.round(x*1000),Math.round(y*1000),Math.round(z*1000),yaw,0,0)
 return {x,y,yaw,z}
}
function rows(x,y,yaw,n,plank){
 const z=wasm.elevation(x,y),h=plank?.1:.18
 for(let i=0;i<n;i++)put(4,plank?1:0,320,plank?10:18,0x70432a,Math.round(x*1000),Math.round(y*1000),Math.round((z+h+2*h*i)*1000),yaw,0,plank?90:0)
 // Join the courses before gravity acts on them.
 const w={x,y,yaw,z},ids=[]
 stand(...spot(w,.3,-2),yaw*rad,0,0)
 for(let i=0;i<n;i++){
  game.s.tilt=Math.atan2(1.72-(h+2*h*i),2);step(0)
  ids.push(game.kit.target.wood.ids)
 }
 for(let i=1;i<n;i++)assert(game.forge.campEdit(...ids[0],[0,...ids[i],0,0,0,0,0,0],234)&&game.forge.campEdit(...ids[i-1],[0,...ids[i],0,0,0,0,0,0],234))
 return w
}
function cut(w){
 stand(...spot(w,.2,-2.8),w.yaw*rad)
 assert(game.kit.target?.wood,'aim at the wall')
 game.kit.padBuild('house');step(.02);game.kit.padBuild('join');step(.1)
}
function carryDoor(){game.kit.reward(3);game.$('makedoor').onclick();step(.02)}
function hang(w){
 stand(...spot(w,.15,-2.6),w.yaw*rad);carryDoor()
 const poses=ghost()
 assert.equal(poses.length,14,'fitted door '+w.yaw)
 assert(game.tools.innerHTML.includes('Fits the doorway'))
 game.kit.beamKey('KeyF');step(.1)
 assert(!game.kit.placing)
 return poses
}
function sizes(w,poses){
 const u=[Math.cos(w.yaw*rad),-Math.sin(w.yaw*rad),0],v=[-u[1],u[0],0]
 const reach=n=>{
  let lo=Infinity,hi=-Infinity
  for(const p of poses){const b=geo.bounds(p),a=geo.dot(geo.sub(b.center,[w.x,w.y,w.z]),n),r=b.extent(n);lo=Math.min(lo,a-r);hi=Math.max(hi,a+r)}
  return [lo,hi]
 }
 return {along:reach(u),up:reach([0,0,1]),mid:geo.dot(geo.sub(geo.mid(poses[0]),[w.x,w.y,w.z]),v)}
}

// The recipe saved by every earlier build keeps its exact twelve parts.
{
 const p=geo.pattern(4,3,.24,0x70432a)
 assert.equal(p.length,12)
 near(p[0][5],2.32,1e-9);near(p[1][0]-p[0][0]+.16,1.53,1e-9);near(p[2][5],2.2,1e-9)
 assert.equal(geo.fittedDoor(3,.24),undefined)
}
wasm.resetWorld();await reload(new Map())
const cases=[
 ['log wall kit',kit(-10,0,0),2.16],
 ['turned log wall',kit(-20,0,37),2.16],
 ['eight course wall',rows(-50,-50,90,8),2.52],
 ['sawn plank wall',rows(-30,-55,-20,13,true),2.4]
]
for(const [name,w,height] of cases){
 cut(w)
 const size=sizes(w,hang(w))
 assert(Math.abs(size.mid)<.004,name+' sits in the wall')
 near((size.along[0]+size.along[1])/2,0,.02)
 near(size.along[1]-size.along[0],1.53,.012)
 assert(size.up[1]<=height+.006&&size.up[1]>height-.03,name+' top '+size.up[1])
 assert(size.up[0]>-.02&&size.up[0]<.12,name+' foot '+size.up[0])
 console.log(name,'door fits')
}
// Work a door with no careful aim, from both sides. It opens away from the
// walker, clears the path, and comes back to exactly the same place.
const leafAt=w=>{
 const t=[...doorParts(w)]
 return t.filter(u=>u.hinge).map(u=>u.pose.slice(0,6))
}
function doorParts(w){
 stand(...spot(w,0,-1.9),w.yaw*rad,.35)
 let t=game.kit.target?.wood
 for(let a=-.5;a<=.5&&t?.item?.key!=='door';a+=.05){game.s.yaw=w.yaw*rad+a;step(.01);t=game.kit.target?.wood}
 assert.equal(t?.item?.key,'door')
 return t.item.list
}
const sideOf=(w,p)=>(p[0]-w.x)*Math.sin(w.yaw*rad)+(p[1]-w.y)*Math.cos(w.yaw*rad)
for(const [name,w] of cases)for(const d of [-1.2,1.2]){
 const parts=doorParts(w),closed=parts.map(u=>u.pose.slice(0,6)),hinge=parts[5].hinge
 const yaw=w.yaw*rad+(d>0?Math.PI:0)
 stand(...spot(w,.2,d),yaw+.5,-.6)
 assert(game.kit.beamKey('Enter'),name+' '+d)
 assert(hinge.open)
 // The glove is on this side's pull while the leaf starts to move.
 step(.12)
 const p=game.view(game.s);game.kit.buildView(p,1.6)
 assert(p.useReach>.95,'reach '+p.useReach)
 const [hx,hy]=game.local(),grip=[p.useHand[0]+hx,p.useHand[1]+hy]
 assert(sideOf(w,grip)*d>0,'hand on the walker side')
 const pivot=hinge.ends,arm=q=>Math.hypot(q[0]-pivot[0],q[1]-pivot[1])
 near(arm(grip),arm(geo.mid(parts[11].pose)),.09)
 step(.45)
 const free=parts[7].pose
 assert(sideOf(w,free)*d<0,name+' opens away from '+d)
 for(const i of [0,1,13])assert.deepEqual(parts[i].pose.slice(0,6),closed[i])
 // Walk through the middle of the bay.
 let [x,y]=spot(w,.18,d)
 const [ex,ey]=spot(w,.18,-d),q={feet:wasm.elevation(x,y),jump:0}
 for(let i=0;i<48;i++){
  const [a,b]=game.kit.timberBlock(q,x,y,(ex-spot(w,.18,d)[0])/48,(ey-spot(w,.18,d)[1])/48)
  x+=a;y+=b
 }
 assert(Math.hypot(x-ex,y-ey)<.12,name+' walk through '+Math.hypot(x-ex,y-ey))
 // It will not close through someone standing in the doorway.
 stand(...spot(w,.1,0),yaw)
 game.kit.beamKey('Enter')
 assert(hinge.open);assert.match(game.notice,/Step clear/)
 stand(...spot(w,.2,-d*1.1),yaw+Math.PI,-.4)
 assert(game.kit.beamKey('Enter'));step(.6)
 assert(!hinge.open)
 parts.forEach((u,i)=>u.pose.slice(0,6).forEach((v,j)=>near(v,closed[i][j],.0001)))
 // The closed leaf blocks the same walk.
 ;[x,y]=spot(w,.18,d)
 for(let i=0;i<48;i++){
  const [a,b]=game.kit.timberBlock(q,x,y,(ex-spot(w,.18,d)[0])/48,(ey-spot(w,.18,d)[1])/48)
  x+=a;y+=b
 }
 assert(sideOf(w,[x,y])*d>0,name+' closed leaf is solid')
}
console.log('Doors open away from either side, clear the path and close exactly')
// Out of reach, or facing away, there is nothing to press.
{
 const w=cases[0][1]
 stand(...spot(w,0,-3.4),w.yaw*rad,.2);assert(!game.kit.beamKey('Enter'))
 stand(...spot(w,0,-1.2),w.yaw*rad+Math.PI,.2);assert(!game.kit.beamKey('Enter'))
 stand(...spot(w,0,-1.2),w.yaw*rad)
 assert(game.kit.beamKey('Enter'));step(.6)
}
// Reload with one door left open toward its handle and one away from it.
{
 const w=cases[1][1]
 stand(...spot(w,.2,1.2),w.yaw*rad+Math.PI)
 assert(game.kit.beamKey('Enter'));step(.6)
 const before=[cases[0][1],w].map(q=>doorParts(q).map(u=>u.pose.slice(0,6)))
 await reload(new Map(data))
 const after=[cases[0][1],w].map(q=>doorParts(q))
 after.forEach((list,k)=>list.forEach((u,i)=>assert.deepEqual(u.pose.slice(0,6),before[k][i])))
 assert(after.every(list=>list[5].hinge.open))
 stand(...spot(w,.2,-1.2),w.yaw*rad);assert(game.kit.beamKey('Enter'));step(.6)
 near(sideOf(w,after[1][7].pose),0,.005)
 console.log('Open doors survive a reload and close from either side')
}
// Turn hangs the same door from its other edge. An ordinary door placed on
// open ground is the original recipe, and is too tall for a low doorway.
{
 const w=kit(-50,-30,12);cut(w)
 stand(...spot(w,.1,-2.6),w.yaw*rad);carryDoor()
 const one=ghost();game.kit.padBuild('turn');step(.02)
 const two=ghost()
 assert.equal(two.length,14)
 assert(geo.dot(geo.sub(one[0],one[1]),geo.sub(two[0],two[1]))<0)
 game.kit.padBuild('cancel');step(.02)
 stand(-50,10,0,.4);carryDoor()
 const plain=ghost()
 assert.equal(plain.length,12)
 near(plain[0][5]-plain[0][2],2.32,.001)
 game.kit.padBuild('place');step(.1)
}
// Two posts set by hand make a doorway too.
{
 const x=-50,y=0,z=wasm.elevation(x,y)
 for(const k of [-1,1])put(4,2,250,15,0x70432a,x*1000+k*900,y*1000,Math.round(z*1000),0,0,0)
 const w={x,y,z,yaw:0},poses=hang(w),size=sizes(w,poses)
 near(size.along[1]-size.along[0],1.45,.012)
 near(size.up[1],2.5,.03)
 console.log('A door between two posts is cut to 1.45 m')
}
// Lift a hung door and carry it to another doorway of the same size, then
// to a lower one. Copying keeps the fitted size and works independently.
{
 const from=cases[2][1],low=kit(50,-50,25)
 let parts=doorParts(from)
 if(parts[5].hinge.open){game.kit.beamKey('Enter');step(.6)}
 parts=doorParts(from)
 const tall=parts[0].cm
 assert(tall>240)
 assert(game.kit.beamKey('KeyC'));step(.02)
 cutAfter(low)
 function cutAfter(w){
  // A copy in the hand cannot cut. Put it back, cut, and pick it up again.
  game.kit.padBuild('cancel');step(.02);cut(w)
  doorParts(from);game.kit.reward(4);assert(game.kit.beamKey('KeyC'));step(.02)
 }
 stand(...spot(low,.1,-2.6),low.yaw*rad)
 assert.match(game.tools.innerHTML,/too tall/)
 game.kit.padBuild('cancel');step(.02)
 const twin=rows(50,40,-65,8);cut(twin)
 doorParts(from);assert(game.kit.beamKey('KeyC'));step(.02)
 stand(...spot(twin,.1,-2.6),twin.yaw*rad)
 assert(game.tools.innerHTML.includes('Fits the doorway'))
 const size=sizes(twin,ghost())
 assert(Math.abs(size.mid)<.004);near((size.along[0]+size.along[1])/2,0,.02)
 game.kit.beamKey('KeyF');step(.1)
 const copy=doorParts(twin)
 assert.equal(copy[0].cm,tall)
 assert(game.kit.beamKey('Enter'));step(.6)
 assert(copy[5].hinge.open&&!doorParts(from)[5].hinge.open)
 console.log('A copied door hangs in a matching doorway and refuses a lower one')
}
