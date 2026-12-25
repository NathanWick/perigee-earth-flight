// Titans and their energy, against the player, a rival and as friends: who is
// hit and who gets away, that every player sees the same, and who is a friend.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const module=new WebAssembly.Module(read('public/earth3d.wasm'))
const stub=()=>({append(){},classList:{toggle(){},remove(){},add(){}},querySelector:()=>stub(),setAttribute(){},addEventListener(){}})
const code=['physics','universe','mirror','helios','session','kinds','things','titan-kinds','titan-moves','giants'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 .replace('return {frame,draw,attach,hide,equip','return {actors,actor,pose,whereabouts,busy,kin,lightsOf,near:()=>near,frame,draw,attach,hide,equip')
function world(id){
 const m=new WebAssembly.Instance(module).exports;m.prepare();m.bake();m.seedVillage()
 const c=new Float32Array(m.memory.buffer,m.config(),256),el={},$=id=>el[id]??=stub()
 return Function('m','c','$','document','window','performance','pilotId','const handlers={};'+code+`
 const ambientLoad={level:0},said=[],out=[]
 let alpine={local:q=>[(q.lon-HOME_LON)*R*Math.cos(HOME_LAT),(q.lat-HOME_LAT)*R],height:q=>q.feet??m.terrainLevel(...alpine.local(q)),hydro:()=>m},flightDeck,firstPerson=true,s=home(),room='',panel='',paused=false,joined=false,audio=false,forge={enabled:false,active:()=>false},keys,drag,joyX
 const keygen=()=>'',trail={rifle:true,hits:[],blast(v,name){this.hits.push([v,name])},claim(){}},notify=t=>said.push(t),W=680,H=410,waitForMaps=()=>false,openPanel=()=>{}
 const [lo,la]=[s.lon,s.lat],skyTime={available:true,frame(){return {sun:[Math.cos(lo),Math.sin(lo),0],days:0,toSky:x=>x}}}
 liveWorld.attach(m);giants.attach(m,c);c[20]=c[128]=c[170]=c[174]=1;c[173]=.44;c[177]=.6;c[178]=.8
 liveWorld.post=a=>out.push(a)
 function put(x,y){setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),s.yaw,0)}
 return {id:pilotId,hear:(who,t,a)=>liveWorld.receive({events:[['x',who,t*1000,a]],eventCursor:1}),giants,s,said,out,trail,put,m,titanMoves,kinds:titanMoves.kinds,frame(t){
  s.time=t;const p=view(s),[x,y]=alpine.local(s);c.set([x,y,1.72,t,0,0,1.235,...p.basis.flat(),0]);c[21]=m.terrainLevel(x,y);giants.frame(p,x,y)}}`)(m,c,$,{body:stub(),createElement:stub,querySelectorAll:()=>[]},stub(),{now:()=>c[3]*1000},id)
}
const a=world('ann'),b=world('ben'),both=[a,b],{kinds}=a
let t=100
const send=(...e)=>{for(const w of both)w.hear('ann',t,e)}
// Orders go out only where a scene wants them to.
function run(until,{relay=true,each=()=>{}}={}){
 while(t<until-1e-6){
  t+=.05
  for(const w of both){const l=w.out.splice(0);if(relay)for(const e of l)for(const o of both)o.hear(w.id,t,e)}
  for(const w of both)w.frame(t);each()
 }
}
const clear=()=>{t+=700;for(const w of both){w.giants.actors.clear();w.out.length=w.said.length=w.trail.hits.length=0;w.put(0,0)}}
const call=(id,...at)=>both.map(w=>w.giants.actor(id,at)),still=l=>{for(const o of l)o.met=o.fought=o.spent=1e9;return l}
const finite=l=>{for(const q of l)for(const v of [q.at,q.from,q.to])assert(!v||v.every(Number.isFinite),q.kind)}
const wants=['beam','volley','sphere'].map((k,i)=>[k,11+i])
// Every kind of energy hits whoever stays and spares whoever runs in time.
for(let kind=0;kind<4;kind++)for(const [name,want] of wants)for(const stay of [true,false]){
 clear();const [o]=still(call(1,-600,1500,1.04,-1.2,kind,t));run(t+12,{relay:false})
 const at=[o.x+1000*Math.cos(o.yaw),o.y+1000*Math.sin(o.yaw)];for(const w of both)w.put(...at)
 send(14,1,want,...at,a.m.terrainLevel(...at),0);const move=o.moves.at(-1),from=t;let glow=0
 if(kind===3){assert(!move,'Bellwether harms no player');continue}
 assert.equal(move.kind,name)
 run(from+kinds[name].end,{relay:false,each(){
  if(!stay&&t>from+.8){const go=Math.min(400,85*(t-from-.8));a.put(at[0]-Math.sin(o.yaw)*go,at[1]+Math.cos(o.yaw)*go)}
  const l=a.giants.lightsOf(o,t);finite(l);glow=Math.max(glow,l.length)
 }})
 assert(glow,'it can be seen')
 const sum=a.trail.hits.reduce((n,[v])=>n+v,0)
 if(stay)assert(sum>30,o.name+' '+name+' lands: '+sum);else assert(sum<=20,o.name+' '+name+' misses whoever runs: '+JSON.stringify(a.trail.hits))
}
// Without its arms it still has the beam from its body.
{
 clear();const [o]=still(call(1,-600,1500,1.04,-1.2,1,t));run(t+5,{relay:false});for(const w of both)w.giants.actor(1).condition[2]=w.giants.actor(1).condition[3]=0
 send(14,1,13,0,0,0,0);assert.equal(o.moves.at(-1).kind,'beam')
}
// Shot at from out of reach, it answers with energy by itself.
{
 clear();const [o]=still(call(1,-600,1500,1.04,-1.2,0,t));run(t+5,{relay:false})
 const at=[o.x+1500*Math.cos(o.yaw),o.y+1500*Math.sin(o.yaw)];for(const w of both){w.put(...at);w.giants.actor(1).spent=0;w.giants.actor(1).prey='ann';w.giants.actor(1).wrath=t+30}
 b.put(at[0],at[1]+90);run(t+8);assert(o.moves.some(m=>kinds[m.kind].shot),'energy from afar')
}
// A fight from first to last: the same for everybody, beams and leaps in it.
const pair=(ids,kinds=[0,1],start=t)=>[call(ids[0],-1200,2400,1.12,-.44,kinds[0],start),call(ids[1],1480,2230,1.06,-2.85,kinds[1],start)]
let rival=2;while(a.giants.kin({id:1},{id:rival}))rival++
let mate=2;while(!a.giants.kin({id:1},{id:mate}))mate++
assert(a.giants.kin({id:mate},{id:1}),'friendship goes both ways')
{
 let n=0;for(let i=1;i<200;i++)for(let j=i+1;j<200;j++)n+=a.giants.kin({id:i},{id:j})
 assert(n/19701>.35&&n/19701<.55,'some are friends and some are not: '+n/19701)
}
const meet=(ids,sorts)=>{
 clear();const [p,q]=pair(ids,sorts);for(const o of [...p,...q])o.met=1e9
 const seen=new Set(),end=t+230;let least=Infinity
 run(end,{each(){
  for(const [o,r] of [p,q])if(Math.abs(t%1)<.05){
   assert(Math.hypot(o.x-r.x,o.y-r.y,o.z-r.z)<.02,'same place for both');finite(a.giants.lightsOf(o,t))
   assert([...o.row,...o.rig.gait,...o.eye].every(Number.isFinite))
  }
  for(const o of [p[0],q[0]])for(const m of o.moves)if(m.t<=t)seen.add(m.kind)
  if(p[0].errand?.kind==='duel'&&p[0].errand.fight.begin<t&&t<p[0].errand.fight.until)least=Math.min(least,Math.hypot(p[0].x-q[0].x,p[0].y-q[0].y))
 }})
 assert(p[0].hp&&q[0].hp,'both walk away');assert(!a.trail.hits.length&&!b.trail.hits.length,'nobody else is hurt: '+a.trail.hits)
 return {seen,least,p,q}
}
for(const sorts of [[0,1],[2,3]]){
 const {seen,least}=meet([1,rival],sorts)
 for(const k of ['stare','charge','dash','jab','upper','thrown','struggle','sphere','fall','roar'])assert(seen.has(k),k+' is part of the fight')
 assert(least>560&&least<760,'hand to hand '+least)
}
for(const sorts of [[0,1],[2,3]]){
 const {seen,least}=meet([1,mate],sorts)
 for(const k of ['nod','clasp','sphere'])assert(seen.has(k),k+' is part of the greeting')
 for(const k of ['jab','struggle','charge','fall','hook'])assert(!seen.has(k),'friends never fight')
 assert(least>800,'and keep their heads apart '+least)
}
for(const seed of [.1,.42,.77,0,.999]){const g=a.titanMoves.greet(seed);assert.deepEqual(g,a.titanMoves.greet(seed));assert(g.span>25&&g.span<50)}
// Called over, both are the player's friends, and so friends of each other,
// whatever they thought before. Two never stand in the same place.
{
 clear();const [p,q]=pair([1,rival]);for(const o of [...p,...q])o.fought=t
 a.put(0,900);b.put(60,900);send(14,1,0,0,900,a.m.terrainLevel(0,900),1);send(14,rival,0,0,900,a.m.terrainLevel(0,900),1)
 assert(a.said.some(n=>/2 Titans stand with you/.test(n)),a.said.join());assert(!b.said.some(n=>/your friend/.test(n)))
 assert(a.giants.kin(p[0],q[0])&&b.giants.kin(p[1],q[1]));run(t+70)
 assert(Math.hypot(p[0].x-q[0].x,p[0].y-q[0].y)>450,'side by side');assert(Math.hypot(p[0].x,p[0].y-900)<900,'it came')
 // They come along.
 for(const w of both)w.put(300,-2600);run(t+110);for(const o of [p[0],q[0]])assert(Math.hypot(o.x-300,o.y+2600)<1500,o.name+' comes along '+Math.hypot(o.x-300,o.y+2600))
 // Shoot at one, and that is over.
 const o=p[0];for(const w of both)w.hear('ann',t,[0,1,.5,300,-2600,a.m.terrainLevel(300,-2600)+1.7,.1])
 assert(!o.pals.has('ann')&&!p[1].pals.has('ann'),'no friend of whoever shoots it');assert(q[0].pals.has('ann'))
 // The other one stands up for the player.
 for(const r of [...p,...q])r.fought=-1e9
 o.prey='ann';o.wrath=t+50;a.out.length=0;run(t+30);assert(a.said.some(n=>/stands up for you/.test(n)),'its friend steps in: '+a.said.slice(-4));assert.equal(o.errand.kind,'duel')
}
console.log('Titan energy: twelve attacks and their escapes, fights and greetings alike for everybody, friends who come along and step in')
