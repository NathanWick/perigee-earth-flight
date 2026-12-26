// The picture, the sound and the shake of a nuclear burst or an asteroid
// impact all run on one clock. Check their shape without a graphics card or
// an audio device.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const js=name=>read('public/'+name+'.js','utf8')
Function(js('shockwave'))();Function(js('blast'))();Function(js('blast-audio'))()
const radii={2:[350,650,1100,1800,2750],1:[45,75,110,165,220]}
const at=(kind,power,time)=>blastModel.shape({kind,power,time,r:radii[kind][power-1]})
for(const kind of [1,2])for(let power=1;power<=5;power++){
 const end=blastModel.life({kind})
 let last=at(kind,power,0)
 for(let t=.05;t<end;t+=.25){
  const b=at(kind,power,t)
  assert(Object.values(b).every(v=>typeof v==='boolean'||Number.isFinite(v)),`${kind}/${power} at ${t}`)
  for(const k of ['rise','ball','cap','skirt'])assert(b[k]>=last[k]-1e-6,k+' never shrinks')
  assert(b.heat<last.heat&&b.fade<=last.fade,'cools and fades one way')
  last=b
 }
 assert(at(kind,power,end).fade===0,'gone when the event ends')
 if(power>1)for(const k of ['rise','cap'])assert(at(kind,power,20)[k]>at(kind,power-1,20)[k],'a larger yield is a larger cloud')
}
{
 // The light comes twice: a spike, a dip, then the long pulse. Its peak
 // follows the measured .0417 W^.44 seconds.
 const light=t=>at(2,3,t).pulse,peak=.0417*1000**.44
 assert(light(.001)>light(.08)&&light(peak)>light(.08)&&light(peak)>light(4*peak))
 assert(Math.abs(at(2,3,60).rise-6700)<900,'a megaton cloud climbs about 6.7 km in its first minute')
}
for(const kind of [1,2]){
 // The bright start lasts half as long again, then everything runs on as
 // before. The smoke stays thick for more than three minutes.
 const pace=at(kind,3,1).pace,b=at(kind,3,3*pace)
 assert(Math.abs(b.glow-2*pace)<1e-6&&at(kind,3,60).glow<60&&at(kind,3,60).glow>45,'light held longer: '+b.glow)
 assert(at(kind,3,200).fade===1&&at(kind,3,250).fade<.9&&blastModel.life({kind})===300)
}
console.log('Fireball, double pulse, climb and fade passed')
{
 // Dust lies on the land. Over a mountain none of it hangs at the height of
 // the burst: it runs down every side, farther than on a plain, drains off
 // the top and gathers in the valleys. The bomb and the ground are inputs.
 const land=height=>({terrainLevel:(x,y)=>height(x,y),waterDepth:(x,y)=>x>900&&x<1300?2:0})
 const cast=(height,extra)=>{const q={kind:2,power:3,r:1100,x:0,y:0,z:height(0,0),burst:300,time:0,...extra};blastModel.survey(q,land(height));return q}
 const lie=(q,time)=>{q.time=time;const b=blastModel.shape(q),l=blastModel.lie(q,b);return {b,l,rim:[...l.rim]}}
 const plain=cast(()=>200),peak=cast((x,y)=>900*Math.exp(-(x*x+y*y)/2.4e6)),slope=cast(x=>1000-.25*x)
 const mean=a=>a.reduce((n,v)=>n+v,0)/a.length
 for(const q of [plain,peak,slope]){
  let far=0
  for(let t=.05;t<95;t+=1.3){const {b,l}=lie(q,t);assert(l.data.every(Number.isFinite)&&l.far>=far*.9&&l.far<l.half);far=l.far}
 }
 const flat=lie(plain,40),hill=lie(peak,40),tilt=lie(slope,40)
 assert(Math.max(...flat.rim)-Math.min(...flat.rim)<1&&Math.abs(mean(flat.rim)-flat.b.skirt)<flat.b.skirt*.03,'a ring on a plain, as before')
 assert(mean(hill.rim)>mean(flat.rim)*1.04,'it runs down a mountain')
 assert(tilt.rim[0]>flat.rim[0]*1.1&&tilt.rim[24]<flat.rim[24]*.97,'down a slope rather than up it')
 const n=blastModel.cells,cell=(l,x,y)=>4*(Math.round((y/l.half*.5+.5)*(n-1))*n+Math.round((x/l.half*.5+.5)*(n-1)))
 const top=cell(hill.l,0,0),foot=cell(hill.l,2600,0)
 assert(hill.l.data[foot]<-500,'and lies at the foot, not level with the top')
 assert(hill.l.data[top+2]<hill.l.data[foot+2],'thin on the summit, deep at the foot')
 assert(lie(plain,80).b.skirtHeight<lie(plain,20).b.skirtHeight*.75,'it settles')
 assert(flat.l.wet.some(v=>v)&&!flat.l.wet.every(v=>v),'steam only where there was water')
 // The same at any frame rate, and after a jump back.
 const slow=cast(x=>1000-.25*x),quick=cast(x=>1000-.25*x)
 for(let t=0;t<=30;t+=.016)lie(slow,t)
 assert(Math.max(...lie(slow,30).rim.map((v,i)=>Math.abs(v-lie(quick,30).rim[i])))<1e-3)
 lie(quick,3);assert.deepEqual(lie(quick,30).rim,lie(slow,30).rim)
 // Survey a few rows at a time while the bomb falls.
 const late={kind:2,power:1,r:350,x:0,y:0,z:0,burst:160,time:-1};let turns=0
 while(!blastModel.survey(late,land(()=>0),3)&&turns++<99);assert.equal(turns,21)
 console.log('Dust that follows the land, runs downhill, settles and steams over water passed')
}

{
 // Clouds near each other are one flow, whatever made them.
 const cloud=(x,extra)=>({kind:2,power:3,r:1100,x,y:0,z:0,burst:400,time:0,...extra})
 const run=(list,seconds,dt=1/30,push)=>{for(let t=0;t<seconds-1e-6;t+=dt){for(const q of list)q.time+=dt;blastModel.mingle(list,dt,push)}return list}
 const top=q=>blastModel.shape(q).rise,alone=top({...cloud(0),time:60})
 const [a,b]=run([cloud(0),cloud(3000)],60)
 assert(a.sway.x>200&&Math.abs(a.sway.x+b.sway.x)<1,'they draw together: '+a.sway.x)
 assert(3000+b.sway.x-a.sway.x>-1,'without passing each other')
 assert(top(a)>alone*1.03&&top(a)<alone*1.4,'and climb higher as one: '+top(a)/alone)
 const [c,d]=run([cloud(0),cloud(3000)],60,1/8);assert(Math.abs(c.sway.x-a.sway.x)<.05*a.sway.x&&Math.abs(c.sway.z-a.sway.z)<.05*a.sway.z,'the same at any frame rate')
 const near=run([cloud(0),cloud(900)],1.2);assert(near[0].sway.x<-5,'young fireballs push each other apart: '+near[0].sway.x)
 const old=cloud(0,{time:20}),young=cloud(1500,{time:-1});run([old,young],25);assert(old.sway.x>0&&young.sway.z>old.sway.z,'the later one is drawn up through the older')
 const far=run([cloud(0),cloud(40000)],30);assert(!far[0].mates.length&&Math.hypot(far[0].sway?.x||0,far[0].sway?.z||0)<1e-9)
 const mixed=run([cloud(0),{kind:1,power:5,r:220,x:1800,y:300,z:40,time:0}],40);assert(mixed[1].sway.x<mixed[0].sway.x*-1,'the small one gives way more')
 const many=run(Array.from({length:12},(_,i)=>cloud(700*i,{y:300*(i%4),time:-i*.7})),50,.25);assert(many.every(q=>q.mates.length<=3&&Object.values(q.sway).flat().every(Number.isFinite)))
 // The other blast went off when this cloud was `time` seconds old.
 const blown=time=>{const q=cloud(0,{time});return run([q],10,1/30,(x,y,h,dt,own,late,heed)=>[5*dt*heed({age:q.time-time}),0])[0].sway}
 assert(Math.abs(blown(40).x-50)<1,'a front shoves a single cloud');assert(blown(0).x>2&&blown(0).x<15,'one that still boils stands up to it: '+blown(0).x)
 // Another blast beside an older cloud: the wind cuts the stem and drives the
 // dust, moves the cap least, and leaves less smoke the closer it is.
 const gust=(x,age=30,dt=1/30)=>{
  shockwave.clear();const q=cloud(0,{time:age});blastModel.survey(q,{terrainLevel:()=>0,waterDepth:()=>0});q.sway=undefined
  shockwave.add({x,y:0,r:1100,burst:400});const actor={body:0}
  for(let t=0;t<30-1e-6;t+=dt){shockwave.step(actor,dt);q.time+=dt;blastModel.mingle([q],dt,shockwave.sweep)}
  blastModel.flow(q);shockwave.clear();return q
 }
 const hit=gust(-3000),s=hit.sway,off=gust(-9000),[a0,,b0]=blastModel.bow(hit),mid=.25*a0+.5*b0+.25*s.x
 assert(s.low[0]>150&&s.low[0]>s.mid[0]&&s.mid[0]>s.x&&s.x>10,'blown away, the foot most: '+[s.low[0],s.mid[0],s.x])
 assert(Math.abs(mid-s.mid[0])<1e-6,'the axis passes through all three')
 assert(s.torn[0]>.4&&s.torn[0]>s.torn[1]&&s.torn[1]>s.torn[2]&&s.torn[2]>.03&&s.torn[0]<.95,'and torn: '+s.torn)
 assert(off.sway.torn[0]<.45*s.torn[0]&&off.sway.low[0]<.5*s.low[0],'less from farther away: '+off.sway.torn)
 const fresh=gust(-3000,1).sway.torn;assert(fresh[0]<.7*s.torn[0]&&fresh[1]<.7*s.torn[1],'a young cloud boils on: '+fresh+' and '+s.torn)
 const rough=gust(-3000,30,1/6).sway;assert(Math.abs(rough.low[0]-s.low[0])<.03*s.low[0]&&Math.abs(rough.torn[0]-s.torn[0])<.03,'the same at any frame rate')
 const half=blastModel.cells&&hit.land.rim.length/2;assert(hit.land.rim[0]>hit.land.rim[half]+200,'its dust runs before the wind: '+[hit.land.rim[0],hit.land.rim[half]])
 assert.deepEqual(blastModel.bow(cloud(0)),[0,0,0,0]);assert.deepEqual(blastModel.drawn(cloud(0)),[0,0,0])
 {
  // The ring itself bashes a cloud in, when it gets there and on that side
  // first. The far side moves last, and nothing moves ahead of the ring.
  const q=cloud(0,{time:60,wave:7}),b=blastModel.shape(q),far=3500,w={x:-far,y:0,r:1100,burst:b.rise,id:8,age:0}
  const blow=(age,x,y=0)=>{const p=[x,y,b.rise],o=blastModel.shoved(blastModel.struck({...q,time:60+age},b,[{...w,age}]),b,...p);return o[0]-x}
  const side=.8*b.cap,meets=x=>(far+x)/shockwave.speed/1.08
  assert(!blow(meets(-side)-.2,-side)&&!blow(meets(side)-.2,side),'still until the ring is there')
  assert(blow(meets(-side)+1.5,-side)>.3*b.cap&&!blow(meets(-side)+1.5,side),'the near side caves in first')
  assert(blow(meets(side)+1.5,side)>.15*b.cap,'then the far side bulges')
  assert(blow(meets(0)+1.5,0)>blow(meets(0)+1.5,0,.9*b.cap),'deepest in the middle')
  assert(blow(meets(0)+20,0)<blow(meets(0)+1.5,0),'and it springs part of the way back')
  assert(!blastModel.struck(q,b,[{...w,age:9,id:7}]).length&&!blastModel.struck(q,b,[{...w,age:9,of:7}]).length,'its own ring leaves it alone')
  const heavy=blastModel.struck(q,b,Array.from({length:9},(_,i)=>({...w,age:9,id:20+i,x:-far-300*i})));assert(heavy.length===blastModel.blows&&heavy[0].deep>heavy[1].deep,'only the hardest count')
  assert.deepEqual(blastModel.struck(q,b,undefined),[])
 }
 // Their dust stops where it meets and piles up there.
 const flat={terrainLevel:()=>0,waterDepth:()=>0},pair=[cloud(0),cloud(3000)],one=cloud(0)
 for(const q of [...pair,one])blastModel.survey(q,flat);run(pair,30);one.time=30
 const lie=q=>blastModel.lie(q,blastModel.shape(q)),l=lie(pair[0]),free=lie(one),n=blastModel.cells
 assert(l.rim[0]<1.13*1500&&free.rim[0]>2000&&Math.abs(l.rim[24]-free.rim[24])<1)
 const depth=x=>l.data[4*(Math.round((n-1)/2)*n+Math.round((x/l.half*.5+.5)*(n-1)))+2]
 assert(depth(1500)>1.8&&Math.abs(depth(-1500)-1)<.05,'a wall of dust between them: '+depth(1500))
 console.log('Clouds that push, draw together, join and pile up their dust passed')
}

// The engine leaves out its flat water sheet and ring once the picture is
// drawn as a volume, and hands over the air and soil of the place.
{
 m.resetWorld();m.blastVolume(1)
 const air=[...new Float32Array(m.memory.buffer,m.blastAir(415,0),7)]
 assert(air.every(Number.isFinite)&&air.slice(1).every(v=>v>=0&&v<=1.5))
 m.blastVolume(0)
}

const started=[],param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(v){this.target=v}})
const node=()=>({gain:param(),frequency:param(),playbackRate:param(),Q:param(),connect(){},disconnect(){},start(t){started.push({at:t,node:this})}})
const ac={currentTime:5,sampleRate:48000,createGain:node,createBufferSource:node,createBiquadFilter:node,
 createBuffer(n,size,rate){const ch=Array.from({length:n},()=>new Float32Array(size));return {length:size,sampleRate:rate,getChannelData:c=>ch[c]}}}
const energy=(b,from,to)=>{let e=0;for(let c=0;c<2;c++){const a=b.getChannelData(c);for(let i=from*b.sampleRate|0;i<to*b.sampleRate;i++)e+=a[i]*a[i]}return e/(to-from)}
await blastAudio.warm(ac);assert(blastAudio.ready&&!started.length,'written ahead, silent')
const play=(kind,range,o={})=>{started.length=0;ac.currentTime+=30;blastAudio.play(ac,kind,{power:3,range,level:1,...o},{});return started.map(q=>q.node.buffer)}
const [crack,roar,stones]=play('nuclear',500)
for(const b of [crack,roar,stones])for(let c=0;c<2;c++)assert(b.getChannelData(c).every(v=>Math.abs(v)<=1.0001),'inside full scale')
assert(energy(crack,0,.05)>30*energy(crack,.8,1.2),'the front is a crack')
assert(Math.max(...crack.getChannelData(0).subarray(0,240))>.5,'and arrives within 5 ms')
assert(energy(roar,.1,1)>energy(roar,5,8)&&energy(roar,5,8)>energy(roar,15,17),'the roar rolls away')
assert(energy(roar,5,8)>.0005,'and is still there after five seconds')
assert(Math.abs(roar.getChannelData(0).at(-1))<.01,'no click at the end')
assert(started[2].at>started[0].at+.8,'debris lands after the front')
assert.equal(play('nuclear',9000).length,2,'no falling stones nine kilometres away')
assert.equal(play('seaImpact',500).length,3)
play('nuclear',400,{power:5});assert(blastAudio.deafness(ac.currentTime)>.7)
assert(blastAudio.deafness(ac.currentTime+4)<.35&&!blastAudio.deafness(ac.currentTime+12),'hearing returns')
play('meteor',9000);assert.equal(blastAudio.deafness(ac.currentTime),0,'a distant one leaves the ears alone')
started.length=0;blastAudio.play(ac,'meteor',{power:3,range:900,level:1},{})
assert.equal(started.length,2,'a burst of arrivals shares one shower')
blastAudio.fade(ac)
{
 // The aircraft is one pair of loops, however often the mixer asks.
 const stops=[];started.length=0
 const make=ac.createBufferSource;ac.createBufferSource=()=>({...make(),stop(t){stops.push(t)}})
 const at={range:900,away:-60,behind:-.9,pan:-.4,left:40,count:1}
 for(let i=0;i<20;i++){ac.currentTime+=.08;blastAudio.flyby(ac,at,{})}
 assert.equal(started.length,2);assert(started.every(q=>q.node.loop&&q.node.playbackRate.target>1.1),'higher on the way in')
 blastAudio.flyby(ac,{...at,away:60,behind:.9},{});assert(started[0].node.playbackRate.target<.9,'lower on the way out')
 blastAudio.flyby(ac,null,{});blastAudio.flyby(ac,null,{});assert.equal(stops.length,2,'and it ends')
 for(const {node} of started)for(let c=0;c<2;c++){const a=node.buffer.getChannelData(c);assert(Math.abs(a[0]-a.at(-1))<.35,'no click where the loop closes')}
 ac.createBufferSource=make
}
console.log('Crack, rolling roar, debris, spray and dulled hearing passed')

// The camera shake is a view, never a movement, and it always ends.
{
 const buzzes=[],lit=[],$=()=>({classList:{toggle(){}},dataset:{}})
 const controls={},get=id=>controls[id]??=$(),s={walk:true,rain:0,jump:0}
 let here=[415,-1250]
 globalThis.atmosphere=globalThis.wildfire=undefined
 globalThis.instruments={quake:(force,ground)=>buzzes.push([force,!!ground])}
 m.resetWorld()
 const api=Function('ctx','s','$','alpine','motionFx','trail','forge','fieldcraft',`
  const gravityHere=()=>9.81,W=800,H=600,pointInView=()=>[400,300,1];let firstPerson=false,room='',ac
  function trailSound(){} function notify(t){throw Error(t)}
  ${js('world-events')};return globalThis.worldEvents`)({save(){},restore(){},fillRect(){lit.push(this.globalAlpha)},createRadialGradient:()=>({addColorStop(){}})},s,get,
  {height:()=>m.terrainLevel(...here),local:()=>here,hydro:()=>m,belowRock:()=>false,blastVolumes:true},{epicentre(){}},{eventHit(){}},{godEdit:()=>1},{timberNear:()=>false})
 const tilt=()=>{const p={walk:true,basis:[[1,0,0],[0,0,1],[0,1,0]]};api.kick(p)
  for(const v of p.basis)assert(Math.abs(Math.hypot(...v)-1)<1e-9)
  return Math.acos(Math.min(1,p.basis[2][1]))}
 const launch=()=>{
  api.stop();api.setup(true);api.select(1);api.pick([415,0],assert.fail,()=>{});api.pick(here,assert.fail,()=>api.commit());api.arrival();buzzes.length=0
 }
 const watch=seconds=>{let most=0;for(let i=0;i<seconds*60;i++){api.step(s,1/60);most=Math.max(most,tilt())}return most}
 launch()
 let guard=0;while(!buzzes.length&&guard++<3000){api.step(s,1/60);tilt()}
 assert(buzzes[0][1],'the ground shakes first')
 const early=watch(1),late=watch(3.5)
 assert(early>.0005&&early<.02,'a shudder before the front: '+early)
 assert(late>early*2&&late<.09,'the front is the stronger, within five degrees: '+late)
 assert.equal(buzzes.filter(b=>!b[1]).length,1)
 watch(9);assert.equal(tilt(),0,'steady again')
 // An asteroid turns to light on contact too, weaker than a bomb.
 api.stop();api.setup(true);api.select(0);here=[415,-300];api.pick([415,0],assert.fail,()=>{});api.pick(here,assert.fail,()=>api.commit());api.arrival()
 for(let i=0;i<9000&&!(api.blasts()[0]?.time>=0);i++)api.step(s,1/60)
 lit.length=0;api.exposure({walk:true,h:1.72,basis:[null,null,[0,1,0]]})
 assert(lit[0]>.2&&lit[0]<.85,'impact flash '+lit[0]);here=[415,-1250]
 get('eventFlash').onclick();launch();assert.equal(watch(34),0,'Soft flash keeps the view still')
 assert.equal(buzzes.length,0,'and the controller')
 get('eventFlash').onclick();launch();assert(watch(34)>.01,'and the setting turns back')
 // Bombs burst in clear air, on a plain and against the steepest slopes.
 // The aircraft clears the ridges, is heard coming, passes and goes.
 get('eventFlash').onclick()
 const slopes=[]
 for(let x=-9000;x<=9000;x+=600)for(let y=-9000;y<=9000;y+=600){
  const z=m.terrainLevel(x,y),drop=Math.max(...[[250,0],[-250,0],[0,250],[0,-250]].map(([a,b])=>m.terrainLevel(x+a,y+b)-z))
  slopes.push([drop,x,y])
 }
 let bursts=0
 slopes.sort((a,b)=>b[0]-a[0]);assert(slopes[0][0]>150,'a real mountain side')
 for(const [,x,y] of [...slopes.slice(0,8),[0,415,0]])for(const side of [-1,1]){
  here=[x,y+side*1500];api.stop();api.setup(true);api.select(1)
  let refused=false;api.pick([x,y],()=>refused=true,()=>{});if(refused||!api.locked)continue
  api.pick(here,()=>refused=true,()=>api.commit());if(refused)continue
  api.arrival()
  let q,near=Infinity,least=Infinity,coming=0,going=0
  for(let i=0;i<60*90&&!(q?.time>48);i++){
   api.step(s,1/60);q??=api.blasts()[0]
   if(i%6)continue
   const a=api.aircraft();if(!a)continue;assert(Number.isFinite(a.range+a.away+a.pan)&&Math.abs(a.pan)<=1)
   if(!i)near=a.range
   least=Math.min(least,a.range);if(a.away<-20)coming++;if(a.away>20)going++
  }
  assert(q.burst>=90,'height of burst '+q.burst+' at '+[x,y])
  for(let k=0;k<24;k++)for(const d of [30,60]){
   const a=k*Math.PI/12
   assert(m.terrainLevel(q.x+d*Math.sin(a),q.y+d*Math.cos(a))<q.z+q.burst,'open air around the burst')
  }
  assert(going>20&&least>150,'the aircraft leaves '+[going,coming,least|0,near|0,x,y,side,q.burst|0])
  if(side<0)assert(coming>0||near>least+100,'and was heard coming')
  bursts++
 }
 assert(bursts>=10,'most sites are open')
}
console.log('Ground shudder, shock and soft setting passed')
{
 // Smoke low over the ground must not come and go as the eye climbs. Work
 // through what the volume passes do for a thin sheet of dust on flat land: a
 // running total at four depths, then the share of it in front of the ground.
 const text=js('blast'),cuts=text.match(/SLICES=vec3\(([^)]+)\)/)[1].split(',').map(Number)
 // The two shader lines this copies.
 assert(text.includes('to=min(i==3?1.:SLICES[i],texture(stop,min(uv*used,used-.5*texel)).r)'),'the last slice ends at the scene')
 assert.equal(text.match(/i<steps&&t<end&&left>\.012/g).length,2,'and so does the march, on land and at sea')
 const seen=(eye,slope,stops)=>{
  // Dust 40 m deep, the volume reaches 120 m under the ground.
  const reach=(eye+120)/slope,ground=eye/slope/reach,top=(eye-40)/slope/reach,floor=stops?ground:1
  const upTo=t=>1-Math.exp(-1.2/slope*Math.max(0,Math.min(t,floor,ground+.5*(ground-top))-top)/(ground-top))
  const i=cuts.findIndex(v=>ground<v),k=i<0?3:i,from=k?cuts[k-1]:0,to=Math.min(k===3?1:cuts[k],floor)
  return upTo(from)+(upTo(to)-upTo(from))*(ground-from)/(to-from)
 }
 const heights=Array.from({length:120},(_,i)=>60+8*i),full=slope=>1-Math.exp(-1.2/slope)
 for(const slope of [.3,.6,.95]){
  const off=stops=>Math.max(...heights.map(h=>Math.abs(seen(h,slope,stops)-full(slope))))
  assert(off(true)<1e-6,'all of the dust, from every height')
  assert(off(false)>.15,'cut at fixed depths alone it faded by '+off(false).toFixed(2))
 }
}
console.log('Low smoke from every height passed')
