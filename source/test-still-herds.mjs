// Animals and residents must never stand like statues: not in a world
// with a very old clock, not in the sun at 3 a.m. under Always day, not
// when a crew mate pauses, and not when somebody beside them is struck.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const data=new Map()
const stub=()=>({children:[],setAttribute(){},after(){},append(b){this.children.push(b);els[b.id]=b},querySelector(){return stub()},showModal(){},close(){},style:{},firstChild:{style:{}},lastChild:{}})
const els={},$=id=>els[id]??=stub()
const lib=['effects','physics','universe','wild','lives','weighing','natures','decide','kinds','things','herd','session','characters','jobs','trail'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 .replace('return {flush:save,attach','return {flush:save,actors:()=>actors,downed:id=>down.get(id)>clock,hurt,readAnimals,attach')
const reserveData=read('public/reserves.js','utf8').split('function reservePoint')[0]
const engineClock=read('public/alpine.js','utf8').match(/ let clockStart=0\n function engineClock[\s\S]*?\n }\n/)[0]
let wall=0
Function('m','c','$','document','localStorage','assert','performance',reserveData+lib+engineClock+`
let s=home(),panel='',joined=false,forge={enabled:false},audio=false,paused=false,sun=.8
const fieldcraft={lit:false,swish(){}}
function notify(){}
function menu(){}
const alpine={local:p=>[(p.lon-HOME_LON)*R*Math.cos(HOME_LAT),(p.lat-HOME_LAT)*R],scout(i,t){m.scout(i,t);return c.slice(150,162)}}
const pilotId='b',peers=new Map(),room=''
liveWorld.attach(m);trail.attach(m,c);trail.select(1)
// Dead animals lying in the scene, as the trail reports them.
let fallen=[]
function frame(x,y,dt=1/30){
 s.time+=dt;performance.tick(dt*1000);s.lat=HOME_LAT+y/R;s.lon=HOME_LON+x/(R*Math.cos(HOME_LAT))
 const p=view(s)
 c.set([x,y,1.72,engineClock(s.time),0,0,p.fov,...p.basis.flat()])
 c[20]=1;c[21]=m.walkHeight(x,y);c[128]=1;c[134]=1;c[144]=2
 c[170]=c[174]=1;c[173]=.8;c[177]=.6;c[178]=.8
 c[127]=joined?performance.now()/1000:0;c[241]=x-c[0];c[242]=y-c[1]
 trail.frame(p,x,y);if(fallen.length)m.clearRemains();for(const b of fallen)m.noteRemains(...b);liveWorld.animals()
 m.prepareFrame(320,180,1,0);m.visualPass(1)
}
const play=(x,y,n)=>{for(let i=0;i<n;i++)frame(x,y)}
const near=(x,y,r=60)=>trail.readAnimals().filter(o=>Math.hypot(o.x-x,o.y-y)<r)
const moved=(list,least)=>list.filter(o=>{const v=trail.readAnimals(o.id)[0];return v&&Math.hypot(v.x-o.x,v.y-o.y)>least}).length
// 1. A sword blow scatters the herd whatever the age of the world.
for(const age of [100,3e6,2e8]){
 s.time=age;play(-3600,-3600,20)
 const herd=near(-3600,-3600,90).filter(o=>o.type===2)
 assert(herd.length>=4,'bison at '+age)
 trail.hurt(herd[0],true,0)
 play(-3600,-3600,75)
 assert(moved(herd,1)>=herd.length*.5,'herd frozen at clock '+age+': '+moved(herd,1)+'/'+herd.length)
}
// Crossing into a new span of the engine clock must not send anybody
// home, or make a wounded animal forget to run.
s.time=15360*2-1;play(-3600,-3600,25)
const steady=near(-3600,-3600,60)
for(let i=0;i<12;i++){
 const before=new Map(trail.readAnimals().map(o=>[o.id,o]));frame(-3600,-3600)
 for(const o of trail.readAnimals()){const b=before.get(o.id);if(b&&o.type===2)assert(Math.hypot(o.x-b.x,o.y-b.y)<1,'jumped at the new span')}
}
assert(steady.length&&s.time>15360*2)
console.log('Herds flee at every world age and cross clock spans in place')
// The dead must not pin the living. In a fight they drop against and
// around the others, and a body counts as an obstacle.
const kinds=new Set()
for(const [name,ring] of [['beside a body',[.5]],['in a heap',[.4,.7,.9,.8]],['ringed by bodies',[1.2,1.2,1.2,1.2,1.2,1.2,1.2]]]){
 for(let n=0;n<5;n++){
  s.time+=60;fallen=[];play(-3600,-3600,30)
  const herd=near(-3600,-3600,70).filter(o=>!m.flies?.(o.type)&&(o.k||1)>.3)
  const o=herd.find(o=>n&&!kinds.has(o.type))??herd.find(o=>o.type===2),k=o.k||1
  kinds.add(o.type)
  fallen=ring.map((d,i)=>{const a=i*Math.PI*2/ring.length+.4,x=o.x+d*k*Math.cos(a),y=o.y+d*k*Math.sin(a);return [900+i,2,x,y,m.terrainLevel(x,y),k]})
  play(-3600,-3600,2);trail.hurt(trail.readAnimals(o.id)[0],true,0);play(-3600,-3600,75)
  const v=trail.readAnimals(o.id)[0],far=v?Math.hypot(v.x-o.x,v.y-o.y):9 // Small ones die of the blow.
  // A body can come to lie against a boulder, which is then named first.
  assert([2,3].includes(m.solidHit(...fallen[0].slice(2,5),.01,0)))
  assert(far>1,'animal '+o.type+' is held '+name+': '+far)
 }
}
// A walker still goes round a body in its way.
{
 const [,,x,y,z]=fallen[0],k=fallen[0][5]
 assert.equal(m.solidStep(x-4,y,x-.3,y,z,.3),1,'walked through a body')
 assert.equal(m.solidStep(x-.3,y,x-.4,y,z,.3),0,'held by a body')
}
assert(kinds.size>=8,'too few kinds: '+[...kinds])
console.log('Animals of '+kinds.size+' kinds get away when struck among the dead')
fallen=[]
// 2. Nothing holds an animal for good. One that a flood, a push or a new
// wall leaves where no step is allowed walks out, struck or not, and the
// diagnostics tool can say why it stood there.
const plight=id=>{const q=m.wildPlight(id);return q?[...new Float64Array(m.memory.buffer,q,42)]:null}
// Its place in the engine starts with its number and holds x and y next.
function hand(id){
 const [u,v]=new Float64Array(m.memory.buffer,m.wildSpot(id),2),all=new Float64Array(m.memory.buffer),ids=new Uint32Array(m.memory.buffer)
 for(let i=all.indexOf(u);i>0;i=all.indexOf(u,i+1))if(all[i+1]===v&&ids[2*i-2]===id)return (x,y)=>new Float64Array(m.memory.buffer,8*i,2).set([x,y])
 assert.fail('animal not found')
}
let held=0,freed=0
for(const struck of [true,false])for(const [x,y] of [[-3600,-900],[-3600,900]]){
 s.time+=60;play(x,y,40)
 const land=near(x,y,70).filter(o=>plight(o.id)?.[24]&&plight(o.id)[5]<.2).slice(0,5)
 for(const o of land){
  let spot;const lift=hand(o.id)
  for(let i=0;i<9000&&!spot;i++){
   const a=i*2.39996,r=.9*Math.sqrt(i),u=o.x+r*Math.cos(a),v=o.y+r*Math.sin(a)
   lift(u,v);const q=plight(o.id);if(q[25]===2&&!q[27])spot=[u,v]
  }
  if(!spot)continue
  held++
  if(struck)trail.hurt(trail.readAnimals(o.id)[0]||o,true,0)
  let far=0
  for(let i=0;i<(struck?120:1500)&&far<1;i++){frame(spot[0]+3,spot[1]);const q=trail.readAnimals(o.id)[0];far=q?Math.max(far,Math.hypot(q.x-spot[0],q.y-spot[1])):9} // Small ones die of the blow.
  assert(far>=1,(struck?'struck ':'')+'animal '+o.type+' is held at the water: '+far)
  freed+=far<9
 }
}
assert(freed>=5,'too few held animals: '+freed)
console.log(freed+' animals left the water’s edge where no step was allowed')
// Whoever fights back leaps away from the blow first. It never just stares.
const bold=new Set()
for(const [x,y] of [[-3600,-3600],[2870,-800],[3600,-3600],[3600,3400],[2500,-900]]){
 s.time+=60;play(x,y,30)
 for(const o of near(x,y,80).filter(o=>plight(o.id)?.[24]&&(o.k||1)>.75&&plight(o.id)[5]<.2)){
  if(bold.has(o.type))continue
  frame(o.x+1.8,o.y);const at=trail.readAnimals(o.id)[0];if(!at)continue
  trail.hurt(at,true,0);let far=0
  for(let i=0;i<75;i++){frame(o.x+1.8,o.y);const v=trail.readAnimals(o.id)[0];if(!v){far=9;break}far=Math.max(far,Math.hypot(v.x-at.x,v.y-at.y))}
  // A tortoise gets as far as a tortoise can.
  assert(far>Math.min(1,1.5*(lifeProfiles[o.type].gait?.run??9)),'animal '+o.type+' took a blow standing still: '+far);bold.add(o.type)
 }
}
assert(bold.size>=5,'too few kinds struck: '+[...bold])
console.log(bold.size+' large kinds move at once when struck')
// A plant that comes up under an animal, a thick bed all around it, or a log
// that lands on it must not hold it (Nathan's zebras at Sungrass Plains).
{
 const hit=new Set()
 const beds=new Float32Array(m.memory.buffer,m.cropData(),1+8*400),logs=new Float32Array(m.memory.buffer,m.stemData(),16)
 for(const what of ['one plant','a thick bed','a log']){
  s.time+=60;play(-3600,-3600,30)
  const herd=near(-3600,-3600,60).filter(o=>o.type===2&&(o.k||1)>.75&&!hit.has(o.id)&&!trail.downed(o.id)),o=herd[0];assert(o,'a bison for '+what);hit.add(o.id)
  if(what==='a log'){const z=m.terrainLevel(o.x,o.y);logs.set([o.x-3,o.y,z+.2,o.x+3,o.y,z+.2,.3,0x675832,4,0,0,0,0,0,0,0]);m.stemSize(1,1)}
  else{
   let n=0;for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)if(what!=='one plant'||!i&&!j){const x=o.x+.8*i,y=o.y+.8*j;beds.set([x,y,m.terrainLevel(x,y),.8,.6,0,0,0],1+8*n++)}
   beds[0]=n
  }
  frame(o.x+1.8,o.y)
  const row=plight(o.id);assert(row[25]===9,what+' is named: '+row[25])
  if(what==='one plant')assert(row[27]===12,'every way is open from a plant: '+row[27])
  // Metres walked, as one that fights back leaps away and comes again.
  const from=trail.readAnimals(o.id)[0];trail.hurt(from,true,0);let far=0,last=from
  for(let i=0;i<90;i++){frame(from.x+1.8,from.y);const v=trail.readAnimals(o.id)[0];if(!v){far=9;break}far+=Math.hypot(v.x-last.x,v.y-last.y);last=v}
  assert(far>2,what+' held a struck animal: '+far)
  beds[0]=0;m.stemSize(0,1);play(-3600,-3600,3)
 }
 console.log('No plant, bed or log holds an animal')
}
s.time+=60;play(-3600,-3600,30)
// 3. A crew mate whose game stands still hands the animals back.
joined=true
const o=near(-3600,-3600,90).find(o=>o.type===2&&!trail.downed(o.id)),row=[o.id,o.x,o.y,o.a,.5,0,0,1]
const mate=now=>peers.set('a',{at:now,ticked:peers.get('a')?.ticked??now,from:{},a:{7:50,20:[row]}})
mate(performance.now());play(-3600,-3600,15)
assert(Math.hypot(trail.readAnimals(o.id)[0].x-o.x,trail.readAnimals(o.id)[0].y-o.y)<.01,'a playing mate leads')
for(let i=0;i<12;i++){mate(performance.now());play(-3600,-3600,10)}
trail.hurt(trail.readAnimals(o.id)[0],true,0)
for(let i=0;i<8;i++){mate(performance.now());play(-3600,-3600,10)}
const after=trail.readAnimals(o.id)[0]
assert(!after||Math.hypot(after.x-o.x,after.y-o.y)>.5,'a paused mate still pins the herd')
assert(liveWorld.packet().poses.length>0)
performance.tick(1600);assert.equal(liveWorld.packet().poses.length,0,'a paused game must not lead')
joined=false;peers.clear()
console.log('A paused crew mate no longer freezes the animals')
// 4. Residents take walks, and get away from a blow.
play(14,20,2)
const posts=trail.actors().filter(o=>o.kind>=4).map(o=>({id:o.id,x:o.x,y:o.y}))
let far=0
for(let i=0;i<700;i++){frame(14,20);for(const p of posts){const v=trail.actors().find(o=>o.id===p.id);far=Math.max(far,Math.hypot(v.x-p.x,v.y-p.y))}}
assert(posts.length>=3&&far>.8&&far<7,'residents strolled '+far)
const victim=trail.actors().find(o=>o.kind>=4),from=trail.actors().filter(o=>o.kind>=4).map(o=>({id:o.id,x:o.x,y:o.y}))
frame(victim.x-1.4,victim.y);trail.hurt(victim,true,0);play(victim.x-1.4,victim.y,60)
for(const p of from){
 const v=trail.actors().find(o=>o.id===p.id)
 assert(Math.hypot(v.x-p.x,v.y-p.y)>1,'resident '+v.kind+' ignored the attack')
}
console.log('Residents stroll, and the victim and witnesses retreat')
`)(m,c,$,{createElement:stub,body:stub()},{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)},assert,{now:()=>wall,tick(ms){wall+=ms}})
// 5. Night by the clock with a fixed noon sky: day animals are up, and
// night animals still keep their real hours.
m.solarSeason(-.4,-.4)
const roaming=(t,real,shown)=>{
 m.habitatLight(real);m.shownLight(shown)
 let far=0,old
 for(let k=0;k<240;k+=6){m.scout(t,k);if(old)far+=Math.hypot(c[159]-old[0],c[160]-old[1]);old=[c[159],c[160]]}
 return far
}
for(const [t,name] of [[19,'camel'],[2,'bison'],[14,'day herd']]){
 const day=roaming(t,.8,2),asleep=roaming(t,-.8,2),shown=roaming(t,-.8,.8)
 assert(asleep<day*.5,name+' no longer rests at night')
 assert(shown>day*.9,name+' sleeps under a noon sky')
}
assert(roaming(16,-.8,.8)>roaming(16,.8,.8)*2,'night animals lost their hours')
console.log('Day animals are up whenever the sky shows day')
