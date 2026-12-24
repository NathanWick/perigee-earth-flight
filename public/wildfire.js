// Fire as one shared system. Anything hot can light the ground: God mode,
// a torch, a nuclear flash, a meteor or a volcano. What happens next depends
// only on fuel, wind, slope, rain and water. Trees carry it. Bare sand does not.
// A fire called by the player's own hand (options.called) starts anywhere: it
// burns on sand, roofs and water for a while, and rain needs time to beat it.
// Spread runs on a fixed tick and sleeps when nothing burns. Burnt ground uses
// the existing scorch edit, saved in a few batches because each batch makes
// the ground and trees around it redraw.
globalThis.wildfire=(()=>{
 const tick=.25,cellLimit=340,batchEvery=7,stride=1024,half=512
 const markLimit=44,flameLimit=260
 const reaches=[0,70,130,210,320,450]
 const sat=v=>Math.min(1,Math.max(0,v))
 const ramp=(a,b,v)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t)}
 const fires=[]
 let carry=0,clock=0,serial=0,held=false,alight=0,actor=null,camera=null,gap=0,catching=false
 const engine=()=>typeof alpine!=='undefined'?alpine.hydro():null
 const solo=()=>!(typeof room!=='undefined'&&room)&&!globalThis.fieldSession
 const wind=(x,y)=>globalThis.atmosphere?.wind?.(x,y)||[0,0]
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
 // Ask the engine once per cell what stands there. Homes, beds and other
 // builds act as a firebreak, so a fire never runs through a cabin.
 function survey(f,i,j){
  const key=(i+half)*stride+j+half
  let c=f.cells.get(key)
  if(c)return c
  const x=f.x+i*f.size,y=f.y+j*f.size,m=engine()
  const v=new Float32Array(m.memory.buffer,m.fireFuel(x,y,f.size/2),23)
  const n=Math.min(6,v[0]),trees=[]
  for(let k=0;k<n;k++)trees.push([v[4+3*k],v[5+3*k],v[6+3*k],m.elevation(v[4+3*k],v[5+3*k])])
  c={i,j,x,y,z:v[3],trees,wood:sat(v[1]/(26*(f.size/8)**1.2)),grass:v[2],heat:0,need:.75+.6*Math.random(),
   age:-1,life:0,spin:Math.random()*6.28,wet:m.waterDepth(x,y)>.04}
  if((c.wood||c.grass)&&typeof fieldcraft!=='undefined'&&fieldcraft.timberNear?.(x,y,f.size/2+2))c.wood=c.grass=0
  // Lush meadow barely carries a flame. Dry savanna runs with it.
  // Moist wood is slow to catch, so a fire creeps through lush woods and
  // runs through the same trees in a drought. Rain puts it out.
  c.fuel=c.wet?0:Math.max(c.wood?(.55+.45*c.wood)*moist(v[22]):0,c.grass*(.16+.6*v[22]))
  f.cells.set(key,c)
  return c
 }
 const called=c=>c.fuel<.3
 function kindle(f,c,hot=false){
  if(c.age>=0||c.wet&&!hot)return false
  c.age=0
  if(hot&&called(c)){
   // Nothing here feeds it, so the call does. It stands on whatever is on
   // top: the ground, the water or a roof.
   const m=engine()
   c.hot=true;c.life=(16+5*f.power)*(.8+.4*Math.random())
   c.z=Math.max(c.z+Math.max(0,m.waterDepth(c.x,c.y)),m.footing?.(c.x,c.y,c.z+500)??-Infinity)
   c.beds=[c.z,c.z,c.z]
  }else c.life=(c.trees.length?15+6*c.wood:c.grass>.05?7:4.5)*Math.sqrt(f.size/8)*(.85+.3*Math.random())
  f.live.push(c);alight++
  f.span=Math.max(f.span,Math.hypot(c.x-f.x,c.y-f.y)+f.size/2)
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
   cast:options.cast||0,name:options.name||'Fire',cause:options.cause||'',cells:new Map(),live:[],embers:[],pending:[],edits:[],
   span:0,burnt:0,since:0,wait:batchEvery,smoked:0,alarm:0,began:clock,limit:options.limit||1400}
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
  f.blast=true;f.drowned=wet>.5
  const sparks=Math.round((70+22*power)*(.45+.55*heat)*(1-.45*wet)),tries=sparks*(heat<1?4:2)
  let lit=0
  for(let k=0;k<tries&&lit<sparks;k++){
   const a=k*2.39996+Math.random(),d=r*(1.02+wide*close*Math.random()**1.5)+Math.random()*28*close
   const c=survey(f,Math.round(d*Math.cos(a)/size),Math.round(d*Math.sin(a)/size))
   if(c.fuel>(wet>.3?.5:.1)&&alight<cellLimit&&kindle(f,c))lit++
  }
  if(!lit){drop(f);return null}
  if(f.drowned&&typeof notify==='function')notify('Too wet for the fires to spread')
  return f
 }
 const around=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]
 const strength=c=>c.age<0?0:ramp(0,2.2,c.age)*(1-.72*ramp(.6,1,c.age/c.life))
 function advance(f){
  const dt=tick*f.speed
  f.since+=tick
  // Rain counts while it falls. A fire that outlives a shower picks up again.
  // It takes a called fire a while to give in.
  const wet=damp(f.x,f.y)*(f.called?ramp(40,160,(clock-f.began)*f.speed):1)
  f.rained=wet>.5
  if(f.rained)f.soaked=true
  const [wx,wy]=wind(f.x,f.y),pace=Math.sqrt(8/f.size)
  const still=[]
  for(const c of f.live){
   c.age+=dt*(1+(f.drowned?.6:2)*wet)
   if(!c.spent&&c.age>c.life*.45){
    c.spent=true;f.burnt++
    if(c.fuel>.02)f.pending.push(c)
   }
   const force=strength(c),fuel=c.hot?Math.max(.5,c.fuel):c.fuel
   if(wet<.95&&force>.15&&fuel>.02)for(const [i,j] of around){
    if(Math.abs(c.i+i)>=half||Math.abs(c.j+j)>=half)continue
    const n=survey(f,c.i+i,c.j+j)
    if(n.age>=0||n.fuel<.02)continue
    const d=Math.hypot(i,j)
    // Heat rises, so fire runs uphill and downwind.
    const push=Math.exp(.055*(wx*i+wy*j)/d+1.9*Math.max(-.6,Math.min(.6,(n.z-c.z)/(d*f.size))))
    const edge=1-ramp(.68,1,Math.hypot(n.x-f.x,n.y-f.y)/f.reach)
    n.heat+=dt*(1-wet)*force*(.35+.65*fuel)*n.fuel*push*edge*pace*.19/d
    if(n.heat>=n.need&&alight<cellLimit&&f.burnt+f.live.length<f.limit)kindle(f,n)
   }
   // Keep a low flame until the blackened trees are ready to replace it.
   if(c.age>=c.life&&(c.saved||c.fuel<=.02||f.rained&&c.age>c.life+6)){
    alight--;c.ember=clock;f.embers.push(c)
   }else still.push(c)
  }
  // Kindled neighbours were appended to live during the loop.
  f.live=still
  while(f.embers.length&&(clock-f.embers[0].ember>9||f.embers.length>90))f.embers.shift()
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
  if(!fires.length)alight=carry=0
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
  return Math.max(0,Math.min(4,(away-600)/1000))
 }
 function step(q,seconds,jump=false){
  if(!fires.length||held)return
  if(!engine()||!solo()||q.trip||(q.body||0)!==(globalThis.groundId||0))return douse()
  for(const f of fires.slice())if(f.body!==(q.body||0))drop(f)
  if(!fires.length)return
  actor=q
  if(jump){
   // Hours passed. Whatever was alight has burnt out.
   for(const f of fires.slice()){
    for(const c of f.live)if(!c.spent){c.spent=true;if(c.fuel>.02)f.pending.push(c)}
    if(f.pending.length)commit(f,true)
    drop(f)
   }
   return
  }
  // A fast world clock may hand over minutes at once, and a far fire is only
  // looked at every few seconds. The time is owed either way. Work it off in
  // small steps, so that a fire ends when the clock says it should.
  carry+=seconds
  gap=refresh()
  if(carry+1e-9>=gap)catching=true
  for(let n=0;n<6&&catching&&carry>=tick&&fires.length;n++){
   carry-=tick;clock+=tick
   for(const f of fires.slice()){
    advance(f)
    if(!f.live.length&&!f.embers.length){
     drop(f)
     if(f.soaked&&!f.drowned&&typeof notify==='function')notify('Rain put the fire out')
    }
   }
  }
  if(carry<tick)catching=false
 }

 // Rendering. The engine draws solid flames on the listed trees. Soft
 // puffs add glow and smoke. Each keeps its own distance (puffs.js), so hills
 // and trees hide the ones behind them.
 let art,lit=[]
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
  const seen=[]
  for(const f of fires){
   for(const c of f.live)seen.push([Math.hypot(c.x-x,c.y-y,c.z-z),c,f,strength(c)])
   for(const c of f.embers)seen.push([Math.hypot(c.x-x,c.y-y,c.z-z),c,f,0])
  }
  seen.sort((a,b)=>a[0]-b[0])
  const out=new Float32Array(m.memory.buffer,m.flameBuffer(),3+6*flameLimit)
  let n=0
  const add=(...v)=>{if(n<flameLimit)out.set(v,3+6*n++)}
  const [wx,wy]=wind(fires[0].x,fires[0].y),speed=Math.hypot(wx,wy)||1
  const lean=Math.min(.5,speed*.03)/speed
  lit=[]
  for(const [d,c,f,force] of seen){
   if(!force)continue
   if(lit.length<2&&d<100)lit.push({c,force,d})
   const climb=.12+.88*ramp(.8,5.5,c.age)
   // A large cell stands for several stems. Trees burn at their own size.
   for(const [a,b,h,ground] of c.trees)add(a,b,ground,h,force,climb)
   if(d>700&&c.trees.length)continue
   const low=c.trees.length?.9:c.grass>.05?.75+.6*c.grass:.8
   const spots=d<150?3:1,wide=f.size*.3
   for(let k=0;k<spots;k++){
    const u=c.x+Math.cos(c.spin+k*2.1)*wide,v=c.y+Math.sin(c.spin+k*2.1)*wide
    add(u,v,(c.beds??=[])[k]??=m.elevation(u,v),-low*(spots>1?1.2:2.1)*Math.sqrt(f.size/8),force,1)
   }
  }
  out[0]=n;out[1]=wx*lean;out[2]=wy*lean
  if(!p.walk&&!p.godSurvey)return
  return haze(p,seen,x,y,z,wx,wy)
 }
 function haze(p,seen,x,y,z,wx,wy){
  art??=sprites()
  const puffs=[]
  const skip=Math.max(1,Math.ceil(seen.length/130)),night=ramp(.12,-.1,p.sun?.[2]??.5)
  const time=clock+carry,windy=globalThis.shockwave?.active
  const put=(e,n,u,r,alpha,kind)=>{
   // An explosion nearby blows the smoke away.
   if(windy&&kind!=='glow'){const [a,b]=globalThis.shockwave.carried(e,n,20);e+=a;n+=b}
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
  for(let k=0;k<seen.length;k+=skip){
   const [d,c,f,force]=seen[k],tall=c.trees[0]?.[2]||2.4,wide=Math.sqrt(f.size/8*Math.min(3,skip))
   const amount=force?.3+.7*force:.4*(1-(clock-c.ember)/9)
   if(amount<=0)continue
   // From far off, neighbouring columns merge into one tall, broad plume.
   const far=1+2.6*ramp(90,750,d)
   if(force)put(c.x,c.y,c.z+tall*.5,(tall*.85+2)*wide*(.5+.5*far),(.26+.5*night)*force,'glow')
   const puffs=d<500?5:6,rise=(c.trees.length?46:15)*(.5+.5*amount)*far
   for(let j=0;j<puffs;j++){
    const u=(time*.11+c.spin+j/puffs)%1,up=tall*.75*Math.min(1,force*2)+rise*u,drift=up*.05
    const roll=2.4*Math.sin(c.spin*3+u*7+j)
    put(c.x+wx*drift+roll,c.y+wy*drift+roll*.6,c.z+up,(2.4+10*u)*wide*(c.trees.length?1:.6)*Math.sqrt(far)*(.6+.4*far),
     amount*(c.trees.length?.46+.05*far:.26)*Math.min(1,u*7)*(1-u)**1.2,u<.16&&force>.4?'warm':u<.5?'dark':'pale')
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
 const none=[]
 let far=none,farAt=-1
 function spots(){
  if(!fires.length)return none
  if(farAt===clock)return far
  farAt=clock
  const cells=new Map()
  for(const f of fires)for(const c of f.live){
   const key=Math.floor(c.x/60)+'/'+Math.floor(c.y/60),v=strength(c),q=cells.get(key)||cells.set(key,[0,0,0,0,0]).get(key)
   if(v>0)q[0]+=c.x*v,q[1]+=c.y*v,q[2]+=c.z*v,q[3]+=v,q[4]++
  }
  far=[...cells.values()].filter(q=>q[3]>0).sort((a,b)=>b[3]-a[3]).slice(0,48)
   .map(([x,y,z,v,n])=>[x/v,y/v,z/v+4,18+9*Math.sqrt(n),Math.min(1,.35+v*.12)])
  return far
  }
 // One line for each fire, for the event cards.
 function report(){
  return fires.map(f=>({id:f.id,name:f.name,cast:f.cast,cause:f.cause,burning:f.live.length,rained:f.rained,x:f.x,y:f.y,r:f.span,
   age:(clock-f.began)/f.speed,left:Math.max(0,lasts(f)),wind:wind(f.x,f.y)}))
 }
 const count=()=>fires.reduce((n,f)=>n+f.live.length,0)
 ;(globalThis.eventSources??=[]).push({id:'wildfire',name:'Fire',active:()=>count()>0,
  detail:()=>count()+' burning',timing,hold(on){held=!!on;carry=0}})
 return {ignite,blast,douse,report,step,layer,spots,lights,loudness,heatAt,get active(){return fires.length>0},get fires(){return fires},
  get burning(){return count()},get timing(){return timing()},get held(){return held},get pulse(){return {every:Math.max(tick,gap),behind:carry}}}
})()
