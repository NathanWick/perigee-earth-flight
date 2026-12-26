// Taking the place of a Titan: it walks where its rider looks, stops on both
// feet, strikes, and everybody works out the same walk from the same orders.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const module=new WebAssembly.Module(read('public/earth3d.wasm'))
const stub=()=>({append(){},classList:{toggle(){},remove(){},add(){}},querySelector:()=>stub(),setAttribute(){},addEventListener(){}})
const code=['physics','universe','mirror','helios','session','kinds','things','weighing','natures','decide','titan-kinds','titan-moves','giants'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 .replace('return {frame,draw,attach,hide,equip','return {actors,actor,pose,whereabouts,busy,ridden,near:()=>near,frame,draw,attach,hide,equip')
function world(id){
 const m=new WebAssembly.Instance(module).exports;m.prepare();m.bake();m.seedVillage()
 const c=new Float32Array(m.memory.buffer,m.config(),256),el={},$=id=>el[id]??=stub()
 return Function('m','c','$','document','window','performance','pilotId','const handlers={};'+code+`
 const ambientLoad={level:0},said=[],out=[]
 let alpine={local:q=>[(q.lon-HOME_LON)*R*Math.cos(HOME_LAT),(q.lat-HOME_LAT)*R],height:q=>q.feet??0,hydro:()=>m},flightDeck,firstPerson=true,s=home(),room='',panel='',paused=false,joined=false,audio=false,forge={enabled:false,active:()=>false},keys,drag,joyX,joyY
 const keygen=()=>'',trail={rifle:false,hurt:0,blast(v){this.hurt+=v},claim(){}},notify=t=>said.push(t),W=680,H=410,waitForMaps=()=>false,openPanel=()=>{}
 const [lo,la]=[s.lon,s.lat],skyTime={available:true,frame(){return {sun:[Math.cos(lo),Math.sin(lo),0],days:0,toSky:x=>x}}}
 liveWorld.attach(m);giants.attach(m,c);c[20]=c[128]=c[170]=c[174]=1;c[173]=.44;c[177]=.6;c[178]=.8
 // The orders go out here and come in for everybody at the same moment.
 liveWorld.post=a=>out.push(a)
 function put(x,y){setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),s.yaw,0)}
 return {hear:(who,t,a)=>liveWorld.receive({events:[['x',who,t*1000,a]],eventCursor:1}),giants,s,said,out,trail,put,m,c,kinds:things,titanMoves,frame(t){
  s.time=t;const p=view(s),[x,y]=alpine.local(s);c.set([x,y,1.72,t,0,0,1.235,...p.basis.flat(),0]);c[21]=m.terrainLevel(x,y);giants.frame(p,x,y)}}`)(m,c,$,{body:stub(),createElement:stub,querySelectorAll:()=>[]},stub(),{now:()=>c[3]*1000},id)
}
const a=world('ann'),b=world('ben'),near=(p,q,e,why)=>assert(Math.abs(p-q)<=e,why+': '+p+' and '+q)
let t=100
const o=a.giants.actor(1,[0,0,1.3,0,0,0]),q=b.giants.actor(1,[0,0,1.3,0,0,0])
for(const w of [a,b])w.giants.actor(1).met=w.giants.actor(1).fought=w.giants.actor(1).given=1e9
// An order takes a while to reach everybody and carries the time of its arrival.
const lag=.3,mail=[]
let reins=null,input={}
function run(seconds,each=()=>{}){
 for(const end=t+seconds;t<end-1e-6;){
  t+=.05
  for(const w of [a,b])for(const m of w.out.splice(0))mail.push([t+lag,w===a?'ann':'ben',m])
  while(mail[0]?.[0]<=t){const [at,who,m]=mail.shift();for(const w of [a,b])w.hear(who,at,m)}
  a.frame(t);b.frame(t);if(reins)assert(reins.steer(.05,input)!==false);each()
 }
}
a.frame(t);let w=a.giants.whereabouts(o,t);a.put(w.x+300,w.y);b.put(w.x-900,w.y+700);run(1)
let host=a.giants.hosts().find(h=>h.id===1);assert(host&&!host.far&&host.ask,'close by it can be driven, and asked for its hand')
assert(b.giants.hosts().find(h=>h.id===1).far,'from farther off it can only be called')
b.giants.hosts().find(h=>h.id===1).ask.do();assert.equal(b.out[0][2],0,'calling sends it over');b.out.length=0
// Take the reins, and wait until everybody has heard.
reins=a.giants.reins(host);input={};run(6)
assert.equal(a.giants.ridden(o,t),'ann');assert.equal(b.giants.ridden(q,t),'ann')
const stood=[o.x,o.y];run(3);near(Math.hypot(o.x-stood[0],o.y-stood[1]),0,.01,'stands without a push')
assert(b.giants.reins({id:1}).steer(.05,{})===false,'one rider at a time');b.giants.reins({id:1}).off();b.out.length=0
// It walks where the player looks, also around a corner, and no faster than its legs.
let last=[o.x,o.y,o.yaw],fast=0,spun=0,feet=0,prior=null
const same=()=>{
 near(o.x,q.x,.02,'same place for both');near(o.y,q.y,.02,'same place for both');near(o.yaw,q.yaw,1e-4,'same heading for both')
 fast=Math.max(fast,Math.hypot(o.x-last[0],o.y-last[1])/.05);spun=Math.max(spun,Math.abs(o.yaw-last[2])/.05);last=[o.x,o.y,o.yaw]
 // A foot on the ground never slides.
 const k=o.k,cs=Math.cos(o.yaw),sn=Math.sin(o.yaw),soles=[0,1].map(i=>{const f=o.rig.feet;return [o.x+k*(f[2*i]*cs-f[2*i+1]*sn),o.y+k*(f[2*i]*sn+f[2*i+1]*cs),o.rig.legs[i].lift]})
 if(prior)for(const i of [0,1])if(soles[i][2]<.01&&prior[i][2]<.01)feet=Math.max(feet,Math.hypot(soles[i][0]-prior[i][0],soles[i][1]-prior[i][1]))
 prior=soles
}
input={forward:1};a.s.yaw=0;run(24,same)
near(Math.atan2(Math.sin(o.yaw-Math.PI/2),Math.cos(o.yaw-Math.PI/2)),0,.03,'it has turned to where the player looks')
const y=o.y;run(10,same);assert(o.y-y>450&&o.y-y<1100,'strides on: '+(o.y-y))
a.s.yaw=Math.PI;run(16,same);near(Math.cos(o.yaw+Math.PI/2),1,.01,'and right around')
assert(fast<110,'speed '+fast);assert(spun<.26,'turning '+spun);assert(feet<.6,'soles stay put '+feet)
input={forward:1,boost:true};run(4,same);const p=[o.x,o.y];run(5,same);assert(Math.hypot(o.x-p[0],o.y-p[1])>450,'and faster when asked')
input={};run(8,same);const e=2*a.giants.whereabouts(o,t).e;near(e,Math.round(e),1e-6,'stops on both feet')
// Its fists fall where the player looks, and do nothing to the one who throws them.
a.s.yaw=Math.PI/2-o.yaw;reins.strike('hammer');run(1);assert.equal(o.moves.at(-1).kind,'hammer');assert.equal(q.moves.at(-1).kind,'hammer')
reins.strike('sweep');run(.5);assert.equal(o.moves.at(-1).kind,'hammer','one blow at a time')
run(9);assert.equal(a.trail.hurt,0);input={forward:1};run(6);reins.strike('stomp');run(1);assert.equal(o.moves.at(-1).kind,'stomp')
run(4.6);const rate=a.giants.whereabouts(o,t).rate;assert(rate<.01,'it stands to stomp '+rate);run(4.4)
// Let go: it stands for a moment, then goes home by itself, for both.
reins.off();reins=null;run(6);assert.equal(a.giants.ridden(o,t),null);assert.equal(b.giants.ridden(q,t),null)
run(150);assert(Math.hypot(o.x-q.x,o.y-q.y)<3)
// A rider whose line went dead: it stops after a while.
w=a.giants.whereabouts(o,t);a.put(w.x+200,w.y);run(.1);reins=a.giants.reins(a.giants.hosts().find(h=>h.id===1));input={forward:1};run(5);reins=null;run(16);const lost=[o.x,o.y];run(4)
near(Math.hypot(o.x-lost[0],o.y-lost[1]),0,.01,'nobody at the reins')
reins=a.giants.reins({id:1});input={forward:1};run(8);
// Somebody who was looking the other way is put right by the next order.
q.errand=null;q.late=null;run(12);near(Math.hypot(o.x-q.x,o.y-q.y),0,60,'found again, within the time an order takes')
reins.off();reins=null
// The lens stands clear of the ground, before its eyes or behind its back.
reins=a.giants.reins({id:1});const view={lat:a.s.lat,lon:a.s.lon,basis:[[1,0,0],[0,0,1],[0,1,.1]]}
for(const third of [false,true])assert(reins.lens(view,third,0).every(Number.isFinite))
console.log('Titan reins: the same walk for everybody, planted soles, one rider, blows and letting go')
