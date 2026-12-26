// Titans against each other and as friends: that they fight with their bodies
// alone and every blow meets the other one's skin and stops there, that every
// player sees the same, and who is a friend.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
// The same fights every time.
let dice=+(process.env.SEED||7);Math.random=()=>{dice=Math.imul(dice^(dice>>>15),0x2c1b3c6d)+0x9e3779b9>>>0;return ((dice^(dice>>>13))>>>0)/4294967296}
const module=new WebAssembly.Module(read('public/earth3d.wasm'))
const stub=()=>({append(){},classList:{toggle(){},remove(){},add(){}},querySelector:()=>stub(),setAttribute(){},addEventListener(){}})
const code=['physics','universe','mirror','helios','session','kinds','things','weighing','natures','decide','titan-kinds','titan-worm','titan-wings','titan-moves','giants'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 .replace('return {frame,draw,attach,hide,equip','return {actors,actor,pose,whereabouts,busy,kin,closest,near:()=>near,frame,draw,attach,hide,equip')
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
// Nothing it has leaves its body.
for(const [name,k] of Object.entries(kinds))assert(!k.shot&&!k.fire,name+' is done by hand')
// How deep the solid shapes of two of them are in each other, by part. The
// parts are 0 the body, 1 the head and neck, 2 and 3 arms, 4 and 5 legs.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sat=v=>Math.min(1,Math.max(0,v))
const bones=o=>{const v=new Float32Array(a.m.memory.buffer,a.m.titanBones(a.giants.near().indexOf(o)),361),at=[o.x,o.y,o.z];return Array.from({length:v[0]},(_,n)=>[...v.subarray(1+9*n,10+9*n)].map((q,j)=>j<6?q+at[j%3]:q))}
function depth(a,b){
 const p=[0,1,2].map(i=>b[i]-a[i]),d=[0,1,2].map(i=>a[i+3]-a[i]),e=[0,1,2].map(i=>b[i+3]-b[i]),A=dot(d,d)||1,E=dot(e,e)||1,B=dot(d,e),D=dot(d,p),F=dot(e,p),den=A*E-B*B
 let u=den>1e-3?sat((D*E-B*F)/den):0,v=sat((B*u-F)/E);u=sat((B*v+D)/A)
 return a[6]+(a[7]-a[6])*u+b[6]+(b[7]-b[6])*v-Math.hypot(...p.map((n,i)=>n+e[i]*v-d[i]*u))
}
// Shot at from far out of reach, from the ground or from a ship, it walks
// over. Nothing flies back.
{
 clear();const [o]=still(call(1,-600,1500,1.04,-1.2,0,t));run(t+5,{relay:false})
 const at=[o.x+4200*Math.cos(o.yaw),o.y+4200*Math.sin(o.yaw)];for(const w of both){w.put(...at);w.hear('ann',t,[0,1,.5,...at,a.m.terrainLevel(...at)+1.7,.1])}
 run(t+9);assert.equal(o.errand?.kind,'hunt','it comes for whoever shot it');assert(!a.trail.hits.length)
}
// One that flies and one that rises out of the ground come right up to those
// that walk, whose bodies feel for whatever they touch.
for(const kind of [4,5])for(const other of [0,1,2,3]){
 clear();const [o]=call(5,-600,1500,1.04,-1.2,kind,t);run(t+13,{relay:false})
 // The worm comes up for somebody, and there the other one already stands.
 const at=kind===4?[o.x+900,o.y]:[o.x+150*Math.cos(o.yaw),o.y+150*Math.sin(o.yaw)],[q]=still(call(6,...at,1.04,o.yaw,other,t));let met=0
 run(t+9,{relay:false});send(14,5,0,...at,a.m.terrainLevel(...at),0)
 run(t+40,{relay:false,each(){if(q.bones?.length&&o.bones?.some(b=>b[8]===1))met++}})
 assert(met>10,q.name+' feels '+o.name+' beside it '+met)
 for(const v of [...q.rig.gait,q.press])assert(Number.isFinite(v),q.name+' keeps its shape beside '+o.name)
}
// One that lost its head doesn't know who it was.
{
 clear();const l=still(call(1,-600,1500,1.04,-1.2,0,t));run(t+5,{relay:false});for(const o of l)o.condition[1]=0
 for(const w of both)w.hear('ann',t,[0,1,.5,0,0,a.m.terrainLevel(0,0)+1.7,.1]);assert(!(t<l[0].wrath))
}
// A fight from first to last: the same for everybody.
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
 const seen=new Set(),end=t+230,deep=[0,0],struck=new Map();let least=Infinity
 run(end,{each(){
  for(const [o,r] of [p,q])if(Math.abs(t%1)<.05){
   assert(Math.hypot(o.x-r.x,o.y-r.y,o.z-r.z)<.02,'same place for both')
   assert([...o.row,...o.rig.gait,...o.eye].every(Number.isFinite))
  }
  const [o,r]=[p[0],q[0]],f=o.errand?.fight
  for(const m of [...o.moves,...r.moves])if(m.t<=t)seen.add(m.kind)
  if(!(o.errand?.kind==='duel'&&f.begin<t&&t<f.until-3))return
  const A=bones(o),B=bones(r);least=Math.min(least,Math.hypot(o.x-r.x,o.y-r.y))
  for(const u of A)for(const v of B)if(u[8]<2&&v[8]<2)deep[0]=Math.max(deep[0],depth(u,v));else if(u[8]<4&&v[8]<4&&u[8]!==v[8])deep[1]=Math.max(deep[1],depth(u,v))
  // The moment a blow lands that was not dodged, the limb is at the skin.
  for(const [w,X,Y] of [[o,A,B],[r,B,A]])for(const m of w.moves){
   const k=kinds[m.kind],u=t-m.t-k.hit;if(!k.hit||!m.to||Math.abs(u)>.11)continue
   const gap=-Math.max(...X.filter(b=>m.kind==='kick'?b[8]>3:b[8]===2||b[8]===3).flatMap(b=>Y.map(c=>depth(b,c))))
   struck.set(m,Math.min(gap,struck.get(m)??1e9))
  }
 }})
 assert(p[0].hp&&q[0].hp,'both walk away');assert(!a.trail.hits.length&&!b.trail.hits.length,'nobody else is hurt: '+a.trail.hits)
 const short=[...struck].filter(([m])=>m.safe!=='slip'&&m.safe!=='duck').map(([m,v])=>[Math.round(v),m.kind,m.safe||'']).sort((a,b)=>a[0]-b[0])
 return {seen,least,p,q,deep,short,blows:struck.size,near:a.giants.closest(p[0],q[0])}
}
const all=new Set()
for(const sorts of [[0,1],[2,3],[0,2]]){
 const {seen,least,deep,short,blows,near}=meet([1,rival],sorts);for(const k of seen)all.add(k)
 for(const k of ['stare','flinch','reel','knee','fall','roar'])assert(seen.has(k),k+' is part of the fight')
 assert(blows>16,'it is a fight, not a wait: '+blows)
 assert(least>.9*near&&least<1.05*near,'hand to hand '+least+' of '+near)
 // In metres, on bodies a kilometre and a half tall. It was 290 and 230 once.
 assert(deep[0]<75,'heads and chests stay out of each other '+deep[0]);assert(deep[1]<200,'and so do arms '+deep[1])
 assert(short[short.length>>1][0]<90&&short.at(-1)[0]<200,'blows land on the skin '+short.join(' '))
}
for(const k of ['jab','cross','hook','dig','cover'])assert(all.has(k),k+' is seen')
for(const sorts of [[0,1],[2,3]]){
 const {seen,least,deep}=meet([1,mate],sorts)
 for(const k of ['nod','clasp'])assert(seen.has(k),k+' is part of the greeting')
 for(const k of ['jab','hook','fall','reel'])assert(!seen.has(k),'friends never fight')
 assert(least>700,'and keep their heads apart '+least);assert(deep[0]<60,'even with their arms clasped '+deep[0])
}
// Every fight there can be: in reach, never on the same foot twice, and at a
// boxer's pace.
for(let i=0;i<300;i++){
 const f=a.titanMoves.duel(i/299,0,{near:900,wide:1200,kicks:[true,false]});assert.deepEqual(f,a.titanMoves.duel(i/299,0,{near:900,wide:1200,kicks:[true,false]}))
 assert(f.span>50&&f.span<120,'span '+f.span)
 for(const who of [0,1]){
  let free=0,x=who?600:-600,y=0;for(const q of f.steps.filter(q=>q.who===who)){assert(q.t>=free-1e-6,'one step after the other');assert(Math.hypot(q.x-x,q.y-y)<620&&Math.hypot(q.x-x,q.y-y)/q.span<760,'no leaps '+Math.hypot(q.x-x,q.y-y));free=q.t+q.span;x=q.x;y=q.y}
  assert(Math.hypot(x,y)<1800,'they stay where they met')
 }
 assert(!f.script.some(q=>q.who===0&&q.kind==='jab'&&q.t<0));assert.equal(f.script.filter(q=>q.kind==='fall').length,1);assert.equal(f.script.find(q=>q.kind==='fall').who,1-f.won)
}
for(const seed of [.1,.42,.77,0,.999]){const g=a.titanMoves.greet(seed);assert.deepEqual(g,a.titanMoves.greet(seed));assert(g.span>14&&g.span<40)}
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
// At the reins the same button boxes when another Titan stands before it. The
// other one feels it, remembers, comes up to its fists and answers.
{
 clear();const p=call(1,0,2400,1,0,2,t),q=call(rival,1000,2400,1,Math.PI,3,t);still([...p,...q]);run(t+6,{relay:false})
 for(const w of both){const [o,r]=[1,rival].map(i=>w.giants.actor(i));w.put(o.x,o.y-30)}
 const [o,r]=[p[0],q[0]];r.fought=o.fought=1e9;r.spent=0
 const h=a.giants.reins({id:1});assert(h);let hits=0,answers=0
 const way=()=>{a.s.yaw=Math.PI/2-Math.atan2(r.y-o.y,r.x-o.x)}
 for(let i=0;i<600;i++){way();const far=Math.hypot(r.x-o.x,r.y-o.y);h.steer(.05,{forward:1});if(i%5===0)h.strike('hammer');run(t+.05)}
 for(const m of o.moves)if(m.foe===rival&&m.safe!=='far')hits++
 for(const m of r.moves)if(m.foe===1)answers++
 assert(hits>2,'its fists reach '+hits+' '+[...new Set(o.moves.map(m=>m.kind))]);assert(answers>1,'and it is answered '+answers)
 assert(Math.hypot(r.x-o.x,r.y-o.y)>.8*a.giants.closest(o,r),'without walking through each other '+Math.hypot(r.x-o.x,r.y-o.y))
 assert(b.giants.actor(1).moves.filter(m=>m.foe===rival).length===o.moves.filter(m=>m.foe===rival).length,'the other player sees the same blows');h.off()
}
console.log('Titan fights: by hand alone, blow on skin, bodies apart, alike for everybody, boxing at the reins, friends who come along and step in')
