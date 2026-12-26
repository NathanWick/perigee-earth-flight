import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const stub=()=>({append(){},classList:{toggle(){},remove(){},add(){}},querySelector:()=>stub(),setAttribute(){},addEventListener(){}})
const el={},$=id=>el[id]??=stub()
const code=['blast','physics','universe','mirror','helios','session','kinds','things','weighing','natures','decide','urges','titan-kinds','titan-moves','giants'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 .replace('return {frame,draw,attach,hide,equip','return {actors,actor,hobble,pose,point,distance,populate,handPose,under,wildCell,near:()=>near,whereabouts,busy,steady,halting,frame,draw,attach,hide,equip')
Function('m','c','$','document','window','assert','performance','const handlers={};'+code+`
const ambientLoad={level:0}
let alpine,flightDeck,firstPerson=true,s=home(),room='',pilotId='test',panel='',paused=false,joined=false,audio=false,forge={enabled:false,active:()=>false},hurt=0,keys,drag,joyX,joyY
const keygen=()=>'',trail={rifle:true,blast(v,name){hurt+=v;blows.push(name)},claim:n=>trophies.push(n)},notify=()=>{},W=680,H=410,waitForMaps=()=>false,openPanel=()=>{}
const [lo,la]=[s.lon,s.lat]
const skyTime={available:true,frame(q){return {sun:[Math.cos(lo),Math.sin(lo),0],days:0,toSky:x=>x}}}
liveWorld.attach(m)
giants.attach(m,c)
let x=0,y=0
c[20]=c[128]=c[170]=c[174]=1;c[173]=.44;c[177]=.6;c[178]=.8
const blows=[],trophies=[],posts=[],send=liveWorld.post
liveWorld.post=a=>{posts.push([s.time,...a]);return send(a)}
// Left alone it neither comes over to look nor picks a fight, and doesn't
// box (test-titan-fights.mjs).
const calm=o=>{o.met=o.fought=o.spent=1e9;return o}
let drawn=true
function frame(t,hw=1){
 s.time=t;const p=view(s)
 c.set([x,y,1.72,t,0,0,s.scoped?.205:1.235,...p.basis.flat(),0])
 c[21]=m.terrainLevel(x,y)
 giants.frame(p,x,y)
 if(drawn)m.render(W,H,hw,0)
}
function aim(i,t,offset=0,hw=1){
 frame(t,hw)
 const o=giants.actors.get(i),[e,n,h]=o.eye
 s.yaw=Math.atan2(e-x,n-y)
 s.tilt=-Math.atan2(h+offset-c[21]-1.72,Math.hypot(e-x,n-y))
 frame(t,hw)
 return m.scopePick()
}
frame(1);assert.equal(giants.near().length,0)
calm(giants.actor(1,[-1550,2400,1.12,-.44,0,0]));calm(giants.actor(2,[1480,2230,1.06,-2.85,1,0]))
frame(1)
giants.zoom(true,'pad');giants.zoom(true,'pad')
assert(s.scoped,'holding LT must never toggle off')
giants.zoom(true,'mouse');giants.zoom(false,'pad')
assert(s.scoped,'separate inputs can overlap')
giants.zoom(false,'mouse')
assert(!s.scoped,'release the last input to lower the scope')
giants.key('KeyC');assert(s.scoped)
giants.releaseAim();assert(!s.scoped)
giants.zoom()
for(const hw of [0,1])for(const id of [1,2]){
 const hit=aim(id,2,0,hw)
 assert.equal(giants.near()[hit-1]?.id,id,'pick '+hit+' for '+id)
}
assert(aim(1,3,-280)<0)
giants.fire()
assert.equal(giants.actors.get(1).hp,4)
// Nothing comes back from afar. It has to walk over.
for(let t=3.1;t<7.2;t+=.1)frame(t)
assert.equal(hurt,0);assert(posts.some(a=>a[1]===14&&a[3]===1),'it comes for whoever shot it')
for(let i=0;i<4;i++){
 // Faster orbits change the angle of the armor and the jump window.
 // Reacquire a clear shot rather than firing through an occluding plate.
 let t=Math.max(s.time+2,15+6*i)
 while(t<150&&aim(1,t)<=0)t+=.5
 assert(aim(1,t)>0,'jewel occluded '+i)
 giants.fire();giants.fire()
 assert.equal(giants.actors.get(1).hp,3-i)
 if(!i){for(let u=.1;u<5;u+=.1)frame(t+u);assert.deepEqual(blows,[])}
}
const down=s.time;frame(down+8);assert(giants.near().some(o=>o.id===1),'a guardian takes many seconds to come down')
assert.deepEqual(trophies,['Cairn'],'its crown goes to whoever brought it down')
frame(down+14)
assert(!giants.near().some(o=>o.id===1))
frame(down+250);assert(giants.near().some(o=>o.id===1&&o.hp===4))
console.log('CPU and GPU mesh picking, armor, cooldown, 4 crown hits, fixed aim, evasion, damage, death and regeneration passed')
let population=0
for(let id=50000000;id<50010000;id++)population+=Number(giants.wildCell(id))
assert(population>8&&population<32,'they are rare: '+population)
console.log('Wild territories per 10000 cells',population)
const before=s.pos.slice()
helios.open()
const deck=helios.camera(),station=solarMirror.station
assert(Math.abs(deck.h+R-solarMirror.orbit)<1e-6)
assert(Math.abs(MU/solarMirror.orbit**2-solarMirror.orbit*(TAU/86164.09)**2)<1e-10)
helios.select(2)
for(let j=0;j<=180;j++){
 performance.t=j*100
 const p=helios.camera()
 assert(p.basis.flat().every(Number.isFinite)&&p.h>0)
 const target=toBasis(p.basis,toBasis(enu(unit(p.eye)),add(station,p.eye,-1)))
 assert(target[2]>0&&Math.abs(target[1]/target[2])<p.fov*.5)
 if(j===180)assert(length3(add(station,p.eye,-1))<45)
}
helios.close();assert.deepEqual(s.pos,before)
console.log('Geostationary acceleration balance and 181 reflected-ray camera samples down to Pinecrest passed')
for(const id of [0,1,2,3,4,5,6,7,8,9]){
 const q=initial();q.body=id
 q.vel=[0,0,0]
 const [r,gm]=well(id)
 fly(q,1,{})
 assert(Math.abs(q.v-gm/(r+START)**2)<.0001)
 assert(q.h<START)
}
for(const h of [200,5000,100000,1000000]){
 const q=initial();q.vel=[0,0,0];q.h=h;q.pos=mul(unit(q.pos),R+h)
 fly(q,1,{});assert(q.h<h&&q.v>6)
 q.hold=true;fly(q,2,{});const z=q.h;fly(q,1,{});assert.equal(z,q.h)
}
for(const id of [0,1,2,3,4]){
 const q=home();q.body=id;q.jv=jumpSpeed
 let high=0
 for(let j=0;j<1000;j++){fly(q,DT,{});high=Math.max(high,q.jump);if(!q.jump)break}
 assert(Math.abs(high-4.4**2/(2*1.18*localGravity(id)))<.001)
 assert.equal(q.jump,0)
}
console.log('Unpowered descent, planetary jump arcs, body-specific acceleration and powered hold passed')
alpine={deflect:(q,u,v)=>[u,v],local:q=>[(q.lon-HOME_LON)*R*Math.cos(HOME_LAT),(q.lat-HOME_LAT)*R],height:q=>q.feet??m.terrainLevel(...alpine.local(q))}
const hits=[]
s=home();s.time=350;giants.actors.clear();x=y=0;giants.summon(2);frame(351)
const beacon=giants.near()[0]
assert.equal(beacon.name,'Beacon')
for(const hw of [0,1])assert(aim(beacon.id,352,0,hw)>0)
assert(aim(beacon.id,352,-375)<0)
console.log('Beacon summoned, crown targetable, armor immune')
s=home();board(s);s.landed=false;setGeo(s,s.lat,s.lon,s.yaw,540);s.time=540
flightDeck={hit(q,d,type){hits.push(type)}}
giants.actors.clear();giants.summon(1);frame(541)
const foe=calm(giants.near()[0])
liveWorld.post([0,foe.id,4,...alpine.local(s),alpine.height(s)+s.h+1.81,.1])
assert.equal(foe.hp,3)
for(let t=541.1;t<546;t+=.1)frame(t)
assert.deepEqual(hits,[],'nothing comes back but the Titan itself')
assert.equal(foe.errand?.kind,'hunt','which walks after a ship that stays low')
// A ship within its arms is swatted, unless it flies off in time.
for(const stay of [true,false]){
 hits.length=0;const at=[foe.x+300*Math.cos(foe.yaw),foe.y+300*Math.sin(foe.yaw)]
 setGeo(s,HOME_LAT+at[1]/R,HOME_LON+at[0]/(R*Math.cos(HOME_LAT)),0,600);[x,y]=at
 foe.moves.length=0;const t=s.time;liveWorld.post([14,foe.id,6,...at,m.terrainLevel(...at)+600,0])
 assert.equal(foe.moves.at(-1).kind,'swat')
 for(let u=.05;u<7;u+=.05){if(!stay&&u>1)setGeo(s,s.lat,s.lon,0,1500);frame(t+u)}
 assert.deepEqual(hits.filter(n=>n!=='LIGHTNING'),stay?['TITAN HAND']:[])
}
console.log('Lightning and a swat reached the stationary ship, and a ship that climbs away is spared')
giants.actors.clear()
for(let k=0;k<3;k++){
 const o=giants.actor(84+k,[0,0,1,0,k,500])
 giants.pose(o,500)
 const start=o.eye[2]
 // Rests come round once per traverse, 240 clock units at 2.1 a second.
 const at=u=>500+(240-17-8+u)/2.1
 giants.pose(o,at(18))
 assert(o.inspect>.95&&o.row[10]<-110&&o.row[11]>90)
 assert(o.rig.legs.every(l=>l.lift<.001))
 assert(Math.hypot(o.x,o.y)>1800,'Returned to the same circular track')
 const end=[o.x,o.y]
 giants.pose(o,at(20));assert(Math.hypot(o.x-end[0],o.y-end[1])<.002)
 giants.pose(o,at(35));assert.equal(o.inspect,0)
 giants.pose(o,at(240));assert(Math.hypot(o.x-end[0],o.y-end[1])>1500)
 giants.actors.clear()
}
const beacon2=giants.actor(99,[0,0,1,0,2,580])
for(const altitude of [2500,3601,6500,8700,10100,14500]){
 s.time=580.1
 c.set([0,0,altitude,s.time,0,-1,1.2,1,0,0,0,1,0,0,0,-1,0])
 c[20]=1;c[21]=0
 giants.frame({...view(s),h:altitude},0,0)
 assert(c[252]>0)
 m.prepareFrame(640,360,altitude<3600?1:3,0)
 m.visualPass(3)
 assert(m.titanLimit()-m.titanFirst()>300)
}
// Pick a real seeded territory outside the starting area and view the
// same moving root from three distances. No survey until admitted.
// A ruined leg slows it down without a jump, and it heals later.
{
 giants.actors.clear()
 const o=giants.actor(120,[0,0,1,0,0,1000]);giants.pose(o,1040)
 const walk=(from,to)=>{let far=0,old=null;for(let t=from;t<=to;t+=.1){giants.pose(o,t);if(old)far=Math.max(far,Math.hypot(o.x-old[0],o.y-old[1],(o.eye[2]-old[2])/2));old=[o.x,o.y,o.eye[2]]}return far}
 const far=()=>giants.distance(o,1200)-giants.distance(o,1060)
 const healthy=far(),before=walk(1040,1060)
 for(let i=0;i<8;i++)things.harm('titan',o.condition,4,things.hit('rifle'),68)
 assert.equal(o.condition[4],0);o.last=1060;giants.hobble(o,1060)
 assert(o.pace>.5&&o.pace<.65);assert(far()<.75*healthy,far()+' '+healthy)
 assert(walk(1060.01,1200)<Math.max(before*1.6,16),'no jump while it limps')
 const at=[o.x,o.y];giants.pose(o,1299.9);const a=[o.x,o.y];giants.pose(o,1300.1)
 assert.equal(o.condition[4],1);assert.equal(o.pace,1);assert(Math.hypot(o.x-a[0],o.y-a[1])<16,'no jump when it heals')
}
// Bellwether is a Titan like the others, but it never strikes back. The one
// that lives in Tamarack Hollow is the same actor, small enough to walk among
// trees, and it stands on the ground instead of in it.
giants.actors.clear()
{
 s=home();const start=1700,before=hurt
 x=y=0;giants.actor(3,[0,2300,1,-Math.PI/2,3,start])
 let t=start+12;while(t<start+90&&aim(3,t)<=0)t+=.5
 assert(aim(3,t)>0,'its jewel can be shot');giants.fire()
 assert.equal(giants.actors.get(3).hp,3);for(let i=1;i<9;i++)frame(t+i*2)
 assert.equal(hurt,before);assert(!posts.some(a=>a[1]===14&&a[2]===3&&a[3]>0),'it does not come after anybody')
 giants.actors.clear()
 const ring=Array.from({length:40},(_,i)=>[90*Math.cos(i*Math.PI/20),90*Math.sin(i*Math.PI/20)])
 giants.lodge(77,[0,0,.03,0,3,-1,ring])
 for(let i=0;i<30;i++){
  frame(t+40+i);const o=giants.lodger(77)
  assert(Math.abs(Math.hypot(o.x,o.y)-90)<4,'it keeps to its ring')
  assert(Math.abs(o.z-m.terrainLevel(o.x,o.y))<4,'its feet are on the ground')
 }
 giants.lodge(77,null)
 console.log('Bellwether passed at both sizes')
}
// --- Close quarters: it walks over, bows and looks, strikes, and two fight ---
// A clock that ran backward would start the world afresh, so each scene has its own time.
let era=1000
drawn=false
const restart=()=>{era+=1000;giants.actors.clear();blows.length=posts.length=0;hurt=0;x=y=0;s=home()}
// Every frame of it: feet and body never jump, and nobody is pulled along.
function observe(from,to,each=()=>{}){
 const old=new Map(),dt=1/20
 for(let t=from;t<=to;t+=dt){
  frame(t);each(t)
  for(const o of giants.near()){
   const cs=Math.cos(o.yaw),sn=Math.sin(o.yaw),f=o.rig.feet
   const now=[[o.x,o.y,o.z],...[0,1].map(i=>[o.x+o.k*(f[2*i]*cs-f[2*i+1]*sn),o.y+o.k*(f[2*i]*sn+f[2*i+1]*cs),o.z+o.k*o.row[14+i]])],was=old.get(o)
   if(was&&!o.air)now.forEach((p,i)=>assert(Math.hypot(...p.map((v,j)=>v-was[i][j]))/dt<(o.errand?.steps?i?6500:2200:i?700:400),'jump of '+(i?'a foot':'the body')+' at '+t.toFixed(2)))
   assert([...o.row,...o.rig.gait,...o.eye].every(Number.isFinite));old.set(o,now)
  }
 }
}
const angle=v=>Math.abs(Math.atan2(Math.sin(v),Math.cos(v)))
for(const kind of [0,1,2,3]){
 restart();const o=giants.actor(1,[-600,1500,1.04,-1.2,kind,era]);let low=Infinity,seen=0
 observe(era+.1,era+75,t=>{
  const w=giants.whereabouts(o,t)
  if(w.standing&&o.posture.bend>.55){low=Math.min(low,o.eye[2]-c[21]);seen=Math.max(seen,t);assert(angle(Math.atan2(y-o.y,x-o.x)-o.yaw)<.55,'it faces the player');assert(o.d>560&&o.d<850,'at arm’s length: '+o.d)}
 })
 assert.equal(posts.filter(a=>a[1]===14&&a[3]===0).length,1,'it notices once');assert(seen&&low<900*o.k,o.name+' bows its head: '+low)
 assert.equal(hurt,0,'looking harms nobody')
 // Then back to the route, and in time to where it would have been anyway.
 observe(era+75,era+200);assert(!giants.busy(o,era+200));frame(era+640)
 const free=calm(giants.actor(50,[-600,1500,1.04,-1.2,kind,era]));free.seed=o.seed;free.id=1;free.path=null
 giants.pose(o,era+639);giants.pose(free,era+639);assert(Math.hypot(o.x-free.x,o.y-free.y)<1,'everybody finds it in the same place again: '+Math.hypot(o.x-free.x,o.y-free.y))
}
// It weighs its wishes like any other character, and somebody can put one in.
{
 restart();const o=calm(giants.actor(1,[-600,1500,1.04,-1.2,3,era]));frame(era+20);frame(era+21)
 const now=()=>things.mind('titan',o).find(q=>q.now)?.name
 assert.equal(now(),'Walk its round');assert(!posts.length)
 const end=urges.add('titan 1',{go:{x:5200,y:900}},1e9);frame(era+30);frame(era+31)
 assert.equal(now(),'Go there');assert(posts.some(a=>a[1]===14&&a[4]===5200&&a[5]===900),'it sets off to where it was sent')
 end();for(let i=0;i<190;i++)frame(era+31+i);assert.equal(now(),'Walk its round')
 // Kinds and single Titans differ in how soon they look again.
 const soon=(kind,id)=>{for(let u=0;u<2;u+=.01)if(decide.weight('titan '+kind,id,'look',u)>decide.weight('titan '+kind,id,'rest',0))return u}
 const all=kind=>[...Array(60)].map((_,i)=>soon(kind,i+1)),mean=l=>l.reduce((a,b)=>a+b)/l.length
 assert(mean(all(3))<mean(all(0))-.08,'Bellwether is more curious than Cairn');assert(Math.max(...all(3))-Math.min(...all(3))>.08)
}
// Each blow hurts whoever stays and spares whoever runs.
for(const [want,kind] of [[2,'hammer'],[3,'both'],[4,'sweep'],[5,'stomp']])for(const stay of [true,false]){
 restart();const o=calm(giants.actor(1,[-600,1500,1.04,-1.2,0,era]));frame(era+12)
 const h=want===5?200:460;x=o.x+h*Math.cos(o.yaw);y=o.y+h*Math.sin(o.yaw);setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0)
 liveWorld.post([14,1,1,x,y,m.terrainLevel(x,y),0]);let t=era+12
 while(!(giants.whereabouts(o,t).standing)){frame(t+=.05);assert(t<era+90,"it arrives")}
 const at=[x,y];liveWorld.post([14,1,want,x,y,m.terrainLevel(x,y),0]);assert.equal(o.moves.at(-1).kind,kind)
 const k=titanMoves.kinds[kind],before=t
 for(;t<before+k.end;t+=.05){
  // Away from its feet at a sprint, or up in a jump over the hand.
  if(!stay&&t>before+1){const d=Math.hypot(at[0]-o.x,at[1]-o.y),go=Math.min(190,45*(t-before-1));x=at[0]+(at[0]-o.x)/d*go;y=at[1]+(at[1]-o.y)/d*go}
  frame(t);if(o.moves.at(-1).t>before)break
 }
 assert.equal(blows.length,+stay,kind+(stay?' lands':' misses')+' '+blows)
}
// Two of them fight, numbers 1 and 4 being no friends. One seed gives one fight, whoever computes it.
for(const seed of [.1,.42,.77]){
 const a=titanMoves.duel(seed,.02,{near:900,wide:1200}),b=titanMoves.duel(seed,.02,{near:900,wide:1200});assert.deepEqual(a,b)
 assert(a.span>50&&a.span<120);for(const q of a.script)assert(titanMoves.kinds[q.kind])
}
{
 const end=[]
 for(const late of [false,true]){
  restart();const [a,b]=[[1,[-1200,2400,1.12,-.44,0,era]],[4,[1480,2230,1.06,-2.85,1,era]]].map(([i,v])=>giants.actor(i,v))
  a.met=b.met=1e9
  if(!late){observe(era+.1,era+99.9);const e=posts.find(a=>a[1]===14);end.push([e[0]-era,...e.slice(1)])}
  else{const [t,...event]=end[0];a.fought=b.fought=1e9;s.time=era+t;liveWorld.post(event)}
  frame(era+100);giants.pose(a,era+100);end.push([a.x,a.y,a.yaw,b.x,b.y,b.yaw].map(v=>v.toFixed(3)).join())
  assert(Math.abs(angle(a.yaw-b.yaw)-Math.PI)<.35,'they stand face to face')
  const gap=Math.hypot(a.x-b.x,a.y-b.y);assert(gap>700&&gap<1700,'within reach or on the way '+gap)
  assert(a.hp===4&&b.hp===4)
  observe(era+100.1,era+200)
 }
 assert.equal(end[1],end[2],'somebody who arrives in the middle sees the same fight')
}
console.log('Looking closely, four blows, their escapes, the way back and a fight between two passed')
// Nobody is put on a hand and nobody climbs a leg. It comes to somebody, lays
// its hand down, and they walk up its fingers. It lifts them, carries them
// along, and sets them down again where they can walk off.
trail.rifle=false
const put=(u,v)=>{x=u;y=v;setGeo(s,HOME_LAT+v/R,HOME_LON+u/(R*Math.cos(HOME_LAT)),s.yaw,0)}
drawn=false
for(let k=0;k<4;k++){
 s=home();const start=s.time=era+=1000;giants.actors.clear();posts.length=0;put(0,0)
 const o=giants.actor(1,[-600,1500,1.04,-1.2,k,start]);let q,top=0,last=null,ways=0
 for(const key of ['Digit6','Digit7','KeyY'])assert(!giants.interact(key)&&!s.climb,'no button puts you on a Titan')
 const run=(until,controls,each=()=>{})=>{
  const end=s.time+until.limit
  while(!until()){
   fly(s,.05,controls()||{});[x,y]=alpine.local(s);frame(s.time);q=o.palm;each()
   const now=[x,y,alpine.height(s)+(s.jump||0)];if(last&&s.time-start>1)assert(Math.hypot(...now.map((v,i)=>v-last[i]))<14,o.name+' carries smoothly '+(s.time-start).toFixed(1)+' '+now.map((v,i)=>v-last[i])+' '+JSON.stringify([s.climb,q]));last=now
   if(s.climb){
    // The hand never carries you through its head.
    const b=new Float32Array(m.memory.buffer,m.titanBones(0),30),r=b.slice(19,28),p=[x-o.x,y-o.y,s.feet+1.7-o.z];let gap=1e9
    for(let u=0;u<=1;u+=.1)gap=Math.min(gap,Math.hypot(...p.map((v,i)=>v-r[i]-u*(r[3+i]-r[i])))-r[6]-u*(r[7]-r[6]))
    assert(gap>60,o.name+' has you '+gap+' m from its skull')
   }
   assert(s.time<end,o.name+' takes too long: '+until)
  }
 }
 const by=(limit,f)=>Object.assign(f,{limit})
 run(by(110,()=>q&&giants.handPose(o,s.time)?.rest>.98),()=>{})
 assert(!s.climb,'the hand waits, it does not grab');assert.equal(posts.filter(a=>a[1]===14&&a[3]===8).length,1)
 const gap=Math.hypot(q.tip[0]-x,q.tip[1]-y);assert(gap>5&&gap<150*o.k,o.name+' lays its fingers in front of you: '+gap)
 // Up the fingers to the middle of the palm, on foot.
 run(by(80,()=>s.climb&&s.climb.a<20),()=>{s.yaw=Math.atan2(q.tip[0]-90*Math.cos(o.yaw)-x,q.tip[1]-90*Math.sin(o.yaw)-y);if(s.climb)s.yaw=-Math.PI/2-o.yaw;return {forward:1,boost:true}},()=>{ways+=+!!s.climb})
 assert(ways>20,'a walk, not a jump')
 run(by(40,()=>s.time>q.rose+16),()=>{},()=>{
  top=Math.max(top,s.feet-c[21]);const spot=giants.under(o,s.climb.a,s.climb.b)
  assert(spot>-900&&Math.abs(s.climb.floor-spot)<9,o.name+' has hand under your boots')
 })
 assert(top>650*o.k,'lifted to its face: '+top)
 // On foot there is one pace, whatever is underfoot.
 {const r=s.climb,w=[r.a,r.b];r.road=false;r.a=20;r.b=0;r.floor=undefined;s.yaw=-o.yaw
  for(const [c,most] of [[{forward:1},3.2],[{forward:1,boost:true},11],[{forward:1,boost:true,runBoost:2},22]]){
   const at=[r.a,r.b],beat=s.stride;for(let i=0;i<30;i++){s.time-=1/60;fly(s,1/60,c)}
   const v=2*o.k*Math.hypot(r.a-at[0],r.b-at[1]);assert(v<most*1.05&&v>most*.6,o.name+' pace on the hand '+v);assert(s.stride-beat<7.1,'boots '+(s.stride-beat))
  }
  ;[r.a,r.b]=w;r.floor=undefined}
 // All five fingertips can be walked to, and no rim gives way.
 const r=s.climb
 for(const way of [[[75,-36],[250,-85]],[[75,-10],[260,-25]],[[75,17],[250,40]],[[75,40],[215,95]],[[5,-60],[30,-130],[62,-200]]]){
  r.road=false;r.a=20;r.b=0;r.floor=undefined
  for(const [u,v] of way)for(let i=0;i<2600&&Math.hypot(u-r.a,v-r.b)>3;i++){
   s.yaw=Math.atan2(u-r.a,v-r.b)-o.yaw;s.time-=1/60;fly(s,1/60,{forward:1,boost:true})
   const skin=giants.under(o,r.a,r.b)
   assert(s.climb&&skin>-900&&r.floor>skin-1&&r.floor<skin+9,o.name+' feet '+r.floor+' on '+skin)
  }
  const [u,v]=way.at(-1);assert(Math.hypot(u-r.a,v-r.b)<36,o.name+' fingertip '+[u,v,r.a,r.b])
 }
 for(let i=0;i<12;i++){
  r.road=false;r.a=20;r.b=0;r.floor=undefined;s.yaw=i*.5236
  for(let j=0;j<180;j++){s.time-=.05;fly(s,.05,{forward:1,boost:true})}
  assert(s.climb&&giants.under(o,r.a,r.b)>-900,'the rim holds')
 }
 r.road=false;r.a=20;r.b=0;r.floor=undefined;last=null
 if(k%2){
  // Crouch, and it sets you down early.
  run(by(40,()=>posts.some(a=>a[1]===14&&a[3]===9)),()=>{s.ducking=s.time-q.rose>36;return {}})
  s.ducking=false
 }
 run(by(180,()=>q.rise===Infinity&&giants.handPose(o,s.time)?.rest>.98),()=>{})
 assert(s.climb,'still aboard when the hand lies down')
 run(by(80,()=>!s.climb),()=>{s.yaw=Math.PI/2-o.yaw;return {forward:1,boost:true}})
 assert(s.jump<1.7&&!s.falling,'a walk back onto the grass: '+s.jump)
 run(by(60,()=>!o.palm),()=>{});assert(!s.climb)
}
// A jump over the rim is a fall, or a flight.
{
 s=home();const at=s.time=era+=1000;giants.actors.clear();put(0,0);const o=giants.actor(1,[-600,1500,1.04,-1.2,0,at]);frame(at+.1)
 o.palm={lower:at-100,rise:at-40,off:Infinity,rose:at-40,next:Infinity,tip:[0,0],bed:{z:0,ahead:0,side:0}}
 s.climb={id:1,a:230,b:-25,up:0,rise:0,yaw:o.yaw,since:at,stay:0,low:0};frame(at+.2);fly(s,.05,{});assert(s.climb&&s.feet>500)
 // Up to the very edge on foot, never over it, and down from there on request.
 {const host=()=>giants.hosts().find(h=>h.id===1);s.yaw=-Math.PI/2-o.yaw;for(let i=0;i<500;i++){fly(s,.05,{forward:1,boost:true});frame(s.time)}
  assert(s.climb,'the edge holds')
  s.yaw=Math.PI/2-o.yaw;s.climb.a=60;s.climb.b=0;s.climb.floor=undefined;fly(s,.05,{});frame(s.time);assert.equal(host().ask?.label,undefined)
  o.palm.next=s.time+900;assert.equal(host().ask.label,'Set me down')
  let asked=null;for(let i=0;i<900&&asked!=='Drop down';i++){fly(s,.05,{forward:1,boost:true});frame(s.time);asked=host().ask?.label}
  assert.equal(asked,'Drop down');for(let i=0;i<600;i++){fly(s,.05,{forward:1,boost:i<300});frame(s.time)}
  const r=s.climb,u=r.a+3/o.k*Math.sin(s.yaw+o.yaw),v=r.b+3/o.k*Math.cos(s.yaw+o.yaw);;assert(giants.under(o,u,v)<r.floor-.8,'the edge is three metres off at most '+[r.floor,...[0,1,2,3,5,7,10,15].map(q=>giants.under(o,r.a+q*Math.sin(s.yaw+o.yaw),r.b+q*Math.cos(s.yaw+o.yaw)).toFixed(1))])
  host().ask.do();assert(!s.climb&&s.falling&&s.jump>400,'let go');for(let i=0;i<10;i++){fly(s,.05,{});frame(s.time)}
  assert(!s.climb,'clear of the hand')
  s.falling=false;s.jump=s.jv=0;s.climb={id:1,a:230,b:-25,up:0,rise:0,yaw:o.yaw,since:s.time,stay:0,low:0};fly(s,.05,{});frame(s.time)}
 s.yaw=Math.PI/2-o.yaw;giants.spring()
 for(let i=0;i<700&&s.climb;i++){if(!s.climb.up)giants.spring();fly(s,.05,{forward:1,boost:true});frame(s.time)}
 assert(!s.climb&&s.jump>400&&s.falling,'over the edge')
}
drawn=true
console.log('Four Titans lay a hand down, lift whoever walks on, and set them down again; all five fingertips can be walked to')
trail.rifle=true
// However it bows and turns, its head and neck stay clear of its chest.
for(let k=0;k<4;k++){
 s=home();s.time=era+=1000;giants.actors.clear();put(0,0);const o=calm(giants.actor(1,[-600,1500,1,-1.2,k,s.time]));drawn=false;let least=Infinity,turn=0
 for(const bow of [0,.3,.6,.9,1.2])for(const gaze of [-1.1,-.6,0,.6,1.1]){
  s.time=era+40+turn++*.5;o.bow=bow;o.gaze=gaze;o.gazed=s.time;giants.pose(o,s.time);frame(s.time)
  const b=new Float32Array(m.memory.buffer,m.titanBones(0),1+9*20),at=i=>b.slice(1+9*i,10+9*i)
  const chest=at(0),head=at(2);assert.equal(head[8],1)
  // The chest ends in a flat top, which its shape for collisions rounds off.
  const axis=[0,1,2].map(i=>chest[3+i]-chest[i]),tall=Math.hypot(...axis)
  for(let u=0;u<=1;u+=.25){
   const p=[0,1,2].map(i=>head[i]+u*(head[3+i]-head[i])-chest[i]),along=p.reduce((n,v,i)=>n+v*axis[i]/tall,0),wide=Math.sqrt(Math.max(0,Math.hypot(...p)**2-along*along))
   const v=Math.max(0,Math.min(1,along/tall)),over=Math.max(0,along-tall-45),beside=wide-chest[6]-v*(chest[7]-chest[6]),skull=head[6]+u*(head[7]-head[6])
   least=Math.min(least,(over>0?Math.hypot(over,Math.max(0,beside)):beside)-skull)
  }
 }
 console.log('Clearance of head and chest',o.name,least.toFixed(0)+' m');assert(least>0,o.name+' head in its chest '+least)
}
drawn=true;x=y=0
drawn=true;giants.actors.clear();x=y=0;s=home()
let candidate=51005000
while(!giants.wildCell(candidate))candidate++
const wild=giants.actor(candidate),at=giants.point(wild,giants.distance(wild,615))
giants.populate(at.x+12100,at.y,615)
assert(!wild.rig)
ambientLoad.level=2
giants.populate(at.x+8500,at.y,615)
assert(!wild.rig)
giants.populate(at.x+6100,at.y,615)
assert(wild.rig&&giants.near().includes(wild))
giants.populate(at.x+8500,at.y,615.1)
assert(giants.near().includes(wild),'active wild giant cannot disappear under pressure')
const manual=giants.actor(102,[at.x,at.y,1,0,1,615])
giants.populate(at.x+8500,at.y,615.2)
assert(giants.near().includes(manual),'summoned giant bypasses pressure')
console.log('Multi-leg routes, planted inspection pauses and flight geometry at 2.5 to 10.1 km passed')
// A dead Titan is one more blast: found by the shared list, once. It is a
// cloud of dust that hides the body, never climbs like a bomb's, and is gone
// before a Titan stands there again.
{
 const T=Math.ceil(liveWorld.now())+900;x=y=0;frame(T-16);calm(giants.actor(103,[2400,2400,1.2,0,0,T-15]));frame(T)
 const o=giants.actors.get(103),list=()=>giants.demises().filter(q=>q.at0>=T)
 assert(o.hp&&!list().length);o.hp=0;o.dead=T;frame(T+.1);frame(T+.4)
 const [q]=list(),at=time=>blastModel.shape({...q,time})
 assert(list().length===1&&blastModel.all().includes(q)&&Math.abs(q.time-.4)<1e-6)
 assert(Math.hypot(q.x-o.x,q.y-o.y)<80*o.k&&at(6).cap+at(6).rise>800*o.k,'the dust covers the falling body')
 for(let t=0;t<95;t+=.5){const b=at(t);assert(!b.heat&&!b.pulse&&!b.turn&&b.rise<.5*b.cap+1&&b.rise+b.cap<1700*o.k,'no fire and no mushroom at '+t);assert(Object.values(b).every(v=>typeof v==='boolean'||Number.isFinite(v)))}
 for(let t=T+1;t<T+38;t+=2)frame(t)
 assert(blastModel.shape(q).fade===1&&list().length===1)
 frame(T+94);assert.equal(list().length,1);frame(T+96);assert.equal(list().length,0)
}
`)(m,c,$,{body:stub(),createElement:stub},stub(),assert,{t:0,now(){return this.t}})

