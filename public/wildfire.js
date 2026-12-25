// Fire as one shared system. Anything hot can light the ground: God mode,
// a torch, a nuclear flash, a meteor or a volcano. What happens next depends
// only on fuel, wind, slope, rain and water. Trees carry it. Bare sand does not.
// A fire called by the player's own hand (options.called) starts anywhere: it
// burns on sand, roofs and water for a while, and rain needs time to beat it.
// Every place has a date on which the fire arrives, worked out from its
// neighbours' dates and never from how often anyone looks. So a fire that is
// watched, met later or skipped burns the same ground. Burnt ground uses
// the existing scorch edit, saved in a few batches because each batch makes
// the ground and trees around it redraw.
globalThis.wildfire=(()=>{
 const glows=1.35,tick=.25,cellLimit=340,batchEvery=7,stride=1024,half=512
 const markLimit=44,flameLimit=260
 // One fire takes a few houses and some street things, never a whole town.
 const homesEach=3,thingsEach=40
 const reaches=[0,70,130,210,320,450]
 const sat=v=>Math.min(1,Math.max(0,v))
 const ramp=(a,b,v)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t)}
 const fires=[]
 let clock=0,looked=0,serial=0,held=false,alight=0,actor=null,camera=null,gap=0
 const engine=()=>typeof alpine!=='undefined'?alpine.hydro():null
 const solo=()=>!(typeof room!=='undefined'&&room)&&!globalThis.fieldSession
 const wind=(x,y,t)=>globalThis.atmosphere?.wind?.(x,y,t)||[0,0]
 // Chance belongs to the place and the fire, so asking again changes nothing.
 const chance=(f,c,k)=>{let h=Math.imul(Math.round(c.x)*31+k,0x9e3779b1)^Math.imul(Math.round(c.y)*17+f.seed,0x85ebca6b);h=Math.imul(h^h>>>15,0x2c1b3c6d);h^=h>>>13;return (h>>>0)/4294967296}
 const moist=dry=>.8+.4*ramp(.05,.6,dry)
 // How wet the weather keeps the fuel, 0 to 1. Drizzle slows a fire, a proper
 // downpour stops it. A chosen forecast rains everywhere. Otherwise the rain
 // over the player says nothing about a fire kilometres away.
 function damp(x,y){
  let here=0
  if(actor?.rain){
   const [u,v]=typeof alpine!=='undefined'&&alpine.local&&Number.isFinite(actor.lat)?alpine.local(actor):[x,y]
   if(actor.climate||Math.hypot(u-x,v-y)<2500)here=actor.rain
  }
  // Grass dries sooner than the ground under it, so only soaked ground counts.
  const soaked=.35*(engine()?.rainSoil?.(x,y)||0)**2
  return ramp(.12,.7,Math.max(here,soaked,globalThis.atmosphere?.rain?.(x,y)||0))
 }
 // Ask once per cell what stands there: the engine for trees, grass and beds,
 // things.js for whatever else is made of something that burns. What a player
 // built out of single logs is a firebreak.
 function survey(f,i,j){
  const key=(i+half)*stride+j+half
  let c=f.cells.get(key)
  if(c)return c
  const x=f.x+i*f.size,y=f.y+j*f.size,m=engine()
  const v=new Float32Array(m.memory.buffer,m.fireFuel(x,y,f.size/2),23)
  const n=Math.min(6,v[0]),trees=[]
  for(let k=0;k<n;k++)trees.push([v[4+3*k],v[5+3*k],v[6+3*k],m.elevation(v[4+3*k],v[5+3*k])])
  c={i,j,x,y,z:v[3],trees,things:[],wood:sat(v[1]/(26*(f.size/8)**1.2)),grass:v[2],heat:0,due:Infinity,near:[],
   age:-1,life:0,wet:m.waterDepth(x,y)>.04}
  if(typeof fieldcraft!=='undefined'&&fieldcraft.timberNear?.(x,y,f.size/2+2))c.wood=c.grass=0
  else if(!c.wet)c.things=globalThis.things?.fuel?.(x,y,f.size/2)||[]
  // Lush meadow barely carries a flame. Dry savanna runs with it.
  // Moist wood is slow to catch, so a fire creeps through lush woods and
  // runs through the same trees in a drought. Rain puts it out.
  c.need=.75+.6*chance(f,c,1);c.spin=6.28*chance(f,c,2)
  c.dry=v[22];c.held=c.things.length>0;feed(c)
  f.cells.set(key,c)
  return c
 }
 // How well a place burns, by the best fuel on it.
 function feed(c){
  const built=c.things.length?.75+.25*Math.min(1,c.things.reduce((n,o)=>n+o.h,0)/6):0
  c.fuel=c.wet?0:Math.max(Math.max(c.wood?.55+.45*c.wood:0,built)*moist(c.dry),c.grass*(.16+.6*c.dry))
 }
 // What stands here and what this fire may still take of it.
 function claim(f,c){
  if(!c.things.length)return
  c.things=c.things.filter(o=>{
   if(f.taken.has(o.key))return true
   if(o.home?f.homes>=homesEach:f.taken.size-f.homes>=thingsEach)return false
   f.taken.set(o.key,false);if(o.home)f.homes++
   return true
  })
  feed(c)
 }
 const called=c=>c.fuel<.3
 function kindle(f,c,hot=false,at=clock){
  if(c.age>=0||c.wet&&!hot)return false
  claim(f,c)
  if(!hot&&c.fuel<.02&&c.held){f.front.delete(c);return false}
  c.age=c.from=0;c.lit=c.since=at;f.front.delete(c)
  if(hot&&called(c)){
   // Nothing here feeds it, so the call does. It stands on whatever is on
   // top: the ground, the water or a roof.
   const m=engine()
   c.hot=true;c.life=(16+5*f.power)*(.8+.4*chance(f,c,3))
   c.z=Math.max(c.z+Math.max(0,m.waterDepth(c.x,c.y)),m.footing?.(c.x,c.y,c.z+500)??-Infinity)
   c.beds=[c.z,c.z,c.z]
  }else c.life=(c.trees.length?15+6*c.wood:c.grass>.05?7:4.5)*Math.sqrt(f.size/8)*(.85+.3*chance(f,c,3))
  for(const o of c.things)c.life=Math.max(c.life,o.time)
  f.live.push(c);alight++
  f.span=Math.max(f.span,Math.hypot(c.x-f.x,c.y-f.y)+f.size/2)
  spread(f,c)
  return true
 }
 // options: power 1-5, reach in metres, size of a cell, speed, cast number.
 function ignite(x,y,options={}){
  const m=engine()
  if(!m?.fireFuel||!solo()||globalThis.groundId&&!options.called||![x,y].every(Number.isFinite))return null
  // A flash is hot enough to dry what it lights. A spark is not.
  if(!options.flash&&!options.called&&(damp(x,y)>=.13||m.waterDepth(x,y)>.04))return null
  const power=Math.max(1,Math.min(5,options.power||1))
  // A second spark inside a burning area joins that fire.
  const near=!options.cast&&!options.flash&&!options.called&&fires.find(f=>!f.cast&&!f.blast&&Math.hypot(f.x-x,f.y-y)<f.span+f.size)
  if(near){
   kindle(near,survey(near,Math.round((x-near.x)/near.size),Math.round((y-near.y)/near.size)))
   return near
  }
  if(fires.length>=8){
   if(!options.flash&&!options.called)return null
   // A great flash or a called fire matters more than the smallest fire still going.
   const least=fires.reduce((a,b)=>b.live.length<a.live.length?b:a)
   for(const c of least.live)if(!c.spent){c.spent=true;if(c.fuel>.02)least.pending.push(c)}
   if(least.pending.length)commit(least,true)
   drop(least)
  }
  const f={id:++serial,x,y,power,called:!!options.called,body:globalThis.groundId||0,reach:options.reach||reaches[power],size:options.size||8,speed:options.speed||1,
   cast:options.cast||0,name:options.name||'Fire',cause:options.cause||'',seed:options.seed??serial,date:globalThis.atmosphere?.time?.({}),wet:0,rate:1,front:new Set(),slots:[],cells:new Map(),live:[],embers:[],pending:[],edits:[],
   span:0,burnt:0,since:0,wait:batchEvery,lit:0,taken:new Map(),homes:0,smoked:0,alarm:0,began:clock,limit:options.limit||1400}
  // Where little can burn, a called fire makes up for it with a wider start.
  const poor=options.called&&called(survey(f,0,0))
  const spot=options.spot??Math.max(0,poor?6+5*power:(power-1)*4)
  const n=spot<0?-1:Math.ceil(spot/f.size)
  for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++)
   if(Math.hypot(i,j)*f.size<=spot)kindle(f,survey(f,i,j),f.called)
  if(!f.live.length&&!options.flash)return null
  fires.push(f)
  return f
 }
 // The heat of an explosion lights whatever is dry beyond the crater. Shaded
 // ground escapes, so the ring starts as scattered fires. heat: 1 for a
 // nuclear flash, less for glowing rock. In rain only the hottest inner part
 // catches, burns out where it stands and hardly spreads.
 function blast(x,y,r,power,options={}){
  const {heat=1}=options,wet=damp(x,y)
  const size=Math.max(8,r/26),wide=.25+.65*heat,close=1-.65*wet
  const f=ignite(x,y,{...options,flash:true,power,size,spot:-1,reach:Math.max(r*2.24,r+180*heat+90),limit:900,name:options.name||'Firestorm'})
  if(!f)return null
  f.blast=true;f.drowned=wet>.5;weather(f,wet)
  const sparks=Math.round((70+22*power)*(.45+.55*heat)*(1-.45*wet)),tries=sparks*(heat<1?4:2)
  let lit=0
  for(let k=0;k<tries&&lit<sparks;k++){
   const [p,q,u]=[1,2,3].map(n=>chance(f,{x:k*7+x,y:k*3+y},n)),a=k*2.39996+p,d=r*(1.02+wide*close*q**1.5)+u*28*close
   const c=survey(f,Math.round(d*Math.cos(a)/size),Math.round(d*Math.sin(a)/size))
   if(c.fuel>(wet>.3?.5:.1)&&alight<cellLimit&&kindle(f,c))lit++
  }
  if(!lit){drop(f);return null}
  if(f.drowned&&typeof notify==='function')notify('Too wet for the fires to spread')
  return f
 }
 const around=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]
 const force=(age,life)=>age<0?0:ramp(0,2.2,age)*(1-.72*ramp(.6,1,age/life))
 const strength=c=>force(c.age,c.life)
 // How much heat a flame has given off by a certain age: the sum of
 // `strength` over its life, in one step, and the glow that stays a while.
 const sum=(a,b,v)=>{const t=sat((v-a)/(b-a));return (b-a)*(t*t*t-t*t*t*t/2)+Math.max(0,v-b)}
 const given=(c,age)=>{const v=Math.min(age,c.life);return sum(0,2.2,v)-.72*sum(.6*c.life,c.life,v)+.28*Math.min(.4*c.life,Math.max(0,age-c.life))}
 const ageAt=(f,c,t)=>c.from+(t-c.since)*f.speed*f.rate
 // When a flame has reached that many times its life.
 const outAt=(f,c,part=1)=>c.since+Math.max(0,part*c.life-c.from)/(f.speed*f.rate)
 // A flame keeps its place among those burning at once a little past its end.
 function slot(f,end){
  let k=f.slots.length
  while(k&&f.slots[k-1]>end)k--
  f.slots.splice(k,0,end)
 }
 // A burning cell warms the eight around it from the day it caught.
 function spread(f,c){
  f.lit++
  while(f.slots.length&&f.slots[0]<=c.lit)f.slots.shift()
  slot(f,outAt(f,c,glows))
  const fuel=c.hot?Math.max(.5,c.fuel):c.fuel
  if(fuel<=.02)return
  const [wx,wy]=wind(f.x,f.y,f.date===undefined?undefined:f.date+c.lit-f.began),pace=Math.sqrt(8/f.size)
  for(const [i,j] of around){
   if(Math.abs(c.i+i)>=half||Math.abs(c.j+j)>=half)continue
   const n=survey(f,c.i+i,c.j+j)
   if(n.age>=0||n.fuel<.02)continue
   const d=Math.hypot(i,j)
   // Heat rises, so fire runs uphill and downwind.
   const push=Math.exp(.055*(wx*i+wy*j)/d+1.9*Math.max(-.6,Math.min(.6,(n.z-c.z)/(d*f.size))))
   const edge=1-ramp(.68,1,Math.hypot(n.x-f.x,n.y-f.y)/f.reach)
   n.near.push([c,(.35+.65*fuel)*n.fuel*push*edge*pace*.19/d]);f.front.add(n)
   n.due=arrival(f,n)
  }
 }
 const warmth=(f,n,t)=>n.near.reduce((v,[c,k])=>v+(t>c.since?k*(given(c,ageAt(f,c,t))-given(c,c.from)):0),0)*(1-f.wet)/f.rate
 // The date on which a cell has been warmed enough to catch.
 function arrival(f,n){
  let a=Infinity,b=0
  for(const [c] of n.near){a=Math.min(a,c.since);b=Math.max(b,outAt(f,c,1.4))}
  const need=n.need-n.heat
  if(f.wet>=.95||warmth(f,n,b)<need)return Infinity
  for(let k=0;k<24;k++){const t=(a+b)/2;if(warmth(f,n,t)<need)a=t;else b=t}
  return b
 }
 // Rain slows the fire from now on. What has burnt so far is settled first.
 // Rain counts while it falls. A fire that outlives a shower picks up again.
 function weather(f,wet){
  if(Math.abs(wet-f.wet)<.04&&(wet>=.95)===(f.wet>=.95))return
  for(const n of f.front){
   n.heat+=warmth(f,n,clock)
   // What has burnt out has given all it had.
   n.near=n.near.filter(([c])=>outAt(f,c,1.4)>clock)
  }
  const burning=new Set(f.live);for(const n of f.front)for(const [c] of n.near)burning.add(c)
  for(const c of burning){c.from=Math.max(0,ageAt(f,c,clock));c.since=clock}
  f.wet=wet;f.rate=1+(f.drowned?.6:2)*wet
  f.slots=[];for(const c of f.live)slot(f,outAt(f,c,glows))
  for(const n of f.front)n.due=arrival(f,n)
 }
 // Light everything whose date has come, in the order of the dates.
 function reach(f,until){
  while(f.lit<f.limit){
   let n=null
   for(const c of f.front)if(c.due<=until&&c.due<Infinity&&(!n||c.due<n.due))n=c
   if(!n)return
   // Only so much burns at once. The next one waits for a flame to end.
   const at=f.slots.length<cellLimit?n.due:Math.max(n.due,f.slots[0])
   if(at>until)return
   kindle(f,n,false,at)
  }
  f.front.clear()
 }
 // Heat already given can light a place after the last flame is gone.
 const waiting=f=>{for(const n of f.front)if(n.due<Infinity)return true;return false}
 function blacken(f,c){
  c.spent=true;f.burnt++
  if(c.fuel>.02)f.pending.push(c)
  for(const o of c.things)if(!f.taken.get(o.key)){
   f.taken.set(o.key,true)
   const id=things.burn(o)
   if(typeof id==='string'&&f.cast)globalThis.godMode?.record?.(id,f.cast)
  }
 }
 function advance(f,passed){
  f.since+=passed
  // It takes a called fire a while to give in to the rain.
  const wet=damp(f.x,f.y)*(f.called?ramp(40,160,(clock-f.began)*f.speed):1)
  f.rained=wet>.5
  if(f.rained)f.soaked=true
  reach(f,clock)
  weather(f,wet)
  const still=[]
  for(const c of f.live){
   c.age=Math.max(0,ageAt(f,c,clock))
   if(!c.spent&&c.age>c.life*.45)blacken(f,c)
   // Keep a low flame until the blackened trees are ready to replace it.
   if(c.age>=c.life&&(c.saved||c.fuel<=.02||(f.rained?c.age>c.life+6:c.age>glows*c.life))){
    alight--;c.ember=clock;f.embers.push(c)
   }else still.push(c)
  }
  f.live=still
  while(f.embers.length&&(clock-f.embers[0].ember>9||f.embers.length>cellLimit))f.embers.shift()
  const done=f.live.every(c=>c.age>=c.life*.45)
  if(f.pending.length&&f.since>=(done?1.5:f.wait))commit(f,done)
  if(clock>=f.alarm){f.alarm=clock+3;warn(f)}
  if(f.burnt-f.smoked>=(f.smoked?70:5)&&(f.plumes||0)<5)smoke(f)
 }
 // Cover burnt cells with as few scorch circles as possible. All of a batch
 // lands in one frame, so the scenery is rebuilt once.
 function commit(f,all){
  f.since=0
  f.wait=Math.min(22,f.wait*1.35);f.batches=(f.batches||0)+1
  const left=new Set(f.pending),out=[]
  const room=all?26:Math.max(0,Math.min(8,markLimit-f.edits.length))
  const at=(i,j)=>f.cells.get((i+half)*stride+j+half)
  // How well a circle fits, and which waiting cells it would settle.
  const fit=(c,r,share)=>{
   const inside=[],n=Math.floor(r)
   let fuel=0,black=0
   for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){
    if(Math.hypot(i,j)>r)continue
    const q=at(c.i+i,c.j+j)
    // Bare gaps between trees hardly matter. A living tree does.
    fuel+=!q?1:q.wet?2:q.spent||q.wood?1:q.fuel>.02?.6:.2
    if(q?.spent){black++;if(left.has(q))inside.push(q)}
   }
   return black>=share*fuel&&(r<=1||inside.length>=Math.max(3,.16*fuel))&&inside
  }
  // The last batch accepts a looser fit, so no burnt tree is left green.
  for(const share of all?[.84,.66,.4]:[.84])for(const r of [18,13,9,6.5,4.5,3,2,1.2,.8]){
   if(r<2&&!all&&f.edits.length>12)break
   for(const c of f.pending){
    if(!left.has(c)||out.length>=room)continue
    const inside=fit(c,r,share)
    if(!inside)continue
    if(!inside.includes(c))inside.push(c)
    out.push([c.x,c.y,r*f.size,inside])
    for(const q of inside)left.delete(q)
   }
  }
  // A stray cell with no room in this batch waits for a larger circle.
  f.pending=[...left]
  if(all&&f.edits.length+out.length>=3*markLimit){f.pending=[];for(const c of left)c.saved=true}
  // A circle blackens a little more than has burnt. Note what stands there
  // first, or the fire would find less to burn just because it was watched.
  for(const [x,y,r] of out){
   const n=Math.ceil(r/f.size)+1,u=Math.round((x-f.x)/f.size),v=Math.round((y-f.y)/f.size)
   for(let j=v-n;j<=v+n;j++)for(let i=u-n;i<=u+n;i++)if(Math.abs(i)<half&&Math.abs(j)<half)survey(f,i,j)
  }
  for(const [x,y,r,cells] of out){
   const id=forge.godEdit(Math.round(x),Math.round(y),Math.max(3,Math.round(r)),48)
   for(const c of cells)c.saved=true
   if(!id)continue
   f.edits.push(id)
   if(f.cast)globalThis.godMode?.record?.(id,f.cast)
  }
 }
 // Animals already steer away from hot ground. Point them at the front.
 function warn(f){
  const m=engine()
  if(!m.hotGround||!f.live.length)return
  const step=Math.max(1,Math.floor(f.live.length/2))
  for(let k=0;k<f.live.length&&k<2*step;k+=step){
   const c=f.live[k]
   m.hotGround(c.x,c.y,Math.max(12,f.size*2))
  }
 }
 function smoke(f){
  f.smoked=f.burnt;f.plumes=(f.plumes||0)+1
  let x=0,y=0,z=0
  for(const c of f.live){x+=c.x;y+=c.y;z+=c.z}
  const n=f.live.length
  if(n)globalThis.atmosphere?.emit?.('smoke',x/n,y/n,z/n,Math.max(30,f.span),
   Math.min(f.power,.2+f.burnt*(f.size/8)**2/160),'wildfire'+f.id)
 }
 function drop(f){
  alight-=f.live.length;f.live=[];f.gone=true
  const k=fires.indexOf(f)
  if(k>=0)fires.splice(k,1)
  if(!fires.length)alight=0
 }
 // Put one cast out, or everything. Its undone scorch belongs to undo.
 function douse(cast){
  for(const f of fires.slice())if(cast==null||f.cast===cast){
   drop(f)
   if(cast!=null)globalThis.atmosphere?.cancel?.('wildfire'+f.id)
  }
 }
 // Seconds between two looks at the fires, from how far the closest one is
 // from the player and from the camera. Zero follows every tick.
 function refresh(){
  if(typeof alpine==='undefined'||!alpine.local||!Number.isFinite(actor?.lat))return 0
  const [x,y]=alpine.local(actor),from=[[x,y,actor.h||0]]
  if(camera)from.push(camera)
  const away=Math.min(...fires.flatMap(f=>from.map(([a,b,h])=>Math.hypot(Math.max(0,Math.hypot(f.x-a,f.y-b)-f.span),h))))
  return rest(away)
 }
 const rest=away=>alpine.notice?.(2.6,away,600,4)||0
 function step(q,seconds,jump=false){
  if(!fires.length||held)return
  if(!engine()||!solo()||q.trip||(q.body||0)!==(globalThis.groundId||0))return douse()
  for(const f of fires.slice())if(f.body!==(q.body||0))drop(f)
  if(!fires.length)return
  actor=q
  clock+=seconds
  if(jump){
   // Hours passed. The fires play out to their own end, wherever that is.
   for(const f of fires.slice()){
    reach(f,Infinity)
    for(const c of f.live)if(!c.spent)blacken(f,c)
    for(let n=-1;f.pending.length&&f.pending.length!==n;){n=f.pending.length;commit(f,true)}
    drop(f)
   }
   return
  }
  // A far fire is only looked at every few seconds. The dates do not mind.
  gap=refresh()
  const passed=clock-looked
  if(passed+1e-9<Math.max(tick,gap))return
  looked=clock
  for(const f of fires.slice()){
   advance(f,passed)
   if(!f.live.length&&!f.embers.length&&!waiting(f)){
    drop(f)
    if(f.soaked&&!f.drowned&&typeof notify==='function')notify('Rain put the fire out')
   }
  }
 }

 // Rendering. The engine draws solid flames on the listed trees. Soft
 // puffs add glow and smoke. Each keeps its own distance (puffs.js), so hills
 // and trees hide the ones behind them.
 let art,lit=[]
 // What is drawn follows the fire smoothly. Far fires are only looked at
 // every few seconds, so a flame grows and fades here in its own time, and
 // which of many flames are drawn depends on their place, never on the order
 // of the list. Each cell keeps its turn, spread evenly over the ground.
 const calm=1.2,columns=130,flameRoom=flameLimit-40,near=250
 const turn=c=>{const v=c.i*.7548776662+c.j*.569840291;return v-Math.floor(v)}
 let shownAt=-1,share=1
 function show(){
  if(shownAt===clock)return
  const passed=clock-shownAt,settle=shownAt<0||passed<0||passed>1
  const ease=(v,to,time)=>settle?to:v+Math.max(-passed/time,Math.min(passed/time,to-v))
  shownAt=clock
  let n=0
  const cell=(c,glow,fume)=>{c.force=ease(c.force||0,glow,calm);c.fume=ease(c.fume||0,fume,calm);n++}
  for(const f of fires){
   for(const c of f.live){const v=force(ageAt(f,c,clock),c.life);cell(c,v,.3*Math.min(1,v*2)+.7*v)}
   for(const c of f.embers)cell(c,0,Math.max(0,.4*(1-(clock-c.ember)/9)))
  }
  share=ease(share,Math.min(1,columns/Math.max(1,n)),6)
 }
 // Which cells get solid flames: the closest ones, then by their turn.
 function choose(seen){
  const order=seen.filter(([,c])=>c.force>0||c.flame>0)
  const rank=([d,c])=>d<near?d/near-2:turn(c)-.2*(c.flame||0)
  order.sort((a,b)=>rank(a)-rank(b))
  const passed=chosenAt<0?9:clock-chosenAt,step=passed<0||passed>1?1:passed/calm
  chosenAt=clock
  let used=0
  for(const [d,c] of order){
   used+=d<near?c.trees.length+c.things.length+3:Math.min(3,c.trees.length+c.things.length+1)
   c.flame=Math.max(0,Math.min(1,(c.flame||0)+(used<=flameRoom?step:-step)))
  }
 }
 let chosenAt=-1
 function sprites(){
  let seed=41
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const make=(paint)=>{const c=document.createElement('canvas');c.width=c.height=96;paint(c.getContext('2d'));return c}
  const puff=color=>make(g=>{
   for(let k=0;k<130;k++){
    const a=random()*6.283,d=31*Math.sqrt(random()),r=5+random()*13,x=48+d*Math.cos(a),y=48+d*Math.sin(a)
    const v=g.createRadialGradient(x,y,0,x,y,r)
    v.addColorStop(0,'rgba('+color+','+(.1+.34*random())*(1-d/44)+')');v.addColorStop(1,'rgba('+color+',0)')
    g.fillStyle=v;g.fillRect(x-r,y-r,2*r,2*r)
   }
  })
  const glow=make(g=>{
   const v=g.createRadialGradient(48,48,0,48,48,48)
   v.addColorStop(0,'rgba(255,214,130,.9)');v.addColorStop(.25,'rgba(255,146,54,.45)');v.addColorStop(1,'rgba(255,80,20,0)')
   g.fillStyle=v;g.fillRect(0,0,96,96)
  })
  return {dark:puff('62,56,54'),pale:puff('142,134,128'),warm:puff('196,104,52'),glow}
 }
 function clear(){
  const m=engine()
  if(!m?.flameBuffer)return
  new Float32Array(m.memory.buffer,m.flameBuffer(),1)[0]=0
 }
 function layer(p){
  if(!fires.length){if(lit.length){lit=[];clear()}return}
  const m=engine()
  if(!m?.flameBuffer||p.mirror&&!p.godSurvey||!p.basis||(p.body||0)!==(globalThis.groundId||0)||p.h>9000){camera=null;clear();return}
  const [x,y]=alpine.local(p),z=(p.anchor??alpine.height(p))+p.h
  camera=[x,y,p.h]
  show()
  const seen=[]
  for(const f of fires)for(const list of [f.live,f.embers])for(const c of list)seen.push([Math.hypot(c.x-x,c.y-y,c.z-z),c,f])
  seen.sort((a,b)=>a[0]-b[0])
  choose(seen)
  const out=new Float32Array(m.memory.buffer,m.flameBuffer(),3+6*flameLimit)
  // `shown` counts the flames in view that are at least a pixel tall.
  let n=0,shown=0,pixel=Infinity
  const add=(a,b,c,h,force,climb)=>{if(n<flameLimit&&force>.02){out.set([a,b,c,h,force,climb],3+6*n++);if(Math.abs(h)*force>=pixel)shown++}}
  const [wx,wy]=wind(fires[0].x,fires[0].y),speed=Math.hypot(wx,wy)||1
  const lean=Math.min(.5,speed*.03)/speed
  lit=[]
  for(const [d,c,f] of seen){
   const force=c.force*c.flame
   if(!force)continue
   if(lit.length<2&&d<100)lit.push({c,force,d})
   const climb=c.ember?1:.12+.88*ramp(.8,5.5,ageAt(f,c,clock)),at=pointInView(p,c.x-x,c.y-y,c.z-z)
   pixel=at&&at[0]>=0&&at[0]<=W&&at[1]>=0&&at[1]<=H?1/at[2]:Infinity
   // Far off, two flames stand for the whole cell. They hand over gradually.
   const rest=ramp(near+150,near,d)
   let k=0
   // A large cell stands for several stems. Trees burn at their own size.
   for(const [a,b,h,ground] of c.trees)add(a,b,ground,h,force*(k++<2?1:rest),climb)
   for(const o of c.things)add(o.x,o.y,o.z,o.h,force*(k++<2?1:rest),climb)
   const floor=c.trees.length?ramp(850,650,d):1
   if(!floor)continue
   const low=c.trees.length?.9:c.grass>.05?.75+.6*c.grass:.8
   const beside=ramp(180,130,d),spots=beside?3:1,wide=f.size*.3
   for(let k=0;k<spots;k++){
    const u=c.x+Math.cos(c.spin+k*2.1)*wide,v=c.y+Math.sin(c.spin+k*2.1)*wide
    add(u,v,(c.beds??=[])[k]??=m.elevation(u,v),-low*(2.1-.9*beside)*Math.sqrt(f.size/8),force*floor*(k?beside:1),1)
   }
  }
  out[0]=n;out[1]=wx*lean;out[2]=wy*lean
  if(!p.walk&&!p.godSurvey)return
  const puffs=haze(p,seen,x,y,z,wx,wy)
  globalThis.eventAtlas?.drew('wildfire',{flames:shown,puffs:puffs?.length||0})
  return puffs
 }
 function haze(p,seen,x,y,z,wx,wy){
  art??=sprites()
  const puffs=[]
  const night=ramp(.12,-.1,p.sun?.[2]??.5)
  const time=clock,windy=globalThis.shockwave?.active
  const put=(e,n,u,r,alpha,kind)=>{
   // An explosion nearby blows the smoke away.
   if(windy&&kind!=='glow'){const [a,b,torn=0]=globalThis.shockwave.carried(e,n,20);e+=a;n+=b;r*=1+.5*torn;alpha*=1-.85*torn}
   const at=pointInView(p,e-x,n-y,u-z)
   if(!at)return
   const size=at[2]*r
   if(size<.8||size>H*1.5||at[0]<-size||at[0]>W+size||at[1]<-size||at[1]>H+size)return
   const depth=H/(p.fov*at[2])
   // Smoke wrapped around the viewer would only blind them.
   alpha*=ramp(.6,2.4,depth/r)
   if(alpha<.01)return
   puffs.push([depth,at[0]/W,at[1]/H,size/W,size/H,alpha,art[kind],kind==='glow'])
  }
  for(const [d,c,f] of seen){
   // When many burn, those whose turn it is stand for their neighbours.
   const part=share<1?ramp(1.12*share,.88*share,turn(c)):1,{force}=c,amount=c.fume*part
   if(amount<=.01)continue
   const tall=c.trees[0]?.[2]||2.4,wide=Math.sqrt(f.size/8*Math.min(3,1/share))
   // From far off, neighbouring columns merge into one tall, broad plume.
   const far=1+2.6*ramp(90,750,d)
   put(c.x,c.y,c.z+tall*.5,(tall*.85+2)*wide*(.5+.5*far),(.26+.5*night)*force*part,'glow')
   const count=5,rise=(c.trees.length?46:15)*(.5+.5*c.fume)*far
   for(let j=0;j<count;j++){
    const u=(time*.11+c.spin+j/count)%1,up=tall*.75*Math.min(1,force*2)+rise*u,drift=up*.05
    const roll=2.4*Math.sin(c.spin*3+u*7+j)
    const x=c.x+wx*drift+roll,y=c.y+wy*drift+roll*.6,z=c.z+up,r=(2.4+10*u)*wide*(c.trees.length?1:.6)*Math.sqrt(far)*(.6+.4*far)
    const alpha=amount*(1+.2*ramp(350,650,d))*Math.min(1,u*7)*matter.gas.seen(c.trees.length?1.7+.3*far:.8,2.4,2.4+10*u,1-u**3)
    // One colour turns into the next. A sudden change reads as a jump.
    const warm=ramp(.24,.1,u)*ramp(.25,.5,force),pale=ramp(.4,.6,u)
    put(x,y,z,r,alpha*warm,'warm')
    put(x,y,z,r,alpha*(1-warm)*(1-pale),'dark')
    put(x,y,z,r,alpha*pale,'pale')
   }
  }
  return puffs.length?puffs:undefined
 }
 // Nearest flames for the four shared lights, and the crackle.
 function lights(){return lit.map(({c,force})=>({x:c.x,y:c.y,z:c.z+.4,light:1+1.6*force}))}
 function loudness(){return fires.length&&!held?lit.reduce((v,{force,d})=>Math.max(v,force*(1-ramp(6,95,d))),0):0}
 // What the player stands in, for the optional damage switch.
 function heatAt(x,y){
  for(const f of fires)for(const c of f.live)if(strength(c)>.3&&Math.abs(c.x-x)<f.size*.6&&Math.abs(c.y-y)<f.size*.6)return f
  return null
 }
 // A fire ends once nothing left in reach can burn. The youngest flame
 // still has to finish, so that is the least it can last.
 const lasts=f=>f.live.reduce((n,c)=>Math.max(n,(c.life-c.age)/f.speed/(f.rained?f.drowned?1.6:3:1)),0)
 function timing(){
  if(!fires.length)return null
  return {gone:clock-Math.min(...fires.map(f=>f.began)),left:Math.max(0,...fires.map(lasts)),least:true}
 }
 // Burning ground from far above: neighbours within 60 m share one light.
 // All of them count: a list of only the strongest would keep changing.
 const none=[]
 let far=none,farAt=-1
 function spots(){
  if(!fires.length)return none
  if(farAt===clock)return far
  farAt=clock;show()
  const cells=new Map()
  for(const f of fires)for(const c of f.live){
   const key=Math.floor(c.x/60)*65536+Math.floor(c.y/60),v=c.force,q=cells.get(key)||cells.set(key,[0,0,0,0,0]).get(key)
   if(v>0)q[0]+=c.x*v,q[1]+=c.y*v,q[2]+=c.z*v,q[3]+=v,q[4]++
  }
  far=[...cells.values()].filter(q=>q[3]>0).sort((a,b)=>b[3]-a[3]).slice(0,240)
   .map(([x,y,z,v,n])=>[x/v,y/v,z/v+4,18+9*Math.sqrt(n),Math.min(1,.35+v*.12)])
  return far
  }
 // One line for each fire, for the event cards.
 function report(){
  return fires.map(f=>({id:f.id,name:f.name,cast:f.cast,cause:f.cause,burning:f.live.length,rained:f.rained,x:f.x,y:f.y,r:f.span,size:f.size,
   age:(clock-f.began)/f.speed,left:Math.max(0,lasts(f)),wind:wind(f.x,f.y)}))
 }
 const count=()=>fires.reduce((n,f)=>n+f.live.length,0)
 ;(globalThis.eventSources??=[]).push({id:'wildfire',name:'Fire',active:()=>count()>0,
  detail:()=>count()+' burning',timing,hold(on){held=!!on}})
 return {ignite,blast,douse,report,step,layer,spots,lights,loudness,heatAt,get active(){return fires.length>0},get fires(){return fires},
  get burning(){return count()},get timing(){return timing()},get held(){return held},get pulse(){return {every:Math.max(tick,gap),behind:fires.length?clock-looked:0,at:away=>Math.max(tick,rest(away))}}}
})()
