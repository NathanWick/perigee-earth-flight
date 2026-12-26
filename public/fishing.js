// The fishing rod. It works on any water: the sea, a river, a pond, a cave
// pool or a pit that somebody dug and flooded. What bites follows from the
// water, its depth, the warmth, the hour and the rain, and a fish that swims
// nearby comes first. A caught fish is that animal, with its own size and
// weight, drawn by the same drawer (source/angling-catch.h), and goes into the
// pack as goods like any other (makings.js). A new kind is one more row here.
globalThis.fishing=(()=>{
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,tau=Math.PI*2
 const slot=19,longest=46
 // waters   how much it likes each kind of water
 // warm     degrees of the water it feeds in
 // rain     how much more it bites in rain
 // build    how heavy for its length: an eel is thin, a puffer round
 // The hour comes from `active` in lives.js, the home ground from its area.
 const bites={
  Salmon:         {waters:{river:1,sea:.35},warm:[2,16],rain:.6,build:1.1},
  'Rainbow trout':{waters:{river:1.2,pond:.6},warm:[3,18],rain:.5,build:1.15},
  Koi:            {waters:{pond:1.1,river:.1},warm:[10,28],rain:.1,build:1.6},
  Catfish:        {waters:{river:.6,pond:.8,cave:.8},warm:[10,32],rain:1,build:1},
  Piranha:        {waters:{river:.7,pond:.3},warm:[21,34],rain:.2,build:1.9},
  'Electric eel': {waters:{river:.25,pond:.25,cave:.5},warm:[20,34],rain:.3,build:.16},
  Clownfish:      {waters:{sea:.5},warm:[19,31],rain:0,build:1.8},
  'Blue tang':    {waters:{sea:.5},warm:[19,31],rain:0,build:1.7},
  Butterflyfish:  {waters:{sea:.45},warm:[19,31],rain:0,build:1.9},
  Lionfish:       {waters:{sea:.3},warm:[18,31],rain:.1,build:1.6},
  Pufferfish:     {waters:{sea:.35},warm:[17,31],rain:.1,build:2.6},
  Barracuda:      {waters:{sea:.35},warm:[17,31],rain:.2,build:.65},
  'Moray eel':    {waters:{sea:.25},warm:[16,30],rain:.1,build:.17},
  Swordfish:      {waters:{sea:.12},warm:[12,29],rain:.1,build:.6}
 }
 // Reserves whose water has its own warmth the year round, so that the animals
 // that live there can: hot springs feed the rainforest, ice the gorge. The
 // lagoon is salt. By the numbers of `habitat` in biomes.h.
 const grounds={4:{warm:[2,6]},8:{warm:[23,28]},9:{warm:[24,29],water:'sea'}}
 // The water a fish of that size needs above it, as in `suitable` in nature.h.
 const needs=scale=>.42+.75*scale
 const length=(name,kg)=>Math.cbrt(1e5*kg/bites[name].build)
 // Water follows the air slowly and never freezes the fish out.
 const waterWarmth=air=>Math.max(3,12+.62*(air-12))
 function hourly(active,hour){
  const away=h=>Math.abs((hour-h+36)%24-12),dusk=Math.max(clamp(1.6-away(6)/1.6),clamp(1.6-away(18.7)/1.6))
  const day=clamp((6.6-away(12.4))/1.2),night=1-day
  return active==='dawn'?.35+1.25*dusk:active==='night'?.3+1.1*night+.2*dusk:active==='day'?.3+.9*day+.3*dusk:.8+.4*dusk
 }
 // How likely each kind is to bite there. `place` holds water, depth, warmth,
 // hour, rain and area. `size` gives the ordinary size of a kind.
 function chances(place){
  const list=[]
  for(const [name,row] of Object.entries(bites)){
   const type=species.indexOf(name),life=lifeProfiles[type],likes=row.waters[place.water]
   if(!likes||!life||place.depth<needs(life.scale*.8))continue
   const [lo,hi]=row.warm,off=Math.max(lo-place.warmth,place.warmth-hi,0)
   const warmth=Math.max(.03,Math.exp(-((off/4.5)**2)))
   list.push({name,type,weight:likes*warmth*hourly(life.active,place.hour)*(1+row.rain*place.rain)*(place.area&&place.area===life.area?2.5:1)})
  }
  return list.sort((a,b)=>b.weight-a.weight)
 }
 function pick(list,roll){
  let at=roll*list.reduce((n,f)=>n+f.weight,0)
  return list.find(f=>(at-=f.weight)<0)||list.at(-1)||null
 }
 // The same rod for a clownfish and a swordfish. Strength grows with weight,
 // but not as fast as the weight does.
 const strength=kg=>clamp(.27+.165*Math.log2(1+kg),.27,1.3)
 // One moment of the fight. `f` holds power, vigour, pull, strain, slack and
 // the length of the line. Says how it ended, or nothing.
 function tug(f,held,dt,roll=Math.random){
  f.turn-=dt
  if(f.turn<=0){f.running=!f.running;f.turn=f.running?(.7+1.5*roll())*(.5+.5*f.vigour):.9+1.5*roll()+(1-f.vigour)}
  const pull=f.power*(f.running?.45+.55*f.vigour:.22+.12*f.vigour)
  const want=held?.26+1.05*pull:f.running?.2+.3*pull:.05
  f.pull+=(want-f.pull)*(1-Math.exp(-dt*(held?2.4:3.6)))
  f.line+=dt*(held?-(f.running?Math.max(0,1.1-1.5*pull):2.5*(1-.42*pull)):f.running?2.7*pull:.12)
  f.vigour=clamp(f.vigour-dt*(held||f.running?(.05+.13*f.pull)/(.1+1.5*f.power):-.012))
  f.strain=f.pull>1?f.strain+dt:Math.max(0,f.strain-dt)
  f.slack=f.pull<.12?f.slack+dt:0
  if(f.strain>.35)return 'snapped'
  if(f.slack>3.6)return 'shaken'
  if(f.line>longest+6){f.line=longest+6;f.pull+=dt}
 }
 const fight=kg=>({power:strength(kg),vigour:1,pull:.45,strain:0,slack:0,running:true,turn:1.1,line:0})

 let state='ready',m=null,c=null,row=null,owner=null,last=0,since=0,held=null,power=0
 let raise=.45,side=0,reel=0,hand=0,bend=0,shown=.45
 let at=[0,0,0],speed=[0,0,0],water=null,wait=0,fish=null,f=null,dips=0,dip=0,heading=0,course=0,swim=0,ring=null,caught=null,from=null,card=null,message='',goal=null,aimed=0,rest=null
 const busy=()=>state!=='ready'
 const engine=()=>alpine.hydro()
 const say=(text,kind)=>notify(text,kind)
 const sound=(kind,pitch,range)=>{if(typeof trailSound==='function')trailSound(kind,pitch,range)}
 const buzz=(strong,ms=90)=>{if(typeof pad!=='undefined'&&pad.using)try{[...navigator.getGamepads?.()||[]].find(p=>p?.connected)?.vibrationActuator?.playEffect?.('dual-rumble',{duration:ms,startDelay:0,strongMagnitude:strong,weakMagnitude:strong})?.catch(()=>{})}catch{}}
 const go=(next)=>{state=next;since=0}
 const feet=()=>alpine.height(s)+(s.jump||0)
 // What water lies under a point, and how high it stands.
 function waterAt(x,y,z){
  if(m.swimBounds?.(x,y,z)){
   const line=m.swimLine(),floor=m.swimFloor()
   if(line>-1e5&&line-floor>.05&&line<z+30)return {z:line,depth:line-floor,water:'cave',ground:floor}
   if(m.ceiling(x,y,z)<9999)return null
  }
  const depth=m.waterDepth(x,y)
  if(!(depth>.05))return null
  const level=m.terrainLevel(x,y),top=(m.seaLine?.(x,y,level)??level)
  if(z<top-6)return null
  return {z:top,depth,ground:top-depth,water:kindOf(x,y,top)}
 }
 // Still water inland is a pond, dug or natural. Moving water is a river.
 function kindOf(x,y,z){
  if(m.soilAt(x,y)<.12||grounds[m.region?.(x,y)]?.water==='sea')return 'sea'
  return m.streamBank(x,y)<.5||flowing(x,y,z)?'river':'pond'
 }
 function flowing(x,y,z){
  const w=alpine.flow?.(x,y,z-.1,{tall:.2,mass:1})?.water
  return !!w&&Math.hypot(w[0],w[1])>.05
 }
 function placeAt(x,y,w){
  const area=m.region?.(x,y)||0,ground=w.water==='cave'?null:grounds[area]
  const air=globalThis.worldClimate?.at(x,y,Math.max(0,w.z))?.temperature??15
  // A pool in a cave keeps the warmth of the rock.
  return {water:w.water,depth:w.depth,warmth:w.water==='cave'?14:clamp(waterWarmth(air),...ground?.warm||[0,40]),hour:daylight(s).hour,
   rain:clamp(Math.max(s.rain||0,globalThis.atmosphere?.rain?.(x,y)||0)),area}
 }
 // Wild fish that really swim there.
 function around(x,y,reach){
  if(!m.trailCount)return []
  const n=m.trailCount(),raw=m.trailTargets(),ids=new Uint32Array(m.memory.buffer,raw,n*5),rows=new Float32Array(m.memory.buffer,raw,n*5),sizes=new Float32Array(m.memory.buffer,m.trailSizes(),n*2),out=[]
  for(let i=0;i<n;i++){
   const type=ids[i*5+1],u=rows[i*5+2],v=rows[i*5+3],d=Math.hypot(u-x,v-y)
   if(d<reach&&bites[species[type]])out.push({id:ids[i*5],type,x:u,y:v,z:rows[i*5+4],scale:sizes[i*2],d})
  }
  return out.sort((a,b)=>a.d-b.d)
 }
 // Settle who bites next, and when.
 function lure(){
  const [x,y]=at,place=placeAt(x,y,water),list=chances(place)
  fish=null;dips=0
  if(m.zooWater?.(x,y)){wait=Infinity;message='These animals live in the zoo · Fish somewhere else';say(message);return}
  if(!list.length){wait=Infinity;message='Too shallow here · Cast into deeper water';say(message);return}
  message=''
  const near=around(x,y,16).filter(o=>list.some(q=>q.type===o.type)&&place.depth>=needs(o.scale))
  for(const q of list)if(near.some(o=>o.type===q.type))q.weight*=5
  const q=pick(list,Math.random())
  const real=near.find(o=>o.type===q.type)
  if(real)fish={...real,name:q.name,real:true}
  else{
   // Nobody is close, so one comes up from the deep. It has an identity like
   // any wild animal, which settles its size, sex and age.
   for(let i=0;i<12;i++){
    const [id,scale]=new Float64Array(m.memory.buffer,m.guestLook(q.type,Math.random()*4294967296>>>0),2)
    fish={id,scale,type:q.type,name:q.name,real:false}
    if(place.depth>=needs(scale))break
   }
  }
  fish.kg=things.mass('animal',{type:fish.type,scale:fish.scale});fish.cm=length(fish.name,fish.kg)
  // Dawn, dusk and rain make them hungry.
  const eager=clamp(list.reduce((n,o)=>n+o.weight,0)/1.8,.5,1.6)
  wait=(3+7*Math.random())/eager
  dips=1+Math.floor(3*Math.random())
 }
 function splash(x,y,z,loud=1,wide=1){ring={x,y,z,t:0,wide};sound('splash',1.25-.35*loud,Math.hypot(x-alpine.local(s)[0],y-alpine.local(s)[1])/1.6)}
 const tip=()=>{
  const [x,y]=alpine.local(s),q=row&&row[24]?[row[24],row[25],row[26]]:null
  return q&&Math.hypot(q[0]-x,q[1]-y)<6?q:[x+1.6*Math.sin(s.yaw),y+1.6*Math.cos(s.yaw),feet()+2]
 }
 // The float leaves the tip of the rod with this speed.
 function throwOff(){
  const u=c[13],v=c[14],n=Math.hypot(u,v)||1,look=clamp(c[15],-.5,.7),k=3+13*power
  return [u/n*k,v/n*k,3+2.4*power+4*look]
 }
 // One moment through the air. Says what it met: water, land or nothing.
 function glide(p,v,dt){
  v[2]-=gravityHere()*dt
  for(let i=0;i<3;i++){v[i]*=1-.12*dt;p[i]+=v[i]*dt}
  const w=waterAt(p[0],p[1],p[2])
  if(w)return p[2]<=w.z?w:null
  return p[2]<=m.footing(p[0],p[1],p[2]+.6)||m.solidAt?.(...p.map(Math.floor))?'land':null
 }
 // Where a cast of this strength would come down.
 function foresee(){
  const p=[...rest],v=throwOff()
  for(let i=0;i<100;i++){const hit=glide(p,v,.04);if(hit)return {x:p[0],y:p[1],water:hit!=='land'&&hit}}
  return null
 }
 function cast(){
  at=[...tip()];speed=throwOff();goal=null
  message='';go('fly');fieldcraft.swish?.();reel=0;globalThis.lessons?.mark('cast')
 }
 // Let the fish go, or take it out of the world, like after a hunt.
 function free(){if(fish?.taken&&fish.real)m?.revive(fish.id>>>0);fish=null}
 function stop(){
  if(state!=='show')free()
  held=null;f=null;ring=goal=null;caught=null;water=null;message='';go('ready')
  if(row){row.fill(0,0,16);row[16]=-1}
  if(card)card.hidden=true
 }
 function press(source){
  if(held)return true
  held={source,at:since}
  if(state==='ready'||state==='show'){if(state==='show')put();power=0;aimed=0;rest=tip();go('wind')}
  else if(state==='float'&&dip>0&&dips===0)strike()
  return true
 }
 function release(source,ok=true){
  if(!held||source&&held.source!==source)return
  held=null
  if(state!=='wind')return
  if(!ok)return go('ready')
  // A tap still makes a fair cast.
  if(since<.22)power=.34
  cast()
 }
 function strike(){
  f=fight(fish.kg);f.line=Math.hypot(at[0]-alpine.local(s)[0],at[1]-alpine.local(s)[1])
  fish.taken=true
  if(fish.real)m.defeat(fish.id>>>0,(globalThis.livingClock?.now()??s.time)+900)
  heading=Math.atan2(at[1]-alpine.local(s)[1],at[0]-alpine.local(s)[0]);course=heading
  splash(at[0],at[1],water.z,1.2);buzz(.55,160);go('fight')
  globalThis.lessons?.mark('hooked')
 }
 function lose(why){
  free();buzz(.3,120);sound(why==='snapped'?'joint':'splash',1.3)
  say(why==='snapped'?'The line snapped · Let go when the fish runs':why==='shaken'?'It shook off the hook · Keep the line tight':'It got away')
  f=null;go('back')
 }
 function land(){
  const kg=fish.kg,o=fish,traits=globalThis.wildTraits?.of({type:o.type,scale:o.scale,id:o.id>>>0})
  caught={...o,note:traits?.name||''};from=[...at];f=null;fish=null
  if(typeof sight==='function')sight(o.type)
  fieldcraft.earn(o.name)
  splash(at[0],at[1],water.z,1);buzz(.4,200)
  say('Caught a '+o.name.toLowerCase()+' · '+weigh(kg)+' · '+Math.round(o.cm)+' cm')
  globalThis.signals?.report('catch',()=>({species:o.name,kg,cm:o.cm,water:water.water,x:at[0],y:at[1]}))
  globalThis.lessons?.mark('landed')
  go('lift')
 }
 const weigh=kg=>kg<1?Math.round(kg*1000)+' g':kg.toFixed(kg<10?1:0)+' kg'
 function put(){caught=null}
 function frame(engineNow,view,on){
  if(!row||m!==engineNow){m=engineNow;row=m.angler?new Float64Array(m.memory.buffer,m.angler(),32):null}
  else if(!row.length)row=new Float64Array(m.memory.buffer,m.angler(),32)
  c=view
  if(owner!==s){stop();owner=s;last=s.time}
  const dt=clamp(s.time-last,0,.1);last=s.time
  if(!on)return
  since+=dt
  // Small steps, so a slow computer plays the same fight.
  for(let left=dt;left>1e-6;left-=1/60)step(Math.min(left,1/60))
  draw(dt)
 }
 function step(dt){
  const [x,y]=alpine.local(s)
  if(ring&&(ring.t+=dt/.9)>=1)ring=null
  dip=Math.max(0,dip-dt)
  if(state==='wind'){power=clamp(power+dt/1.5);if((aimed-=dt)<=0){aimed=.08;goal=foresee()}}
  else if(state==='fly')fly(dt,x,y)
  else if(state==='float')float(dt,x,y)
  else if(state==='fight')battle(dt,x,y)
  else if(state==='back'){
   const p=tip(),d=Math.hypot(p[0]-at[0],p[1]-at[1],p[2]-at[2]),k=Math.min(1,dt*(9+d)/Math.max(d,.01))
   at=at.map((v,i)=>v+(p[i]-v)*k);reel+=dt*14
   if(d<.5)go('ready')
  }
  else if(state==='lift'&&since>.8){go('show')}
  else if(state==='show'&&since>9){put();go('ready')}
 }
 function fly(dt,x,y){
  const w=glide(at,speed,dt)
  if(w&&w!=='land'){at[2]=w.z;water=w;splash(at[0],at[1],w.z,.7);go('float');lure();return}
  if(w||since>6){
   sound('land',1.4);if(since<6)say('No water there · Aim at open water')
   go('back')
  }
  if(Math.hypot(at[0]-x,at[1]-y)>longest)speed[0]=speed[1]=0
 }
 function float(dt,x,y){
  const flow=alpine.flow?.(at[0],at[1],water.z-.1,{tall:.2,mass:.1})?.water
  let u=at[0]+(flow?flow[0]*.7:0)*dt,v=at[1]+(flow?flow[1]*.7:0)*dt
  const d=Math.hypot(u-x,v-y)
  if(d>longest){u=x+(u-x)*longest/d;v=y+(v-y)*longest/d}
  if(held&&!(dip>0&&dips===0)){
   // Reeled in it comes home, and scares off whoever was nibbling.
   u+=(x-u)/d*2.6*dt;v+=(y-v)/d*2.6*dt;reel+=dt*9
   if(fish)fish=null
   wait=Math.max(wait,2)
   if(d<2.6)return go('back')
  }
  const w=waterAt(u,v,water.z+.4)
  if(w){at=[u,v,w.z];water=w}
  else if(held)return go('back')
  if(!held&&!fish&&wait!==Infinity)lure()
  if(held||!fish)return
  if(fish.real&&since>1.5){
   const o=around(at[0],at[1],20).find(o=>o.id===fish.id)
   if(!o)return lure()
   // It comes to the bait on its own fins.
   if(o.d>1.4)m.pursue?.(o.id,at[0],at[1],.7)
   if(o.d>3&&wait<1&&since<26)wait=1
  }
  wait-=dt
  if(wait>0)return
  if(dips>0){
   dips--;dip=dips?.28:1.05
   splash(at[0],at[1],at[2],dips?.25:1);buzz(dips?.16:.5,dips?60:180)
   wait=dips?.7+1.2*Math.random():1.05
   if(!dips)message='bite'
   return
  }
  // Too late.
  say('It took the bait and left');message='';fish=null;lure()
 }
 function battle(dt,x,y){
  const end=tug(f,!!held,dt)
  reel+=dt*(held?f.running?3:11:f.running?-7:0)
  swim+=dt*(f.running?13:6)
  if(end)return lose(end)
  // It swims off to the side, and whoever holds the rod pulls it round.
  heading+=dt*((f.running?.9:.35)*Math.sin(since*1.7+fish.id%7)-1.1*(heading-course))
  let u=x+Math.cos(heading)*f.line,v=y+Math.sin(heading)*f.line
  const w=waterAt(u,v,water.z+.5)
  if(w&&w.depth>.12){
   const step=Math.min(1,dt*6);at=[mix(at[0],u,step),mix(at[1],v,step),w.z+(f.running?.03:-.05)-.2*(1-f.pull)*Math.min(1,w.depth)];water=w
   if(Math.random()<dt*(f.running?1.6:.3))splash(at[0],at[1],w.z,.5+.5*f.power)
  }else{
   // A bank. Tired it is landed there, fresh it turns back out.
   if(f.line<4||f.vigour<.55||f.power<.45)return land()
   f.line+=dt*3;f.running=true;f.turn=Math.max(f.turn,.6)
   course+=dt*(Math.sin(since)>0?.6:-.6)
  }
  if(f.line<2.7){
   if(f.vigour<.55||f.power<.55)return land()
   f.line=2.7;f.running=true;f.turn=Math.max(f.turn,1);f.vigour-=.12;splash(at[0],at[1],water.z,1)
  }
 }
 function draw(dt){
  const winding=state==='wind',fighting=state==='fight',up=state==='lift'||state==='show'
  const lift=winding?mix(1.1,2.35,power):state==='fly'?.32:fighting?1.02+.12*(held?1:0):up?.92:state==='float'?dip>0?.42:.5:.62
  shown+=(lift-shown)*(1-Math.exp(-dt*(state==='fly'?22:winding?7:6)))
  hand+=((fighting||held&&state==='float'||state==='back'?1:0)-hand)*(1-Math.exp(-dt*7))
  bend+=((fighting?clamp(f.pull*1.02,0,1.1):winding?.12:up&&caught?clamp(.2+.12*Math.log2(1+caught.kg),0,.75):dip>0&&state==='float'?.3:.03)-bend)*(1-Math.exp(-dt*9))
  if(fighting){
   const [x,y]=alpine.local(s),off=Math.atan2(at[0]-x,at[1]-y)-s.yaw
   side+=(clamp(Math.sin(off)*.8,-.6,.6)-side)*(1-Math.exp(-dt*4))
  }else side+=(0-side)*(1-Math.exp(-dt*5))
  row[0]=1;row[1]=shown;row[2]=side;row[3]=bend;row[4]=reel;row[22]=hand
  const line=state!=='ready'&&state!=='wind'
  const p=tip();let end=at
  if(!line){row[5]=1;end=[p[0],p[1],p[2]-.42];row[10]=1;row[9]=0;row[11]=0}
  else{row[5]=1;row[10]=+(state==='fly'||state==='float'||state==='back');row[9]=state==='float'?.35+.02*Math.hypot(at[0]-p[0],at[1]-p[1]):fighting?.25*(1-clamp(f.pull*1.6)):0;row[11]=state==='float'?.12*Math.sin(s.time*1.9)+(held?.8:0):0}
  row[16]=-1
  if(state==='float'){
   const swell=water.water==='sea'?m.waveRise?.(at[0],at[1])||0:0,sunk=dip>0?dips?.09*Math.sin(Math.min(1,dip/.28)*Math.PI):.30:0
   end=[at[0],at[1],at[2]+swell+.012*Math.sin(s.time*2.6)-sunk]
  }else if(fighting){
   row[16]=fish.type;row[17]=fish.scale;row[20]=swim;row[21]=0
   const [x,y]=alpine.local(s)
   row[18]=f.running?heading+.6*Math.sin(since*1.7):Math.atan2(y-at[1],x-at[0]);row[19]=.12
  }else if(up){
   const big=caught.cm>95,[x,y]=alpine.local(s)
   // Small ones hang from the rod. A big one lies on the bank.
   const lie=[x+1.9*Math.sin(s.yaw+.25),y+1.9*Math.cos(s.yaw+.25)]
   // Hung beside the view, its mouth about level with the eyes.
   let hang=[p[0],p[1],Math.min(p[2]-.35,feet()+1.95)]
   if(big)hang=[lie[0],lie[1],Math.max(m.footing(lie[0],lie[1],feet()+1),waterAt(...lie,feet()+1)?.z??-1e9)+.16*caught.scale]
   const t=state==='lift'?clamp(since/.8):1,e=t*t*(3-2*t)
   end=from.map((v,i)=>mix(v,hang[i],e));end[2]+=big?.9*Math.sin(Math.PI*e):0
   at=[...end]
   row[16]=caught.type;row[17]=caught.scale;row[18]=big?-s.yaw+.4:-s.yaw-.25;row[19]=big?0:mix(.2,1.38,e)
   row[20]=s.time*(state==='lift'?16:since<2.5?11:2);row[21]=big?0:.55*Math.sin(s.time*1.3)
  }
  row[6]=end[0];row[7]=end[1];row[8]=end[2]
  // While it winds up, a ring on the water says how far it would go.
  if(winding&&goal?.water){row[12]=.42;row[13]=goal.x;row[14]=goal.y;row[15]=goal.water.z+.02}
  else row[12]=ring?Math.max(.001,ring.t):0
  if(ring&&!winding){row[13]=ring.x;row[14]=ring.y;row[15]=ring.z+.02}
  meter()
 }
 // The bar beside the fight: how hard the line is pulled.
 function meter(){
  if(!card){
   if(typeof document==='undefined')return
   card=document.createElement('div');card.id='lineMeter';card.hidden=true
   card.innerHTML='<strong></strong><div class="lineBar" role="meter" aria-label="Line tension" aria-valuemin="0" aria-valuemax="100"><i></i></div><small></small>'
   $('hud').append(card)
  }
  const on=state==='fight'||state==='wind'
  if(card.hidden===on)card.hidden=!on
  if(!on)return
  const n=state==='wind'?power:clamp(f.pull/1.02),level=state==='wind'?'cast':f.pull>.86?'high':f.pull<.14?'low':'good'
  if(card.dataset.level!==level)card.dataset.level=level
  const [name,bar,tip]=card.children
  bar.firstChild.style.transform='scaleX('+n.toFixed(3)+')';bar.setAttribute('aria-valuenow',Math.round(n*100))
  const say=(e,t)=>{if(e.textContent!==t)e.textContent=t}
  say(name,state==='wind'?goal?'Cast · '+Math.round(Math.hypot(goal.x-alpine.local(s)[0],goal.y-alpine.local(s)[1]))+' m':'Cast':'Line · '+Math.round(f.line)+' m')
  say(tip,state==='wind'?goal&&!goal.water?'On land':'Let go to cast':level==='high'?'Let go!':level==='low'?'Reel in':f.running?'It runs':'Reel in')
 }
 // The line under the tool's name.
 function hint(){
  const using=typeof pad!=='undefined'&&pad.using,touch=typeof mobileDisplay!=='undefined'&&mobileDisplay&&!using
  const key=using?pad.legend('RT'):touch?'the button':'click or X'
  if(message==='bite'&&state==='float'&&!dips)return 'Now! '+(using?pad.legend('RT'):touch?'Press':'Click')+' to hook it'
  if(message&&message!=='bite')return message
  if(state==='float')return 'Wait for the float to go under · Hold '+key+' to reel in'
  if(state==='fight')return 'Hold '+key+' to reel · Let go when it runs'
  if(state==='show')return caught?caught.name+' · '+weigh(caught.kg)+' · '+Math.round(caught.cm)+' cm · In your pack':''
  if(state==='ready'||state==='wind')return 'Fishing rod · Hold '+key+' and let go to cast'
  return ''
 }
 const verb=()=>({float:dip>0&&!dips?'Hook':'Reel',fight:'Reel'}[state]||'Cast')
 // Everything a pack holds of the catch looks like the fish it was.
 for(const name in bites){
  const g=globalThis.makings?.goods[name]
  if(g)g.art=()=>'<svg viewBox="0 0 48 48"><path fill="'+g.colour+'" d="M4 25Q14 9 31 20L44 12Q40 24 44 37L31 29Q14 41 4 25Z"/><path fill="'+g.mark+'" d="M20 15.500Q25 24 20 33.500L25 33Q30 24 25 16.500Z"/><circle cx="12" cy="22.500" r="2" fill="#101c26"/></svg>'
 }
 return {slot,bites,chances,pick,hourly,waterWarmth,needs,length,strength,fight,tug,press,release,frame,stop,hint,verb,weigh,
  get state(){return state},get busy(){return busy()},get fish(){return fish},get caught(){return caught},get power(){return power},get goal(){return goal},
  // For the diagnostics and the tests: what would bite at a spot.
  look(x,y,z){m??=engine();const w=waterAt(x,y,z);return w&&{...placeAt(x,y,w),list:chances(placeAt(x,y,w))}}}
})()
