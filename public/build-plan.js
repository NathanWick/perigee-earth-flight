// A build as data: read from the wood standing in one world, tried out on a
// bench of its own, and set up in another as ordinary workbench edits. Nothing
// here is new to a save or to a shared room, so every page can read the result.
function buildPlan(geo,address){
 const {most}=buildCheck,mm=v=>Math.round(v*1000),timberId=ids=>ids.join(':')
 const plain=u=>u?.stage===3&&u.placed&&!u.stock&&!u.board&&!u.rig&&!u.loose
 // Three points that any turn and move carry along.
 function frame(list){
  const [p]=list,o=geo.mid(p),x=geo.unit(geo.span(p))
  let far,best=.02
  for(const q of list)for(const f of [0,1]){
   const d=geo.sub(geo.at(q,f),o),side=geo.sub(d,geo.scale(x,geo.dot(x,d))),n=Math.hypot(...side)
   if(n>best){best=n;far=geo.scale(side,1/n)}
  }
  const y=p[12]?p.slice(9,12):far
  return y&&{o,axes:[x,y,geo.cross(x,y)]}
 }
 const turn=(from,to)=>v=>to.reduce((sum,a,i)=>geo.add(sum,geo.scale(a,geo.dot(v,from[i]))),[0,0,0])
 const near=(a,b,far)=>Math.hypot(...geo.sub(geo.at(a,0),geo.at(b,0)))<far&&Math.hypot(...geo.sub(geo.at(a,1),geo.at(b,1)))<far
 // A piece of furniture or a door that is still whole goes as one part, with
 // everything that opens or turns. Doors and drawers arrive closed.
 function whole(t,has){
  const item=t.item,made=item?.made
  if(!made||made[0]<3||item.list.some(u=>!plain(u)||!has(u)||u.item!==item))return
  const shapes=geo.pattern(...made.map((v,i)=>i===1||i===2?v/100:v))
  if(shapes.length!==item.list.length)return
  const still=item.list.map((u,i)=>[u.pose,shapes[i],u]).filter(([,,u])=>!u.hinge?.open&&!u.control?.open)
  const from=still.length&&frame(still.map(a=>a[1])),to=from&&frame(still.map(a=>a[0]))
  if(!from||!to)return
  const rotate=turn(from.axes,to.axes),o=geo.sub(to.o,rotate(from.o))
  if(still.some(([p,q])=>Math.abs(p[6]-q[6])>.001||!near(p,geo.transform([q],[0,0,0],o,rotate)[0],.015)))return
  return {row:made,o,rotate}
 }
 // Anything else goes piece by piece, as the log or the board nearest to it.
 function single(u){
  const p=u.pose,{axes}=geo.bounds(p),board=!!p[12],ends=board?geo.miters(p):[0,0]
  // The thin side of the workbench's board follows from its width.
  let r=p[6],side=axes[1],up=axes[2],kind=+board,thick=p[12]||0
  if(board&&thick>r){[r,thick]=[thick,r];[side,up]=[up,geo.scale(side,-1)];ends.fill(0)}
  if(board&&thick>r*.7)kind=0
  const cm=Math.max(1,Math.min(2047,Math.round(Math.hypot(...geo.span(p))*100))),width=Math.max(1,Math.min(64,Math.round(r*100)))
  const exact=Math.abs(width/100-r)<.0051&&(board?kind===1&&Math.abs(thick-Math.min(.065,r*.4))<.012&&(ends.some(Boolean)||!geo.hasMiter(p)):p[9]!==-1)&&!u.hull&&!u.groove
  return {row:[kind,cm,width,p[7]],ends:kind&&ends.some(Boolean)?ends:null,o:geo.mid(p),rotate:turn([[1,0,0],[0,1,0],[0,0,1]],[axes[0],side,up]),exact}
 }
 // The wood the player points at, all that touches it or misses it by a
 // hand's width, and what stands inside its walls.
 function gather(first,beams,parts){
  if(!plain(first))return {problem:first?.stock?'That one belongs to the village':'Aim at wood you built'}
  const all=[...beams.values()].filter(t=>plain(t)&&Math.hypot(...geo.sub(geo.mid(t.pose),geo.mid(first.pose)))<most.reach/1000)
  const found=new Set(parts(first).filter(plain)),left=new Set(all.filter(t=>!found.has(t)))
  const spread=()=>{
   for(const a of found){
    const p=a.pose,m=geo.mid(p),r=.5*Math.hypot(...geo.span(p))+p[6]+.1
    for(const b of left){
     const q=b.pose
     if(Math.hypot(...geo.sub(m,geo.mid(q)))>r+.5*Math.hypot(...geo.span(q))+q[6]||!geo.touching(p,q,.1))continue
     for(const u of parts(b))if(plain(u)){found.add(u);left.delete(u)}
    }
    if(found.size>most.pieces)return false
   }
   return true
  }
  if(!spread())return {problem:'Too large to share · '+most.pieces+' pieces at most'}
  // A table on a dirt floor touches no wall.
  const [lo,hi]=span([...found].map(t=>t.pose))
  for(const t of [...left]){
   const m=geo.mid(t.pose)
   if(left.has(t)&&m.every((v,i)=>v>lo[i]+(i<2?.1:-.3)&&v<hi[i]-(i<2?.1:0)))for(const u of parts(t))if(plain(u)){found.add(u);left.delete(u)}
  }
  if(!spread())return {problem:'Too large to share · '+most.pieces+' pieces at most'}
  return {list:[...found]}
 }
 function span(poses){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
  for(const p of poses){
   const b=geo.bounds(p)
   for(let i=0;i<3;i++){
    const r=b.extent([+(i===0),+(i===1),+(i===2)])
    lo[i]=Math.min(lo[i],b.center[i]-r);hi[i]=Math.max(hi[i],b.center[i]+r)
   }
  }
  return [lo,hi]
 }
 // `yaw` is where the maker looks, in degrees, so the next player sees the
 // same side. `sunk` tells how deep a driven post stands in the ground.
 function read(first,beams,parts,yaw=0,sunk=()=>0){
  const {list,problem}=gather(first,beams,parts)
  if(problem)return {problem}
  const has=new Set(list),done=new Map(),rows=[]
  for(const u of list){
   if(done.has(u))continue
   const kit=whole(u,t=>has.has(t))
   if(kit){for(const t of u.item.list)done.set(t,rows.length);rows.push({...kit,exact:true})}
   else{done.set(u,rows.length);rows.push(single(u))}
  }
  if(rows.length>most.parts)return {problem:'Too large to share · '+most.parts+' parts at most'}
  const face=geo.rotation(-yaw,0,0),[lo,hi]=span(list.map(t=>geo.transform([t.pose],[0,0,0],[0,0,0],face)[0]))
  // A post driven into the ground goes in as deep as it was.
  const floor=Math.min(...list.map(t=>geo.bottom([t.pose])+(sunk(t.pose)||0)))
  const origin=[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,floor]
  const data={format:'nmc-build',version:1,parts:rows.map(({row,o,rotate,ends})=>
   [...row,...geo.sub(face(o),origin).map(mm),...geo.angles(v=>face(rotate(v))).map(mm),...ends||[]]),joins:[]}
  const groups=new Map()
  for(const u of list)if(u.group){
   if(!groups.has(u.group))groups.set(u.group,new Set())
   groups.get(u.group).add(done.get(u))
  }
  for(const g of groups.values())if(g.size>1)data.joins.push([...g])
  const wrong=buildCheck.check(data,geo.recipes.length)
  return wrong?{problem:wrong}:{data,nearly:rows.filter(r=>!r.exact).length,pieces:list.length}
 }
 // One token per edit. The first half is the wood's address, the second half
 // is the same for the whole build, so that it can be taken back in one go.
 const half=()=>crypto.randomUUID().replaceAll('-','').slice(0,16)
 function edits(data,{x,y,z,yaw},stroke=half()){
  const place=geo.rotation(yaw,0,0),ops=[],heads=[]
  const put=(ids,args)=>{const token=half()+stroke;ops.push([token,...ids,args,234]);return address(token)}
  for(const [kind,cm,r,bark,a,b,c,turn,tilt,roll,from=0,to=0] of data.parts){
   const row=geo.rotation(turn/1000,tilt/1000,roll/1000),angles=geo.angles(v=>place(row(v)))
   const at=geo.add([x,y,z],place([a/1000,b/1000,c/1000]))
   let ids=put([0,0],[4,kind,cm,r,bark,...at.map(mm),...angles.map(mm),1000])
   if(from)ids=put(ids,[29,0,from,cm])
   if(to)ids=put(ids,[29,1,to,cm])
   heads.push(ids)
  }
  return {ops,heads,stroke}
 }
 // Join what was joined, as far as the pieces really meet.
 function bind(data,heads,shop,submit){
  for(const g of data.joins){
   const left=new Set(g.map(i=>shop.lookup(heads[i])).filter(Boolean))
   while(left.size>1){
    const [first]=left
    left.delete(first)
    const plan=shop.cluster(first,[...left].flatMap(t=>shop.parts(t)))
    if(!plan?.members)continue
    submit(first.ids,plan.payload)
    for(const t of plan.members)left.delete(t)
   }
  }
 }
 // Set a build up on a bench with nothing else on it. What fails here never
 // reaches the world.
 function open(data){
  const wrong=buildCheck.check(data,geo.recipes.length)
  if(wrong)return {problem:wrong}
  const beams=new Map()
  const shop=timberWorkshop(geo,{beams,fallen:new Map(),settlement:-1,timberId,address,member(ids,pose,cm){
   const t={ids,key:timberId(ids),pose,cm,r:pose[6],bark:pose[7],stage:3,placed:true}
   beams.set(t.key,t);return t
  }})
  try{
   const {ops,heads}=edits(data,{x:0,y:0,z:0,yaw:0})
   for(const [token,x,y,args] of ops){
    shop.replay([x,y],args,token)
    if(beams.size>2*most.pieces)return {problem:'This build is too large.'}
   }
   if(heads.some(ids=>!shop.lookup(ids)))return {problem:'A part of this build is damaged.'}
   bind(data,heads,shop,(ids,args)=>shop.replay(ids,args,half()+half()))
   const list=[...beams.values()].filter(t=>t.stage===3)
   if(!list.length||list.length>most.pieces||list.some(t=>!t.pose.every(v=>v===undefined||Number.isFinite(v))))return {problem:'A part of this build is damaged.'}
   const seen=new Set()
   let logs=0
   for(const t of list)if(!seen.has(t.group||t)){seen.add(t.group||t);logs+=shop.copyCost(t)}
   const poses=list.map(t=>t.pose),[lo,hi]=span(poses)
   return {poses,list,shop,lo,hi,logs,pieces:list.length,groups:seen.size,size:hi.map((v,i)=>Math.max(1,Math.round((v-lo[i])*10)/10))}
  }catch{return {problem:'A part of this build is damaged.'}}
 }
 return {read,open,edits,bind,span}
}
