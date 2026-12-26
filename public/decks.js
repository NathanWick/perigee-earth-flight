// Being on board. A thing with `aboard:true` has real floors and walls: the
// solids of its model are what people stand on and bump into, while it floats,
// turns or is washed down a river. Any model will do, a barge as well as a
// tower on wheels. Nothing here knows what a boat is.
//
// Everything is worked out in the frame of the thing itself, forward, right and
// up in metres, so its motion never pushes anybody through a wall. The first
// half is plain geometry and can be tested alone. The second half moves the
// player (called by walkStep in universe.js).
globalThis.decks=(()=>{
 const STEP=.55,TALL=1.75,WIDE=.28,cut=new WeakMap()
 // The solids of a model as boxes. Rings are ornaments, and so is what spins.
 function boxes(def){
  if(cut.has(def))return cut.get(def)
  const k=def.size??1,list=(def.model?.parts||[]).filter(p=>p.id!==19&&p.id!==22&&!p.spin).flatMap(p=>p.id===21?afloat.shape.slices(p):[p]).map(p=>{const round=p.id===17?.8:p.id===18?.9:1;return {at:p.at.map(n=>n*k),ax:[p.f,p.r,p.u],half:p.half.map((n,i)=>n*k*(p.id===18&&i===2?1:round))}})
  // How far each reaches along the thing's own axes: most are nowhere near.
  for(const b of list)b.span=[0,1,2].map(j=>b.ax.reduce((s,a,i)=>s+Math.abs(a[j])*b.half[i],0))
  cut.set(def,list);return list
 }
 // Where an upright line through x, y enters and leaves a box.
 function upright(b,x,y){
  if(Math.abs(x-b.at[0])>b.span[0]||Math.abs(y-b.at[1])>b.span[1])return null
  let lo=-1e9,hi=1e9
  for(let i=0;i<3;i++){
   const a=b.ax[i],c=(x-b.at[0])*a[0]+(y-b.at[1])*a[1],h=b.half[i]
   if(Math.abs(a[2])<1e-6){if(Math.abs(c)>h)return null;continue}
   const p=(-h-c)/a[2],q=(h-c)/a[2];lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q))
  }
  return hi>lo?[lo+b.at[2],hi+b.at[2]]:null
 }
 // The highest floor that a foot at z can still step onto, or null.
 function floor(def,x,y,z){
  let best=null
  for(const b of boxes(def)){const q=upright(b,x,y);if(q&&q[1]<=z+STEP&&(best===null||q[1]>best))best=q[1]}
  return best
 }
 function ceiling(def,x,y,z){
  let best=Infinity
  for(const b of boxes(def)){const q=upright(b,x,y);if(q&&q[0]>z+.9&&q[0]<best)best=q[0]}
  return best
 }
 // How far a ball has to go sideways to get out of a box, or null.
 function out(b,p,r){
  const d=p.map((n,i)=>n-b.at[i]),c=b.ax.map(a=>a[0]*d[0]+a[1]*d[1]+a[2]*d[2]),q=c.map((n,i)=>Math.max(-b.half[i],Math.min(b.half[i],n))),e=c.map((n,i)=>n-q[i]),l=Math.hypot(...e)
  if(l>=r)return null
  if(l>1e-6){
   const n=[0,1].map(j=>b.ax.reduce((s,a,i)=>s+a[j]*e[i],0)/l),flat=Math.hypot(...n)
   return flat>.3?n.map(v=>v/flat*(r-l)/flat):null
  }
  let best=null
  b.ax.forEach((a,i)=>{const flat=Math.hypot(a[0],a[1]);if(flat<.5)return;const go=(b.half[i]-Math.abs(c[i])+r)/flat,s=Math.sign(c[i])||1;if(!best||go<best.go)best={go,v:[a[0]/flat*s*go,a[1]/flat*s*go]}})
  return best?.v||null
 }
 // Where somebody who stands at x, y, z is after the walls had their say. They
 // stand upright while the walls lean: `lean` is how far, forward and right,
 // each metre of their height is from the feet.
 function clear(def,x,y,z,r=WIDE,tall=TALL,lean=[0,0]){
  const near=r+1+tall*Math.max(Math.abs(lean[0]),Math.abs(lean[1])),list=boxes(def).filter(b=>Math.abs(x-b.at[0])<b.span[0]+near&&Math.abs(y-b.at[1])<b.span[1]+near&&z-b.at[2]<b.span[2]+r&&b.at[2]-z<b.span[2]+tall+r)
  for(let n=0;n<3;n++){
   let moved=false
   for(const b of list)for(const h of [STEP+r+.02,(STEP+tall)/2+.1,tall-r]){const v=out(b,[x+h*lean[0],y+h*lean[1],z+h],r);if(v){x+=v[0];y+=v[1];moved=true}}
   if(!moved)break
  }
  return [x,y]
 }
 // How far a line gets before a wall, as a share of its length.
 function sight(def,from,off,room=.15){
  let best=1
  for(const b of boxes(def)){
   const d=from.map((n,i)=>n-b.at[i]);let lo=0,hi=best
   for(let i=0;i<3&&lo<=hi;i++){
    const a=b.ax[i],c=a[0]*d[0]+a[1]*d[1]+a[2]*d[2],v=a[0]*off[0]+a[1]*off[1]+a[2]*off[2],h=b.half[i]+room
    if(Math.abs(v)<1e-9){if(Math.abs(c)>h)lo=2;continue}
    const p=(-h-c)/v,q=(h-c)/v;lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q))
   }
   if(lo<=hi&&lo>0)best=Math.min(best,lo)
  }
  return best
 }
 // Every open place of a floor plan, half a metre apart: [forward,right,up,under a roof].
 function plan(def){
  const b=afloat.box(def),list=boxes(def),cells=[]
  const df=Math.max(.5,(b.front-b.back)/80),dr=Math.max(.5,(b.right-b.left)/40)
  for(let x=b.back+df/2;x<b.front;x+=df)for(let y=b.left+dr/2;y<b.right;y+=dr){
   const lines=list.map(q=>upright(q,x,y)).filter(Boolean)
   for(const [,top] of lines){
    if(lines.some(([lo,hi])=>hi>top+.05&&lo<top+1.2))continue
    const [u,v]=clear(def,x,y,top,.4,1.2);if(Math.hypot(u-x,v-y)<.01)cells.push([x,y,top,lines.some(([lo])=>lo>top+1)])
   }
  }
  return cells
 }
 const storeys=cells=>[...new Set(cells.map(c=>Math.round(c[2]*4)))].sort((a,b)=>a-b).map(l=>cells.filter(c=>Math.abs(c[2]*4-l)<=1))
 // Where those that it carries stand: along the sides of its lowest floor, as
 // far from each other as they can, looking inward. A kind may name its own.
 function berths(def,most=0){
  const turned=([f,r,u=0,deg])=>[f,r,u,(deg??(r>0?-70:70))*Math.PI/180]
  if(def.berths)return def.berths.map(turned)
  if(!def.model||!most)return []
  const cells=plan(def);if(!cells.length)return []
  // The lowest floor that amounts to something, and rather one with a roof.
  const rooms=cells.filter(c=>c[3]),levels=storeys(rooms.length>=8?rooms:cells),big=Math.max(...levels.map(l=>l.length)),deck=levels.find(l=>l.length>=.3*big)
  const wide=Math.max(...deck.map(c=>Math.abs(c[1]))),pool=deck.filter(c=>Math.abs(c[1])>.45*wide),rest=pool.length>=most?pool:deck,out=[rest[0]],gap=rest.map(c=>Math.hypot(c[0]-rest[0][0],c[1]-rest[0][1]))
  while(out.length<Math.min(most,rest.length)){
   let k=0;gap.forEach((g,i)=>{if(g>gap[k])k=i})
   if(gap[k]<.3)break
   out.push(rest[k]);rest.forEach((c,i)=>gap[i]=Math.min(gap[i],Math.hypot(c[0]-rest[k][0],c[1]-rest[k][1])))
  }
  return out.map(turned)
 }
 // Where whoever steers it stands: on its highest floor, well aft.
 function helm(def){
  if(def.steer?.at)return def.steer.at
  const b=afloat.box(def),cells=def.model?plan(def):[]
  if(!cells.length)return [(b.front+b.back)/2,(b.right+b.left)/2,b.top]
  const levels=storeys(cells),deck=levels.filter(l=>l.length>=12).at(-1)||levels.at(-1),aft=b.back+.25*(b.front-b.back)
  return deck.map(c=>[c,Math.abs(c[0]-aft)+2*Math.abs(c[1])]).sort((p,q)=>p[1]-q[1])[0][0].slice(0,3)
 }
 // What stands around a place on board: walls of the ship itself and of what is
 // built into it, [def,forward,right,up,turn,lift] each. Whatever already
 // touches the place is no obstacle, or nobody could stand there.
 function nook(def,built,at,r,far=5){
  const list=[]
  const add=b=>{
   const reach=Math.hypot(...b.half)
   if(Math.abs(b.at[2]-at[2]-.8)>reach+1.5||Math.hypot(b.at[0]-at[0],b.at[1]-at[1])>reach+far)return
   if(![.35,.9].some(h=>out(b,[at[0],at[1],at[2]+h],r)))list.push({...b,far:reach})
  }
  boxes(def).forEach(add)
  for(const [d,f,s,u=0,turn=0,lift=0] of built){
   const c=Math.cos(turn),n=Math.sin(turn),go=v=>[v[0]*c-v[1]*n,v[0]*n+v[1]*c,v[2]]
   for(const b of boxes(d)){const p=go(b.at);add({at:[p[0]+f,p[1]+s,p[2]+u+lift],ax:b.ax.map(go),half:b.half})}
  }
  return list
 }
 // Where something at `at` that slides from `was` to `go`, both measured from
 // there, comes to a stop: at a wall, or where the floor ends.
 function settle(list,at,go,was,r){
  let x=at[0]+go[0],y=at[1]+go[1]
  const p=[0,0,0]
  for(let n=0;n<2;n++)for(const b of list){
   const dx=x-b.at[0],dy=y-b.at[1],far=b.far+r;if(dx*dx+dy*dy>far*far)continue
   for(let k=0;k<2;k++){p[0]=x;p[1]=y;p[2]=at[2]+(k?.9:.35);const v=out(b,p,r);if(v){x+=v[0];y+=v[1]}}
  }
  let under=false
  for(const b of list){if(Math.hypot(x-b.at[0],y-b.at[1])>b.far)continue;const q=upright(b,x,y);if(q&&Math.abs(q[1]-at[2])<.4){under=true;break}}
  const to=[x-at[0],y-at[1]]
  return under&&Math.hypot(...to)<4&&Math.hypot(to[0]-was[0],to[1]-was[1])<.5?to:[...was]
 }

 // ---- The player ------------------------------------------------------------
 // Where a deck is, and who goes along with it, is frames.js.
 const {world,local,course,pose}=frames,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],turn=a=>Math.atan2(Math.sin(a),Math.cos(a))
 let on=null
 const gone=a=>!a||a.gone||a.holder||!a.def.aboard||!globalThis.games?.ships?.().includes(a)
 function leave(q){
  const a=on?.a;on=null
  if(!a||q.wings||q.climb)return
  const z=(q.feet??0)+(q.jump||0);q.feet=undefined
  const base=alpine.height(q);q.jump=Math.max(0,z-base);q.falling=q.jump>.02
  const [e,n]=frames.pace(a,[...alpine.local(q),z]);q.east=(q.east||0)+e;q.north=(q.north||0)+n
  if(!q.falling)q.jump=0
 }
 // Is there one to step onto, or one in the way?
 function meet(q,x,y){
  const feet=alpine.height(q)+(q.jump||0),wet=q.swim
  for(const a of globalThis.games?.ships?.()||[]){
   if(gone(a)||!afloat.near(a,x,y,2))continue
   let [f,r,u]=local(a,[x,y,feet])
   const [f1,r1]=clear(a.def,f,r,u)
   if(f1!==f||r1!==r){
    const go=world(a,[f1,r1,u]);chartMove(q,go[0]-x,go[1]-y);[f,r]=[f1,r1]
   }
   // Out of the water one can pull up onto what is less than a metre above it.
   const lift=wet?1.72+.9+(q.dive||0):0,top=floor(a.def,f,r,u+(wet?Math.max(0,lift-STEP):0))
   if(top===null)continue
   const above=u-top,land=q.falling||q.jump>.02||q.jv>0
   if(land?q.jv>0||above>Math.max(.12,-(q.jv||0)*.034)||above<-.4:above>.12)continue
   on={a,f,r,u:land?top:Math.min(top,u),yaw:course(a),skid:[0,0],shove:a.body?.shove}
   if(land)landOnFoot(q)
   Object.assign(q,{swim:false,dive:0,jump:0,jv:0,falling:false})
   const [e,n]=frames.pace(a,[x,y,feet]);q.east-=e;q.north-=n
   if(typeof notify==='function')notify('Aboard · '+(a.def.name||'Ship'))
   return true
  }
  return false
 }
 // A deck that leans far takes the feet away, and so does a blow. Shoes hold
 // better than hooves (`slide` in game-cast.js has the same rule).
 function skid(a,dt){
  const v=on.skid||=[0,0],b=a.body,g=globalThis.games?.around?.gravity?.()??gravityHere()
  if(!b||s.jump>0)return Math.hypot(...v)
  const fall=[-Math.sin(b.pitch)*g,-Math.sin(b.roll)*g],shove=b.shove
  if(shove&&shove!==on.shove){on.shove=shove;const l=Math.hypot(...shove);if(l>.8){v[0]-=.5*shove[0];v[1]-=.5*shove[1]}}
  let l=Math.hypot(...v)
  if(l<.02&&Math.hypot(...fall)<.19*g){v[0]=v[1]=0;return 0}
  v[0]+=fall[0]*dt;v[1]+=fall[1]*dt;l=Math.hypot(...v)
  const n=l-.15*g*dt,k=n>0?Math.min(3,n)/l:0;v[0]*=k;v[1]*=k
  return l*k
 }
 // How far the view leans with the deck, [up ahead, right side up], or null.
 // Seen from behind the horizon stays nearly level: there the ship rocks.
 function lean(q){
  const a=on&&q.walk&&!gone(on.a)?on.a:q.climb?.mount?.o?.actor
  if(!a?.body||!a.def.aboard||q.body!==(globalThis.groundId||0))return null
  const [f,r]=pose(a).axes,t=q.yaw-course(a),c=Math.cos(t),n=Math.sin(t),k=(q.third?.15:.8)*(typeof motionFx!=='undefined'&&motionFx.steady?.25:1)
  return [k*Math.asin(f[2]*c+r[2]*n),k*Math.asin(Math.max(-1,Math.min(1,r[2]*c-f[2]*n)))]
 }
 // One step of somebody on foot. True while it carries them.
 function step(q,dt,c){
  if(!on&&!globalThis.games?.ships?.().length)return false
  if(!q.walk||q.wings||q.climb||q.rover||q.riding||q.trip||q.skydive||q.exitHop){on=null;return false}
  const [x,y]=alpine.local(q)
  if(on&&gone(on.a))leave(q)
  if(!on&&!meet(q,x,y))return false
  const a=on.a,{axes}=pose(a),yaw=course(a)
  // The view turns with the deck.
  q.yaw=turn(q.yaw+turn(yaw-on.yaw));on.yaw=yaw
  const slip=skid(a,dt)
  const f=c.forward||0,r=c.side||0,speed=(slip>.05?.55:1)*(c.boost?6:2.9)/Math.max(1,Math.hypot(f,r))*(globalThis.games?.laws?.pace??1),ease=1-Math.exp(-dt*(q.jump>0?3:21))
  q.east=mix(q.east||0,(f*Math.sin(q.yaw)+r*Math.cos(q.yaw))*speed,ease)
  q.north=mix(q.north||0,(f*Math.cos(q.yaw)-r*Math.sin(q.yaw))*speed,ease)
  q.v=Math.hypot(q.east,q.north);if(q.v<.012)q.v=q.east=q.north=0
  hipStep(q,dt)
  if(!q.jump)q.stride=(q.stride||0)+footCadence(q)*dt
  q.dashTime=q.skid=0
  // Along the deck, in its own frame.
  const s=Math.sin(yaw),k=Math.cos(yaw),was=[on.f,on.r]
  const nf=on.f+(q.east*s+q.north*k+on.skid[0])*dt,nr=on.r+(q.east*k-q.north*s+on.skid[1])*dt,high=on.u+(q.jump||0);[on.f,on.r]=clear(a.def,nf,nr,high,WIDE,TALL,[axes[0][2]/axes[2][2],axes[1][2]/axes[2][2]])
  if(Math.hypot(on.f-was[0],on.r-was[1])<.3*q.v*dt)q.v*=.3
  if(slip&&Math.hypot(on.f-was[0],on.r-was[1])<.3*slip*dt)on.skid=[0,0]
  const top=floor(a.def,on.f,on.r,high),spot=world(a,[on.f,on.r,high]),sea=globalThis.games?.around?.sea?.(spot[0],spot[1],spot[2])
  // Off its edge, or down a ramp onto the bank.
  const bank=sea&&sea[4]>spot[2]-.3&&(top===null||sea[4]>world(a,[on.f,on.r,top])[2]+.04)
  if(top===null||bank){
   const [x0,y0]=alpine.local(q);chartMove(q,spot[0]-x0,spot[1]-y0);q.feet=spot[2];q.jump=0;leave(q)
   if(bank){q.jump=0;q.falling=false}
   return !q.falling&&!bank?false:true
  }
  const gap=high-top
  if(q.jump>0||q.jv>0||gap>.4){
   const g=footGravity(q);q.jv-=g*dt;on.u=top;q.jump=gap+(q.jv+.5*g*dt)*dt
   const roof=ceiling(a.def,on.f,on.r,high)-TALL-top;if(q.jump>roof){q.jump=Math.max(0,roof);q.jv=Math.min(0,q.jv)}
   if(q.jump<=0)landOnFoot(q)
  }else{on.u+=(top-on.u)*(1-Math.exp(-18*dt));q.jump=q.jv=0}
  q.falling=false;q.swim=false;q.dive=0
  const w=world(a,[on.f,on.r,on.u]),[x1,y1]=alpine.local(q)
  chartMove(q,w[0]-x1,w[1]-y1);q.feet=w[2]
  return true
 }
 // Put somebody on board, at the helm or at a place of their choice.
 function put(q,a,at){
  const w=world(a,at),[x,y]=alpine.local(q);on={a,f:at[0],r:at[1],u:at[2],yaw:course(a),skid:[0,0],shove:a.body?.shove}
  chartMove(q,w[0]-x,w[1]-y);Object.assign(q,{feet:w[2],jump:0,jv:0,falling:false,swim:false,dive:0,v:0,east:0,north:0})
 }
 // The camera stays in the room with whoever it follows.
 const lens=(from,off,k)=>on&&!gone(on.a)?Math.min(k,Math.max(.12,sight(on.a.def,local(on.a,from),pose(on.a).axes.map(x=>dot(x,off.map(n=>n*k))))*k)):k
 return {boxes,floor,ceiling,clear,sight,berths,nook,settle,helm,step,put,lens,get on(){return on?.a||null},get covered(){return !!on&&!gone(on.a)&&ceiling(on.a.def,on.f,on.r,on.u)<1e9},get at(){return on&&[on.f,on.r,on.u]},lean,rides:q=>!!on&&q===s,forget(){on=null}}
})()
