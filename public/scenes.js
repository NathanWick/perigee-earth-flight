// Places that belong to somebody. A cast may hold a `place`: ground of its own
// and the family that lives there (docs/casts.md). This file puts the places of
// the game's own casts into a world: the land at its spot, the family as the
// other animals are drawn, and everything they cut, carry and build. What they
// do is worked out in colony.js.
//
// Only solo worlds on Earth have them, and only where nobody has built or dug
// before. That is decided once and kept with the world, and so is how far the
// family has come.
globalThis.scenes=(()=>{
 const key='perigee.scenes',shipped=['beavers'],NEAR=240,SEEN=86,TAU=2*Math.PI
 const vault=()=>globalThis.worldVault,round=(n,k=1000)=>Math.round(n*k)/k,near01=n=>Math.max(0,Math.min(1,n))
 let mesh=null,found=[],live=[],saved=null,woods=new Map(),met=new Set(),checkedAt=0,actedAt=0,feltAt=0,feltFrom=null,lastDraw=0
 const books=Promise.all(shipped.map(id=>globalThis.castBook?.load(id).catch(e=>{console.warn('Places',e);return null})))
  .then(list=>{for(const book of list)for(const place of book?.places||[])found.push({book,place});return found})
 // The page waits a moment for them, so that the land is laid only once.
 const ready=Promise.race([books,new Promise(r=>setTimeout(r,2500))])
 books.then(()=>{if(mesh&&!live.length&&found.length&&!on.off)forge.relay()})
 const on={off:false}

 // Saved short: a row of whole numbers for each piece of wood and each tree,
 // in centimetres from the dam, tenths of a millimetre for thickness, minutes.
 const Pieces={id:1,t:1,n:1,l:100,r:1e4,q:1e4,s:1,x:100,y:100,z:100,X:100,Y:100,Z:100,at:1/60},Trees={x:1e3,y:1e3,z:100,h:1e3,lo:1,hi:1,way:1e3,cut:1e3,down:1,peel:100}
 const from={x:'x',X:'x',y:'y',Y:'y',z:'z',Z:'z'}
 const short=(o,names,zero)=>Object.entries(names).map(([k,n])=>Math.round((o[k]-(zero[from[k]]||0))*n))
 const long=(row,names,zero,last)=>{const o={};Object.entries(names).forEach(([k,n],i)=>o[k]=round(row?.[i]/n+(zero[from[k]]||0),1e4));const more=row?.[Object.keys(names).length];if(more)o[last]=more;return o}
 function pack(S){
  const zero={x:Math.round(S.trees[0]?.x||0),y:Math.round(S.trees[0]?.y||0),z:Math.round(S.water)}
  return {...S,zero,pieces:S.pieces.map(p=>[...short(p,Pieces,zero),...p.by?[p.by]:[]]),trees:S.trees.map(t=>[...short(t,Trees,zero),...t.gone?[1]:[]])}
 }
 function unpack(d){
  if(!d||!Array.isArray(d.pieces)||!Array.isArray(d.trees)||!d.zero||![d.zero.x,d.zero.y,d.zero.z].every(Number.isFinite))return null
  const {zero,...S}=d
  return {...S,pieces:d.pieces.map(r=>long(r,Pieces,zero,'by')),trees:d.trees.map(r=>long(r,Trees,zero,'gone'))}
 }
 function valid(data){
  return !!data&&typeof data==='object'&&!Array.isArray(data)&&Object.keys(data).length<=8&&Object.entries(data).every(([id,v])=>/^[a-z][A-Za-z\d]{1,23}$/.test(id)&&v&&typeof v==='object'&&
   (v.skip===1||Number.isFinite(v.from)&&Number.isFinite(v.low)&&(v.state==null||colony.valid(unpack(v.state)))))
 }
 function read(){
  if(saved)return saved
  try{saved=JSON.parse(vault()?.getItem(key)||'{}');if(!valid(saved))throw Error('unreadable')}catch(e){console.warn('Places',e);saved={}}
  return saved
 }
 function save(){
  if(!live.length&&!saved)return
  read()
  for(const o of live)if(o.colony)saved[o.place.id]={from:o.from,low:o.low,state:pack(o.colony.state)}
  if(Object.keys(saved).length)vault()?.setItem(key,JSON.stringify(saved))
 }
 // The ground it needs: its brook, and the wood on both banks.
 function touched(place,log){
  const r=place.land.brook.route,x=r.map(p=>p[0]),y=r.map(p=>p[1]),x0=Math.min(...x)-45,x1=Math.max(...x)+15,y0=Math.min(...y)-20,y1=Math.max(...y)+15
  const box={x:(x0+x1)/2,y:y0,half:{u:(y1-y0)/2,v:(x1-x0)/2},margin:4}
  return !globalThis.farmland?.vacant(box,log,vault()?.current)
 }
 function woodAt(m,place){
  if(woods.has(place.id))return woods.get(place.id)
  const F=new Float32Array(m.memory.buffer),out=new Map(),r=place.land.brook.route
  const x0=Math.min(...r.map(p=>p[0]))-60,x1=Math.max(...r.map(p=>p[0]))+60,y0=Math.min(...r.map(p=>p[1]))-20,y1=Math.max(...r.map(p=>p[1]))+20
  for(let x=x0;x<x1;x+=6)for(let y=y0;y<y1;y+=6){
   if(!r.some(p=>Math.hypot(p[0]-x,p[1]-y)<85))continue
   const p=m.woodNear(x,y,m.terrainLevel(x,y))/4
   for(let q=0;q<F[p];q++){const v=p+1+q*16;if(!F[v])out.set(F[v+1]+','+F[v+2],Array.from(F.subarray(v+1,v+7)))}
  }
  const list=[...out.values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);woods.set(place.id,list);return list
 }
 // One tree has one metre square of the map to itself.
 const spot=t=>Math.floor(t.x)+','+Math.floor(t.y)
 const days=()=>globalThis.garden?.days||0
 // How light it is when the family's clock says t. It counts back from the
 // sky as it stands now, so a day that is skipped has its night as well.
 const light=o=>t=>{
  const ms=skyTime.utc-((days()-o.from)*86400-t)*1000,sun=globalThis.worldClimate
  if(!sun)return .5
  const hour=((ms/3600000+HOME_LON*12/Math.PI)%24+24)%24
  return near01(sun.solarHeight(HOME_LAT,hour,ms)*1.6)
 }
 // Called whenever the ground is laid afresh (forge.js), before ponds and edits.
 function lay(m,{shared,log}){
  save();mesh=m;live=[]
  const rows=m.boughRows&&new Float32Array(m.memory.buffer);if(rows){rows[m.boughRows()/4]=0;rows[m.fellingRows()/4]=0}
  m.lawnSet?.(0)
  on.off=!!(shared||globalThis.groundId||globalThis.fieldSession||!m.drawRiver||!m.pile||typeof colony==='undefined')
  if(on.off)return
  const kept=read()
  for(const {book,place} of found){
   const was=kept[place.id]
   if(was?.skip)continue
   if(!was&&touched(place,log)){kept[place.id]={skip:1};vault()?.setItem(key,JSON.stringify(kept));continue}
   const {route,wide,fall}=place.land.brook,mouth=route.at(-1),low=was?.low??round(m.terrainLevel(...mouth))
   let length=0;for(let i=1;i<route.length;i++)length+=Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1])
   new Int32Array(m.memory.buffer,m.riverPen(),route.length*2).set(route.flat())
   if(!m.drawRiver(route.length,wide/2,Math.round((low+fall*length)*100),Math.round(low*100)))continue
   const o={book,place,low,from:was?.from??days(),laid:new Map(),cuts:new Map(),wants:new Map(),seen:-1,actors:new Map()}
   const list=woodAt(m,place)
   o.env={level:(x,y)=>m.terrainLevel(x,y),depth:(x,y)=>m.waterDepth(x,y),trees:()=>list,light:light(o),stands:(x,y)=>o.cuts.has(spot({x,y}))||!m.treeCut(Math.floor(x),Math.floor(y))}
   o.colony=colony.open(place,book.things,o.env,was?.state?unpack(was.state):null)
   if(!o.colony)continue
   live.push(o);work(o)
  }
 }
 // Bring the land up to what the family has done: trees and the packed core.
 function work(o){
  const m=mesh,S=o.colony.state
  for(const t of S.trees){
   const k=spot(t),x=Math.floor(t.x),y=Math.floor(t.y),was=o.cuts.get(k)||0,now=t.gone?t.down>=0?3:was:t.down>=0?2:t.cut>0?1:0
   if(now===1){
    // Bites all round the foot of the trunk, deeper with every turn at it.
    const bites=Math.floor(t.cut*26),had=o.bites?.get(k)||0
    if(bites>had){
     m.setCut(t.x,t.y,.42)
     for(let i=had;i<bites;i++)m.notch(t.x,t.y,i*2.39996,.55)
     ;(o.bites??=new Map()).set(k,bites)
    }
   }
   if(now===was)continue
   o.cuts.set(k,now)
   if(now>=2&&was<2){m.fell(x,y);m.setCut(t.x,t.y,.42)}
   if(now===3)m.removeStump(x,y)
  }
  // They crop the grass and wear paths where they work, so their yard is open.
  const worn=[S.trees.length,o.colony.filled*8|0,S.lodge>0].join()
  if(o.worn!==worn){
   o.worn=worn;const c=o.colony,use=near01(.35+c.filled*1.4),[sx,sy]=c.site,at=c.way.along(S.s-9)
   o.lawns=[[sx,sy,15,use],[at[0],at[1],12,use],[c.bank[0],c.bank[1],11,use],...S.trees.filter(t=>!t.gone).slice(-40).flatMap(t=>[[t.x,t.y,4.5,.9],[t.x+Math.cos(t.way)*t.h*.55,t.y+Math.sin(t.way)*t.h*.55,1.5+t.h*.5,.8]])]
   const all=live.flatMap(o=>o.lawns||[]).slice(0,64);new Float32Array(m.memory.buffer,m.lawnRows(),all.length*4).set(all.flat());m.lawnSet(all.length)
  }
  if(o.layer!==S.layer||o.lodge!==o.colony.lodgePart()){
   // Sunk by itself, an old dam goes back to the river: lay the ground afresh.
   if(o.layer>S.layer&&!o.broken){o.layer=S.layer;o.sunk=true}
   o.layer=S.layer;o.lodge=o.colony.lodgePart();o.broken=false
   for(const [x,y,z] of o.colony.core()){const k=x+','+y,top=Math.round(z*100);if((o.laid.get(k)??-1e9)<top){m.pile(x,y,top);o.laid.set(k,top)}}
  }
 }
 function step(p,dt,jump){
  if(!live.length||!mesh||mesh!==alpine.hydro())return
  if((s.body||0)!==(globalThis.groundId||0))return
  const [x,y]=alpine.local(p),now=performance.now()
  for(const o of live){
   const T=(days()-o.from)*86400,d=Math.hypot(o.colony.site[0]-x,o.colony.site[1]-y)
   o.far=d
   // Out of sight it is enough to catch up now and then.
   if(d>900&&!jump&&now-(o.stepped||0)<2000)continue
   o.stepped=now;o.colony.advance(T)
   if(o.colony.version!==o.done){o.done=o.colony.version;work(o)}
   if(o.sunk){o.sunk=false;relay=true}
  }
  if(relay){relay=false;forge.relay()}
  if(now-checkedAt>1000){checkedAt=now;for(const o of live)if(o.far<NEAR)inspect(o)}
  if(now-feltAt>400){
   const v=feltFrom?Math.hypot(x-feltFrom[0],y-feltFrom[1])/Math.max(.1,(now-feltAt)/1000):0;feltAt=now;feltFrom=[x,y]
   if((p.h||0)<12)for(const o of live)if(o.far<NEAR)o.colony.disturb(x,y,v>4?14:v>.6?7:3)
  }
 }
 let relay=false
 // Has somebody dug through the wall?
 function inspect(o){
  const c=o.colony,S=c.state
  if(!S.layer)return
  c.columns.forEach((q,i)=>{
   const top=Math.min(c.coreTop(),c.caps[i])
   if(q.bed>top-.4)return
   const floor=mesh.terrainLevel(q.x,q.y)-Math.max(0,mesh.waterDepth(q.x,q.y))
   if(floor<top-.6&&S.tops[i]>floor+.3){o.broken=true;o.laid.clear();c.breach(i,floor)}
  })
 }

 // Everything made of cut wood, one row for each piece, for boughs.h.
 function draw(o,F,at,most){
  const c=o.colony,S=c.state,m=mesh
  if(o.seen!==c.version){
   o.seen=c.version;o.rows=[];o.felling=[]
   const opened=new Set();for(const p of S.pieces)if(p.s!==0)opened.add(p.t)
   const bark=o.barks??=new Map(),ink=i=>{if(!bark.has(i)){const t=S.trees[i];bark.set(i,m.logBark(t.x,t.y,t.h,t.lo,t.hi))}return bark.get(i)}
   o.ink=ink
   for(const p of S.pieces)if(p.s===1||p.s>=3)o.rows.push(row(o,p,c.ends(p)))
   S.trees.forEach((t,i)=>{
    if(t.down<0||t.gone)return
    const r=t.h*.022,z=m.terrainLevel(t.x,t.y)
    // The gnawed point that is left on the stump.
    o.rows.push([800000+i,t.x,t.y,z+.34,t.x+.02,t.y,z+.42+r*2.1,r*.93,r*.16,ink(i),1,0,0,0,near01((S.t-t.down)/6e7),0])
    // As it fell, with its crown, until they start to take it apart.
    if(!opened.has(i)&&o.felling.length<16){o.felling.push([t.x,t.y,t.h,t.lo,t.hi,t.way,t.down]);return}
    const cx=Math.cos(t.way),cy=Math.sin(t.way),a=.35,b=t.h*.86,ax=t.x+cx*a,ay=t.y+cy*a,bx=t.x+cx*b,by=t.y+cy*b
    o.rows.push([700000+i,ax,ay,m.terrainLevel(ax,ay)+r,bx,by,m.terrainLevel(bx,by)+r*.45,r,r*.42,ink(i),t.peel*.9,0,0,1,near01((S.t-t.down)/6e7),0])
    for(const p of S.pieces)if(p.t===i&&p.s===0)o.rows.push(row(o,p,c.ends(p)))
   })
  }
  let n=0
  for(const r of o.rows){if(at.n>=most)break;F.set(r,at.i);at.i+=16;at.n++;n++}
  return n
 }
 function row(o,p,[a,b]){
  const S=o.colony.state,age=S.t-p.at,bare=p.s===0?0:near01(((p.id*7919)%100)/100*1.25-.12),leaf=p.s===0?near01(1-age/(20*86400)):near01(.75-age/(3*86400))*(1-bare)
  return [p.id%600000,...a,...b,p.r,p.q,o.ink(p.t),bare,leaf,p.s===0?5:2+p.id%3,p.s===0?0:1,near01(age/4e7),(a[2]+b[2])/2<S.water+colonyWet?.8:.15]
 }
 const colonyWet=.7
 // Where a member is drawn, on the ground or in the water.
 function stand(o,m,k){
  const t=o.book.things.get(m.who),pose=o.colony.pose(m),a=o.actors.get(k)||{turn:pose.a,gait:k,graze:0,doze:0};o.actors.set(k,a)
  const size=(t.size||1)*m.size,tall=(t.tall??=castBody.measure(t.body).tall)*size
  const deep=mesh.waterDepth(pose.x,pose.y),top=mesh.terrainLevel(pose.x,pose.y),swims=deep>.4*tall
  a.swims=swims;a.size=size;a.tall=tall;a.pose=pose;a.t=t
  a.z=swims?Math.max(top-deep,top-(t.crafts.swim?.sink??.6)*tall-(pose.do==='hide'?.55:0)):top-Math.max(0,deep)
  return a
 }
 // The rows that the zoo's animals use, for companions.js to publish. This is
 // also the moment when the wood they carry gets its place.
 function populate(x,y,push,range=SEEN){
  if(!mesh?.boughRows)return
  const F=new Float32Array(mesh.memory.buffer),B=mesh.boughRows()/4,T=mesh.fellingRows()/4,most=mesh.boughLimit(),at={i:B+1,n:0}
  const now=performance.now(),dt=Math.min(.1,(now-lastDraw)/1000);lastDraw=now
  let falls=0
  for(const o of live){
   if(Math.hypot(o.colony.site[0]-x,o.colony.site[1]-y)>NEAR+60)continue
   const S=o.colony.state;draw(o,F,at,most-12)
   for(const f of o.felling){if(falls>=16)break;F.set([...f.slice(0,6),S.t-f[6],0],T+1+8*falls++)}
   S.members.forEach((m,k)=>{
    const a=stand(o,m,k),p=a.pose
    if(p.do==='sleep'&&S.lodge>=.6*o.colony.LODGE)return
    a.turn+=Math.atan2(Math.sin(p.a-a.turn),Math.cos(p.a-a.turn))*(1-Math.exp(-7*dt))
    const pace=Math.min(1,p.v/1.4),soft=1-Math.exp(-4*dt);a.gait+=dt*(.24+pace*3.7)
    const bent={eat:.75,cut:.6,dig:.8,pat:.45,place:.4,roof:.2,gnaw:.12+.1*Math.sin(now*.012),drink:2.8}[p.do]||0
    a.graze+=(bent-a.graze)*soft;a.doze+=((p.do==='sleep')-a.doze)*soft
    const held=p.piece&&S.pieces.find(q=>q.id===p.piece)
    if(held&&held.s===2&&at.n<most){
     // One end in its teeth, the rest trails beside it.
     const c=Math.cos(a.turn),sn=Math.sin(a.turn),reach=.40*a.size,hx=p.x+c*reach,hy=p.y+sn*reach,hz=a.z+(a.swims?.58:.42)*a.tall
     const g=a.turn+Math.PI-.42,l=held.l*.9,ex=hx+Math.cos(g)*l,ey=hy+Math.sin(g)*l,ez=mesh.terrainLevel(ex,ey)+held.q
     F.set(row(o,held,[[hx+Math.cos(g+Math.PI)*held.l*.1,hy+Math.sin(g+Math.PI)*held.l*.1,hz],[ex,ey,a.swims?Math.max(ez-.04,hz-.12):Math.max(ez,hz-.5*l)]]),at.i);at.i+=16;at.n++
    }
    if(Math.hypot(p.x-x,p.y-y)>range)return
    // The first one that comes close is introduced, as in lore.js.
    if(!met.has(a.t.name)&&a.t.lore&&Math.hypot(p.x-x,p.y-y)<16){met.add(a.t.name);globalThis.lore?.show({name:a.t.name,...a.t.lore})}
    push({id:0x5ce00000+(live.indexOf(o)<<8)+k,type:castBook.beast(o.book,a.t),name:a.t.name,scale:a.size,x:p.x,y:p.y,z:a.z,a:a.turn,phase:a.gait,motion:pace,graze:Math.max(0,a.graze),doze:a.doze,color:0,resident:true,publicPen:true},-3)
   })
  }
  F[B]=at.n;F[T]=falls
 }
 // Where to stand for a clear look at the dam: on dry ground below it, on the
 // side with the fewest trees in the way.
 function lookout(o){
  if(o.view)return o.view
  const c=o.colony,[sx,sy]=c.site,m=mesh,wood=(o.env.trees()||[]),[ax,ay]=c.way.along(c.state.s-2),l=Math.hypot(ax-sx,ay-sy)||1,ux=(ax-sx)/l,uy=(ay-sy)/l
  let best=null
  for(const side of [1,-1])for(let d=8;d<=16;d+=2)for(let w=6;w<=14;w+=2){
   const x=sx+ux*d-uy*w*side,y=sy+uy*d+ux*w*side
   if(m.waterDepth(x,y)>.05)continue
   const n=Math.hypot(sx-x,sy-y);let clear=5
   for(const t of wood){const k=near01(((t[0]-x)*(sx-x)+(t[1]-y)*(sy-y))/(n*n));clear=Math.min(clear,Math.hypot(x+(sx-x)*k-t[0],y+(sy-y)*k-t[1]))}
   const score=clear-n*.12;if(!best||score>best.score)best={score,x,y,yaw:Math.atan2(sx-x,sy-y)}
  }
  return o.view=best||{x:c.bank[0],y:c.bank[1],yaw:.75}
 }
 const places=()=>live.map(o=>{const {place:q}=o,v=lookout(o);return {id:q.id,name:q.name,place:q.about||'A family at work',landmark:true,x:v.x,y:v.y,yaw:v.yaw,tilt:-.1,icon:'M4 25q6-4 12 0t12 0M6 20l9-9M12 21l10-12M18 21l7-7M8 14l13 6'}})
 const name=(x,y)=>live.find(o=>Math.hypot(o.colony.site[0]-x,o.colony.site[1]-y)<70)?.place.name||''
 return {ready,lay,step,populate,save,valid,name,get places(){return places()},get live(){return live},unpack,get report(){return live.map(o=>({id:o.place.id,...o.colony.report}))}}
})()
