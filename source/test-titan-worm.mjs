// The worm: it breaks out where it is called, follows its own head, feels
// steps, hunts who shot it and can be steered. Two players see the same one.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const module=new WebAssembly.Module(read('public/earth3d.wasm'))
const stub=()=>({append(){},replaceChildren(){},classList:{toggle(){},remove(){},add(){}},querySelector:()=>stub(),setAttribute(){},addEventListener(){}})
const code=['physics','universe','mirror','helios','session','kinds','things','weighing','natures','decide','titan-kinds','titan-worm','titan-moves','giants'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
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
 return {hear:(who,t,a)=>liveWorld.receive({events:[['x',who,t*1000,a]],eventCursor:1}),alert:()=>stub,giants,s,said,out,trail,put,m,c,W:titanWorm,mover:titanKinds.list[4].mover,at:()=>alpine.local(s),frame(t){
  s.time=t;const p=view(s),[x,y]=alpine.local(s);c.set([x,y,1.72,t,0,0,1.235,...p.basis.flat(),0]);c[21]=m.terrainLevel(x,y);giants.frame(p,x,y)}}`)(m,c,$,{body:stub(),createElement:stub,querySelectorAll:()=>[]},stub(),{now:()=>c[3]*1000},id)
}
const SITE=[4500,-12000],ID=70000001,a=world('ann'),b=world('ben'),near=(p,q,e,why)=>assert(Math.abs(p-q)<=e,why+': '+p+' and '+q)
let t=100,reins=null,input={},say=process.env.SAY
const lag=.3,mail=[],spawn=[4,ID,SITE[0],SITE[1],1.3,2,4]
const told=[],hear=(...v)=>{told.push(v);for(const w of [a,b])w.hear(...v)}
function run(seconds,each){
 for(const end=t+seconds;t<end-1e-6;){
  t+=.1
  for(const w of [a,b])for(const m of w.out.splice(0))mail.push([t+lag,w===a?'ann':'ben',m])
  while(mail[0]?.[0]<=t){const [at,who,m]=mail.shift();hear(who,at,m)}
  a.frame(t);b.frame(t);if(reins)assert(reins.steer(.1,input)!==false);check(a,b);if(each?.()===false)return true
 }
}
// Both see the very same body, and it never jumps.
let before=null,jump=0,tail=0
function check(a,b){
 const o=a.giants.actors.get(ID),q=b.giants.actors.get(ID);if(!o||!q)return
 for(const w of [a,b])w.giants.pose(w.giants.actors.get(ID),t)
 // Where it bends its neck to depends on where each has last seen the other.
 const slack=o.poseLean?60:.01;near(o.x,q.x,slack,'same place for both');near(o.y,q.y,slack,'same place for both');assert.equal(o.hidden,q.hidden)
 const p=o.points.map(v=>v.slice())
 if(before&&before.t===t-.1&&!(o.hidden&&before.hidden)&&o.hp)p.forEach((v,j)=>{const d=Math.hypot(v[0]-before.p[j][0],v[1]-before.p[j][1],v[2]-before.p[j][2]);if(d>jump){jump=d;if(d>22)console.log('step',d.toFixed(1),'part',j,'run',o.run?.kind,(t-o.run?.at).toFixed(1),'z',v[2]-before.p[j][2])}})
 before={t,p,hidden:o.hidden}
 // Its parts stay as far apart as they are long.
 const L=a.W.LENGTH*o.k/(a.W.POINTS-1);for(let j=1;j<p.length;j++)if(o.hp){const d=Math.hypot(p[j][0]-p[j-1][0],p[j][1]-p[j-1][1],p[j][2]-p[j-1][2]);assert(d<L*1.02&&d>L*.45,`stretched ${d/L} at ${j} in ${o.run?.kind}`)}
}
const log=(...v)=>say&&console.log(t.toFixed(1),...v)
a.put(SITE[0]+1250,SITE[1]);b.put(SITE[0]+3500,SITE[1]+400)
a.frame(t);b.frame(t);hear('ann',t,spawn)
let o,top=-1e9
run(45,()=>{o=a.giants.actors.get(ID);top=Math.max(top,o.points[0][2]-o.z)})
log('rise',o.run.kind,'top',top/o.k);assert(top>330*o.k,'it leaps right out when it is called');assert(a.trail.hurt===0,'not onto its caller')
// Nobody moves: it goes about its own round and leaves them alone.
run(20);assert.equal(o.run.kind,'rise','it feels nobody who stands still')
let waits=0;run(200,()=>{waits+=o.hidden});log('hidden share',waits/2000,o.run.kind);assert.equal(o.run.kind,'rise')
// Steps bring it over. It comes up in front of them and bends down.
a.s.v=4;assert(run(240,()=>o.run.kind!=='look'),'steps bring it');a.s.v=0;const arrive=o.run.at+o.run.line.arrive;log('look',(arrive-t).toFixed(1),'s to arrive')
run(arrive-t+8);const [px,py]=a.at(),reach=Math.hypot(o.x-px,o.y-py)/o.k,high=(o.points[0][2]-o.z)/o.k
log('head',reach,'away',high,'high jaw',o.jaw);assert(reach<430&&high>60&&high<420,'it bends over you: '+reach+' '+high);assert(o.jaw>.9,'and opens its jaws')
assert.equal(a.trail.hurt,0);
// A round in the throat. Whoever fired it is hunted.
hear('ann',t,[0,ID,2,px,py,0,0]);assert.equal(o.hp,3);run(1.5);assert(o.jaw<.1,'its jaws snap shut')
let marked=0;assert(run(120,()=>{if(o.run.kind==='strike')return false}),'and it comes');log('strike after',t-arrive-8)
const kind=()=>o.run.kind,hole=()=>o.run.line.holes.find(h=>h.up),h=hole(),at=o.run.at;log('hole in',h.t,'from me',Math.hypot(h.x-px,h.y-py))
// Somebody who joins now sees the same worm in the same place.
{const c=world('cy');c.put(px+900,py);c.frame(t);for(const v of told)c.hear(...v);c.frame(t);const q=c.giants.actors.get(ID);c.giants.pose(q,t);near(q.x,o.x,.01,'late');near(q.y,o.y,.01,'late');assert.equal(q.run.kind,'strike')}
near(Math.hypot(h.x-px,h.y-py),0,20,'it aims at whoever stands still');assert(h.t>5,'with time to run: '+h.t)
run(at+h.t-t-3);b.put(px+40,py);run(4.5);assert(a.trail.hurt>=90,'who stays is swallowed '+a.trail.hurt);assert(b.trail.hurt>=90)
a.trail.hurt=b.trail.hurt=0
// Next time ann runs.
const shoot=(who,times=1)=>{for(let i=0;i<times;i++)hear(who,t,[0,ID,1,...a.at(),0,0,2])}
shoot('ann');assert.equal(o.hp,3)
assert(run(160,()=>o.run.kind!=='strike'||o.run.at===at),'it comes again while it is angry')
const e=hole();a.put(e.x+165*o.k,e.y+20);b.put(px+3000,py);run(o.run.at+e.t-t+2);assert.equal(a.trail.hurt,0,'who gets away stays whole '+a.trail.by)
run(150);log('later',o.run.kind,'hurt',a.trail.hurt)
// --- Riding -----------------------------------------------------------------
a.put(SITE[0]+1250,SITE[1]);hear('ann',t,spawn);run(60);o=a.giants.actors.get(ID)
hear('ann',t,[14,ID,0,...a.at(),0,0])
assert.equal(o.run.kind,'look','it comes when called');run(o.run.at+o.run.line.arrive+6-t)
a.put(o.points[0][0]+30,o.points[0][1]);run(.2);const host=a.giants.hosts().find(h=>h.id===ID);log('host',host);assert(host&&!host.far)
a.trail.hurt=0;reins=a.giants.reins(host);a.s.yaw=0;input={forward:1};run(30,()=>{const q=a.giants.seats(host)[0].at;a.put(q[0],q[1]);assert(q[2]>a.m.terrainLevel(q[0],q[1])-.01,'a rider is never under the ground')})
near(Math.cos(o.yaw-Math.PI/2),1,.03,'it goes where its rider looks');log('speed',o.speed,'height',(o.points[0][2]-o.z)/o.k);assert(o.speed>40)
for(const [kind,least,most] of [['hammer',90,190],['stomp',280,420],['sweep',340,520],['both',460,680]]){
 let top=-1e9,low=1e9;const from=t;while(!(o.run.feat===kind)&&t<from+20){reins.strike(kind);run(.7)}
 log(kind,'after',t-from);run(kind==='sweep'?30:18,()=>{const q=a.giants.seats(host)[0].at;a.put(q[0],q[1]);const h=(o.points[0][2]-o.z)/o.k;top=Math.max(top,h);low=Math.min(low,h);assert(q[2]>a.m.terrainLevel(q[0],q[1])-.01)})
 log(kind,'top',top,'low',low);assert(top>least&&top<most,kind+' '+top)
}
input={};run(40);assert(o.speed<1,'it stops when nobody pushes '+o.speed)
assert.equal(a.trail.hurt,0,'and never hurts its rider');reins.off();reins=null;run(60);assert(o.hidden,'let go, it goes home under the ground')
// --- Its end ----------------------------------------------------------------
a.put(o.x+900,o.y);hear('ann',t,[14,ID,0,...a.at(),0,0]);run(o.run.at+o.run.line.arrive+7-t)
const tower=o.points[0][2]-o.z;for(let i=0;i<4;i++)hear('ben',t,[0,ID,2,...a.at(),0,0])
assert.equal(o.hp,0);run(9);const lies=o.points[0][2]-a.m.terrainLevel(o.points[0][0],o.points[0][1]);log('fell from',tower,'to',lies,'over',Math.hypot(o.points[0][0]-o.points[8][0],o.points[0][1]-o.points[8][1]))
assert(tower>150&&lies<90*o.k,'it falls over');run(5);assert(!a.giants.near().includes(o),'and the land closes over it')
assert(jump<20,'it never jumps: '+jump.toFixed(1)+' m in a tenth of a second')
console.log('worm: leaps, looks, hunts, is ridden and dies the same for both; fastest part',(jump*10).toFixed(0),'m/s')
