'use strict'
// Going somewhere by itself. Anything that moves can have a destination or a
// list of stops: a vehicle, a ridden animal, the player on foot, a villager.
// The planner only answers "head for this point at this speed". The mover's
// own physics does the moving, so a trip never bypasses a collision.
// Distances in metres, headings clockwise from north, as in buggy.js.
const journeyPlan=(()=>{
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 // A fence rail, post or plank as a line on the ground with a half width.
 function footprint(p){
  const [ax,ay,az,bx,by,bz,w,,,i,j,k,t]=p
  const f=[(bx-ax)/2,(by-ay)/2,(bz-az)/2],len=Math.hypot(...f)||1e-6
  const z=(az+bz)/2,box=[f]
  if(t){
   const n=[f[1]*k-f[2]*j,f[2]*i-f[0]*k,f[0]*j-f[1]*i].map(v=>v/len*t)
   box.push([i*w,j*w,k*w],n)
  }
  const tall=t?box.reduce((h,v)=>h+Math.abs(v[2]),0):Math.abs(f[2])+w
  box.sort((a,b)=>Math.hypot(b[0],b[1])-Math.hypot(a[0],a[1]))
  const [u,v]=box[0],r=t?Math.hypot(box[1][0],box[1][1]):w,x=(ax+bx)/2,y=(ay+by)/2
  return {ax:x-u,ay:y-v,bx:x+u,by:y+v,r,low:z-tall,high:z+tall}
 }
 const post=(x,y,r,low,high)=>({ax:x,ay:y,bx:x,by:y,r,low,high})
 function gapTo(o,x,y){
  const u=o.bx-o.ax,v=o.by-o.ay,d=u*u+v*v
  const t=d?clamp(((x-o.ax)*u+(y-o.ay)*v)/d,0,1):0
  return Math.hypot(x-o.ax-t*u,y-o.ay-t*v)-o.r
 }
 // body: radius, tall, step, slope, water ('avoid', 'swim' or 'only'), cruise,
 // turn (radius of the tightest turn, 0 for one that turns on the spot).
 // land: floor(x,y,below) ceiling(x,y,z) water(x,y) things(x,y,z,range) crowd(x,y,range)
 function create(land,body){
  const cells=new Map(),tiles=new Map(),{radius,tall,step,slope,water}=body
  const round=r=>Array.from({length:8},(_,i)=>[r*Math.sin(i*Math.PI/4),r*Math.cos(i*Math.PI/4)])
  // A tight spot is still a way out for the narrow middle of a wide body.
  const slim=Math.min(radius,1.2),rings=[round(radius),round(slim)]
  let route=null,at=0,path=null,job=null,far=null,planAt=-9,clock=0,reach=0,misses=0,held=0,best=Infinity,bestAt=0,again=0,avoid=[],avoidUntil=0,cellsAt=-9,revision
  function things(x,y,z){
   const i=Math.floor(x/8),j=Math.floor(y/8),key=i+','+j+','+Math.round(z/4)
   let list=tiles.get(key)
   if(!list)tiles.set(key,list=land.things(8*i+4,8*j+4,z,6+radius+1))
   return list
  }
  // Can this body stand here, coming from ground at `from`? Returns the ground
  // height and how unpleasant the spot is, or null.
  function probe(x,y,from,tight=0){
   const i=Math.round(x),j=Math.round(y),key=(i*2097152+j)+':'+Math.round(from/3)+(tight?'t':'')
   const old=cells.get(key)
   if(old!==undefined)return old
   const result=survey(i,j,from,tight)
   if(cells.size>24000)cells.clear()
   cells.set(key,result)
   return result
  }
  function survey(x,y,from,tight){
   const ring=rings[tight],radius=tight?slim:body.radius
   const depth=land.water(x,y)
   let cost=1
   if(water==='only'){if(depth<.7)return null}
   else if(depth>.4){if(water!=='swim')return null;cost+=3}
   const z=land.floor(x,y,from+step+.05)
   if(from-z>2.2)return null
   if(water==='only'){
    // The hull floats, so only what stands above the water counts.
    for(const [u,v] of ring)if(land.water(x+u,y+v)<.35)return null
   }else{
    if(land.ceiling(x,y,z+.05)<z+tall)return null
    for(const [u,v] of ring){
     if(land.ceiling(x+u,y+v,z+step)<z+tall)return null
     const h=land.floor(x+u,y+v,z+tall)-z
     if(h>step*1.2+slope*radius||h< -1.3-slope*radius)return null
     cost+=Math.abs(h)*.12
    }
   }
   for(const o of things(x,y,z)){
    if(o.high<z+step*.6||o.low>z+tall)continue
    const gap=gapTo(o,x,y)-radius
    if(gap<0)return null
    const berth=body.turn?2.2:1
    if(gap<berth)cost+=.9*(berth-gap)
   }
   for(const o of avoid)if(Math.hypot(x-o.x,y-o.y)<radius+o.r+.35)return null
   return {z,cost}
  }
  function stepTo(p,x,y){
   const me=api.me,out=me?Math.hypot(x-me.x,y-me.y):99
   let q=probe(x,y,p.z),extra=0
   if(!q&&out<6){q=probe(x,y,p.z,1);extra=5}
   if(!q)return null
   const d=Math.hypot(x-p.x,y-p.y),rise=Math.abs(q.z-p.z)
   if(rise>step&&rise>slope*d)return null
   // A vehicle would rather go on the way it points than turn round.
   if(body.turn&&out<9&&out>.5)extra+=1.6*Math.max(0,.4-((x-me.x)*Math.sin(me.heading)+(y-me.y)*Math.cos(me.heading))/out)
   return {x,y,z:q.z,cost:d*(q.cost+extra+3*Math.max(0,rise/d-.12))}
  }
  function clear(a,b){
   const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.ceil(d/.9)
   let p=a,cost=0
   for(let i=1;i<=n;i++){
    const q=stepTo(p,a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n)
    if(!q)return null
    cost+=q.cost;p=q
   }
   return {z:p.z,cost}
  }
  // Best first search on a grid. `next` says what lies one cell further on.
  // Work in slices. The closest point found is the answer when time runs out.
  function *search(start,goal,cell,limit,next,range=Infinity,arrives=()=>true,greed=1.05){
   const open=[],seen=new Map(),key=(i,j)=>i*1048576+j
   const guess=(x,y)=>Math.hypot(goal.x-x,goal.y-y)
   const push=n=>{let i=open.push(n)-1;while(i){const p=(i-1)>>1;if(open[p].f<=n.f)break;open[i]=open[p];i=p}open[i]=n}
   const pop=()=>{
    const top=open[0],n=open.pop()
    if(open.length){let i=0;for(;;){let c=2*i+1;if(c>=open.length)break;if(c+1<open.length&&open[c+1].f<open[c].f)c++;if(open[c].f>=n.f)break;open[i]=open[c];i=c}open[i]=n}
    return top
   }
   const first={i:0,j:0,...start,g:0,f:guess(start.x,start.y)}
   push(first);seen.set(0,first)
   let near=first,left=first.f,count=0,done=false
   while(open.length){
    const p=pop()
    if(p.shut)continue
    p.shut=true
    const d=guess(p.x,p.y)
    if(d<left-.01){left=d;near=p}
    if(d<=cell*.9&&arrives(p)){done=true;break}
    if(++count>limit)break
    if(!(count&3))yield
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
     if(!u&&!v)continue
     const i=p.i+u,j=p.j+v
     if(Math.abs(i)>range||Math.abs(j)>range)continue
     const k=key(i,j),old=seen.get(k)
     if(old?.shut)continue
     const q=next(p,start.x+i*cell,start.y+j*cell)
     if(!q)continue
     const g=p.g+q.cost
     if(old&&old.g<=g)continue
     const n={...q,i,j,g,from:p,f:g+greed*guess(q.x,q.y)}
     seen.set(k,n);push(n)
    }
   }
   const points=[]
   for(let p=near;p;p=p.from)points.unshift(p)
   return {points,done,left}
  }
  // Pull the zigzag of the grid straight where the way between is clear.
  function *straighten(points){
   const out=[points[0]]
   let i=0
   while(i<points.length-1){
    let k=Math.min(points.length-1,i+16)
    for(;k>i+1;k=i+Math.max(1,(k-i)>>1)){
     yield
     const direct=clear(points[i],points[k])
     if(direct&&direct.cost<=(points[k].g-points[i].g)*1.04+.5)break
    }
    out.push(points[k]);i=k
   }
   return out
  }
  function *local(me,goal){
   const found=yield* search(me,goal,1,4200,stepTo,48)
   return {...found,points:yield* straighten(found.points)}
  }
  // The long way first: hills, lakes, cliffs and buildings on a coarse grid.
  // A long fence or wall across the way: 2. One close beside it: 1. Lone
  // trees and posts do not count.
  const side=(ax,ay,bx,by,x,y)=>(bx-ax)*(y-ay)-(by-ay)*(x-ax)
  function walled(p,x,y,z,lists){
   let close=0
   for(const list of lists)for(const o of list){
    if(o.high<z+step||o.low>z+tall)continue
    if(side(p.x,p.y,x,y,o.ax,o.ay)*side(p.x,p.y,x,y,o.bx,o.by)<0&&side(o.ax,o.ay,o.bx,o.by,p.x,p.y)*side(o.ax,o.ay,o.bx,o.by,x,y)<0)return 2
    if(body.turn&&!close&&gapTo(o,(x+p.x)/2,(y+p.y)/2)<body.turn)close=1
   }
   return close
  }
  // Look closer when the first look finds no way through.
  function *country(me,goal){
   let cell=clamp(Math.hypot(goal.x-me.x,goal.y-me.y)/150,10,48),best
   for(;;){
    best=yield* overland(me,goal,cell)
    if(best.done||cell<=10)return best
    cell=Math.max(10,cell/2.2)
   }
  }
  function *overland(me,goal,cell){
   const open=new Map()
   // Each cell asks once for the long things around it.
   const rails=new Map(),fences=(x,y,z)=>{
    const key=x.toFixed(1)+','+y.toFixed(1)+','+Math.round(z/4)
    let list=rails.get(key)
    if(!list)rails.set(key,list=(land.rails||land.things).call(land,x,y,z,cell*.75+2).filter(o=>(o.bx-o.ax)**2+(o.by-o.ay)**2>=4))
    return list
   }
   // Anything higher than the body could climb from here is a roof or an arch.
   const look=(x,y,from)=>{
    const key=x.toFixed(1)+','+y.toFixed(1)+','+Math.round(from/4)
    let v=open.get(key)
    if(v===undefined){
     const z=land.floor(x,y,from),wet=land.water(x,y)
     v=water==='only'?wet<.8?null:{z:0,cost:1}:wet>.4&&water!=='swim'?null:{z,cost:1+(wet>.4?3:0)+(land.trees?.(x,y,3+radius)?radius>2?3:2:0)}
     open.set(key,v)
    }
    return v
   }
   const found=yield* search({...me,z:water==='only'?0:me.z},goal,cell,30000,(p,x,y)=>{
    const from=p.z+Math.max(step,slope*Math.hypot(x-p.x,y-p.y)*.8)+.5
    const b=look(x,y,from),a=b&&look((x+p.x)/2,(y+p.y)/2,from),fence=a?walled(p,x,y,b.z,[fences(p.x,p.y,p.z),fences(x,y,b.z)]):0
    if(!a||fence>1)return null
    const d=Math.hypot(x-p.x,y-p.y),up=2*Math.max(Math.abs(a.z-p.z),Math.abs(b.z-a.z))/d
    if(up>slope*.7)return null
    return {x,y,z:b.z,cost:d*((a.cost+b.cost)/2+fence*1.2)*(1+4*Math.max(0,up-.08))}
   },Infinity,p=>walled(p,goal.x,goal.y,p.z,[fences(p.x,p.y,p.z),fences(goal.x,goal.y,p.z)])<2,1.25)
   // Keep the bends only.
   const out=[]
   found.points.forEach((p,i,all)=>{
    const a=all[i-1],b=all[i+1]
    if(!i)return
    if(b&&Math.abs(wrap(Math.atan2(p.x-a.x,p.y-a.y)-Math.atan2(b.x-p.x,b.y-p.y)))<.02)return
    out.push({x:p.x,y:p.y})
   })
   if(found.done)out.push({x:goal.x,y:goal.y})
   return {points:out,done:found.done}
  }
  function lay(points){
   let d=0
   route=points.map((p,i)=>({...p,d:d+=i?Math.hypot(p.x-points[i-1].x,p.y-points[i-1].y):0}))
  }
  const total=()=>route.at(-1).d
  function pointAt(d){
   if(d>=total())return route.at(-1)
   let i=1
   while(route[i].d<d)i++
   const a=route[i-1],b=route[i],t=(d-a.d)/(b.d-a.d||1)
   return {x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y),d}
  }
  function onto(list,me,from,to){
   let near={d:Infinity},length=0
   for(let i=1;i<list.length;i++){
    const a=list[i-1],b=list[i],u=b.x-a.x,v=b.y-a.y,l=Math.hypot(u,v)
    if(length+l>=from&&length<=to&&l){
     const t=clamp(((me.x-a.x)*u+(me.y-a.y)*v)/(l*l),clamp((from-length)/l,0,1),clamp((to-length)/l,0,1))
     const d=Math.hypot(me.x-a.x-t*u,me.y-a.y-t*v)
     if(d<near.d-1e-6)near={d,at:length+t*l,i}
    }
    length+=l
   }
   return near
  }
  function set(stops){
   route=null;path=job=far=null;api.moves=null;at=misses=held=again=0;reach=0;best=Infinity;planAt=-9;avoid=[]
   api.stops=stops.map(p=>({...p}));api.state='going';api.near=false;api.miss=0;api.short=false
  }
  function trace(me){
   const first=api.stops[0],d=Math.hypot(first.x-me.x,first.y-me.y)
   far=null
   if(d>45&&land.wide!==false){
    far=country({x:me.x,y:me.y,z:me.z},first)
    // Set off while the long way is still being worked out.
    lay([{x:me.x,y:me.y},{x:me.x+(first.x-me.x)*40/d,y:me.y+(first.y-me.y)*40/d}])
   }else lay([{x:me.x,y:me.y},...api.stops])
   at=0;best=Infinity;bestAt=clock;path=null;job=null;api.moves=null
  }
  function work(ms){
   const until=performance.now()+ms
   while((far||job)&&performance.now()<until){
    // The first metres come before the long way, so nobody waits for it.
    if(far&&(path||!job)){
     const r=far.next()
     if(!r.done)continue
     far=null
     const {points,done}=r.value
     if(!points.length&&api.stops.length)points.push(api.stops[0])
     api.short=!done;api.miss=done?0:Math.hypot(points.at(-1).x-api.stops[0].x,points.at(-1).y-api.stops[0].y)
     lay([{x:api.me.x,y:api.me.y},...points,...done?api.stops.slice(1):[]])
     at=0;best=Infinity;bestAt=clock;job=null;planAt=-9
     continue
    }
    const r=job.run.next()
    if(!r.done)continue
    if(job.shunt){job=null;api.moves=r.value;if(!r.value)misses++;path=r.value?path:null;planAt=clock;continue}
    const {points,done,left}=r.value,{goal,extra}=job
    job=null
    if(points.length<2&&!done){
     // Nothing ahead of here. Aim for a point further along next time.
     misses++;reach=Math.min(56,extra+14);path=null
     if(misses>10)api.state='stuck'
     else if(misses===6){misses++;api.stops=rest();trace(api.me)}
     return
    }
    misses=0
    if(done){if(extra)at=Math.max(at,goal.d-8);reach=0}
    else if(left>6)reach=Math.min(56,extra+14)
    const next={points,done,left,last:goal.d>=total()-.01,from:api.me}
    if(!keep(next))path=next
   }
  }
  // Two ways round can be equally good. Stay with the first one while it is
  // open, or the mover would turn back and forth between them.
  function keep(next){
   const me=api.me
   if(!path||path.last||next.done&&!path.done||next.left<path.left-3)return false
   const p=path.points,on=onto(p,me,0,Infinity)
   if(on.d>2)return false
   const length=p.slice(1).reduce((n,b,i)=>n+Math.hypot(b.x-p[i].x,b.y-p[i].y),0)
   if(length-on.at<(path.done?20+me.speed*.5:5))return false
   let a={x:me.x,y:me.y,z:me.z}
   for(let i=on.i;i<p.length;i++){const q=clear(a,p[i]);if(!q)return false;a={...p[i],z:q.z}}
   return true
  }
  // What is still to come, for planning again from another spot.
  const rest=()=>{
   if(!route)return api.stops
// A tour passes some places twice, so go by order and not by position.
   const first=route.length-api.stops.length
   const list=api.stops.filter((p,i)=>{const r=route[first+i];return !r||r.x!==p.x||r.y!==p.y||r.d>at+1})
   return list.length?list:api.stops.slice(-1)
  }
  // When the way that was asked for is open, keep to it exactly.
  function follow(me,goal,aside){
   const end=goal.d??total(),join=pointAt(Math.min(end,at+4+me.speed*.4+aside*1.5)),points=[{x:me.x,y:me.y,z:me.z},join]
   for(const p of route)if(p.d>(join.d??total())+.5&&p.d<end-.5)points.push(p)
   if(end>(join.d??total())+.5)points.push(goal)
   let a=points[0]
   for(let i=1;i<points.length;i++){
    const b=points[i],q=clear(a,b)
    if(!q)return null
    points[i]=a={x:b.x,y:b.y,z:q.z}
   }
   return {points,done:true,left:0,last:end>=total()-.01}
  }
  // One question per tick. `me` is x, y, z, heading and speed.
  function guide(me,dt,budget=0){
   clock+=dt;api.me=me
   if(api.state!=='going')return {x:me.x,y:me.y,speed:0,state:api.state}
   if(!route)trace(me)
   const stamp=land.revision?.()
   if(clock-cellsAt>4||stamp!==revision){cellsAt=clock;revision=stamp;cells.clear();tiles.clear()}
   if(avoid.length&&clock>avoidUntil){avoid=[];cells.clear()}
   const here=onto(route,me,at,at+18+me.speed)
   if(here.d<8)at=Math.max(at,here.at)
   const left=total()-at
   if(!job&&!api.moves&&clock-planAt>(path?.done?.9:.45)){
    planAt=clock
    const goal=pointAt(Math.min(total(),at+30+me.speed+reach)),open=here.d<8&&!far&&follow(me,goal,here.d)
    if(open){path=open;reach=misses=0}
    else job={goal:{x:goal.x,y:goal.y,d:goal.d??total()},extra:reach,run:local({x:me.x,y:me.y,z:me.z},goal)}
   }
   if(budget)work(budget)
   if(api.state!=='going')return {x:me.x,y:me.y,speed:0,state:api.state}
   const end=api.stops.at(-1),away=Math.hypot(end.x-me.x,end.y-me.y),arrive=body.arrive||1.2
   if(!far&&(away<arrive||left<arrive&&here.d<3)&&(left<30)){
    api.near=!!api.short||away>arrive*2+3
    api.state='done';return {x:me.x,y:me.y,speed:0,state:'done'}
   }
   if(left<best-1.5){best=left;bestAt=clock}
   if(!path)return {x:me.x,y:me.y,speed:0,state:'planning',left}
   const p=path.points,on=onto(p,me,0,Infinity),length=p.slice(1).reduce((n,b,i)=>n+Math.hypot(b.x-p[i].x,b.y-p[i].y),0)
   let look=clamp(2+me.speed*.55,body.turn?4.5:1.2,12),remain=Math.max(0,length-(on.at??0))
   if(remain<.8&&path.last&&!far){
    // As close as the way allows, such as the door of a building.
    api.near=away>arrive*2;api.state=away<30?'done':'stuck'
    return {x:me.x,y:me.y,speed:0,state:api.state}
   }
   // The point to steer for, and the sharpest bend coming up.
   let target=p.at(-1),d=-(on.at??0),found=false,speed=body.cruise
   for(let i=1;i<p.length;i++){
    const a=p[i-1],b=p[i],l=Math.hypot(b.x-a.x,b.y-a.y)
    if(!found&&d+l>=look){const t=clamp((look-d)/l,0,1);target={x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y)};found=true}
    d+=l
    if(body.turn&&i<p.length-1&&d>0){
     const c=p[i+1],bend=Math.abs(wrap(Math.atan2(c.x-b.x,c.y-b.y)-Math.atan2(b.x-a.x,b.y-a.y)))
     const slow=bend<.12?Infinity:2.6+6*(1-Math.min(1,bend/1.4))
     speed=Math.min(speed,Math.sqrt(slow*slow+5*d))
    }
   }
   // Slow down where the ground tilts, or the vehicle leaves it or rolls over.
   if(body.turn&&water!=='only'){
    const s=Math.sin(me.heading)*4,c=Math.cos(me.heading)*4,z=me.z+1.5,h=(x,y)=>land.floor(me.x+x,me.y+y,z)
    const tilt=Math.max(Math.abs(h(s,c)-me.z),Math.abs(h(2*s,2*c)-me.z)/2,Math.abs(h(c*.6,-s*.6)-h(-c*.6,s*.6))*.8)/4
    speed=Math.min(speed,body.cruise*clamp(1.12-1.9*tilt,.22,1))
   }
   // On open ground look a little past the end of the plan, so the pace holds.
   speed=Math.min(speed,path.last?.35+Math.sqrt(2.2*remain):path.done?2+Math.sqrt(7*remain):.6+Math.sqrt(3*remain))
   // People and animals go first. Wait, then find a way round them.
   const dir=body.turn?me.heading:Math.atan2(target.x-me.x,target.y-me.y),sin=Math.sin(dir),cos=Math.cos(dir),front=body.length||radius
   let stopped=null
   for(const o of land.crowd?.(me.x,me.y,front+12+me.speed*1.5)||[]){
    const x=o.x-me.x,y=o.y-me.y,f=x*sin+y*cos,side=Math.abs(x*cos-y*sin)
    if(f<=0||side>radius+o.r+.3||o.z!=null&&Math.abs(o.z-me.z)>3)continue
    const gap=f-front-o.r-.9
    const v=gap<=0?0:Math.sqrt(4*gap)
    if(v<speed){speed=v;if(v<.6)stopped=o}
   }
   held=stopped?held+dt:Math.max(0,held-dt*2)
   if(held>2.2){
    held=0;avoid=(land.crowd(me.x,me.y,20)||[]).map(o=>({x:o.x,y:o.y,r:Math.min(o.r,2)}));avoidUntil=clock+7
    cells.clear();job=null;planAt=-9
   }
   if(stopped)bestAt+=dt
   else if(api.moves||job?.shunt)bestAt+=dt*.7
   if(clock-bestAt>18){
    bestAt=clock
    if(++again>2){api.state='stuck';return {x:me.x,y:me.y,speed:0,state:'stuck'}}
    api.stops=rest();trace(me)
   }
   return {x:target.x,y:target.y,speed:Math.max(0,speed),state:stopped?'waiting':'going',left,path:p}
  }
  // The mover reports a dead end that the map did not show.
  function blocked(x,y,r=1){
   avoid=avoid.concat({x,y,r});avoidUntil=clock+12;cells.clear();job=null;path=null;planAt=-9
  }
  // Free space round a long body at one exact pose. `shape` is a list of discs:
  // forward, right and radius. The grid above only knows a round body.
  function room(x,y,heading,z,shape){
   const sin=Math.sin(heading),cos=Math.cos(heading),spot=probe(x,y,z)
   let gap=spot?3:.2
   const list=things(x,y,z).concat(avoid.map(o=>post(o.x,o.y,o.r,z,z+1)))
   for(const o of list){
    if(o.high<z+step*.6||o.low>z+tall||gapTo(o,x,y)>5)continue
    for(const [f,l,r] of shape)gap=Math.min(gap,gapTo(o,x+f*sin+l*cos,y+f*cos-l*sin)-r)
    if(gap<0)break
   }
   return {gap,z:spot?.z??z}
  }
  // Turning in a tight spot. Search over poses rather than points, with every
  // step a bend the wheels can take, forward or in reverse, until the vehicle
  // stands on the planned way and faces along it.
  function *shunt(me,shape,limit){
   const way=path.points,from=onto(way,me,0,Infinity).at||0,long=way.slice(1).reduce((n,b,i)=>n+Math.hypot(b.x-way[i].x,b.y-way[i].y),0)
   const aim=Math.min(long,from+9),open=[],seen=new Set(),spots=new Map()
   let goal=way.at(-1),line=0
   for(let i=1,d=0;i<way.length;i++){
    const a=way[i-1],b=way[i],l=Math.hypot(b.x-a.x,b.y-a.y)
    if(d+l>=aim-1e-6){const t=l?(aim-d)/l:1;goal={x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y)};line=Math.atan2(b.x-a.x,b.y-a.y);break}
    d+=l
   }
   const fine=p=>p.gap<.35&&p.g<6?3:1.25
   const guess=n=>1.15*Math.hypot(goal.x-n.x,goal.y-n.y)+2.2*Math.abs(wrap(line-n.h))
   const add=n=>{let i=open.push(n)-1;while(i){const p=(i-1)>>1;if(open[p].f<=n.f)break;open[i]=open[p];i=p}open[i]=n}
   const take=()=>{const top=open[0],n=open.pop();if(open.length){let i=0;for(;;){let c=2*i+1;if(c>=open.length)break;if(c+1<open.length&&open[c+1].f<open[c].f)c++;if(open[c].f>=n.f)break;open[i]=open[c];i=c}open[i]=n}return top}
   const free=(x,y,h,z)=>{const k=Math.round(x*4)+','+Math.round(y*4)+','+Math.round(h*12);let v=spots.get(k);if(!v)spots.set(k,v=room(x,y,h,z,shape));return v}
   const first={x:me.x,y:me.y,z:me.z,h:me.heading,g:0,way:0,w:0,gap:room(me.x,me.y,me.heading,me.z,shape).gap}
   first.f=guess(first);add(first)
   let near=first,left=first.f,count=0
   while(open.length&&count<5000){
    const p=take(),key=Math.round(p.x*fine(p))+','+Math.round(p.y*fine(p))+','+((Math.round(p.h*(p.gap<.35?32:16)/Math.PI)%64+64)%64)+','+p.way
    if(seen.has(key))continue
    seen.add(key)
    const e=guess(p)
    if(e<left){left=e;near=p}
    if(Math.hypot(goal.x-p.x,goal.y-p.y)<1.4&&Math.abs(wrap(line-p.h))<.5){near=p;break}
    if(!(++count&3))yield
    // Shuffle out of the tightest places in shorter steps.
    const L=p.gap<.35&&p.g<6?.5:1.2
    for(const dir of [1,-1])for(const w of [-limit,0,limit]){
     const turn=Math.tan(w)/3.5*L*dir,x=p.x+Math.sin(p.h+turn/2)*L*dir,y=p.y+Math.cos(p.h+turn/2)*L*dir,h=p.h+turn
     const q=free(x,y,h,p.z)
     if(q.gap<.1&&q.gap<p.gap+.02&&!(q.gap>first.gap-.07&&p.g<7))continue
     const g=p.g+L*(dir<0?1.5:1)+(p.way&&p.way!==dir?2.5:0)+(w===p.w?0:.15)+Math.max(0,.6-q.gap)*1.2
     const n={x,y,z:q.z,h,g,way:dir,w,gap:q.gap,from:p}
     n.f=g+guess(n);add(n)
    }
   }
   const list=[]
   for(let p=near;p.from;p=p.from)list.unshift(p)
   return list.length?list:null
  }
  // Wedged between two things: allow the paint to get close on a second try.
  let nudge=0
  function *shunts(me,shape,limit){
   const list=(yield* shunt(me,shape,limit))||(yield* shunt(me,shape.map(([f,l,r])=>[f,l,r-.17]),limit))
   if(list)return list
   // Nothing on paper. Try the other way each time, with the wheels turned.
   nudge=(nudge+1)%6
   const way=nudge&1?-1:1,w=[0,limit,-limit][nudge>>1],h=me.heading+Math.tan(w)/3.5*2*way,mid=(h+me.heading)/2
   return [{x:me.x+Math.sin(mid)*2*way,y:me.y+Math.cos(mid)*2*way,z:me.z,h,way,w,gap:0}]
  }
  function turnRound(me,shape,limit){
   api.moves=null
   if(!path)return false
   job={shunt:true,run:shunts(me,shape,limit)}
   return true
  }
  const api={set,guide,work,blocked,rest,room,turnRound,moves:null,miss:0,get turning(){return !!job?.shunt},state:'idle',stops:[],near:false,get left(){return route?total()-at:0},get route(){return route},get busy(){return !!(far||job)},probe}
  return api
 }
 return {create,footprint,post,wrap}
})()
if(typeof module!=='undefined')module.exports=journeyPlan
// Trips taken by the player: in a vehicle, in the saddle or on foot.
globalThis.journeys=(()=>{
 const {create,footprint,post,wrap}=journeyPlan,clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 const hydro=()=>typeof alpine==='undefined'?null:alpine.hydro?.()
 const kit=()=>typeof fieldcraft==='undefined'?null:fieldcraft
 // How each body gets about. Everything not listed walks.
 const hull=(long,wide)=>[-1,0,1].map(k=>[k*(long-wide),0,wide]).concat([[1,1],[1,-1],[-1,1],[-1,-1]].map(([a,b])=>[a*(long-.45),b*(wide-.45),.45]))
 const blade=(f,wide)=>Array.from({length:9},(_,i)=>[f,(i/4-1)*(wide-.35),.35])
 const cars={
  buggy:{radius:1.55,length:2.8,tall:2.35,step:.45,slope:.55,water:'avoid',cruise:17,turn:6.2,arrive:3.5,shape:hull(2.85,1.4)},
  roadster:{radius:1.55,length:2.75,tall:1.95,step:.4,slope:.5,water:'avoid',cruise:19,turn:5.4,arrive:3.5,shape:hull(2.8,1.4)},
  ski:{radius:1.1,length:1.8,tall:1.8,step:.4,slope:.5,water:'only',cruise:12,turn:5,arrive:4}
 }
 cars.tractor={...cars.buggy,radius:3.25,tall:2.9,cruise:8.5,length:3.5,shape:hull(2.55,1.45).concat(blade(-3.14,3.2))}
 cars.front={...cars.tractor,shape:hull(2.55,1.45).concat(blade(3.14,3.2))}
 cars.leveler={...cars.tractor,radius:2.75,shape:hull(2.55,1.45).concat(blade(3.1,2.7))}
 function bodyOf(q){
  if(q.rover)return cars[q.rover.kind]
  if(q.riding){
   const {scale,width,eye,water}=q.riding
   return {radius:clamp(.45+width,.5,.9),length:clamp(.55*scale,.5,1.6),tall:eye+.25,step:.6,slope:.8,water:water?'only':'swim',cruise:9,arrive:1.6}
  }
  return {radius:.36,length:.3,tall:1.85,step:.6,slope:.8,water:'swim',cruise:6.5,arrive:1.2}
 }
 // The world as every planner sees it. Trees, builds, fences, rocks and
 // parked vehicles come from the same lists that stop a moving body.
 function landFor(q,body){
  const m=hydro()
  const own=h=>{if(!q.rover)return false;const [x,y]=alpine.local(q);return Math.hypot(h.x-x,h.y-y)<1}
  return {
   floor:(x,y,z)=>m.footing(x,y,Math.min(z,9e4)),ceiling:(x,y,z)=>m.ceiling(x,y,z),water:(x,y)=>m.waterDepth(x,y),
   trees:(x,y,r)=>!!m.petTrunk?.(x,y,r),revision:()=>m.worldRevision?.(),
   // Fences, walls of planks and beams. Much cheaper than asking for trees.
   rails(x,y,z,r){
    const list=[],w=kit()
    for(const t of w?.hullTimber?.(x,y,r,z)||[])list.push(footprint(t.pose))
    if(m.solidMembers){
     const v=new Float32Array(m.memory.buffer,m.solidMembers(x,y,z,r))
     for(let i=0,n=v[0];i<n;i++)list.push(footprint(v.subarray(1+13*i,14+13*i)))
    }
    return list
   },
   things(x,y,z,r){
    const list=[],w=kit(),low=body.water==='only'?.3:body.turn?.75:body.step
    for(const o of (w?.columns?.(x,y,r+2)||[]).concat(globalThis.fieldItems?.solids||[])){
     if(Math.hypot(o.x-x,o.y-y)>r+o.r)continue
     const rock=o.type===2||o.type===3
     if(rock?o.h<=low:o.type===1&&o.h<=.5)continue
     list.push(post(o.x,o.y,o.r,o.z-1,o.z+Math.max(o.h,.9)))
    }
    list.push(...this.rails(x,y,z,r))
    if(typeof buggy!=='undefined')for(const o of buggy.bodies?.((a,b)=>Math.hypot(a-x,b-y)<r+4)||[]){
     const {hull:h}=o
     if(o.moving||own(h))continue
     const l=Math.max(0,h.length-h.width)
     list.push({ax:h.x-l*h.sin,ay:h.y-l*h.cos,bx:h.x+l*h.sin,by:h.y+l*h.cos,r:h.width,low:o.z-1,high:o.z+3})
    }
    return list
   },
   crowd(x,y,r){
    const near=(a,b)=>Math.abs(a-x)<r&&Math.abs(b-y)<r,list=[]
    if(typeof companions!=='undefined'&&companions.timberBodies)list.push(...companions.timberBodies(near))
    if(typeof trail!=='undefined')for(const o of trail?.people?.()||[])if(near(o.x,o.y))list.push({x:o.x,y:o.y,r:.4})
    if(typeof buggy!=='undefined')for(const o of buggy.bodies?.(near)||[])if(o.moving&&!own(o.hull))list.push(o)
    if(typeof joined!=='undefined'&&joined)for(const peer of peers.values()){
     if(peer.a[0]!==q.body||peer.a[11]>=0)continue
     const [e,n]=crewVector(q,peer),[a,b]=alpine.local(q)
     if(near(a+e,b+n))list.push({x:a+e,y:b+n,r:.5})
    }
    return list
   }
  }
 }
 // For anyone who moves with their own steps, such as a villager.
 const planner=(body={})=>{
  const full={radius:.25,length:.25,tall:1.82,step:.5,slope:.8,water:'avoid',cruise:2.4,arrive:.6,...body}
  return create(landFor({body:0},full),full)
 }
 const trips=new WeakMap(),say=text=>{if(typeof notify==='function')notify(text)}
 const flying=q=>!!q.wings&&!q.rover&&!q.swim
 const heightOf=q=>q.rover?q.rover.z:(q.feet??alpine.height(q))+(q.jump||0)
 const headingOf=q=>q.rover?q.rover.heading:q.yaw
 const modeOf=q=>q.rover||q.riding||(flying(q)?'air':'foot')
 function refusal(q=s){
  if(!q.walk||(q.body||0)!==(globalThis.groundId||0))return 'Stand on Earth first'
  if(q.trip||q.homing||q.climb||q.exitHop||q.skydive)return 'Finish your current activity first'
  if(q.rover?.sub)return 'The submarine needs a pilot'
  if(q.rover?.toppled)return 'Turn the vehicle over first'
  const w=kit()
  if(w&&(w.placing||w.joining||w.seated||w.binding))return 'Finish building first'
  return ''
 }
 // stops: [{x,y}], any number. pace is a top speed for a slow ride.
 function go(q,{name,stops,pace,tour,air,begun}){
  const no=refusal(q)
  if(no){say(no);return false}
  const base=bodyOf(q),body={...base,cruise:tour&&!begun?base.cruise:Math.min(base.cruise,pace||Infinity)}
  const plan=create(landFor(q,body),body)
  plan.set(stops)
  if(q.riding)q.riding.front=false
  trips.set(q,{q,name,pace,tour,air,begun:begun||!tour,start:stops[0],body,plan,mode:modeOf(q),manual:0,back:0,jam:0,look:0,leg:0,drive:0})
  last=null
  return true
 }
 let last=null
 function stop(q=s,text='Stopped'){
  const t=trips.get(q)
  if(!t)return false
  trips.delete(q)
  if(q.rover)q.rover.gaze=0
  if(!t.over)last={name:t.name,pace:t.pace,tour:t.tour,air:t.air,begun:t.begun,stops:t.mode==='air'?t.plan.stops.slice(t.leg):t.plan.rest(),at:q}
  if(q.rover)q.rover.parking=true
  if(text)say(text)
  return true
 }
 const active=(q=typeof s==='undefined'?null:s)=>q?trips.get(q):null
 // Called with the player's input at every physics step. Hands back the input
 // that carries the trip on, or the player's own while they are steering.
 function steer(q,dt,input){
  const t=trips.get(q)
  if(!t){
   const b=q.rover
   if(!b?.parking)return input
   if(input.forward||input.side||q.v<.15){b.parking=false;return input}
   return {...input,handbrake:true}
  }
  if(q.rover?.toppled||q.climb||q.trip||modeOf(q)!==t.mode&&!(t.mode==='foot'&&q.swim)){
   stop(q,q.rover?.toppled?'Rolled over · Trip stopped':'')
   return input
  }
  const mine=Math.hypot(input.forward||0,input.side||0)>.2||input.handbrake||t.mode==='air'&&Math.abs(input.lift||0)>.2
  if(mine){t.manual=1.4;t.steering=true;return input}
  if(t.manual>0){
   t.manual-=dt
   if(t.manual>0)return q.rover?{...input,forward:0,side:0}:input
   t.steering=false;t.plan.stops=t.air||t.mode==='air'?t.plan.stops:t.plan.rest();if(t.mode!=='air'){const stops=t.plan.stops;t.plan.set(stops)}
  }
  t.look=input.look||input.vertical?2.6:Math.max(0,t.look-dt)
  const [x,y]=alpine.local(q),me={x,y,z:heightOf(q),heading:headingOf(q),speed:q.v}
  // The way to the start of a tour is ordinary driving. Then slow down.
  if(!t.begun&&Math.hypot(t.start.x-x,t.start.y-y)<18){t.begun=true;t.body.cruise=Math.min(t.body.cruise,t.pace||Infinity)}
  if(flying(q))return fly(t,q,me,dt,input)
  // The planner answers 30 times a second and works a little on each frame.
  t.tick=(t.tick??1)+dt
  if(t.tick>1/30){
   const now=performance.now(),since=now-(t.worked??now-16),fresh=since>6||t.worked==null
   if(fresh)t.worked=now
   // A tenth of the time a frame takes, so a slow computer plans as soon.
   t.aim=t.plan.guide(me,t.tick,fresh?clamp(since*(me.speed<.3?.2:.1),1.6,14):0);t.tick=0
   // Mountains or water all the way across: say so now, not after the drive.
   if(t.plan.miss>150){
    stop(q,'No way over land to '+t.name+' · Fly there instead')
    return q.rover?{...input,forward:0,side:0,handbrake:true}:input
   }
   if(t.aim.state==='done'){
    t.over=true;stop(q,t.plan.near?t.name+' · This is as close as I can get':t.tour?t.name+' · All done!':'Arrived · '+t.name)
    return q.rover?{...input,forward:0,side:0,handbrake:true}:input
   }
   if(t.aim.state==='stuck'){
    stop(q,'No way through to '+t.name+' from here')
    return q.rover?{...input,forward:0,side:0,handbrake:true}:input
   }
  }
  const hurry=input.boost?1.6:1,speed=t.aim.speed*(t.aim.speed>=t.body.cruise*.95?hurry:1)
  return q.rover?driveInput(t,q,me,speed,dt,input):walkInputs(t,q,me,speed,input)
 }
 // How far the vehicle gets along one bend before something is in the way.
 // Being tight already is no obstacle as long as it gets no tighter.
 function arc(t,me,wheel,length){
  const k=Math.tan(wheel)/3.5,way=Math.sign(length),shape=t.body.shape
  let {x,y,heading,z}=me,last=t.plan.room(x,y,heading,z,shape).gap
  for(let d=.7;d<=Math.abs(length);d+=.7){
   heading+=k*.35*way;x+=Math.sin(heading)*.7*way;y+=Math.cos(heading)*.7*way;heading+=k*.35*way
   const r=t.plan.room(x,y,heading,z,shape)
   if(r.gap<(t.tight?.12:.3)&&r.gap<last+.02)return d-.7
   last=r.gap;z=r.z
  }
  return Math.abs(length)
 }
 function driveInput(t,q,me,speed,dt,input){
  const plan=t.plan,b=q.rover,sin=Math.sin(b.heading),cos=Math.cos(b.heading),along=q.east*sin+q.north*cos
  const dx=t.aim.x-me.x,dy=t.aim.y-me.y,l=Math.max(2,Math.hypot(dx,dy)),a=wrap(Math.atan2(dx,dy)-b.heading)
  const out={...input,boost:false,handbrake:false}
  // The right stick fires the stunt car's jets. A passenger only looks.
  if(b.roadster)out.look=out.vertical=0
  b.gaze=t.look
  if(speed<.12&&!plan.moves){
   t.jam=0
   return {...out,forward:0,side:0,handbrake:true}
  }
  const limit=b.roadster?.66/(1+Math.abs(along)*.041):.53/(1+Math.abs(along)*.047),bend=2*Math.sin(a)/l
  let want=speed*Math.max(.35,Math.cos(Math.min(1.3,Math.abs(a)))),side
  // Wheels turning and nothing moving: back off, then plan round it.
  t.jam=b.ski&&t.back||plan.turning||Math.abs(along)>.3||Math.abs(t.want||0)<.3?0:t.jam+dt
  if(b.ski){
   side=bend*Math.max(3,along)/(1.47*(.45+.55*clamp(q.v/5,0,1)))
   if(t.jam>1.6){t.jam=0;t.back=5}
   if(t.back){t.back=Math.max(0,t.back-dt*2.4);want=-2.4;side=0}
  }else{
   t.think=(t.think??1)+dt
   const moves=plan.moves
   if(moves){
    // Follow the turn step by step, correcting for drift on the way.
    let n=moves[0],h=n.h,f=(n.x-me.x)*Math.sin(h)+(n.y-me.y)*Math.cos(h)
    t.back=(t.back||0)+dt
    if(f*n.way<.15){moves.shift();t.back=0;n=moves[0]}
    if(!n||t.jam>1.6||t.back>5){
     if(n){t.jam=0;plan.blocked(me.x+n.way*sin*(t.body.length+1),me.y+n.way*cos*(t.body.length+1),.7)}
     plan.moves=null;t.back=0;t.think=1
     return {...out,forward:0,side:0,handbrake:true}
    }
    h=n.h;f=(n.x-me.x)*Math.sin(h)+(n.y-me.y)*Math.cos(h)
    const off=(n.x-me.x)*Math.cos(h)-(n.y-me.y)*Math.sin(h),turn=Math.tan(n.w)/3.5
    const due=h-turn*f,wrong=wrap(due-b.heading)
    // Too far from the planned turn: work it out again from here.
    if(Math.abs(off)>.7||Math.abs(wrong)>.4){plan.moves=null;t.back=0;t.think=1;t.tight=true;return {...out,forward:0,side:0,handbrake:true}}
    want=n.way*(n.gap<.4?1.6:2.4)
    if(moves[1]&&moves[1].way!==n.way||!moves[1])want=n.way*Math.min(2.2,.5+Math.abs(f)*1.6)
    // Let the wheels turn before the vehicle rolls the other way.
    if(along*n.way<-.15)want=0
    side=clamp(n.w+n.way*wrong*1.3+off*.45,-limit,limit)/limit
   }else if(plan.turning){
    return {...out,forward:0,side:clamp((t.wheel||0)/limit,-1,1),handbrake:true}
   }else{
    if(t.think>1/20){
     t.think=0
     // Follow the plan, unless a corner of the vehicle would catch on
     // something. Then take the nearest bend that leaves room.
     const wish=Math.abs(a)>1.57?Math.sign(a)*limit*.95:clamp(Math.atan(3.5*bend),-limit,limit)
     const ahead=clamp(3+along*1.1,3.5,14)
     let best=arc(t,me,wish,ahead),angle=wish,score=best*2
     if(best<ahead)for(let i=-6;i<=6;i++){
      const w=limit*i/6,free=arc(t,me,w,ahead),v=free*2-Math.abs(w-wish)*6
      if(v>score){score=v;best=free;angle=w}
     }
     t.wheel=angle;t.free=best<ahead?best:Infinity
     if(t.jam>1.6){t.jam=0;plan.blocked(me.x+sin*(t.body.length+1),me.y+cos*(t.body.length+1),.7);t.tight=true}
     else if((t.tight||t.free<1.2||Math.abs(a)>1.7)&&Math.abs(along)<1.2&&plan.turnRound(me,t.body.shape,.5))t.tight=false
     if(Math.abs(a)>1.7)t.free=Math.min(t.free,1)
    }
    want=Math.min(want,Math.sqrt(7*Math.max(0,(t.free??9)-.3)))
    if(t.free<1.2)want=Math.min(want,.5)
    side=t.wheel/limit
   }
  }
  const backing=want<0
  t.want=want
  const miss=want-along
  t.drive=clamp(t.drive+miss*dt*.12,-.25,.45)
  let gas=miss*(b.ski?.3:.22)+t.drive
  if(!backing&&gas<0&&along<.6)gas=0
  if(backing&&along>.4)gas=-.5
  return {...out,forward:clamp(gas,-1,1),side:clamp(side,-1,1)}
 }
 // Saddle, boots and swimming share the walking controls. The view follows
 // the way unless the passenger is looking at something.
 function walkInputs(t,q,me,speed,input){
  const dir=Math.atan2(t.aim.x-me.x,t.aim.y-me.y),out={...input,boost:false,quick:false,superSprint:false,forward:0,side:0}
  if(q.riding){
   const rig=q.riding
   rig.gaze=clamp((rig.gaze||0)+(input.look||0)*dtOf(t)*2.15,-2.7,2.7)
   if(!t.look)rig.gaze*=Math.exp(-dtOf(t)*2.2)
   out.look=clamp(wrap(dir-q.yaw)*2.4,-1.1,1.1)
  }else if(!t.look)out.look=clamp(wrap(dir-q.yaw)*1.6,-.9,.9)
  if(speed<.12)return out
  const base=q.swim?(q.riding?.water?6:3.35):q.riding?5.7:3.2,quick=q.swim?(q.riding?.water?11:6.4):q.riding?14:11
  out.boost=speed>base*1.02
  const k=clamp(speed/(out.boost?quick:base),0,1),a=q.riding?clamp(wrap(dir-q.yaw),-1.2,1.2):wrap(dir-q.yaw)
  const ease=q.riding?Math.max(.15,Math.cos(a)):1
  out.forward=k*ease*Math.cos(a);out.side=k*ease*Math.sin(a)
  return out
 }
 const dtOf=()=>DT
 // Over the trees in a straight line, then down at the end.
 function fly(t,q,me,dt,input){
  const m=hydro(),stops=t.plan.stops,out={...input,boost:false,quick:false,superSprint:false,fastDive:false,lift:0}
  let goal=stops[t.leg],d=Math.hypot(goal.x-me.x,goal.y-me.y)
  while(t.leg<stops.length-1&&d<9){goal=stops[++t.leg];d=Math.hypot(goal.x-me.x,goal.y-me.y)}
  const final=t.leg===stops.length-1,dir=Math.atan2(goal.x-me.x,goal.y-me.y)
  t.flightLeft=stops.slice(t.leg).reduce((n,p,i,a)=>n+(i?Math.hypot(p.x-a[i-1].x,p.y-a[i-1].y):0),d)
  if(final&&d<2.5||t.landing){
   t.landing=true
   if(q.jump<.35){t.over=true;stop(q,t.tour?t.name+' · All done!':'Arrived · '+t.name);return input}
   return {...out,forward:0,side:0,lift:-Math.min(1,.25+q.jump/12)}
  }
  t.tick=(t.tick??1)+dt
  if(t.tick>.1){
   t.tick=0;let high=-1e9
   const reach=Math.min(t.air||t.tour?14:70,d)
   for(let i=0;i<=6;i++)high=Math.max(high,m.footing(me.x+Math.sin(dir)*reach*i/6,me.y+Math.cos(dir)*reach*i/6,9e4))
   t.level=high+(t.tour?6.5:Math.min(38,8+d*.15))
  }
  const climb=t.level-me.z,dragon=q.riding?.animal?.type===139
  const slow=dragon?12:10.5,fast=dragon?38:51,most=t.begun&&t.pace||(d>160?30:slow)
  const want=Math.min(most,1.2+d*.5)*(climb>12?.3:1),a=wrap(dir-q.yaw)
  out.boost=want>slow
  const k=clamp(want/(out.boost?fast:slow),0,1)
  out.forward=k*Math.cos(a);out.side=k*Math.sin(a)
  if(q.riding){
   const rig=q.riding
   rig.gaze=t.look?clamp((rig.gaze||0)+(input.look||0)*dt*2.15,-2.7,2.7):(rig.gaze||0)*Math.exp(-dt*2.2)
  }
  if(q.riding||!t.look)out.look=clamp(a*1.6,-1,1)
  out.lift=Math.abs(climb)<.8?0:clamp(climb/6,-1,1)
  return out
 }
 return {go,stop,steer,active,planner,refusal,bodyOf,landFor,get last(){return last?.at===s?last:null},
  set last(v){last=v},
  left(q=s){const t=trips.get(q);return t?t.mode==='air'?t.flightLeft||0:t.plan.left:0}}
})()
