// A family of animals that lives in one place and changes it: they fell trees,
// carry the branches off and build with them. It is worked out from one thing
// done to the next, never from frame to frame, so a family that is watched, one
// that is left alone and one whose days are skipped all end up the same.
//
// What a member does next is weighed as everywhere else (castMind.weigh), by the
// drives in its record: water, food, shelter, rest, company and `build`. What it
// can do are the crafts in its record: swim, gnaw, carry, place. Nothing in here
// knows what a beaver is. docs/casts.md explains the record of a place.
//
// `env` is the land: level(x, y), depth(x, y), trees() as [x, y, z, height, id
// low, id high], and light(t), 0 at night and 1 at noon. Times are seconds since
// the family came. This file draws nothing and saves nothing.
globalThis.colony=(()=>{
 const HOUR=3600,DAY=86400,TAU=2*Math.PI,YEAR=365*DAY
 const near01=n=>Math.max(0,Math.min(1,n)),round=(n,k=1000)=>Math.round(n*k)/k,mix=(a,b,t)=>a+(b-a)*t
 const hash=n=>{n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return ((n^n>>>15)>>>0)/4294967296}
 const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
 // How high a dam stands above the stream, how far apart its columns are, and
 // the steps in which its packed core grows. A stream needs this much water
 // above a dam before it fills behind it (backwater.h).
 const RISE=1.1,LAYER=.3,HEADWATER=232,
  // The water leaves over a low place in the middle, and the rest stays dry.
  SPILL=.45,GAP=1,SLOPE=.8
 const Tree=0,Loose=1,Held=2,Dam=3,Lodge=4
 const WALK=.55

 // The way of the stream from its mouth up, by metres along it.
 function course(route){
  const p=[...route].reverse(),at=[0]
  for(let i=1;i<p.length;i++)at.push(at[i-1]+far(p[i],p[i-1]))
  const length=at.at(-1)
  function along(s){
   let i=1;while(i<p.length-1&&at[i]<s)i++
   const l=at[i]-at[i-1]||1,t=near01((s-at[i-1])/l),ux=(p[i][0]-p[i-1][0])/l,uy=(p[i][1]-p[i-1][1])/l
   return [mix(p[i-1][0],p[i][0],t),mix(p[i-1][1],p[i][1],t),ux,uy]
  }
  // The nearest place on it, how far off, and on which bank.
  function find(q){
   let best=null
   for(let i=1;i<p.length;i++){
    const l=at[i]-at[i-1]||1,ux=(p[i][0]-p[i-1][0])/l,uy=(p[i][1]-p[i-1][1])/l
    const t=Math.max(0,Math.min(l,(q[0]-p[i-1][0])*ux+(q[1]-p[i-1][1])*uy)),x=p[i-1][0]+ux*t,y=p[i-1][1]+uy*t,d=Math.hypot(q[0]-x,q[1]-y)
    if(!best||d<best.d)best={s:at[i-1]+t,d,side:ux*(q[1]-y)-uy*(q[0]-x)<0?-1:1}
   }
   return best
  }
  return {length,along,find}
 }
 // Where they would dam it: narrow, shallow, level, with trees close to the
 // water. Beavers take streams under six metres wide with a fall below three in
 // a hundred, and fetch nearly all their wood within forty metres of the bank.
 function site(way,env,trees){
  let best=null
  for(let s=56;s<=Math.min(way.length-HEADWATER,way.length*.5);s+=4){
   const [x,y,ux,uy]=way.along(s),water=env.level(x,y),deep=env.depth(x,y)
   let wide=0,shut=true
   for(const side of [-1,1]){
    let v=0;while(v<20&&!(env.depth(x-uy*v*side,y+ux*v*side)<=0&&env.level(x-uy*v*side,y+ux*v*side)>=water+RISE))v+=.5
    wide+=v;if(v>=20)shut=false
   }
   if(!shut||deep<.05)continue
   const up=way.along(s+15),down=way.along(s-15),fall=Math.abs(env.level(up[0],up[1])-env.level(down[0],down[1]))/30
   const wood=trees.reduce((n,t)=>n+(Math.hypot(t[0]-x,t[1]-y)<40?1:0),0),bend=1-(up[2]*down[2]+up[3]*down[3])
   const score=Math.min(40,wood)*.05-wide*.12-deep*.6-fall*25-bend*2
   if(!best||score>best.score)best={s,score,wide,deep,fall,wood}
  }
  return best
 }
 // The first branches of a tree, from its own number: how far up they stand,
 // to which side, how long and how thick. The top of the stem is the last one.
 function branches(t){
  const n=6+Math.round(t.h*.5),seed=t.lo+65536*(t.hi&1023),out=[]
  for(let i=0;i<n;i++){
   const f=.26+.60*(i+.5*hash(seed+i*7))/n,l=Math.min(4.2,t.h*(.31-.19*f)*(.75+.5*hash(seed+i*7+1)))
   out.push({f,turn:TAU*hash(seed+i*7+2),l,r:.012+.0125*l,q:.006+.003*l})
  }
  out.push({f:.86,top:true,turn:0,l:Math.min(3.4,.16*t.h),r:.013+.0016*t.h,q:.006})
  return out
 }
 const weight=p=>Math.PI/3*p.l*(p.r*p.r+p.r*p.q+p.q*p.q)*850

 function open(place,things,env,saved){
  const way=course(place.land.brook.route),wood=env.trees()
  const kinds=new Map(place.family.map(f=>[f.who,things.get(f.who)]))
  let version=1,S
  const roll=()=>{S.dice=(S.dice+0x6d2b79f5)|0;return hash(S.dice)}

  // The line of the dam: one column for each metre from bank to bank, with its
  // bed and how high wood and mud have come.
  function line(){
   const [x,y,ux,uy]=way.along(S.s),out=[]
   for(let v=-20;v<=20;v++){
    const px=x-uy*v,py=y+ux*v,z=env.level(px,py),d=env.depth(px,py)
    out.push({v,x:px,y:py,bed:z-Math.max(0,d),wet:d>0})
   }
   // Once chosen it stays, also when the river or the ground has moved since.
   if(S.beds.length)return out.slice(S.edge+20,S.edge+20+S.beds.length)
   const mid=20,keep=q=>q.wet||q.bed<S.water+RISE
   let a=mid,b=mid;while(a>0&&keep(out[a-1]))a--;while(b<40&&keep(out[b+1]))b++
   return out.slice(a,b+1)
  }
  if(saved)S=saved
  else{
   const found=site(way,env,wood)
   if(!found)return null
   const [x,y]=way.along(found.s)
   S={dice:(Math.round(place.at[0]*7+place.at[1]*13)|0)||1,t:0,day:0,s:found.s,water:round(env.level(x,y)),tops:[],beds:[],lodge:0,layer:0,made:0,mud:0,cover:0,trees:[],pieces:[],members:[],next:1}
   S.members=place.family.map((f,i)=>({who:f.who,size:f.size??1,born:f.size&&f.size<.9?-1.4*YEAR:-(3+2*hash(i+5))*YEAR,needs:{},seen:0,x:0,y:0,act:null,plan:[]}))
  }
  const [Dx,Dy,Ux,Uy]=way.along(S.s),crest=S.water+RISE
  const columns=line();if(!S.beds.length){S.edge=columns[0].v;S.beds=columns.map(c=>round(c.bed));S.tops=[...S.beds]}
  columns.forEach((c,i)=>c.bed=S.beds[i])
  // The lodge stands in the pool above the dam, close under one bank.
  const den=way.along(S.s+17),bank=[Math.round(den[0]-den[3]*3.1),Math.round(den[1]+den[2]*3.1)],lodgeBed=S.den??=round(env.level(...bank)-Math.max(0,env.depth(...bank))),lodgeTop=crest+1.0
  const LODGE=110,COVER=170,pool=way.along(S.s+9)
  // How high each column is meant to come: the spillway stays lower.
  const caps=columns.map(c=>crest-(Math.abs(c.v)<=GAP?SPILL:0))
  const full=S.beds.reduce((n,b,i)=>n+Math.max(0,caps[i]-b),0)
  const filled=()=>S.tops.reduce((n,z,i)=>n+Math.max(0,Math.min(caps[i],z)-S.beds[i]),0)/full
  // A column that is as high as it should be counts as up to the crest.
  // The wall holds with a little worn off; whoever mends it is more exact.
  const reached=(i,worn=.004)=>S.tops[i]>=caps[i]-worn?crest:S.tops[i]
  const deepest=Math.min(...S.beds)
  const layers=Math.ceil((crest-deepest)/LAYER)
  // The core reaches a level once every column has come that far.
  function settle(){
   const low=Math.min(...S.tops.map((_,i)=>reached(i,.1))),k=low>=crest-.1?layers:Math.max(0,Math.floor((low-deepest)/LAYER))
   // Wear on top of it changes nothing until a good piece has gone.
   if(k>S.layer||low<deepest+(S.layer>=layers?crest-deepest:S.layer*LAYER)-.45){S.layer=k;version++}
  }
  const coreTop=()=>S.layer>=layers?crest:deepest+S.layer*LAYER
  // Its floor of mud comes up first, then the roof is laid over it.
  const lodgePart=()=>Math.min(1,Math.floor(12*S.lodge/LODGE)/4)
  // For the engine: metre nodes of the core and how high each now stands.
  function core(){
   const out=new Map(),lay=(x,y,z)=>{const k=Math.round(x)+','+Math.round(y);if(!(out.get(k)?.[2]>=z))out.set(k,[Math.round(x),Math.round(y),z])}
   // Both sides slope away from the top, so mud and wood hold on them.
  if(S.layer>0)for(let v=columns[0].v;v<=columns.at(-1).v;v+=.5)for(let o=-2.5;o<=2.5;o+=.5){
   const z=Math.min(coreTop(),crest-(Math.abs(v)>GAP+.8?0:SPILL),crest-Math.max(0,Math.abs(o)-.6)*SLOPE)
   if(z>S.beds[Math.max(0,Math.min(S.beds.length-1,Math.round(v-columns[0].v)))]+.05)lay(Dx-Uy*v+Ux*o,Dy+Ux*v+Uy*o,z)
  }
  const part=lodgePart()
   if(part>0)for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){const d=Math.hypot(a,b),z=lodgeTop-.42*d-.35*Math.max(0,d-2);if(d<4.1&&z>lodgeBed+.1)lay(bank[0]+a,bank[1]+b,mix(lodgeBed,z,part))}
   return [...out.values()]
  }

  // A tree they can use: not drowned by the pool, not too thick, near water.
  const usable=wood.map(([x,y,z,h,lo,hi])=>{const at=way.find([x,y]);return {x,y,z,h,lo,hi,cost:Math.max(0,at.d-3)+Math.abs(at.s-S.s-6)*.45+Math.max(0,h-6)*2.2,d:at.d,s:at.s}})
   .filter(t=>t.d>3.6&&t.d<60&&t.z>S.water+.95&&t.h>=4&&Math.hypot(t.x-bank[0],t.y-bank[1])>4).sort((a,b)=>a.cost-b.cost)
  const spot=t=>Math.floor(t.x)+','+Math.floor(t.y),taken=new Set(S.trees.map(spot))
  const thick=t=>200*t.h*.022
  function pick(){
   while(true){
    const t=usable.find(t=>!taken.has(spot(t)))
    if(!t)return null
    taken.add(spot(t))
    if(env.stands&&!env.stands(t.x,t.y))continue
    const near=way.along(t.s),w=Math.atan2(near[1]-t.y,near[0]-t.x)+(roll()-.5)*1.1
    const q={x:t.x,y:t.y,z:t.z,h:t.h,lo:t.lo,hi:t.hi,way:round(w),cut:0,down:-1,peel:0}
    S.trees.push(q);return q
   }
  }
  // Down it comes, and all its first branches become pieces of their own.
  function fell(t,i,now){
   t.down=now;t.cut=1;version++
   branches(t).forEach((b,n)=>S.pieces.push({id:S.next++,t:i,n,l:round(b.l),r:round(b.r,1e4),q:round(b.q,1e4),s:Tree,x:0,y:0,z:0,X:0,Y:0,Z:0,at:now}))
  }
  // Both ends of a branch that is still on its fallen tree.
  function grown(p){
   const t=S.trees[p.t],b=branches(t)[p.n],c=Math.cos(t.way),s=Math.sin(t.way),d=b.f*t.h,x=t.x+c*d,y=t.y+s*d,rise=Math.abs(Math.sin(b.turn)),side=Math.cos(b.turn)
   const z=env.level(x,y)+t.h*.022*(1-.7*b.f)
   if(b.top)return [[x,y,z],[x+c*p.l,y+s*p.l,Math.max(env.level(x+c*p.l,y+s*p.l)+p.q,z-.1)]]
   const dx=.5*c-side*s,dy=.5*s+side*c,k=1/Math.hypot(.5,side,.75*rise),ex=x+dx*k*p.l,ey=y+dy*k*p.l
   return [[x,y,z],[ex,ey,Math.max(env.level(ex,ey)+p.q,z+.75*rise*k*p.l)]]
  }
  const ends=p=>p.s===Tree?grown(p):[[p.x,p.y,p.z],[p.X,p.Y,p.Z]]
  const lay=(p,a,b)=>{[p.x,p.y,p.z]=a.map(n=>round(n));[p.X,p.Y,p.Z]=b.map(n=>round(n))}
  function drop(p,x,y,now){
   const a=roll()*TAU,c=Math.cos(a)*p.l/2,s=Math.sin(a)*p.l/2
   lay(p,[x-c,y-s,env.level(x-c,y-s)+p.r],[x+c,y+s,env.level(x+c,y+s)+p.q]);p.s=Loose;p.at=now;delete p.by;version++
  }
  // Into the dam, at its lowest place. Most lean on the side below the dam with
  // the thick end down, some brace the side of the pool, the rest lie along the
  // top. Each keeps the place where it was put. Once the wall holds, more go
  // on wherever it still shows bare earth.
  function build(p,i,now,cover){
   const c=columns[i],z=cover?crest-.05-1.35*roll()**1.4:S.tops[i],kind=roll(),h=p.l*.5,slide=(roll()-.5)*.9,ends=(m,d,pitch)=>{
    const k=Math.cos(pitch),e=Math.sin(pitch)
    lay(p,[m[0]-d[0]*k*h,m[1]-d[1]*k*h,m[2]-e*h],[m[0]+d[0]*k*h,m[1]+d[1]*k*h,m[2]+e*h])
   }
   if(kind<.75){
    // Up the slope, towards the wall. side: 1 below the dam, -1 in the pool.
    const side=kind<(cover?.66:.58)?1:-1,off=side*(.6+(crest-z)/SLOPE+.15*roll()),turn=(roll()-.5)*1.5,ux=Ux*side,uy=Uy*side
    const d=[ux*Math.cos(turn)-uy*Math.sin(turn),ux*Math.sin(turn)+uy*Math.cos(turn)]
    ends([c.x-Ux*off-Uy*slide,c.y-Uy*off+Ux*slide,z+.07+p.r+.12*roll()],d,.5+.3*roll())
   }else{
    const turn=(roll()-.5)*.8,ux=-Uy,uy=Ux,off=(roll()-.5)*1.3
    ends([c.x-Ux*off,c.y-Uy*off,S.tops[i]+.04+p.r+.14*roll()],[ux*Math.cos(turn)-uy*Math.sin(turn),ux*Math.sin(turn)+uy*Math.cos(turn)],(roll()-.5)*.22)
   }
   p.s=Dam;p.at=now;delete p.by;S.made++;if(cover)S.cover++;else raise(i,.018+p.r*.42);version++
  }
  function raise(i,n){
   S.tops[i]=Math.min(caps[i]+.06,round(S.tops[i]+n))
   for(const j of [i-1,i+1])if(j>=0&&j<S.tops.length&&reached(j)<reached(i))S.tops[j]=Math.min(caps[j]+.06,round(S.tops[j]+n*.25))
   settle()
  }
  function roof(p,now){
   const n=S.lodge,v=n/LODGE,a=n*2.39996+roll()*.5,r=3.1*Math.sqrt(1-v*.96),slope=r>2?.66:.42,k=Math.cos(slope),e=Math.sin(slope)
   const x=bank[0]+r*Math.cos(a),y=bank[1]+r*Math.sin(a),z=lodgeTop-.42*r-.35*Math.max(0,r-2)+.07+.06*roll(),i=a+Math.PI+(roll()-.5)*1.5,c=Math.cos(i)*k,s=Math.sin(i)*k,h=p.l*.5
   lay(p,[x-c*h,y-s*h,z-e*h],[x+c*h,y+s*h,z+e*h])
   p.s=Lodge;p.at=now;delete p.by;S.lodge++;version++
  }

  // From one place to another: straight when it is close, else down to the
  // water, along the stream and out again. Each point carries its time.
  function path(m,from,to,laden){
   const q=kinds.get(m.who),swim=q.crafts.swim?.speed??WALK,slow=laden?q.crafts.carry.slow:1,a=way.find(from),b=way.find(to)
   const points=[[...from,a.d<2.6]]
   if(q.crafts.swim&&far(from,to)>9&&(Math.abs(a.s-b.s)>9||a.side!==b.side&&Math.min(a.d,b.d)>2.6)){
    const n=Math.max(1,Math.ceil(Math.abs(b.s-a.s)/6))
    for(let i=0;i<=n;i++){const [x,y,ux,uy]=way.along(mix(a.s,b.s,i/n)),v=1.1*Math.sin(a.s+i*1.7+m.size*9);points.push([x-uy*v,y+ux*v,true])}
   }
   points.push([...to,b.d<2.6])
   // On land they walk round the trunks that stand in their way.
   for(let i=1;i<points.length;i++){
    if(points[i][2]&&points[i-1][2]||points.length>60)continue
    const [p,r]=[points[i-1],points[i]],l=far(p,r)||1,ux=(r[0]-p[0])/l,uy=(r[1]-p[1])/l
    let hit=null
    for(const t of wood){
     const d=(t[0]-p[0])*ux+(t[1]-p[1])*uy;if(d<.9||d>l-.9||hit&&d>=hit.d)continue
     const v=ux*(t[1]-p[1])-uy*(t[0]-p[0]);if(Math.abs(v)<.55)hit={d,v,t}
    }
    if(hit)points.splice(i,0,[hit.t[0]+uy*(hit.v>0?.95:-.95),hit.t[1]-ux*(hit.v>0?.95:-.95),false])
   }
   let time=0;const out=[]
   points.forEach((p,i)=>{if(i)time+=far(p,points[i-1])/((p[2]&&points[i-1][2]?swim:WALK*(m.size<.7?.8:1))*slow);out.push([round(p[0],100),round(p[1],100),round(time,10),p[2]?1:0])})
   return out
  }
  const go=(to,more)=>({do:'go',to:to.slice(0,2),...more})
  const foot=i=>[columns[i].x+Ux*1.1,columns[i].y+Uy*1.1]
  const home=()=>S.lodge>=LODGE*.6?[bank[0]-den[0]*0+(-Ux)*2.2,bank[1]+(-Uy)*2.2]:[pool[0]-pool[3]*2.7,pool[1]+pool[2]*2.7]
  const busy=i=>S.members.filter(m=>[m.act,...m.plan].some(a=>a?.tree===i&&a.do==='gnaw')).length

  // What each drive would have it do. `need` is 0 to 1; `plan` is made only for
  // the drive that wins.
  function wishes(m,k,t){
   const q=kinds.get(m.who),d=q.drives,out=[],age=(t-m.born)/DAY,light=env.light(t)
   const say=(why,need,plan)=>{if(d[why]&&need>(d[why].hours?.22:0))out.push({why,weight:castMind.weigh(d[why],need)*(why==='build'||why==='rest'?1:castMind.lean({nature:m.nature},why)),plan})}
   say('water',m.needs.water??0,()=>[go(edge(m)),{do:'drink',secs:50,met:'water'}])
   say('food',m.needs.food??0,()=>meal(m))
   say('shelter',.78*light,()=>[go(home()),{do:'sleep',secs:1.2*HOUR,met:'rest',part:.4}])
   say('rest',m.needs.rest??0,()=>[go(home()),{do:'sleep',secs:2*HOUR,met:'rest'}])
   const mate=S.members.find((o,j)=>j!==k&&o.act&&!['sleep','go'].includes(o.act.do))
   if(mate)say('company',m.needs.company??0,()=>[go([mate.x+.8,mate.y+.3]),{do:'groom',secs:240,met:'company'}])
   if(q.crafts.gnaw&&q.crafts.carry&&q.crafts.place&&age>300){
    const missing=1-filled(),lodge=missing<.12&&S.lodge<LODGE?.55:0,bare=missing<.12?.5*(1-S.cover/COVER):0
    if(missing>.004||lodge||bare>.01)say('build',Math.max(missing,lodge,bare>.01?.15+bare:0),()=>work(m,k,missing>.004&&(missing>=.12||roll()<.5||!lodge&&bare<=0)?'wall':lodge&&(bare<=0||roll()<.6)?'lodge':'cover'))
   }
   return out
  }
  const edge=m=>{const p=way.find([m.x,m.y]),[x,y,ux,uy]=way.along(p.s),v=2.9*p.side;return [x-uy*v,y+ux*v]}
  function meal(m){
   const trunks=S.trees.map((t,i)=>({t,i,d:far([t.x,t.y],[m.x,m.y])})).filter(o=>o.t.down>=0&&o.t.peel<1&&!o.t.gone).sort((a,b)=>a.d-b.d)[0]
   if(trunks){const {t,i}=trunks,f=1+t.h*(.1+.45*t.peel);return [go([t.x+Math.cos(t.way)*f-Math.sin(t.way)*.55,t.y+Math.sin(t.way)*f+Math.cos(t.way)*.55]),{do:'eat',tree:i,secs:900,met:'food',face:[t.x+Math.cos(t.way)*f,t.y+Math.sin(t.way)*f]}]}
   const p=way.along(S.s+6+20*roll()),v=roll()<.5?-6:6
   return [go([p[0]-p[3]*v,p[1]+p[2]*v]),{do:'eat',secs:900,met:'food'}]
  }
  // A trip for the dam or the lodge: a branch from a tree that lies, or mud from
  // the bed, or a turn at the next tree.
  function work(m,k,part){
   const dam=part!=='lodge',cover=part==='cover'
   const q=kinds.get(m.who)
   let slot=0;if(dam)S.tops.forEach((z,i)=>{if(reached(i)<reached(slot)-1e-6)slot=i})
   if(cover)slot=Math.floor(roll()*columns.length)
   const goal=dam?foot(slot):[bank[0]-Ux*2.4,bank[1]-Uy*2.4]
   if(part==='wall'&&S.made>12&&S.mud*2.6<S.made){
    const p=way.along(S.s+5+9*roll()),v=(roll()-.5)*3.6
    return [go([p[0]-p[3]*v,p[1]+p[2]*v]),{do:'dig',secs:90},go(goal,{mud:1}),{do:'pat',slot,secs:40,face:[columns[slot].x,columns[slot].y],mud:1}]
   }
   let best=null
   for(const p of S.pieces)if(p.s<=Loose&&!p.by){const [a]=ends(p),d=far(a,[m.x,m.y])*.4+far(a,[Dx,Dy])+(p.s===Tree&&p.n%5)*2;if(!best||d<best.d)best={p,d,a}}
   if(best){
    const {p,a}=best,most=Math.min(2.3,p.l),heavy=weight(p)>q.crafts.carry.kg||p.l>2.5
    p.by=k+1
    const [,b]=ends(p),side=[a[0]+(a[1]-b[1])*.25/p.l*1.4,a[1]+(b[0]-a[0])*.25/p.l*1.4]
    return [go(side),{do:'cut',piece:p.id,secs:120+7000*p.r+(heavy?120:0),face:a.slice(0,2),chop:heavy?round(most):0},go(goal,{piece:p.id,laden:1}),{do:dam?'place':'roof',piece:p.id,slot,cover,secs:q.crafts.place.seconds,face:dam?[columns[slot].x,columns[slot].y]:bank}]
   }
   let i=S.trees.findIndex((t,i)=>t.down<0&&!t.gone&&busy(i)<1)
   if(i<0){if(!pick())return [{do:'idle',secs:600}];i=S.trees.length-1}
   const t=S.trees[i],a=roll()*TAU,r=t.h*.022+.42
   return [go([t.x+r*Math.cos(a),t.y+r*Math.sin(a)]),{do:'gnaw',tree:i,secs:600,face:[t.x,t.y]}]
  }
  const piece=id=>S.pieces.find(p=>p.id===id)
  function begin(m,step,t){
   const act={...step,why:m.why,t0:t}
   if(step.do==='go'){act.path=path(m,[m.x,m.y],step.to,step.laden);act.t1=t+Math.max(.2,act.path.at(-1)[2])}
   else act.t1=t+step.secs*(.85+.3*roll())
   m.act=act
  }
  // What has been done takes effect at its end.
  function finish(m,k,t){
   const a=m.act
   if(!a)return
   if(a.do==='go')[m.x,m.y]=a.to
   else if(a.do==='gnaw'){
    const tree=S.trees[a.tree]
    if(tree&&tree.down<0&&!tree.gone){
     if(env.stands&&!env.stands(tree.x,tree.y)){tree.gone=1;version++}
     else{
      tree.cut=round(tree.cut+kinds.get(m.who).crafts.gnaw.pace*(m.size<.9?.7:1)/thick(tree));version++
      if(tree.cut>=1)fell(tree,a.tree,t)
      else if(m.plan.length===0&&Math.max(m.needs.food??0,m.needs.water??0)<.8)m.plan.push({do:'gnaw',tree:a.tree,secs:600,face:a.face})
     }
    }
   }else if(a.do==='cut'){
    const p=piece(a.piece)
    if(p){
     const [u,v]=ends(p)
     if(a.chop&&p.l>a.chop+.35){
      // Too long to carry: bitten in two, and both keep their place and bark.
      const f=a.chop/p.l,mid=u.map((n,i)=>mix(n,v[i],f)),r=mix(p.r,p.q,f),rest={...p,id:S.next++,l:round(p.l-a.chop),r:round(r,1e4),s:Loose,at:t,from:p.id};delete rest.by
      const g=(x,y,r)=>env.level(x,y)+r
      lay(rest,[mid[0],mid[1],g(mid[0],mid[1],rest.r)],[v[0],v[1],g(v[0],v[1],rest.q)]);S.pieces.push(rest)
      p.l=a.chop;p.q=round(r,1e4);lay(p,u,mid)
     }else lay(p,u,v)
     p.s=Held;version++
    }
   }else if(a.do==='place'||a.do==='roof'){
    const p=piece(a.piece)
    // Others have built meanwhile, so it goes where the dam is lowest by now.
    if(p?.s===Held){if(a.do==='roof'&&S.lodge<LODGE)roof(p,t);else if(a.cover)build(p,a.slot,t,1);else{let i=a.slot;S.tops.forEach((z,j)=>{if(reached(j)<reached(i)-.05&&Math.abs(j-a.slot)<4)i=j});build(p,i,t)}}
   }else if(a.do==='pat'){S.mud++;raise(a.slot,.035);version++}
   else if(a.do==='eat'&&a.tree!=null){const q=S.trees[a.tree];if(q){q.peel=round(Math.min(1,q.peel+.12));version++}}
   if(a.met)m.needs[a.met]=a.part?Math.max(0,(m.needs[a.met]??0)-a.part):0
   m.act=null
  }
  function decide(m,k,t){
   const hours=(t-m.seen)/HOUR,q=kinds.get(m.who);m.seen=t
   for(const [why,d] of Object.entries(q.drives))if(d.hours)m.needs[why]=round(near01((m.needs[why]??0)+hours/d.hours),1e4)
   let best=null
   for(const w of wishes(m,k,t))if(!best||w.weight>best.weight)best=w
   m.why=best?.why||'roam'
   if(best&&best.weight>.12)m.plan=best.plan()
   else{const p=way.along(S.s+4+26*roll()),v=(roll()-.5)*4;m.plan=[go([p[0]-p[3]*v,p[1]+p[2]*v]),{do:'idle',secs:30+90*roll()}]}
  }
  const nature=(m,k)=>m.nature=Object.fromEntries(Object.entries(kinds.get(m.who).nature||{}).map(([n,[lo,hi]],i)=>[n,round(mix(lo,hi,hash(k*97+i*13+Math.round(m.born/DAY))))]))
  function arrive(m,k,t){
   nature(m,k);const p=way.along(S.s+12+4*k);m.x=round(p[0]);m.y=round(p[1]);m.seen=t
   if(!m.needs.fresh)m.needs=Object.fromEntries(Object.entries(kinds.get(m.who).drives).filter(([,d])=>d.hours).map(([why],i)=>[why,round(.5*hash(k*31+i*7+3))]));m.plan=[];m.act=null
  }
  S.members.forEach((m,k)=>{if(!m.act&&!m.seen)arrive(m,k,S.t);else nature(m,k)})

  // Once a day the water works at the dam, old wood goes, and the family ages.
  const span=(m,k)=>(9.5+4*hash(Math.round(m.born/DAY)*7+m.who.length))*YEAR
  function today(t){
   S.day++
   if(S.made){
    const mended=S.members.length?1:2.4
    for(let n=0;n<mended;n++){const i=Math.floor(roll()*S.tops.length);S.tops[i]=round(Math.max(S.beds[i],S.tops[i]-.07*(S.tops[i]-S.beds[i])/(crest-deepest)))}
    // The oldest wood has rotted into the core. The flood takes some off the top.
    const old=S.pieces.filter(p=>p.s===Dam).sort((a,b)=>a.at-b.at),gone=new Set(old.slice(0,Math.max(0,old.length-440,S.members.length||S.day%4?0:Math.min(2,old.length))))
    if(gone.size)S.pieces=S.pieces.filter(p=>!gone.has(p))
    if(S.day%9===0&&S.cover)S.cover--
    if(!S.members.length&&S.lodge&&S.day%9===0){const p=S.pieces.find(p=>p.s===Lodge);if(p)S.pieces.splice(S.pieces.indexOf(p),1);S.lodge--}
    settle();version++
   }
   // A trunk rots away in some years, a new tree takes its place later.
   for(const q of S.trees)if(!q.gone&&q.down>=0&&t-q.down>2.5*YEAR){q.gone=1;q.at=t;S.pieces=S.pieces.filter(p=>!(p.s<=Loose&&S.trees[p.t]===q&&!p.by));version++}
   const before=S.members.length
   S.members=S.members.filter((m,k)=>t-m.born<span(m,k)&&!(m.born>=0&&S.members.length>4&&t-m.born>2.05*YEAR))
   if(S.members.length!==before){for(const p of S.pieces)if(p.by){if(p.s===Held)drop(p,Dx+Ux*3,Dy+Uy*3,t);delete p.by}for(const m of S.members){m.plan=[];if(m.act&&m.act.do!=='go')m.act=null;else if(m.act)m.act.piece=undefined}version++}
   const grown=S.members.filter(m=>t-m.born>2*YEAR),sorts=[...kinds.keys()]
   if(S.day%365===160&&new Set(grown.map(m=>m.who)).size>1&&S.members.length<6)for(let i=0;i<2;i++){
    const m={who:sorts[Math.floor(roll()*sorts.length)],size:.3,born:t,needs:{},seen:t,x:0,y:0,act:null,plan:[]};S.members.push(m);arrive(m,S.members.length-1,t);version++
   }
   for(const m of S.members)if(t-m.born<2*YEAR){const s=round(mix(.32,1,near01((t-m.born)/(2*YEAR))),100);if(s>m.size)m.size=s}
  }
  function until(T){
   for(let n=0;n<4e6;n++){
    let k=-1,at=(S.day+1)*DAY
    S.members.forEach((m,i)=>{const e=m.act?m.act.t1:S.t;if(e<at){at=e;k=i}})
    if(at>T)break
    S.t=Math.max(S.t,at)
    if(k<0){today(S.t);continue}
    const m=S.members[k];finish(m,k,S.t)
    if(!m.plan.length)decide(m,k,S.t)
    begin(m,m.plan.shift(),S.t)
   }
   S.t=T
  }
  // Many weeks at once: the building is played through, the quiet months after
  // it go by in days, with the wood they would have used.
  function quiet(T){
   while(S.t+DAY<=T-2*DAY){
    S.t=(S.day+1)*DAY;today(S.t)
    if(!S.members.length)continue
    if(1-filled()>.01||S.day%5===0||S.cover<COVER){
     let p=S.pieces.find(p=>p.s<=Loose)
     if(!p){const t=pick();if(t){fell(t,S.trees.length-1,S.t);p=S.pieces.find(p=>p.s<=Loose)}}
     if(p){const [u,v]=ends(p);lay(p,u,v);let i=0;S.tops.forEach((z,j)=>{if(reached(j)<reached(i))i=j});if(p.l>2.5)p.l=2.4;build(p,i,S.t,S.cover<COVER);S.mud++}
     for(let i=0;i<S.tops.length;i++)if(S.tops[i]<caps[i])raise(i,.05)
    }
   }
   S.members.forEach((m,k)=>{m.needs={};arrive(m,k,S.t)})
  }
  function advance(T){
   if(!(T>S.t))return
   if(T-S.t>75*DAY){
    const stop=S.t+25*DAY
    while(S.t<stop&&S.members.length&&(filled()<.985||S.lodge<LODGE||S.cover<COVER))until(S.t+DAY)
    for(const p of S.pieces)if(p.by){if(p.s===Held)drop(p,Dx+Ux*4,Dy+Uy*4,S.t);delete p.by}
    for(const m of S.members){m.act=null;m.plan=[]}
    quiet(T)
   }
   until(T)
  }
  // Somebody comes close. How much that weighs is their own `safety` against
  // whatever they are at, so a bold one carries on.
  function disturb(x,y,reach){
   S.members.forEach((m,k)=>{
    const now=pose(m,S.t),d=Math.hypot(now.x-x,now.y-y)
    if(d>reach||m.why==='safety'||m.act?.do==='sleep'||!m.act)return
    const q=kinds.get(m.who),fear=q.drives.safety&&castMind.weigh(q.drives.safety,1-d/reach)*castMind.lean(m,'safety')
    const here=q.drives[m.why]?castMind.weigh(q.drives[m.why],m.why==='build'?1-filled():m.needs[m.why]??.3):.1
    if(!(fear>here))return
    m.x=round(now.x);m.y=round(now.y)
    for(const a of [m.act,...m.plan])if(a?.piece){const p=piece(a.piece);if(p?.by){if(p.s===Held)drop(p,m.x,m.y,S.t);else delete p.by}}
    m.why='safety';m.alarm=S.t;m.plan=[{do:'hide',secs:35}]
    begin(m,go([pool[0],pool[1]],{quick:1}),S.t);version++
   })
  }
  // Where one is at a moment, and what it is seen doing.
  function pose(m,t=S.t){
   const a=m.act
   if(!a)return {x:m.x,y:m.y,a:0,do:'idle',v:0}
   if(a.do!=='go')return {x:m.x,y:m.y,a:a.face?Math.atan2(a.face[1]-m.y,a.face[0]-m.x):m.turn||0,do:a.do,v:0,piece:a.do==='place'||a.do==='roof'?a.piece:0,part:near01((t-a.t0)/(a.t1-a.t0)),mud:a.mud}
   const p=a.path,s=t-a.t0;let i=1;while(i<p.length-1&&p[i][2]<s)i++
   const l=p[i][2]-p[i-1][2]||1,f=near01((s-p[i-1][2])/l),dx=p[i][0]-p[i-1][0],dy=p[i][1]-p[i-1][1]
   m.turn=Math.atan2(dy,dx)||m.turn||0
   return {x:mix(p[i-1][0],p[i][0],f),y:mix(p[i-1][1],p[i][1],f),a:m.turn,do:'go',v:Math.hypot(dx,dy)/l,piece:a.laden?a.piece:0,mud:a.mud,swim:p[i][3]&&p[i-1][3]}
  }
  // Something took wood or earth away from the core: it counts as open again.
  function breach(i,z){if(z<S.tops[i]-.25){S.tops[i]=round(Math.max(S.beds[i],z));settle();version++}}
  return {caps,lodgePart,advance,disturb,breach,pose,ends,core,branches,columns,way,crest,bank,lodgeTop,layers,LODGE,
   get state(){return S},get version(){return version},get filled(){return filled()},get members(){return S.members},site:[Dx,Dy],pool,coreTop,
   get report(){return {day:round(S.t/DAY,10),dam:round(filled(),100),lodge:round(S.lodge/LODGE,100),felled:S.trees.filter(t=>t.down>=0).length,sticks:S.pieces.filter(p=>p.s===Dam).length,family:S.members.length}}}
 }
 // What a save may hold. Anything else, and the family starts anew.
 function valid(S){
  const n=(...v)=>v.every(Number.isFinite),list=(a,most)=>Array.isArray(a)&&a.length<=most
  return !!S&&typeof S==='object'&&n(S.dice,S.t,S.day,S.s,S.water,S.lodge,S.layer,S.made,S.mud,S.cover,S.next,S.edge,S.den)&&S.t>=0&&
   list(S.tops,60)&&list(S.beds,60)&&S.tops.length===S.beds.length&&S.beds.length>2&&Number.isInteger(S.edge)&&S.edge>=-20&&S.edge+S.beds.length<=21&&n(...S.tops,...S.beds)&&list(S.trees,2000)&&S.trees.every(t=>t&&n(t.x,t.y,t.z,t.h,t.lo,t.hi,t.way,t.cut,t.down,t.peel))&&
   list(S.pieces,2500)&&S.pieces.every(p=>p&&n(p.id,p.t,p.n,p.l,p.r,p.q,p.s,p.x,p.y,p.z,p.X,p.Y,p.Z,p.at)&&!!S.trees[p.t])&&
   list(S.members,12)&&S.members.every(m=>m&&typeof m.who==='string'&&n(m.size,m.born,m.seen,m.x,m.y)&&list(m.plan,12)&&m.needs&&typeof m.needs==='object')
 }
 return {open,valid,course,site,branches,HOUR,DAY}
})()
