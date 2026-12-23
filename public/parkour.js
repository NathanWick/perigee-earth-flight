// Climbing onto things as high as the shoulders and vaulting thin ones. The
// walker looks one stride ahead with the same floors, roofs and contacts that
// ordinary walking uses, then moves along a short planned arc. Hands and boots
// are planted on the edge that was found, in world metres.
globalThis.parkour=(()=>{
 // A rise up to `low` is an ordinary step. `reach` is shoulder height.
 const low=.62,reach=1.62,lean=.35,tall=1.79
 const lerp=(a,b,t)=>a+(b-a)*t,ease=(a,b,x)=>smooth(a,b,x)
 const ground=q=>(q.body||0)===(globalThis.groundId||0)
 const kit=()=>typeof fieldcraft==='undefined'?null:fieldcraft
 const probes=new WeakMap()
 let wooden=false,stony=false // the last surface sampled was a log, a boulder
 function able(q){
  const k=kit()
  return ground(q)&&onFoot(q)&&!q.rideExit&&!q.scoped&&!q.skid&&(q.crouch||0)<.1&&!!alpine.hydro?.()&&
   !(k&&(k.placing||k.seated||k.adjusting))&&!globalThis.cargo?.carrying
 }
 // Height of the surface a body could stand on at x,y, looking no higher than
 // `limit` above the feet. Infinity means solid there, or no room to stand.
 function surface(x,y,feet,limit,stones){
  const m=alpine.hydro(),stone=forge.cavity?.(x,y)
  wooden=stony=false
  let z=stone?m.rockStep(x,y,feet,limit):m.footing(x,y,feet+limit)
  if(!(z<1e6))return Infinity
  let roof=stone?m.rockTop():m.ceiling(x,y,z)
  for(const o of stones){
   const d=Math.hypot(x-o.x,y-o.y)
   if(d>=o.r||o.z>feet+limit||o.z+o.h<z)continue
   const top=o.z+o.h*(o.rock?Math.sqrt(1-d*d/(o.r*o.r)):1)
   if(top>feet+limit)return Infinity
   if(top>z){z=top;stony=!!o.rock}
  }
  const k=kit()
  if(k?.timberFloor){
   const top=k.timberFloor(x,y,z,feet+limit)
   wooden=top>z+.001;if(wooden)stony=false;z=top
   roof=Math.min(roof,k.timberCeiling(x,y,z))
  }
  if(roof<z+(stone?1.9:tall)||m.oreBlock?.(x,y,z+.05,.05))return Infinity
  return z
 }
 // Trunks, vehicles, walls and upright timber have no floor of their own.
 function clear(q,x,y,z,dx,dy){
  const m=alpine.hydro(),back=.12,body={feet:z,jump:0,crouch:0}
  if(m.petTrunk?.(x,y,.3)||m.oreBlock?.(x,y,z+.05,.24)||globalThis.fortress?.solid?.(x,y))return false
  const same=move=>!move||Math.hypot(move[0]-dx*back,move[1]-dy*back)<.03
  return same(kit()?.timberBlock?.(body,x-dx*back,y-dy*back,dx*back,dy*back))&&
   same(typeof buggy==='undefined'?null:buggy.block?.({...body,feet:z},x-dx*back,y-dy*back,dx*back,dy*back))
 }
 // Ladders and timber stairs rise as steeply as a log, but one tread at a
 // time. Walk the way ahead with the ordinary step to tell them apart.
 function strolls(x,y,feet,dx,dy,edge){
  const k=kit(),m=alpine.hydro(),fine=.06
  let z=feet
  for(let d=fine;d<=edge+.001;d+=fine){
   const [a,b]=k.timberBlock({feet:z,jump:0,crouch:0},x+(d-fine)*dx,y+(d-fine)*dy,dx*fine,dy*fine)
   if(a*dx+b*dy<fine*.5)return false
   const u=x+d*dx,v=y+d*dy
   z=k.timberFloor(u,v,m.footing(u,v,z+.5),z+.46,true)
  }
  return true
 }
 // Find an edge within one stride of travel and decide how to cross it.
 function plan(q,dx,dy,speed){
  const [x,y]=alpine.local(q),feet=(q.feet??alpine.height(q))+(q.jump||0),air=q.jump>.05
  const m=alpine.hydro(),stones=alpine.stones?.(x,y)||[]
  const at=d=>surface(x+d*dx,y+d*dy,feet,reach,stones)
  const ahead=.46+Math.min(.85,speed*.075),fine=.06,floors=[]
  // `level` follows whatever ordinary steps would already carry us up.
  let edge=0,foot=0,wood=false,rock=false,level=feet
  for(let d=0;d<=ahead;d+=fine){
   const z=at(d)
   if(z===Infinity)return null
   floors.push(z)
   // A crack in the floor is not a ledge, so the edge must rise above the boots.
   // Timber takes a lower step than ground, and a log rises over its girth.
   // A boulder is round, so its side is read over a longer stretch.
   const i=floors.length-1,before=floors[Math.max(0,i-(wooden?7:stony?5:2))]
   if(i&&stony&&!air&&z-before>.34&&z-feet>.34){
    // Its edge is where the slope began, a little before this sample.
    edge=Math.max(fine,d-.18);foot=before;rock=true;break
   }
   if(i&&z-before>.4&&z-feet>.25&&(wooden?z-feet>(air?.28:.47):z-level>(air?.28:low))){edge=d;foot=before;wood=wooden;break}
   if(z-level<(air?.25:.53))level=z
  }
  if(!edge)return null
  if(wood&&strolls(x,y,feet,dx,dy,edge))return null
  const rise=at(rock?edge+.18:edge)-feet
  // Beyond the edge: a place to stand means climb, a drop means vault.
  const beyond=[]
  for(let d=edge;d<edge+1.7;d+=.08)beyond.push([d,at(d)])
  let crest=rise+feet,target=null,far=0
  for(let i=0;i<beyond.length;i++){
   const [d,z]=beyond[i]
   if(z===Infinity)break
   if(z<crest-(rock?.3:.4)&&(!rock||d>edge+.2)){far=d;break}
   crest=Math.max(crest,z)
   const a=beyond[i-1]?.[1],b=beyond[i+2]?.[1]
   if(!target&&d>=edge+.29&&Math.abs(z-a)<.12&&Math.abs((b??Infinity)-z)<.2)target=[d,z]
  }
  const run=smooth(4,10,speed),dir={dx,dy,edge,rise,foot,run,speed,x,y,feet,wood,rock,air:q.jump||0}
  // Room above the start and over the edge, bent low across it.
  const over=(d,z)=>{
   const u=x+d*dx,v=y+d*dy
   return m.ceiling(u,v,z+.02)>=z+1.25&&(kit()?.timberCeiling?.(u,v,z)??Infinity)>=z+1.25&&!m.petTrunk?.(u,v,.24)
  }
  if((forge.cavity?.(x,y)?m.rockTop():m.ceiling(x,y,feet))<crest+1.25)return null
  // A narrow top is crossed in one move, a wide one is stood on.
  if(target&&(!far||far-edge>(rock&&run>.3?1.7:wood||run>.3?1:.62))){
   const [d,z]=target
   if(!clear(q,x+d*dx,y+d*dy,z,dx,dy))return null
   const h=z-feet
   return {...dir,kind:'climb',end:d,floor:z,crest,time:lerp(.42+.62*h,.34+.36*h,run)}
  }
  if(!far||rise>reach-.02)return null
  // A runner carries on past the far side, where there is room to land.
  let end=far+.42,floor=at(end)
  for(const more of [1.1*run,.55*run]){
   const z=more>.15?at(end+more):Infinity
   if(Math.abs(z-floor)<.12&&Math.abs(at(end+more/2)-floor)<.12&&clear(q,x+(end+more)*dx,y+(end+more)*dy,z,dx,dy)){end+=more;floor=z;break}
  }
  if(floor===Infinity||floor>feet+rise-.3||!over((edge+far)/2,crest)||!clear(q,x+end*dx,y+end*dy,Math.max(floor,feet-.6),dx,dy))return null
  return {...dir,kind:'vault',far,end,floor,crest,time:lerp(.62+.34*rise,.56+.17*rise,run)}
 }
 // A smooth curve through times t and places v that never turns back.
 function curve(t,v){
  const n=t.length-1,g=[],k=[]
  for(let i=0;i<n;i++)g.push((v[i+1]-v[i])/(t[i+1]-t[i]))
  k[0]=Math.min(g[0]*1.5,3*g[0]);k[n]=g[n-1]
  for(let i=1;i<n;i++)k[i]=g[i-1]*g[i]<=0?0:2*g[i-1]*g[i]/(g[i-1]+g[i])
  return x=>{
   let i=0
   while(i<n-1&&x>t[i+1])i++
   const h=t[i+1]-t[i],u=sat((x-t[i])/h),w=u*u*(3-2*u)
   return v[i]+(v[i+1]-v[i])*w+h*u*(1-u)*(k[i]*(1-u)-k[i+1]*u)
  }
 }
 function begin(q,p){
  q.scramble={...p,time:p.time*footTempo(q)**-.75,t:0,at:0,z:p.feet,side:Math.cos(q.stride||0)>=0?1:-1}
  // Hold one floor for the whole move. Height comes from jump until the end.
  q.feet=p.feet-p.air;q.jump=p.air;q.jv=0;q.falling=false
  q.scramble.lat=q.lat;q.scramble.lon=q.lon
  const a=q.scramble
  if(a.kind==='vault'){
   // Someone pressed against it makes room first. The hips rise beside the fence, cross above it and only then come down.
   const near=Math.max(-.22,a.edge-.28),far=Math.max(near+.02,Math.min(a.far+.24,a.end-.05))
   a.up=lerp(.36,.3,a.run);a.down=lerp(.68,.62,a.run)
   a.along=curve([0,a.up,a.down,1],[0,near,far,a.end])
  }else a.along=curve([0,.34,.72,1],[0,Math.max(.005,a.edge-lean),lerp(a.edge,a.end,.45),a.end])
 }
 function finish(q,a){
  const drop=a.feet+a.lift-a.floor
  if(drop>.5){q.jump=drop;q.jv=-1.4}
  else{q.jump=q.jv=0;q.plantTime=q.time;q.plantForce=a.kind==='vault'?.42:.2}
  q.feet=a.floor
  const v=a.kind==='vault'?Math.max(2.6,Math.min(6.5,a.speed*.9)):Math.min(a.speed,lerp(3,8,a.run))
  q.east=a.dx*v;q.north=a.dy*v;q.v=v
  delete q.scramble
 }
 function path(a){
  const t=a.t
  a.go=a.along(t)
  if(a.kind==='climb'){
   // Load the legs, press up beside the edge, then step in over it.
   a.lift=(a.floor-a.feet)*ease(.12,.84,t)-.07*Math.sin(Math.PI*sat(t/.3))
  }else{
   const drop=Math.max(a.floor-a.feet,-.45-a.air),high=Math.max(.3,a.crest-a.feet-.62)
   a.lift=high*ease(.03,a.up+.03,t)*ease(1,a.down-.03,t)+drop*ease(a.down,1,t)-.05*Math.sin(Math.PI*sat(t/.2))
  }
 }
 function advance(q,dt){
  const a=q.scramble
  // A teleport, a hit or another system took over.
  if(Math.abs(q.lat-a.lat)>1e-9||Math.abs(q.lon-a.lon)>1e-9){delete q.scramble;return false}
  a.t=Math.min(1,a.t+dt/a.time)
  const from=a.go||0
  path(a)
  const step=a.go-from
  chartMove(q,a.dx*step,a.dy*step)
  a.lat=q.lat;a.lon=q.lon
  q.jump=Math.max(0,a.air+a.lift);q.jv=0
  q.v=Math.max(0,step/dt);q.east=a.dx*q.v;q.north=a.dy*q.v
  if(a.t>=1)finish(q,a)
  return true
 }
 // Walking off a ledge: one hand stays on the edge and takes some of the
 // weight. The walker keeps full control, so this never owns the tick.
 const last=new WeakMap()
 function lower(q,dt){
  const up=q.jump||0,was=last.get(q)??1,speed=Math.hypot(q.east,q.north)
  last.set(q,q.jv>0?1:up)
  let d=q.lower
  if(d){
   d.fallen=d.top-(q.feet??alpine.height(q))-up
   if(up<=0||q.jv>0||q.falling||d.fallen<-.1||d.fallen>2||!able(q)){delete q.lower;return}
  }else{
   if(was>.02||up<.5||up>1.8||q.jv>0||speed<.4||speed>5||!able(q))return
   const [x,y]=alpine.local(q)
   d=q.lower={x,y,dx:q.east/speed,dy:q.north/speed,top:(q.feet??alpine.height(q))+up,start:q.time,fallen:0,side:Math.cos(q.stride||0)>=0?-1:1}
  }
  if(d.fallen<.75)q.jv+=dt*footGravity(q)*.45
 }
 // True while a climb or vault owns the walker for this tick.
 function step(q,dt,c){
  if(q.scramble)return advance(q,dt)
  const f=c.forward||0,r=c.side||0
  // Facing the way of travel. Backing or sidling into a fence never climbs it.
  if(f<.35||Math.abs(r)>f||q.falling||!able(q)||q.jv>2.6){probes.delete(q);return false}
  let p=probes.get(q)
  if(!p)probes.set(q,p={wait:0,push:0})
  p.wait-=dt
  if(p.wait>0)return false
  const speed=Math.hypot(q.east,q.north),h=q.yaw,l=Math.hypot(f,r)
  const dx=(f*Math.sin(h)+r*Math.cos(h))/l,dy=(f*Math.cos(h)-r*Math.sin(h))/l
  p.wait=Math.min(.07,.22/Math.max(1,speed))
  const move=plan(q,dx,dy,speed)
  if(!move){p.push=0;return false}
  // At a walk, a short push says the fence is meant to be crossed.
  if(speed<4.5&&!q.jump&&move.kind==='vault'){
   if(move.edge>.74)return false
   // Ordinary steps would pop straight onto low ground pieces, so go at once.
   p.push+=.07
   if(p.push<.1&&(move.wood||move.rise>.98))return false
  }
  // Boots never leave the ground until the hands can reach the edge.
  if(move.kind==='climb'&&speed<4.5&&move.edge>.62)return false
  probes.delete(q);begin(q,move)
  return advance(q,dt)
 }
 // Where the hands and boots belong right now, for the renderer. Metres along
 // travel, to the right of it, and up from the feet at the start.
 function descent(q){
  const d=q.lower,[x,y]=alpine.local(q),go=(x-d.x)*d.dx+(y-d.y)*d.dy,k=d.side,age=q.time-d.start
  const down=(q.feet??alpine.height(q))+q.jump-d.top,eye=down+1.72,t=sat(-down/1.15)
  const on=ease(0,.09,age)*ease(.95,.62,-down)*ease(.9,.6,go),land=ease(.35,.05,q.jump)
  const hands=[],boots=[]
  for(const j of [-1,1]){
   hands.push(j===k?[-.10-go,j*.36,.045-eye,on]:[.34,j*.46,-.50+.10*t,.75*(1-.4*land)])
   // The far boot reaches for the ground, the near one leaves the edge last.
   const lift=j===k?lerp(.34,.05,land)*ease(0,.1,age):0
   boots.push([j===k?lerp(-.22,-.12,t):.15,j*.13,-1.72+.108+lift])
  }
  return {turn:Math.atan2(d.dx,d.dy),kind:'lower',t,hands,boots,lean:.16*on+.08*land,sink:.10*on+.05*land}
 }
 function limbs(q){
  const a=q.scramble
  if(!a)return q.lower&&q.jump>0?descent(q):null
  const t=a.t,go=a.go,out={turn:Math.atan2(a.dx,a.dy),hands:[],boots:[],lean:0,sink:0,t,kind:a.kind}
  const top=a.crest-a.feet,eye=a.lift+1.72
  const hip=[go-.06,0,a.lift+.86]
  const boot=(k,along,side,up)=>{
   // Keep the ankle within the length of the leg.
   const d=[along-hip[0],side-k*.125,up-hip[2]],l=Math.hypot(...d),s=Math.min(1,.83/l)
   out.boots.push([hip[0]+d[0]*s-go,k*.125+d[1]*s,hip[2]+d[2]*s-eye])
  }
  const lead=a.side,grip=smooth(.42,.72,a.rise)
  if(a.kind==='climb'){
   const h=a.floor-a.feet,on=ease(0,.2,t)*ease(1,.74,t)
   for(const k of [-1,1])out.hands.push([a.edge+.09-go,k*.25,a.rise+.045-eye,grip*on*(k===lead?ease(0,.16,t):ease(.03,.22,t))*(k===lead?1:ease(.98,.68,t))])
   for(const k of [-1,1]){
    // One boot finds the face, the other knee comes over the top first.
    const first=k===lead,go1=first?ease(.2,.62,t):ease(.42,.95,t)
    const face=first?0:ease(.1,.32,t)*ease(.62,.42,t)
    const lift=Math.sin(Math.PI*go1)
    boot(k,lerp(-.02+face*(a.edge-.2),a.end+(first?.09:-.06),ease(.24,1,go1)),k*(.12+.05*lift),lerp(face*h*.38,h,ease(0,.56,go1))+.108+.18*lift)
   }
   out.lean=.34*ease(.04,.3,t)*ease(1,.66,t);out.sink=.12*ease(.08,.4,t)*ease(.95,.6,t)
  }else{
   const arc=ease(.02,a.up,t)*ease(1,a.down,t),plant=grip*ease(.04,a.up*.7,t)*ease(a.down+.1,a.down-.04,t)
   const mid=(a.edge+a.far)/2,wide=smooth(.6,1,a.rise)
   out.hands.push([mid-go,-.27,top+.045-eye,plant],[.3,.5,-.52+.18*arc,.8*arc])
   for(const k of [-1,1]){
    // Knees come up before the legs swing over on the free side. The boots
    // stay above the top until the hips have crossed, then reach down.
    const late=k>0?0:.05
    const up=ease(late,a.up*.86+late,t)*ease(.97,a.down+(k>0?-.05:.04),t)
    const over=ease(a.up*.5+late,a.up+.1+late,t)*ease(1,a.down-.02,t)
    const stand=t<.5?0:Math.max(a.floor-a.feet,a.lift-.03)
    boot(k,go+lerp(t>.5?.12+k*.04:-.10,.24+.06*k,over),k*.125+over*(wide*(.32-.02*k)+.02*k),lerp(stand+.108,Math.max(top+.2,a.lift+.34),up))
   }
   out.lean=.26*arc*lerp(.5,1,wide);out.sink=.05*arc
  }
  return out
 }
 return {step,after:lower,limbs,plan,surface,stop(q){delete q.scramble;delete q.lower;probes.delete(q)},low,reach}
})()
