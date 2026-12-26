// How anybody whom the page moves gets from one place to the next on foot:
// round stones, trunks, planks and rails, up steps and down ledges, and through
// a narrow gap when there is no wide one. It knows no animal and no goal. Who
// walks, and why, is up to the priorities (urges.js, herd.js).
//  walk(body,trip,dt,how)
// body  {x,y,floor,visualZ,a}, which it moves
// trip  what it remembers about the way, an object of its own for each errand
// how   goal()      [x,y,reach], where to go now, or nothing when it is done
//       arrived()   called at the goal. true ends the walk
//       floorAt(x,y,z,u,v)  the ground there for a step from u,v at height z,
//                   or nothing when it cannot stand there
//       pace        metres a second
//       skip(goal)  true when that goal cannot be stood on and another follows
// Returns {moved,done}.
globalThis.wayfinder=(()=>{
 // Only search when blocked. All walkers share a number of steps per frame, so a
 // herd meeting one trunk cannot cause 500 searches at once.
 let steps=0
 const begin=()=>{steps=30}
 // Search from the exact blocked position, the most promising spot first.
 // Testing cell centres alone misses narrow posts and can repeatedly choose the
 // same blocked edge. A long search goes on in the next frame, so a crowd at a
 // fence never costs one frame everything. Returns the path once it is done.
 function detour(r,trip,[x,y],probe,blocked,cell){
  let q=trip.search
  if(!q||q.x!==x||q.y!==y||q.cell!==cell||q.fromX!==r.x||q.fromY!==r.y){
   const range=Math.hypot(x-r.x,y-r.y),origin={x:r.x,y:r.y,z:r.floor,i:0,k:0,far:0,cost:range,from:null}
   q=trip.search={x,y,cell,fromX:r.x,fromY:r.y,blocked,open:[origin],seen:new Set([0]),best:origin,range,limit:Math.max(cell*.75,range-2.1),spent:0}
  }
  while(q.open.length&&q.spent<320&&q.range>q.limit){
   if(steps<=0)return null
   steps--;q.spent++
   let n=0
   for(let i=1;i<q.open.length;i++)if(q.open[i].cost<q.open[n].cost)n=i
   const p=q.open[n];q.open[n]=q.open.at(-1);q.open.pop()
   for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const i=p.i+u,k=p.k+v,key=i*4096+k
    if(q.seen.has(key)||!p.from&&q.blocked&&Math.hypot(q.blocked[0]-p.x-u*cell,q.blocked[1]-p.y-v*cell)<cell*.62)continue
    let z=p.z
    for(let t=.12,a=p.x,b=p.y;t<cell+.01;t+=.12){
     const c=p.x+u*t,d=p.y+v*t
     z=probe(c,d,z,a,b)
     if(z==null)break
     a=c;b=d
    }
    if(z==null)continue
    const a=p.x+cell*u,b=p.y+cell*v,d=Math.hypot(x-a,y-b),far=p.far+cell
    const next={i,k,x:a,y:b,z,far,cost:d+.6*far,from:p}
    q.open.push(next);q.seen.add(key)
    if(d<q.range){q.range=d;q.best=next}
   }
  }
  delete trip.search
  const path=[]
  for(let p=q.best;p.from;p=p.from)path.push([p.x,p.y])
  return path
 }
 function walk(r,trip,delta,how){
  let moved=0
  for(let left=delta;left>.00001;){
   const dt=Math.min(.075,left)
   left-=dt
   if(trip.pause>0){trip.pause-=dt;continue}
   if(trip.drop!=null){
    trip.speed=0;trip.fall+=dt*gravityHere()
    r.visualZ=r.floor=Math.max(trip.drop,r.floor-dt*trip.fall)
    if(r.floor<=trip.drop)delete trip.drop
    continue
   }
   const goal=how.goal()
   if(!goal)break
   const [x,y]=trip.via?.at(-1)||goal
   const dx=x-r.x,dy=y-r.y,d=Math.hypot(dx,dy)
   if(d<(trip.via?.length ? .014 : goal[2])){
    if(trip.via?.length){trip.via.pop();continue}
    if(how.arrived())return {moved,done:true}
    continue
   }
   const angle=Math.atan2(dy,dx)-r.a
   const change=Math.atan2(Math.sin(angle),Math.cos(angle))
   r.a+=Math.max(-5.6*dt,Math.min(5.6*dt,change))
   trip.speed=Math.min(how.pace,(trip.speed||0)+5.7*dt)
   const step=Math.min(d,trip.speed*dt*Math.max(0,1-Math.abs(change)*.56))
   if(step<.00001)continue
   const u=r.x+dx*step/d,v=r.y+dy*step/d
   const z=how.floorAt(u,v,r.floor,r.x,r.y)
   if(z==null){
    if(how.skip?.(goal)){trip.via=null;continue}
    if(steps>0&&!(trip.wait>0)){
     // Look for a wide way first, then between the pens.
     const way=detour(r,trip,goal,(x,y,floor=r.floor,u=r.x,v=r.y)=>how.floorAt(x,y,floor,u,v),trip.via?.at(-1),trip.close?.24:.72)
     if(!way)break
     trip.via=way
     trip.close=!way.length&&!trip.close
     trip.wait=way.length ? .3 : trip.close ? .1 : 1
    }else trip.wait=Math.max(0,(trip.wait||0)-dt)
    // Walled in on every side, or the way is built over. It must still arrive,
    // so after a while it squeezes through for a few steps.
    trip.held=(trip.held||0)+left+dt
    if(trip.held>12){trip.free=2.5;trip.held=0;trip.via=null;trip.wait=0}
    break
   }
   trip.wait=0
   r.x=u;r.y=v;moved+=step
   if(trip.held)trip.held=Math.max(0,trip.held-step*.5)
   if(trip.free>0)trip.free-=step
   if(r.floor-z>1.25){trip.drop=z;trip.fall=0;continue}
   r.floor=z
   r.visualZ=z+Math.max(-.38,Math.min(.38,r.visualZ-z))*Math.exp(-dt*14)
  }
  return {moved,done:false}
 }
 return {begin,walk}
})()
