// Umbra, the one that flies: it circles, clears the land, comes down to look,
// dives at whoever shot it and can be flown. Two players see the same one.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const module=new WebAssembly.Module(read('public/earth3d.wasm'))
const stub=()=>({append(){},replaceChildren(){},classList:{toggle(){},remove(){},add(){}},querySelector:()=>stub(),setAttribute(){},addEventListener(){}})
const code=['physics','universe','mirror','helios','session','kinds','things','weighing','natures','decide','titan-kinds','titan-worm','titan-wings','titan-moves','giants'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 .replace('return {frame,draw,attach,hide,equip','return {actors,actor,pose,near:()=>near,frame,draw,attach,hide,equip')
function world(id){
 const m=new WebAssembly.Instance(module).exports;m.prepare();m.bake();m.seedVillage()
 const c=new Float32Array(m.memory.buffer,m.config(),256),el={},$=id=>el[id]??=stub()
 return Function('m','c','$','document','window','performance','pilotId','const handlers={};'+code+`
 const ambientLoad={level:0},said=[],out=[]
 let alpine={local:q=>[(q.lon-HOME_LON)*R*Math.cos(HOME_LAT),(q.lat-HOME_LAT)*R],height:q=>q.feet??0,hydro:()=>m},flightDeck,firstPerson=true,s=home(),room='',panel='',paused=false,joined=false,audio=false,forge={enabled:false,active:()=>false},keys,drag,joyX,joyY
 const keygen=()=>'',trail={rifle:false,hurt:0,blast(v,n){this.hurt+=v;(this.by??=[]).push(n)},claim(){}},notify=t=>said.push(t),W=680,H=410,waitForMaps=()=>false,openPanel=()=>{}
 const [lo,la]=[s.lon,s.lat],skyTime={available:true,frame(){return {sun:[Math.cos(lo),Math.sin(lo),0],days:0,toSky:x=>x}}}
 liveWorld.attach(m);giants.attach(m,c);c[20]=c[128]=c[170]=c[174]=1;c[173]=.44;c[177]=.6;c[178]=.8
 liveWorld.post=a=>out.push(a)
 function put(x,y){setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),s.yaw,0)}
 return {hear:(who,t,a)=>liveWorld.receive({events:[['x',who,t*1000,a]],eventCursor:1}),alert:()=>stub,giants,s,said,out,trail,put,m,c,at:()=>alpine.local(s),frame(t){
  s.time=t;const p=view(s),[x,y]=alpine.local(s);c.set([x,y,1.72,t,0,0,1.235,...p.basis.flat(),0]);c[21]=m.terrainLevel(x,y);giants.frame(p,x,y)}}`)(m,c,$,{body:stub(),createElement:stub,querySelectorAll:()=>[]},stub(),{now:()=>c[3]*1000},id)
}
const SITE=[900,0],ID=70000001,a=world('ann'),b=world('ben'),near=(p,q,e,why)=>assert(Math.abs(p-q)<=e,why+': '+p+' and '+q)
let t=100,reins=null,input={},say=process.env.SAY
const lag=.3,mail=[],spawn=[4,ID,SITE[0],SITE[1],1.3,2,5]
const told=[],hear=(...v)=>{told.push(v);for(const w of [a,b])w.hear(...v)}
function run(seconds,each){
 for(const end=t+seconds;t<end-1e-6;){
  t+=.1
  for(const w of [a,b])for(const m of w.out.splice(0))mail.push([t+lag,w===a?'ann':'ben',m])
  while(mail[0]?.[0]<=t){const [at,who,m]=mail.shift();hear(who,at,m)}
  a.frame(t);b.frame(t);if(reins)assert(reins.steer(.1,input)!==false);check(a,b);if(each?.()===false)return true
 }
}
// Both see the very same body. It never jumps and never flies into a hill.
let before=null,jump=0,low=1e9,spin=0
function check(a,b){
 const o=a.giants.actors.get(ID),q=b.giants.actors.get(ID);if(!o?.row||!q?.row)return
 for(const w of [a,b])w.giants.pose(w.giants.actors.get(ID),t)
 for(const k of ['x','y','z','yaw'])near(o[k],q[k],.01,'same '+k+' for both')
 if(before&&o.hp){
  const d=Math.hypot(o.x-before.x,o.y-before.y,o.z-before.z),w=Math.abs(titanTurn(o.yaw-before.yaw)),part=[...o.shape].slice(0,17).map((v,i)=>i===8?0:Math.abs(v-before.shape[i])),n=Math.max(...part)
  if(d>66||n>.4||w>.08)say&&console.log('step',(o.x-before.x).toFixed(0),(o.y-before.y).toFixed(0),(o.z-before.z).toFixed(0),o.trip?.at,o.trip?.dive,t.toFixed(1),d.toFixed(1),n.toFixed(2),'part',part.indexOf(n),w.toFixed(3),o.trip?.kind,'stand',o.shape[21])
  jump=Math.max(jump,d);spin=Math.max(spin,w);assert(n<.6,'its body never snaps: '+n+' in '+part.indexOf(n)+' at '+t)
 }
 before={x:o.x,y:o.y,z:o.z,yaw:o.yaw,shape:o.shape.slice()}
 if(o.hp){const h=(o.z-a.m.terrainLevel(o.x,o.y))/o.k;if(h<300&&h<low)log('low',h,o.trip?.kind,t-o.trip?.at,o.trip?.down-t,o.trip?.off-t,o.trip?.strike-t);low=Math.min(low,h);for(const v of o.shape)assert(Number.isFinite(v))}
}
const titanTurn=v=>Math.atan2(Math.sin(v),Math.cos(v)),log=(...v)=>say&&console.log(t.toFixed(1),...v)
a.put(0,0);b.put(300,2000)
a.frame(t);b.frame(t);hear('ann',t,spawn);a.frame(t);b.frame(t)
const o=a.giants.actors.get(ID),above=()=>(o.z-a.m.terrainLevel(o.x,o.y))/o.k
log('born',o.x,o.y,above());near(o.x,SITE[0],1,'it appears where it was called');assert(above()>450)
// It comes down in front of whoever called it, on its feet and wrists.
assert(run(30,()=>o.trip?.kind!=='look'),'it takes an interest');log('look, lands in',o.trip.down-t);assert(o.trip.down-t<70)
run(o.trip.down+14-t);const gone=Math.hypot(o.x,o.y);log('stands',gone,above(),[...o.shape.slice(17,22)]);assert(gone>600&&gone<1500&&Math.abs(above()-390)<2);assert.equal(o.shape[21],1)
near(Math.cos(Math.atan2(-o.y,-o.x)-o.yaw),1,.01,'it faces them');assert(o.face[2]<o.z+100*o.k,'its head is down')
assert(!o.airborne&&a.giants.hosts()[0].ask==null)
// The jewel, the head and the wings can be shot; the engine knows them too.
{const v=new Float32Array(a.m.memory.buffer,a.m.titanBones(0),1+9*40);assert(v[0]>12,'it has joints: '+v[0]);const at=[...Array(v[0])].map((_,i)=>[...v.subarray(1+9*i,10+9*i)]).find(b=>b[8]===1);assert(at,'and a head')}
// It leaves by itself and goes its round, always above the land.
run(o.trip.off+20-t);assert(o.airborne);low=1e9;run(260);log('round, lowest',low,'trip',o.trip.kind);assert(low>300,'over every hill: '+low)
// Shot, it comes back with its talons out. Standing still is a bad idea.
a.trail.hurt=b.trail.hurt=0;hear('ann',t,[0,ID,1,...a.at(),0,0,2]);near(o.condition[2],1-1/7.7,.03,'its left wing is hurt')
assert(run(20,()=>o.trip?.kind!=='hunt'),'it comes for them');log('strike in',o.trip.strike-t);assert(o.trip.strike-t>5,'with time to run')
{const c=world('cy');c.put(500,500);c.frame(t);for(const v of told)c.hear(...v);c.frame(t);const q=c.giants.actors.get(ID);c.giants.pose(q,t);near(q.x,o.x,.01,'late');near(q.z,o.z,.01,'late')}
run(o.trip.strike-t-.4);log('low pass',above(),o.shape[14],o.shape[22]);assert(above()<420&&o.shape[22]>.9);run(1.2);log('hurt',a.trail.hurt,a.trail.by);assert(a.trail.hurt>=40);assert.equal(b.trail.hurt,0)
// Next time ann runs after the dive has been corrected.
a.trail.hurt=0;run(20);hear('ann',t,[0,ID,1,...a.at(),0,0,2])
assert(run(60,()=>!(o.trip.kind==='hunt'&&o.trip.strike>t)),'it comes again');const e=o.trip;run(e.strike-t-4.6);a.put(20,0);run(1.4);a.put(130*o.k,60*o.k);run(4);log('ran, hurt',a.trail.hurt,a.trail.by);assert(a.trail.hurt<30,'who runs keeps most of their health '+a.trail.hurt)
run(90)
// --- Riding -----------------------------------------------------------------
a.put(0,0);hear('ann',t,[14,ID,0,...a.at(),a.m.terrainLevel(0,0),0]);assert.equal(o.trip.kind,'look','it comes when called');run(o.trip.down+8-t)
let host=a.giants.hosts().find(h=>h.id===ID);assert(host&&!host.far&&!host.ask);log('host',host);a.trail.hurt=0
const seat=()=>{const q=a.giants.seats(host)[0].at;a.put(q[0],q[1])}
reins=a.giants.reins(host);a.s.yaw=Math.PI/2-o.yaw;a.s.tilt=0;input={forward:1};low=1e9;run(16,seat);log('off it goes',o.speed,above());assert(o.airborne&&o.speed>100&&above()>430)
a.s.yaw=0;run(26,seat);near(Math.cos(o.yaw-Math.PI/2),1,.03,'it goes where its rider looks');const z=above();input={forward:1,boost:true,lift:1};run(12,seat);log('climbs from',z,'to',above(),'at',o.speed);assert(above()>z+450&&o.speed>250)
input={forward:1};a.s.tilt=.5;run(8,seat);const y=above();log('looks down',y);a.s.tilt=.3;reins.strike('hammer');run(1);assert(o.trip.dive>t,'it dives');const dive=o.trip.dive;log('dive takes',dive-t);let floor=1e9;run(dive-t+6,()=>{seat();floor=Math.min(floor,above())});log('dive lowest',floor,'then',above());assert(floor<360&&floor>200&&above()>floor+100)
reins.strike('sweep');run(2,seat);assert(t-o.gust<3)
input={lift:-1};a.s.tilt=0;assert(run(120,()=>{seat();return o.airborne}),'it lands when asked to');run(4,seat);log('landed',above(),o.speed);near(above(),390,3,'on its feet');assert(o.speed<1)
assert.equal(a.trail.hurt,0,'it never hurts its rider')
input={forward:1};run(9,seat);assert(o.airborne,'and up again');reins.off();reins=null;input={};run(8);assert(!o.trip.over||o.trip.over<=t);low=1e9;run(120);log('home, lowest',low);assert(low>300)
// --- Its end ----------------------------------------------------------------
hear('ann',t,[4,ID+1,SITE[0],SITE[1],1.3,2,5]);a.put(0,0);b.put(300,2000);run(12);const p=a.giants.actors.get(ID+1),over=()=>(p.z-a.m.terrainLevel(p.x,p.y))/p.k
a.put(p.x+500,p.y+300);b.put(p.x+800,p.y);const high=over();for(let i=0;i<4;i++)hear('ben',t,[0,ID+1,2,...b.at(),0,0])
assert.equal(p.hp,0);run(11);log('fell from',high,'to',over());assert(over()<90,'it comes down');run(3);assert(!a.giants.near().includes(p),'and is gone')
// Online the clock counts the seconds since 1970. Its body has to hold together
// there as well: a bone once ended 1,800 km away and stopped the page.
const online=world('cat');let longest=0
for(let day=0;day<12;day++){
 const now=1798171459+day*86400;online.hear('ann',now,[4,ID+day,SITE[0],SITE[1],1.3,2,5])
 for(let u=9;u<13;u+=.7){
  online.frame(now+u);const i=online.giants.near().findIndex(o=>o.id===ID+day);assert(i>=0)
  const v=new Float32Array(online.m.memory.buffer,online.m.titanBones(i),361);assert(v[0]>5)
  for(let n=0;n<v[0];n++){const [x,y,z,a,b,c]=v.subarray(1+9*n);longest=Math.max(longest,Math.hypot(a-x,b-y,c-z));assert([x,y,z,a,b,c].every(q=>Math.abs(q)<3000),'every joint stays with it')}
 }
}
log('longest bone online',longest);assert(longest<1500)
// And whatever asks for a shape as wide as the world gets one, not a crash.
online.m.clearSolids();online.m.solidBone(0,0,0,3e12,-3e12,5,1,1);online.m.solidBone(0,0,0,2e6,1e6,5,1,1)
log('fastest',jump*10,'spin',spin*10);assert(jump<70,'it never jumps: '+jump.toFixed(1)+' m in a tenth of a second')
console.log('umbra: circles, lands, dives, is flown and falls the same for both; fastest',(jump*10).toFixed(0),'m/s')
