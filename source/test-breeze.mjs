// One wind for plants, rain, bullets and the player, and what a body feels.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {game,wasm as m} from './timber-fixture.mjs'
const near=(a,b,e,why)=>assert(Math.abs(a-b)<=e,why+': '+a+' is not '+b)
// ---- The wind itself, with a stand-in for the page ----
const lib=['breeze','marksman'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
function world({density=()=>1.225,wind=[13,5],flow=null}={}){
 const g={},thumps=[]
 const q={body:0,walk:true,lat:.58,lon:-1.95,yaw:0,tilt:0,time:0,rain:0,feet:0,jump:0,jv:0,east:0,north:0,v:0}
 let date=0,blow=wind
 Object.assign(g,{atmosphere:{get date(){return date},wind:()=>blow},instruments:{thump:f=>thumps.push(f)}})
 const alpine={hydro:()=>null,local:()=>[0,0],flow:()=>flow&&{air:flow},height:()=>0}
 const s=q
 g.alpine=alpine
 const parts=Function('globalThis','alpine','airDensity','s','gravityHere','motionFx',lib+'\nreturn {breeze:globalThis.breeze,marksman}')(g,alpine,density,s,()=>s.body===1?1.62:9.81,{steady:false})
 const go=(seconds,rate=60)=>{for(let i=0;i<seconds*rate;i++){q.time+=1/rate;date+=1/rate;parts.breeze.step(q,1/rate)}}
 return {...parts,q,go,thumps,set blow(v){blow=v},set date(v){date=v}}
}
// It blows where the weather blows, and the plants get that direction.
{
 const w=world();w.go(1)
 const [e,n,power]=w.breeze.leaves(0,0,w.q.time)
 near(Math.hypot(e,n),1,1e-9,'unit direction');near(Math.atan2(n,e),Math.atan2(5,13),1e-9,'the weather\'s direction')
 assert(power>.12&&power<.5,'a calm day: '+power)
 assert(w.breeze.leaves(.9,0,5)[2]>power+.5,'rain brings wind')
 // A change of wind turns slowly, or the gust waves would slide sideways.
 w.blow=[-5,13];const from=w.breeze.heading;w.go(10)
 near(w.breeze.heading-from,.015,.001,'a slow turn');w.go(1200,10);near(w.breeze.heading,Math.atan2(13,-5),.01,'it gets there')
 // A skipped night starts with the wind of that day.
 w.blow=[3,-9];w.date=90000;w.go(.1);near(w.breeze.heading,Math.atan2(-9,3),1e-6,'after a skip')
}
// In a hurricane the plants turn to its wind, the one that moves a round.
{
 const w=world({flow:[-4,-18,0]});w.go(90)
 const blow=w.breeze.at(w.q,0,0,2);near(w.breeze.heading,Math.atan2(-18*2.45,-4*2.45),.12,'the plants show the storm')
 assert(Math.cos(w.breeze.heading-Math.atan2(blow[1],blow[0]))>.99,'a round goes where the trees point')
}
// The gust is the same wave as in the grass (sward.js and plants.js).
for(const file of ['sward','plants']){
 const code=read('public/'+file+'.js','utf8')
 for(const part of ['*.245-wind.w*1.9+1.7*sin(','*.0982+wind.w*.31'])assert(code.includes(part),file+' has another wave: '+part)
}
// Nobody feels anything without air. Thin air pushes less.
{
 const moon=world({density:()=>0});moon.q.body=1;moon.q.rain=1;moon.go(3)
 const row=new Float32Array(80).fill(1);moon.breeze.pose(row,0)
 assert(row.slice(69,76).every(v=>v===0),'still on the Moon')
 assert.equal(moon.breeze.sway(moon.q,1),null);assert.equal(moon.breeze.at(moon.q,0,0,2),null);assert.deepEqual(moon.breeze.rainWind(moon.q),[0,0])
 const mars=world({density:()=>.02}),earth=world();for(const w of [mars,earth]){w.q.rain=.9;w.go(4)}
 assert(earth.breeze.now.push>.1&&mars.breeze.now.push<.1*earth.breeze.now.push,'thin air')
}
// A calm day hardly shows. A storm leans the body into the wind, raises an
// arm against it, moves cloth, and never moves the player.
{
 const calm=world(),storm=world({flow:[14,6,0]});storm.q.rain=1
 calm.go(6);storm.go(6)
 const a=new Float32Array(80),b=new Float32Array(80)
 calm.breeze.pose(a,0);assert(Math.hypot(a[69],a[70])<.03&&a[71]===0&&a[75]<.12,'calm')
 assert.equal(calm.breeze.sway(calm.q,3),null,'a still lens on a calm day')
 const yaw=storm.breeze.heading;const face=Math.PI/2-yaw+Math.PI
 storm.breeze.pose(b,face);assert(b[70]>.05,'leans ahead into a wind in the face: '+b[70]);assert(b[71]>.5,'arm up');assert(b[72]>.6&&b[74]<-.9,'cloth goes back')
 storm.breeze.pose(b,face+Math.PI);assert(b[70]<-.05&&b[71]<.05,'no arm against a wind from behind')
 let most=0;for(let t=0;t<20;t+=.05){const v=storm.breeze.sway(storm.q,t);most=Math.max(most,Math.abs(v.roll));assert.equal(v.pitch,0,'the reticle stays put on foot')}
 assert(most>.002&&most<.04,'a small roll: '+most)
 assert(Math.max(...storm.thumps)<.3)
 for(const w of [calm,storm])assert.deepEqual([w.q.east,w.q.north,w.q.jv,w.q.v,w.q.jump],[0,0,0,0,0])
}
// Fast flight through air shakes the lens, and the same in space does not.
{
 const w=world();Object.assign(w.q,{wings:true,jump:300,east:260});w.go(2);assert(w.breeze.sway(w.q,1.3))
 const up=world({density:()=>0});Object.assign(up.q,{wings:true,jump:200000,east:7000});up.go(2);assert.equal(up.breeze.sway(up.q,1.3),null)
}
// A round drifts downwind, more the farther it goes. The marks in the sight
// only know the drop.
{
 const drift=(rain,range,options)=>{
  const w=world(options);w.q.rain=rain;w.go(1)
  if(options?.body)w.q.body=options.body
  w.blow=[1,0]
  const across=w.breeze.heading,ray=[-Math.sin(across),Math.cos(across),0];let end
  w.marksman.frame();w.marksman.fire(0,0,60,ray,{step:(from,r,len,gone)=>{if(gone+len>=range)return {d:range-gone}},end:(o,hit,at)=>end=at})
  for(let i=0;i<200&&!end;i++){w.q.time+=1/60;w.marksman.frame()}
  return end[0]*Math.cos(across)+end[1]*Math.sin(across)
 }
 const [a,b,c]=[200,500,900].map(r=>drift(.9,r))
 assert(a>.03&&a<.4&&b>4*a&&c>2.5*b,'drift '+[a,b,c]);assert(drift(0,500)<.5*b,'less on a calm day')
 near(drift(.9,500,{density:()=>0,body:1}),0,1e-9,'no wind on the Moon')
 console.log('drift in a rainy wind: '+[a,b,c].map(v=>v.toFixed(2)).join(', ')+' m at 200, 500 and 900 m')
}
// ---- The drawn body: the chest gives, the boots stay ----
const s=game.s;game.at(0,-32);Object.assign(s,{yaw:0,third:true,feet:undefined,jump:0,jv:0,v:0,east:0,north:0})
for(let i=0;i<30;i++)game.walkStep(s,{forward:0,side:0})
game.pose();const row=new Float32Array(m.memory.buffer,m.playerPose(),80)
assert(row[23],'on foot');assert.equal(row[72],0,'nothing without a page to say so')
const picture=(...air)=>{row.set(air.length?air:[0,0,0,0,0,0,0],69);m.render(420,280,1,0);return m.triangles()}
const still=picture(),windy=picture(.1,.12,1,.9,0,-1,.9)
assert(still>0&&Math.abs(windy-still)<.1*still,'the same person: '+still+', '+windy)
console.log('One wind for plants, rain, rounds and people; felt only where there is air, and it never moves the player')
process.exit(0)
