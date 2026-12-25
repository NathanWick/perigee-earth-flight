// Plan in world coordinates. Observe the player occasionally, keep a chosen
// destination between observations, and take actual steps to reach it.
// No player velocity, input axes, camera rotation or rotating slot here.
const animalMotion=(()=>{
 const turn=a=>a-2*Math.PI*Math.floor((a+Math.PI)/(2*Math.PI))
 const mixSeed=(seed,n)=>{
  let x=(seed+Math.imul(n,0x9e3779b9))|0
  x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b)
  return ((x^(x>>>16))>>>0)/4294967296
 }
 function sample(p){return mixSeed(p.key,++p.draw)}
 // Use the grid only on a blocked sight line. Herd members must also
 // be stuck on a return trip before they can spend a search.
 // A shared scratch buffer and a per-frame allowance bound a mass recall.
 const side=29,area=side*side,mid=area>>1
 const queue=new Int16Array(area),prev=new Int16Array(area)
 let searches=0
 let touch
 // Personal companions share the field guide's ecology. Derive the
 // gameplay distances once per species, never on a frame or per herd member.
 const traits=[]
 function profile(t){
  if(traits[t])return traits[t]
  const life=typeof lifeProfiles!=='undefined'?lifeProfiles[t]:null
  const dog=life?.pet==='dog',cat=life?.pet==='cat',pet=cat||dog
  const {radius=9,scale=1,response='shy',form='solo',food='forage',hi=1}=life||{}
  const space=pet?(cat?1.25:1.48):Math.min(5,1.85+.52*scale+(response==='shy'?.85:.21))
  const range=Math.min(8,.5+radius*.32)
  // Align portable meals and the keeper's snacks with the enclosure diets.
  const snack=t===83?'':dog||cat||food==='hunt'||food==='scavenge'?'Meat':
   ({graze:'Hay',browse:'Leaves',forage:'Seeds',fish:'Fish',nectar:'Nectar',filter:'Plankton'})[food]
  const activity=dog?'sniff':cat?'stalk':food==='hunt'?'watch':food
  const social=dog?.72:cat?.14:form==='solo'?0:Math.min(.72,.26+Math.log2(hi)*.105)
  // Target apex above takeoff on Earth. Flying/swimming rigs keep
  // their vertical controls. Large, heavy mounts make shorter hops.
  const leap=({0:1.62,1:1.52,3:1.24,6:1.41,7:1.46,8:1.54,13:.91,15:1.35,20:1.68,26:1.51,
   74:1.39,75:1.48,76:1.55,93:1.6,95:1.42,107:1.66,118:1.64,137:1.05,138:1.84})[t]??
   (cat?1.42:dog?1.1+scale*.16:Math.max(.92,1.19-.13*scale))
  return traits[t]={dog,cat,air:life?.fly==='free',aquatic:life?.habitatType==='aquatic',pace:life?.pace,snack,space,range,activity,social,leap,form,
   inspect:pet?(dog?.77:.29):food==='graze'||food==='nectar'?.8:food==='hunt'?.14:.49}
 }
 // The follow trigger is independent of how close a resting pet likes to
 // stand. Only recover a stranded follower well outside the playable zone.
 let homeArea,neighbourhood,offer,zoc=40
 function setZoc(value){
  if(!Number.isFinite(value))return
  zoc=Math.min(100,Math.max(10,5*Math.round(value/5)))
 }
 const recoveryDistance=145
 function begin(brush,x,y,now,reset,grid,food){
  offer=food
  searches=3;touch=brush;neighbourhood=grid
  if(x==null){homeArea=null;return}
  // Linger at a work site, but leave it promptly on a sustained departure.
  if(reset||!homeArea||now<homeArea.start||Math.hypot(x-homeArea.x,y-homeArea.y)>(homeArea.settled?zoc:8))
   homeArea={x,y,start:now,settled:false}
  if(now-homeArea.start>7)homeArea.settled=true
 }
 function visit(p,x,y,free){
  // Reuse the nearby collision buckets. Pick a single spot beside a
  // compatible companion, so neither animal chases a moving target.
  if(!neighbourhood||sample(p)>=p.traits.social)return false
  const i=Math.floor(p.x/4),j=Math.floor(p.y/4)
  let friend,best=100
  for(let u=i-2;u<=i+2;u++)for(let v=j-2;v<=j+2;v++){
   const bucket=neighbourhood.get(u+','+v)
   if(!bucket)continue
   for(const other of bucket){
    if(other.id===p.id||!other.traits||other.mode==='flee'||other.type!==p.type&&!(p.dog&&other.dog||p.cat&&other.cat))continue
    const d=(other.x-p.x)**2+(other.y-p.y)**2
    if(d<best&&d>1){friend=other;best=d}
   }
  }
  if(!friend)return false
  const a=Math.atan2(p.y-friend.y,p.x-friend.x)+.45
  const dist=1.44+.53*(p.scale+friend.scale)
  const u=friend.x+dist*Math.cos(a),v=friend.y+dist*Math.sin(a)
  if(Math.hypot(u-x,v-y)<p.stopRange||!free(u,v))return false
  p.gx=u;p.gy=v;p.mode='browse';p.planAt=0
  p.faceFriend=Math.atan2(friend.y-v,friend.x-u)
  return true
 }
 function clear(x,y,u,v,free){
  const dx=u-x,dy=v-y,n=Math.ceil(Math.hypot(dx,dy)/.42)
  for(let i=1;i<=n;i++)if(!free(x+dx*i/n,y+dy*i/n))return false
  return true
 }
 function around(p,x,y,free){
  searches--
  const ox=Math.floor(p.x)-14+.5,oy=Math.floor(p.y)-14+.5
  prev.fill(-1);queue[0]=mid;prev[mid]=mid
  let n=1,best=mid,score=Infinity
  for(let i=0;i<n&&i<550;i++){
   const cell=queue[i],a=cell%side,b=cell/side|0
   const gap=(ox+a-x)**2+(oy+b-y)**2
   if(gap<score){score=gap;best=cell;if(gap<.5)break}
   for(let j=0;j<4;j++){
    const u=a+(j===0?1:j===1?-1:0),v=b+(j===2?1:j===3?-1:0)
    if(u<0||v<0||u>=side||v>=side)continue
    const k=u+side*v
    if(prev[k]!==-1)continue
    if(!free(ox+u,oy+v)){prev[k]=-2;continue}
    queue[n++]=k;prev[k]=cell
   }
  }
  if(best===mid)return null
  // String-pull the grid path to avoid a series of right-angle turns.
  const points=[]
  for(let at=best;at!==mid;at=prev[at])points.push([ox+at%side,oy+Math.floor(at/side)])
  return {points,x,y}
 }
 function navigate(p,now,free,dx,dy,r,left){
  if(p.mode==='rest')return null
  // Fleeing herds get the same bounded path search as a blocked return.
  if(p.group&&((!p.route&&p.stuck<=.08)||(p.mode!=='follow'&&p.mode!=='called'&&p.mode!=='sent'&&p.mode!=='flee')))return null
  let path=p.route
  if(path&&Math.hypot(path.x-p.gx,path.y-p.gy)>4){p.route=path=null;p.planAt=now}
  if(now>=p.planAt){
   const look=Math.min(1,Math.max(.1,left+.45)/Math.max(.01,r))
   if(clear(p.x,p.y,p.x+dx*look,p.y+dy*look,free)){
    p.route=path=null;p.planAt=now+.21
   }else if(searches>0&&(!path||p.stuck>.08||now>p.replan)){
    p.route=path=around(p,p.gx,p.gy,free);p.replan=now+1.65;p.planAt=now+.27
   }else p.planAt=now+(path?.25:.085)
   if(path){
    const pts=path.points
    for(let j=0;j<pts.length-1;j++){
     if(clear(p.x,p.y,...pts[j],free)){pts.length=j+1;break}
    }
   }
  }
  if(!path)return null
  const pts=path.points
  while(pts.length){
   const pt=pts.at(-1)
   if(Math.hypot(p.x-pt[0],p.y-pt[1])>.34)return pt
   pts.pop();p.planAt=now
  }
  p.route=null;return null
 }
 function init(p,key,now,keep,extra){
  p.key=key;p.draw=0
  p.temper=sample(p);p.curiosity=sample(p)
  p.traits=profile(p.type)
  p.dog=p.traits.dog;p.cat=p.traits.cat;p.faceFriend=null
  p.air=p.traits.air;p.aquatic=p.traits.aquatic
  p.bypass=null;p.route=null;p.planAt=now;p.yawRate=p.weave=0;p.attention='rest'
  p.stopRange=keep
  p.comfort=keep+(p.group?2.2+extra:1.1+.92*p.temper+extra)
  if(!p.group){
   // Catch up only after losing ground. The destination can be close
   // without creating a distance the pet must maintain afterwards.
   p.stopRange=p.traits.space
   p.comfort=p.stopRange+.84+.64*p.temper+extra*.5
  }
  p.zone=zoc;p.outsideSince=null
  p.amble=(.65+.7*p.temper)*(p.dog?1.21:p.cat?.76:1)
  p.trot=2.85+1.23*sample(p)
  p.run=7.6+1.6*sample(p)+(p.type===1||p.type===7?.6:0)
  p.pace=0;p.motion=0;p.stuck=0;p.phase=sample(p)*6.28
  p.gx=p.x;p.gy=p.y;p.aim=p.a;p.mode='rest'
  p.eyes=now+.13+.54*sample(p);p.wait=now+1.2+5.1*sample(p)
  p.graze=p.glance=0;p.idle=now-sample(p)*1.7
  p.whistle=null;p.crowdedAt=null;p.hunger??=.6*mixSeed(key,491)
 }
 function rest(p,now){
  p.mode='rest';p.gx=p.x;p.gy=p.y
  p.route=null;p.aim=p.a
  p.wait=now+1.85+sample(p)*(p.cat?7:p.dog?3.6:5.1)
  const r=sample(p)
  p.attention=r<(p.group?.53:p.traits.inspect)?'inspect':r<.85?'watch':'rest'
  if(p.faceFriend!=null){p.aim=p.faceFriend;p.faceFriend=null;p.attention='social'}
  else if(p.attention==='watch')p.aim=turn(p.a+(sample(p)-.5)*1.9)
  if(p.sniffBody>now){p.attention='sniff';p.wait=now+3.2}
  p.sniffBody=0;p.idle=now
 }
 // What a tame animal does next: the strongest row wins. Each answers whether
 // it has something to do. Danger comes before all of them, in move(). A
 // priority that somebody puts in (urges.js) takes its place by its rank, and
 // whatever is stronger still goes first.
 const ways=[[.9,answer],[.7,treat],[.6,keepUp],[.5,giveRoom],[.4,mourn],[0,pastime]]
 function plan(p,now,x,y,d,call,free){
  const pack=p.group
  if(p.zone!==zoc){
   p.zone=zoc;p.outsideSince=null;p.eyes=now
   if(p.mode==='follow')rest(p,now)
  }
  // Give a large herd enough room for its outer ranks, even at minimum ZOC.
  const engage=pack?Math.max(zoc,p.comfort+3.7+3*p.curiosity):zoc
  if(d<=engage||call)p.outsideSince=null
  const told=globalThis.urges?.top(p)
  if(!told&&p.mode==='sent')rest(p,now)
  for(const [rank,act] of ways){
   if(told?.rank>=rank)return obey(p,now,told)
   if(act(p,now,x,y,d,call,free,engage))return
  }
 }
 function obey(p,now,told){
  const at=urges.place(told,p)
  if(!at||Math.hypot(at.x-p.x,at.y-p.y)<1.2+p.scale){
   // There. It waits until something else matters more.
   if(p.mode!=='rest')rest(p,now)
   p.wait=now+1;return
  }
  if(p.mode!=='sent'||p.gx!==at.x||p.gy!==at.y){p.mode='sent';p.gx=at.x;p.gy=at.y;p.faceFriend=null;p.route=null;p.planAt=now}
 }
 function answer(p,now,x,y,d,call,free,engage){
  const pack=p.group
  if(call&&call!==p.whistle){
   p.faceFriend=null;p.whistle=call;p.route=null;p.planAt=now
   // A whistle is one explicit rendezvous at a fixed spot. Walking away
   // from it does not drag a formation across the ground.
   if(pack){
    p.gx=p.meetX;p.gy=p.meetY;p.mode='called'
    p.response=now+.44*p.curiosity
    // If the direct route cuts through the caller, take a single waypoint
    // on the nearer flank. The waypoint never moves with the player.
    const dx=p.gx-p.x,dy=p.gy-p.y
    const along=Math.min(1,Math.max(0,((call.x-p.x)*dx+(call.y-p.y)*dy)/(dx*dx+dy*dy||1)))
    const rx=p.x+dx*along-call.x,ry=p.y+dy*along-call.y
    const radius=Math.hypot(p.gx-call.x,p.gy-call.y)<5?0:6.3+p.temper*4.2,gap=Math.hypot(rx,ry)
    p.bypass=null
    if(gap<radius&&along>.03&&along<.98){
     const a=gap>.12?Math.atan2(ry,rx):Math.atan2(-dx,dy)
     const u=call.x+Math.cos(a)*radius*1.25,v=call.y+Math.sin(a)*radius*1.25
     if(free(u,v))p.bypass=[u,v]
    }
   }else{
    p.mode='come';p.gx=call.x;p.gy=call.y
    p.stop=Math.min(7.5,p.stopRange+.6+sample(p)*.9)
   }
   p.eyes=now+.12+.42*sample(p)
   return true
  }
  // Between two looks around it keeps on with what it does.
  if(now<p.eyes)return p.mode==='called'||p.mode==='come'||!globalThis.urges?.top(p)
  p.eyes=now+(!pack&&d>engage?.08+.07*sample(p):(pack?.26:.18)+sample(p)*(pack?.59:.24))
  if(p.mode==='called'||p.mode==='come'){
   if(call&&Math.hypot(call.x-x,call.y-y)<6)return true
   rest(p,now)
  }
  return false
 }
 // Food in the player's hand.
 function treat(p,now,x,y,d,call){
  const interested=offer&&p.traits.snack===offer&&p.hunger>.34
  if(!p.group&&!call&&interested&&d<17){
   p.faceFriend=null
   const reach=1.04+Math.min(1.9,.65*p.scale)
   if(d<=reach+.24){
    if(p.mode!=='rest')rest(p,now)
    p.attention='treat';p.aim=Math.atan2(y-p.y,x-p.x)
   }else{
    p.gx=x;p.gy=y;p.stop=reach;p.mode='snack'
   }
   return true
  }
  if(p.mode==='snack'||p.attention==='treat')rest(p,now)
  return false
 }
 // Ignore brief excursions across the rim. Once underway, walk well
 // inside it before grazing again, without running right up to the player.
 function keepUp(p,now,x,y,d,call,free,engage){
  const pack=p.group
  if(d>engage)p.outsideSince??=now
  const delay=Math.min(1,zoc/40)*((homeArea?.settled?2.2:.65)+.5*p.temper)
  const departed=d>engage&&(d>engage+Math.min(6,zoc*.15)||now-p.outsideSince>=delay)
  if(departed||p.mode==='follow'&&d>p.stop+.35){
   p.faceFriend=null
   // Different animals notice the gap at different times. Once committed
   // they walk toward the last sighting, stopping short on their own side.
   if(p.mode!=='follow'){
    const space=pack?0:Math.min(8,zoc*.12)*((p.dog||p.cat) ? .5 : 1)
    p.stop=Math.min(engage-1.5,p.comfort+space-.61+.52*sample(p))
    p.bias=(sample(p)-.5)*(pack?Math.min(14,p.comfort):1.4)
   }
   p.mode='follow'
   const u=(p.x-x)/d,v=(p.y-y)/d
   p.gx=x+v*p.bias;p.gy=y-u*p.bias
   return true
  }
  if(p.mode==='follow')rest(p,now)
  return false
 }
 // A brief pass is handled only by the contact solver. Yield the
 // workspace when the player actually stays within the comfort zone.
 function giveRoom(p,now,x,y,d,call,free){
  if(p.group||call||d>=p.stopRange-.24)p.crowdedAt=null
  else p.crowdedAt??=now
  if(p.crowdedAt!=null&&now-p.crowdedAt>.96&&p.mode!=='space'){
   const angle=d>.01?Math.atan2(p.y-y,p.x-x):p.a
   for(const offset of [0,1,-1,1.55,-1.55]){
    const u=x+p.comfort*Math.cos(angle+offset),v=y+p.comfort*Math.sin(angle+offset)
    if(!free(u,v))continue
    p.mode='space';p.gx=u;p.gy=v;p.faceFriend=null;p.route=null;p.planAt=now;return true
   }
  }
  return false
 }
 function mourn(p,now,x,y,d,call,free){
  if(p.mode!=='rest'||call||typeof trail==='undefined')return false
  const b=trail.noticeBody?.(p,now)
  if(!b)return false
  p.aim=Math.atan2(b.y-p.y,b.x-p.x);p.attention='watch';p.wait=now+1.6
  const gap=.5+.55*(p.scale+b.scale)
  const u=b.x-gap*Math.cos(p.aim),v=b.y-gap*Math.sin(p.aim)
  if(p.type===b.type&&free(u,v)){
   p.mode='browse';p.gx=u;p.gy=v;p.faceFriend=p.aim;p.planAt=now;p.sniffBody=now+9
  }
  return true
 }
 function pastime(p,now,x,y,d,call,free,engage){
  const pack=p.group
  if(p.mode!=='rest'||now<p.wait||call)return true
  if(!pack&&visit(p,x,y,free))return true
  p.wait=now+2+5*sample(p)
  if(sample(p)<.26){
   // Only the head rig reacts to a nearby walker.
   p.attention='watch';p.idle=now
   p.aim=p.a+sample(p)*1.8-.9
   return true
  }
  // Investigate a patch anchored to the animal's own location.
  for(let j=0;j<5;j++){
   const a=p.a+(sample(p)-.5)*4.7,r=.8+sample(p)*(pack?2.3:p.traits.range)
   const u=p.x+Math.cos(a)*r,v=p.y+Math.sin(a)*r
   if(!pack&&(Math.hypot(u-x,v-y)<p.stopRange||Math.hypot(u-x,v-y)>engage-.7))continue
   if(!free(u,v))continue
   p.gx=u;p.gy=v;p.mode='browse';p.planAt=now;break
  }
  return true
 }
 // Every tame animal keeps an eye out for a hunter, wherever it is going.
 // One look about every second, and after a fright its nerves hold a while.
 function alert(p,now,mesh){
  if(p.fright&&now<p.fright.end)return true
  if(now<(p.lookAt??0)&&now>(p.lookAt??0)-9||!mesh?.wildDanger||p.air||p.aquatic||p.type==null)return false
  p.lookAt=now+.8+.5*mixSeed(p.id||p.index||0,7)
  const at=mesh.wildDanger(p.x,p.y,p.type,p.scale)
  if(!at)return false
  const [u,v,gap]=new Float64Array(mesh.memory.buffer,at,3),dir=Math.atan2(p.y-v,p.x-u)
  p.lookAt=now+12
  p.fright={dir,x:p.x+16*Math.cos(dir),y:p.y+16*Math.sin(dir),end:now+(gap<9?4.5:3),severity:2,kick:0}
  return true
 }
 // The whole list with its weights, for things.mind.
 function wants(p,now){
  const rows=globalThis.urges?.wants(p)||[],add=(name,weight,now)=>{if(weight>0)rows.push({name,weight,now})}
  add('Run from danger',p.fright&&now<p.fright.end?1:0,p.mode==='flee')
  add('Come when called',p.mode==='called'||p.mode==='come'?.9:0,true)
  add('Eat',.7*(p.hunger||0),p.graze>.5&&!p.sipping)
  add('Drink',.8*(p.thirst||0),!!p.waterStop)
  add('Keep up with you',p.mode==='follow'?.6:.1,p.mode==='follow')
  add('Look around',.2,p.mode==='browse');add('Rest',.15,p.mode==='rest')
  if(p.journey||p.mode==='sent')for(const r of rows)r.now=r.name==='Go home'||r.name==='Go there'
  return rows
 }
 // Game pacing in metres per second. Retain individual variation within a species.
 function escapePace(p){
  return (p.traits.pace??(p.air?5.1:p.aquatic?3.1:Math.min(5.25,1.2+p.scale*3.25)))*(.93+.14*p.temper)
 }
 // Aim for the open side of a predicted crossing. Do not change
 // the actual destination or steer away from someone behind us.
 function avoid(p,angle){
  if(!neighbourhood?.size||p.group||p.air||p.aquatic)return angle
  const c=Math.cos(angle),s=Math.sin(angle),i=Math.floor(p.x/4),j=Math.floor(p.y/4)
  let bias=0
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
   const list=neighbourhood.get(u+','+v)
   if(!list)continue
   for(const q of list){
    if(q.id===p.id||q.air||q.aquatic||Math.abs((p.floor??0)-(q.floor??0))>1.6)continue
    const x=q.x-p.x,y=q.y-p.y,ahead=x*c+y*s
    const r=Math.min(3.2,1.03+.49*(p.scale+q.scale)),reach=Math.min(4,r+.67+.38*p.pace)
    if(ahead<=0||ahead>=reach)continue
    const lateral=y*c-x*s+.31*(q.pace||0)*Math.sin(q.a-angle)
    if(Math.abs(lateral)>r)continue
    bias+=(lateral<-.08?1:-1)*(1-Math.abs(lateral)/r)*Math.min(1,(reach-ahead)*.87)
   }
  }
  return angle+Math.max(-1,Math.min(1,bias))
 }
 function move(p,now,x,y,dt,call,free){
  if(!dt)return 0
  const rx=p.x-x,ry=p.y-y,d=Math.sqrt(rx*rx+ry*ry)
  if(p.fright&&now<p.fright.end){
   const q=p.fright
   if(q.rush&&now>=(q.change||0)){
    q.change=now+.72+(p.temper??.5)*.48
    q.side=q.side?-q.side:(p.temper>.5?1:-1)
    const a=q.dir+q.side*(.32+.32*(p.temper??.5))
    q.x=p.x+Math.cos(a)*12;q.y=p.y+Math.sin(a)*12;p.planAt=now
   }
   p.gx=q.x;p.gy=q.y;p.mode='flee';p.weave=0
   if(q.kick>0){
    const k=Math.min(dt,q.kick)*q.kick*14,u=p.x+Math.cos(q.dir)*k,v=p.y+Math.sin(q.dir)*k
    if(free(u,v)){p.x=u;p.y=v}
    q.kick-=dt
   }
  }else{
   if(p.mode==='flee'){p.fright=null;rest(p,now);p.wait=now+.48;p.eyes=now+.38}
   if(!call&&p.shakenUntil&&(now<p.shakenUntil||p.hunger<.3&&now<p.shakenUntil+16)){
    p.gx=p.x;p.gy=p.y;p.wait=now+.5
   }else plan(p,now,x,y,d,call,free)
  }
  const returning=p.mode==='follow'||p.mode==='come'||p.mode==='snack'
  const dx=p.gx-p.x,dy=p.gy-p.y,r=Math.sqrt(dx*dx+dy*dy)
  let left=r-(returning?p.stop:0)
  if(p.bypass&&(p.mode!=='called'||p.stuck>.09||Math.hypot(p.bypass[0]-p.x,p.bypass[1]-p.y)<1.4))p.bypass=null
  const via=p.bypass||navigate(p,now,free,dx,dy,r,left)
  if(via)left=Math.hypot(via[0]-p.x,via[1]-p.y)+(p.group?5:.35)
  if(p.mode!=='rest'&&(left<.14||returning&&p.mode!=='snack'&&d<=p.stopRange+(p.group?.8:.17))){
   const look=p.mode==='come'||p.mode==='called'
   rest(p,now)
   if(look)p.aim=Math.atan2(y-p.y,x-p.x)
  }
  const idle=p.mode==='rest',whistled=p.mode==='called'||p.mode==='come'
  const face=idle?p.aim:via?Math.atan2(via[1]-p.y,via[0]-p.x):Math.atan2(dy,dx)+p.weave
  const delta=turn((idle?face:avoid(p,face))-p.a)
  const fleeing=p.mode==='flee'
  const turnLimit=returning&&!p.group&&d>p.comfort+1?7.6:fleeing?(5.65-.88*Math.min(2,p.scale))/(1+.09*p.pace):idle?1.48:(p.type===1||p.type===7?3.55:4.4)+p.temper*1.42
  const angular=Math.max(-turnLimit,Math.min(turnLimit,delta*(idle?3.6:7.8)))
  const change=(fleeing?22:idle?7.4:24)*dt
  p.yawRate+=Math.max(-change,Math.min(change,angular-p.yawRate))
  p.a=turn(p.a+p.yawRate*dt)
  const doze=idle&&!p.sipping&&!call&&!p.air&&!p.aquatic&&now-p.idle>2.8&&p.attention!=='inspect'
  p.doze=(p.doze||0)+(+doze-(p.doze||0))*Math.min(1,dt*(doze?1.6:5.1))
  const speed=idle||p.mode==='called'&&now<p.response?0:fleeing?escapePace(p)*(.66+.34*Math.min(1,(p.fright.end-now)/1.4)):whistled?10.6+p.temper*1.2:p.mode==='sent'?p.trot:(p.mode==='browse'||p.mode==='space')?p.amble*(p.waterStop?1+2.6*Math.max(0,Math.min(1,(p.thirst-.4)/.3)):1):
   p.trot+(p.run-p.trot)*Math.min(1,Math.max(0,(left-1.4)/3.4))
  // Faster players can leave a large gap. Accelerate only during pursuit,
  // without coupling nearby animals to the player's speed or heading.
  const gap=p.group?(d-zoc)/8:(d-p.comfort-1)/4
  const catchup=returning?Math.min(1,Math.max(0,gap)):0
  const brake=Math.sqrt(2*(10+7*catchup)*Math.max(0,left))
  const desired=Math.min(speed+6*catchup,brake,via&&!p.group?3.3:Infinity)*Math.max(0,1-Math.abs(delta)*.61)
  p.pace+=Math.max(-14*dt,Math.min((fleeing?6.5+.4*speed:9+p.temper*3+7*catchup)*dt,desired-p.pace))
  const stride=Math.min(p.pace*dt,idle?dt*1.1:Math.max(0,left))
  let walked=0
  if(stride>.00001){
   const dx=Math.cos(p.a)*stride,dy=Math.sin(p.a)*stride
   let u=p.x+dx,v=p.y+dy
   // Sweep both axes at a cell corner. Endpoint tests alone can cut
   // through a solid corner even at normal walking speed.
   const corner=Math.floor(u)!==Math.floor(p.x)&&Math.floor(v)!==Math.floor(p.y)
   if(!free(u,v)||corner&&(!free(u,p.y)||!free(p.x,v))){
    if(Math.abs(dx)>.001&&free(u,p.y))v=p.y
    else if(Math.abs(dy)>.001&&free(p.x,v))u=p.x
    else u=p.x,v=p.y
   }
   walked=Math.sqrt((u-p.x)**2+(v-p.y)**2)
   p.x=u;p.y=v
  }
  if(stride>.002&&walked<stride*.15)p.stuck+=dt
  else p.stuck=0
  if(p.stuck>.085)p.planAt=now
  if(p.stuck>.32&&!via&&!fleeing){
   // Try walking round the corner, never warp through a wall.
   const side=p.temper>.5?1:-1
   for(const j of [side,-side,1.6*side,-1.6*side]){
    const u=p.x+2.7*Math.cos(p.a+j*1.55),v=p.y+2.7*Math.sin(p.a+j*1.55)
    if(free(u,v)){p.mode='browse';p.gx=u;p.gy=v;p.eyes=now+1.1;break}
   }
   p.stuck=0
  }
  if(!p.group||idle){
   const pause=now-p.idle
   const eating=idle&&!call&&p.attention==='treat'&&offer===p.traits.snack
   const graze=p.sipping&&idle||eating||idle&&!call&&pause>.45&&pause<3.7+p.curiosity*1.5&&(p.attention==='inspect'||p.attention==='sniff')
   // A head dip to sniff is not a meal. Eating progressively suppresses interest.
   const forage=!p.sipping&&graze&&p.attention!=='sniff'&&['graze','browse','forage','nectar','filter'].includes(p.traits.activity)
   if(dt>0&&(eating||forage))p.lastMeal=now
   // A pet left in a field takes a mouthful of what grows under its nose.
   if(forage&&p.graze>.8&&p.hunger>.12&&now>=(p.biteAt||0)){
    p.biteAt=now+2.4
    if(globalThis.farmland?.graze?.(p.x+Math.cos(p.a)*.62*p.scale,p.y+Math.sin(p.a)*.62*p.scale))p.hunger=Math.max(0,p.hunger-.16)
   }
   p.hunger=Math.min(1,Math.max(0,p.hunger+dt*(eating?-.29:forage?-.023:.0038)))
   p.graze+=((graze?1:0)-p.graze)*(1-Math.exp(-dt*(graze?2.45:5.2)))
   const gaze=(idle?.147:.031)*Math.sin(now*(1.12+p.curiosity)+p.temper*19)+p.yawRate*.054
   p.glance+=(Math.max(-.245,Math.min(.245,gaze))-p.glance)*Math.min(1,dt*6)
  }else{p.graze*=Math.max(0,1-dt*6);p.glance*=Math.max(0,1-dt*5)}
  return walked
 }
 // On slower frames use multiple short steering steps to turn and brake,
 // without letting a stutter push a fast animal through the next wall.
 function advance(p,now,x,y,dt,call,free){
  if(!dt)return 0
  if(p.gateExit){
   const door=p.gateExit,dx=door.x-p.x,dy=door.y-p.y,d=Math.hypot(dx,dy)
   const angle=turn(Math.atan2(dy,dx)-p.a)
   p.a+=Math.max(-5*dt,Math.min(5*dt,angle))
   door.size=Math.min(p.scale,door.size+.8*dt)
   const step=Math.min(d,dt*2.2*Math.max(0,1-Math.abs(angle)*.5))
   if(d>.04){
    const x1=p.x+dx*step/d,y1=p.y+dy*step/d
    if(free(x1,y1)){p.x=x1;p.y=y1;return step}
   }
   delete p.gateExit
   p.aim=p.a;p.gx=p.x;p.gy=p.y;p.eyes=now
  }
  const count=Math.ceil(dt/.048),sub=dt/count
  let distance=0
  for(let i=count-1;i>=0;i--)distance+=move(p,now-i*sub,x,y,sub,call,free)
  // Apply actual contact once per frame, never once per steering substep.
  if(touch&&p.mode!=='flee'&&!p.air&&!p.aquatic&&Math.abs(p.x-x)<2&&Math.abs(p.y-y)<2)touch(p,free)
  return distance
 }
 function animate(p,dt,walked,far){
  const speed=walked/Math.max(.001,dt)
  p.motion+=(Math.min(1,speed/Math.max(.32,p.scale*.91))-p.motion)*(1-Math.exp(-dt*9))
  // Distance, not the player's stride clock, drives the feet.
  // Interpolate the stride between sparse behavior decisions.
  p.phase+=p.air||p.aquatic?dt*(.88+.36*p.motion):Math.min(dt*5.6,walked*2.18/Math.max(.28,p.scale))
 }
 return {begin,init,profile,alert,wants,escapePace,move:advance,animate,setZoc,get zoc(){return zoc},recoveryDistance}
})()
// The deterministic herd index identifies a single animal across saves,
// even when hundreds of members have the same species.
const herd=(()=>{
 // Creatures live by their own clock (living-clock.js), the player by s.time.
 const alive=()=>globalThis.livingClock?.now()??s.time
 const sizes=[0,100,300,500],key='perigee.herd.v1'
 const mixTypes=[101,104,3,100,0,123,108,113,103,8,111,112,4,107,6,118,119,135,105,102,120,121,109,7,116,124,132,122,110,106,136,9,125,114,5,117,115,2,126,1]
 const released=new Set()
 let count=0,kind=-1,animals=[],inZoo=false,marching=false,pending,remaining=0
 try{
  const v=JSON.parse((globalThis.worldVault||localStorage).getItem(key))
  if(v&&sizes.includes(v.count)){count=v.count;inZoo=!!(count&&v.inZoo);pending=v.trip}
  if((inZoo||pending)&&Array.isArray(v.released))
   for(const i of v.released)if(Number.isInteger(i)&&i>=0&&i<count)released.add(i)
  if(v&&Number.isInteger(v.kind)&&species[v.kind])kind=v.kind
 }catch{}
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
 function animal(i,choice){
  const type=choice<0?mixTypes[i%mixTypes.length]:choice
  const seed=(i*.754877666+.39)%1,angle=wrap(i*2.399963+.73)
  const scale=Math.min(1.33,lifeProfiles[type].tame)*(.83+.175*seed)
  return {id:0,index:i,type,scale,color:i%6,phase:seed*17,motion:0,seed,angle,group:true,stuck:0}
 }
 function save(){
  const trip=marching?animals.map(r=>r.journey?park.checkpoint(r):null):undefined
  try{(globalThis.worldVault||localStorage).setItem(key,JSON.stringify({count,kind,inZoo,trip,released:released.size?[...released]:undefined}))}catch{notify('Herd progress could not be saved')}
 }
 function set(n,t){
  if(!sizes.includes(n)||!(t===-1||Number.isInteger(t)&&species[t]))return
  if(s.riding?.animal.group)companions.dismount(true)
  if(t!==kind||marching||inZoo){animals.forEach(r=>globalThis.urges?.done(r));animals=[]}
  released.clear()
  count=n;kind=t;inZoo=marching=false;animals.length=Math.min(animals.length,count)
  save()
 }
 function bring(){
  if(s.riding?.animal.group)companions.dismount(true)
  animals.forEach(r=>globalThis.urges?.done(r))
  inZoo=marching=false;animals=[];released.clear();save()
 }
 function beginTrip(saved){
  let left=0
  for(const [house,indices] of plan(count,kind)){
   for(const [slot,i] of indices.entries()){
    const r=animals[i]??(animals[i]=animal(i,kind))
    r.penSlot=slot;r.penCount=indices.length
    if(saved){
     if(released.has(i))continue
     if(saved[i]===null){r.house=house;continue}
     if(!park.resume(r,saved[i])){animals=[];released.clear();inZoo=false;return 0}
    }else if(r.house==null&&!r.journey){
     if(!Number.isFinite(r.x))continue
     park.depart(r,house,r.floor??r.visualZ??s.feet)
     released.delete(i)
    }
    if(r.journey){left++;if(!globalThis.urges?.top(r))globalThis.urges?.add(r,{go:'home'})}
   }
  }
  remaining=left;marching=left>0;inZoo=!marching&&count>released.size
  return left
 }
 function resume(){
  if(inZoo)beginTrip(Array(count).fill(null))
  else if(Array.isArray(pending)&&pending.length===count&&count)beginTrip(pending)
  else released.clear()
  pending=null
 }
 function depart(mesh,x,y){
  if(!count||(inZoo||marching)&&!released.size)return 0
  move(mesh,x,y,0,false,null,r=>{
   // Separation can move the animal off a deck after its last rendered pose.
   r.floor=mesh.footing(r.x,r.y,(r.floor??s.feet??mesh.elevation(x,y))+.82)
  })
  const n=beginTrip()
  save()
  return n
 }
 function advance(mesh,time,dt){
  let left=0
  for(const r of animals)if(r.journey&&!park.walk(r,mesh,time,dt))left++
  remaining=left
  if(!left){marching=false;inZoo=count>released.size;save()}
  return left
 }
 function parade(x,y,time,push,range=125){
  for(const r of animals){
   if(r.house!=null)park.pose(r,time)
   if((r.house!=null||r.journey)&&Math.abs(r.x-x)<range&&Math.abs(r.y-y)<range)push(r,-1)
  }
 }
 function release(r){
  if(!r?.group||r.house==null||animals[r.index]!==r)return false
  released.add(r.index)
  delete r.house
  r.key=null;r.leaveGate=true
  if(released.size===count){inZoo=false;released.clear()}
  save()
  return true
 }
 const following=()=>marching||inZoo?released.size:count
 function squad(){
  const ids=inZoo||marching?[...released]:Array.from({length:count},(_,i)=>i)
  return ids.map(i=>{const {type,scale}=animal(i,kind);return {type,scale,name:species[type]}})
 }
 // Rebuild stable house slots from the herd kind and original count.
 // Releasing a member never changes another animal’s index.
 const plans=new Map()
 function plan(n,choice){
  const key=n+':'+choice
  let layout=plans.get(key)
  if(layout)return layout
  layout=new Map()
  for(let i=0;i<n;i++){
   const type=choice<0?mixTypes[i%mixTypes.length]:choice
   const house=park.homeFor(type)
   if(house==null)continue
   if(!layout.has(house))layout.set(house,[])
   layout.get(house).push(i)
  }
  if(plans.size>=16)plans.delete(plans.keys().next().value)
  plans.set(key,layout)
  return layout
 }
 function span(i){return inZoo||marching?plan(count,kind).get(i)?.length||0:0}
 function members(i){
  if(!span(i))return []
  return plan(count,kind).get(i).filter(n=>!released.has(n)).map(n=>animals[n])
 }
 function reserved(i){return released.size?members(i).length:span(i)}
 function occupancy(i){return marching?members(i).filter(r=>r.house!=null).length:reserved(i)}
 function exhibit(x,y,time,push,range=37,n=count,choice=kind,owner=-1,packed){
  if(Math.abs(x-280)>range+91||Math.abs(y)>range+101)return
  for(const [house,indices] of plan(n,choice)){
   const [a,b]=park.center(house)
   if(Math.hypot(a-x,b-y)>range)continue
   for(const [slot,i] of indices.entries()){
    if(packed?packed[i+1]!==1:owner===-1&&released.has(i))continue
    const r=owner===-1?animals[i]:Object.assign(animal(i,choice),{house,penSlot:slot,penCount:indices.length})
    if(r?.house!=null)push(park.pose(r,time),owner)
   }
  }
 }
 // 128 cells per axis span more than the entire follower neighbourhood.
 // Only reset occupied buckets, with no per-frame map or list allocation.
 const grid=new Int16Array(128*128),used=new Uint16Array(500)
 let usedCount=0
 const bucket=(x,y)=>(x&127)+((y&127)<<7)
 function move(mesh,x,y,dt,reset,call,push){
  if(!count)return
  const floor=Number.isFinite(s.feet)?s.feet:mesh.elevation(x,y)
  // Who is taking the step. One already against something may leave it.
  let mover=null
  function free(u,w){
   // From its own ground, which on a hillside is not the player's.
   const z=mover?.floor==null?floor:mesh.footing(u,w,mover.floor+.82)
   if(mesh.solidStep?.(mover?.x??u,mover?.y??w,u,w,z,.21))return false
   if(!mesh.modified(Math.floor(u),Math.floor(w)))return true
   return mesh.elevation(u,w)<floor+1.25&&mesh.ceiling(u,w,floor)>=9999
  }
  const offset=typeof pilotId==='string'?parseInt(pilotId.slice(0,4),16)*.000096:0
  while(usedCount)grid[used[--usedCount]]=0
  for(let i=0;i<count;i++){
   const p=animals[i]??(animals[i]=animal(i,kind))
   if(p.down||p.house!=null||p.journey||s.riding?.animal===p)continue
   const leaving=p.leaveGate
   if(leaving){
    p.leaveGate=false
    animalMotion.init(p,0x357901+i,alive(),1.4+1.15*p.scale,0)
   }
   const r=Math.sqrt(39+i*1.23)
   // Distribution is only used for arrival in a new area or a whistle.
   // It is never recomputed from a moving formation.
   const place=(u,v,b,k)=>{
    for(let j=0;j<24;j++){
     const a=b+(j%2?1:-1)*Math.ceil(j/2)*.26,t=k+(j>11?j-11:0)
     const gx=u+Math.sin(a)*t,gy=v+Math.cos(a)*t
     if(free(gx,gy)&&!mesh.solidHit?.(gx,gy,floor,Math.min(.35,.29*p.scale),0))return [gx,gy]
    }
    return [u+Math.sin(b)*k,v+Math.cos(b)*k]
   }
   if(reset&&!leaving||p.x==null||(p.x-x)**2+(p.y-y)**2>animalMotion.recoveryDistance**2&&!globalThis.urges?.top(p)){
    delete p.gateExit
    p.floor=undefined;p.visualZ=undefined
    const a=s.yaw+Math.PI+wrap(p.angle+offset)*(s.tracking?.45:.83)
    ;[p.x,p.y]=place(x,y,a,r)
    p.a=Math.atan2(y-p.y,x-p.x)+p.seed-.5
    animalMotion.init(p,0x357901+i,alive(),p.type===1?4.1:1.4+1.15*p.scale,Math.max(0,r-5.3)*(.7+.36*p.seed))
   }
   if(call&&call!==p.whistle){
    ;[p.meetX,p.meetY]=place(call.x,call.y,call.angle+wrap(p.angle+offset)*.452,Math.sqrt(7.5+i*2.39))
   }
   const prevX=p.x,prevY=p.y
   mover=p;if(dt)animalMotion.alert(p,alive(),mesh)
   animalMotion.move(p,alive(),x,y,dt,call,free)
   // Local separation. Only check nearby animals, even with 500 followers.
   const col=Math.floor(p.x/1.7),row=Math.floor(p.y/1.7)
   let ax=0,ay=0,pass=0
   const fx=p.pace>.32?Math.cos(p.a):0,fy=p.pace>.32?Math.sin(p.a):0
   for(let l=col-1;l<=col+1;l++)for(let m=row-1;m<=row+1;m++){
    let index=grid[bucket(l,m)]
    while(index){
     const other=animals[index-1]
     index=other.next
     const dx=p.x-other.x,dy=p.y-other.y,d2=dx*dx+dy*dy
     const gap=.48+.42*(p.scale+other.scale)
     if(p.pace>.32&&d2<3.5&&d2>.04){
      const ahead=-dx*fx-dy*fy,side=dx*fy-dy*fx
      if(ahead>.12&&Math.abs(side)<gap)pass+=(side>0?-1:1)*(gap-Math.abs(side))*.37
     }
     if(d2>=gap*gap)continue
     const d=Math.sqrt(d2)||.001,k=(gap-d)/d
     const own=things.mass('animal',p),share=own/(own+things.mass('animal',other))
     const push=Math.min(share,dt*4/Math.max(.01,gap-d))*k
     const u=other.x-dx*push,v=other.y-dy*push
     if(free(u,v)){
      other.x=u;other.y=v;ax+=dx*(k-push);ay+=dy*(k-push)
     }else{ax+=dx*k;ay+=dy*k}
    }
   }
   p.weave+=(Math.max(-.52,Math.min(.52,pass))-p.weave)*Math.min(1,dt*5)
   if(!p.gateExit&&(ax||ay)){
    const k=Math.min(dt*9,1,dt*2.5/Math.hypot(ax,ay))
    if(free(p.x+ax*k,p.y+ay*k)){p.x+=ax*k;p.y+=ay*k}
   }
   const rx=p.x-x,ry=p.y-y
   const cell=bucket(Math.floor(p.x/1.7),Math.floor(p.y/1.7))
   p.next=grid[cell]
   if(!p.next)used[usedCount++]=cell
   grid[cell]=i+1
   animalMotion.animate(p,dt,Math.sqrt((p.x-prevX)**2+(p.y-prevY)**2),(rx*rx+ry*ry)>256)
   push(p,-1)
   mover=null
  }
 }
 // One 32-bit word per follower: two signed offsets at 1/16 m, yaw and gait.
 function packet(){
  if(inZoo&&!released.size)return [kind,count]
  if(!count||!s.walk||s.body!==0||animals.length!==count)return []
  const [x,y]=alpine.local(s),clip=v=>Math.max(0,Math.min(2047,1024+Math.round(v*16)))
  const data=[kind]
  for(const p of animals){
   // A walker can leave the close-range packet. Keep the index reserved
   // without pinning a phantom animal at the edge of the player's grid.
   // 1 is outside the window for a real encoded offset (strictly
   // under 64 m on both axes). It identifies a settled remote member.
   if(p.house!=null){data.push(1);continue}
   if(!Number.isFinite(p.x)||Math.max(Math.abs(p.x-x),Math.abs(p.y-y))>=63.96)data.push(0)
   else data.push((clip(p.x-x)|clip(p.y-y)<<11|(Math.round(p.a*128/Math.PI)&255)<<22|Math.round(3*p.motion)<<30)>>>0)
  }
  return data
 }
 function remote(peer,index,t,push,x,y,localTime){
  const data=peer.a[18],old=peer.from[18]
  if(!data?.length)return
  if(data.length===2)return exhibit(x,y,park.clock(s),push,37,data[1],data[0],index)
  if(data.indexOf(1,1)>0)exhibit(x,y,park.clock(s),push,37,data.length-1,data[0],index,data)
  const [u,v]=alpine.local({lon:peer.a[2],lat:peer.a[1]})
  if(Math.hypot(u-x,v-y)>130)return
  const [e,n]=alpine.local({lon:peer.from[2],lat:peer.from[1]})
  const blend=old?.[0]===data[0]&&Math.hypot(e-u,n-v)<45
  const cached=peer.group??(peer.group=[])
  for(let i=1;i<data.length;i++){
   if(data[i]<=1)continue
   const word=data[i],last=blend&&old[i]>1?old[i]:undefined,p=cached[i]??(cached[i]=animal(i-1,data[0]))
   p.x=u+((word&2047)-1024)/16;p.y=v+(((word>>>11)&2047)-1024)/16
   p.a=(word>>>22&255)*Math.PI/128;p.motion=(word>>>30)/3
   if(last!=null){
    p.x=mix(e+((last&2047)-1024)/16,p.x,t);p.y=mix(n+(((last>>>11)&2047)-1024)/16,p.y,t)
    p.a+=wrap((last>>>22&255)*Math.PI/128-p.a)*(1-t)
   }
   const dt=Math.max(0,Math.min(.3,localTime-(p.lastTime??localTime)))
   p.phase+=dt*(.26+3.6*p.motion+p.seed*.39)
   p.lastTime=localTime
   push(p,index)
  }
 }
 function survey(push){
  for(const r of animals)if(r&&r.house==null&&!r.journey&&Number.isFinite(r.x))push(r,-1)
 }
 return {survey,beginTrip:depart,advance,parade,resume,save,bring,release,members,span,reserved,get following(){return following()},get marching(){return marching},get onWay(){return marching?remaining:0},squad,exhibit,occupancy,get inZoo(){return inZoo},get count(){return count},get kind(){return kind},sizes,set,move,packet,remote}
})()
