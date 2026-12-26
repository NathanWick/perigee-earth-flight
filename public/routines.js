// People and self-driving cars that live by the clock. Where somebody is comes
// straight from the date: a day is a few trips, and every trip has a beginning
// and an estimated end. Nothing is simulated in between, so thousands of them
// cost next to nothing and fast-forward lands them in the right place. Only
// the few near the player are followed step by step. One that is touched wakes,
// weighs what matters now, and then finds its way back into its day.
// See docs/routines.md.
globalThis.routines=(()=>{
 const avenue=8.4,street=5.6,footAvenue=10.9,footStreet=8,laneAvenue=4.75,laneStreet=1.7
 const day=86400,dawn=4*3600,block=1800,near=220,seen=140,carsSeen=340
 const types={office:0,flats:1,hotel:2,rowhouse:3,house:4,shed:5,library:6,church:7,museum:8,school:9,hospital:10,market:11,garage:12,tower:13}
 const limit=(n,a,b)=>Math.max(a,Math.min(b,n)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
 // The same three numbers always give the same answer, 0 to 1.
 function dice(a,b,c){
  let h=Math.imul(a+1,0x9e3779b1)^Math.imul(b+7,0x85ebca6b)^Math.imul(c+3,0xc2b2ae35)
  h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39)
  return ((h^h>>>15)>>>0)/4294967296
 }
 // ------------------------------------------------------------ the city
 const food=[0,1,4,10,12] // cafe, grocer, restaurant, bakery, bar
 let lost=new Uint8Array(0),addresses=new Int32Array(0),city=null,mesh=null,lots=[],homes=[],works=[],meals=[],fun=[],bases=[],zones,offset=0,damage=-1
 function survey(m,c){
  const w=new Int32Array(m.memory.buffer),f=new Float32Array(m.memory.buffer),b=new Uint8Array(m.memory.buffer),size=m.metroLotSize()/4,start=m.metroLots()/4
  lots=[];homes=[];works=[];meals=[];fun=[];bases=[]
  zones=b.slice(m.metroBlocks(),m.metroBlocks()+c.columns*c.rows*4)
  for(let k=0;k<m.metroTotal();k++){
   const o=start+k*size,turn=w[o+11]&3,kind=w[o+11]>>>8&255,levels=w[o+11]>>>16&255
   const cos=[1,0,-1,0][turn],sin=[0,1,0,-1][turn],depth=f[o+3]/2,slide=f[o+7]
   const lot={k,kind,levels,turn,shops:w[o+12]&255,x:f[o],y:f[o+1],door:[f[o]+slide*cos+depth*sin,f[o+1]+slide*sin-depth*cos]}
   // The street or avenue its door opens on, and the side of it.
   const i=Math.floor((lot.x-c.west)/c.pitch[0]),j=Math.floor((lot.y-c.south)/c.pitch[1])
   lot.along=turn%2===0;lot.line=lot.along?j+(turn===2):i+(turn===1);lot.side=turn===0||turn===3?1:-1
   lots.push(lot)
   const {office,flats,hotel,rowhouse,house,shed,library,church,museum,school,hospital,market,garage,tower}=types
   const add=(list,n)=>{while(n-->0)list.push(k)}
   if(kind===flats)add(homes,Math.min(12,levels)*2)
   if(kind===hotel)add(homes,Math.min(14,levels)*2)
   if(kind===rowhouse||kind===house)add(homes,1)
   if(kind===office||kind===tower)add(works,levels*2)
   if([school,hospital,market,library].includes(kind))add(works,10)
   if(kind===shed||kind===museum||kind===church)add(works,3)
   if(lot.shops){
    // Two shops at most. Some of them serve food.
    lot.eats=[0,1].filter(side=>food.includes(m.metroShop(k,side)>>2))
    add(works,2);add(lot.eats.length?meals:fun,1)
   }
   if([library,museum,market,church].includes(kind))add(fun,8)
   if(kind===garage||kind===shed)add(bases,1)
  }
 }
 const pick=(list,a,b,c)=>{
  for(let i=0;i<6;i++){const k=list[Math.floor(dice(a,b,c+i*101)*list.length)];if(!lost[k])return k}
  return -1
 }
 // The closest of a few choices, because everyone here walks.
 function closest(list,from,tries,a,b,c){
  let best=-1,least=Infinity
  for(let i=0;i<tries;i++){
   const k=pick(list,a,b,c+i*17);if(k<0||k===from)continue
   const d=Math.abs(lots[k].x-lots[from].x)+Math.abs(lots[k].y-lots[from].y)
   if(d<least){least=d;best=k}
  }
  return best
 }
 // ------------------------------------------------------------ the days
 // A trip is a time to leave, a place to go and a reason.
 const lives=['worker','worker','worker','worker','worker','night','late','out','out','out']
 const life=i=>lives[Math.floor(dice(i,0,1)*lives.length)]
 // Where somebody lives and works, looked up once until a building falls.
 const kept=(i,n,find)=>{const k=addresses[2*i+n];return k?k-2:(addresses[2*i+n]=find()+2)-2}
 const homeOf=i=>kept(i,0,()=>pick(homes,i,0,2)),workOf=i=>kept(i,1,()=>closest(works,homeOf(i),7,i,0,40))
 function recount(){
  lost=Uint8Array.from(lots,q=>+!!(mesh.metroGone||mesh.metroLost)(q.k));addresses=new Int32Array(people*2)
 }
 function dayOf(i,d){
  const r=k=>dice(i,d+11,k),home=homeOf(i),kind=life(i),trips=[],hour=3600
  if(home<0)return {home,trips}
  const go=(at,to,why)=>{if(to>=0)trips.push({at:at*hour,to,why})}
  if(kind==='worker'){
   const work=workOf(i),weekend=(d%7+7)%7>4&&r(1)<.6
   if(!weekend&&work>=0){
    go(6.4+2.5*r(2),work,'work')
    if(r(3)<.6){const at=11.5+1.3*r(4);go(at,closest(meals,work,5,i,d,60),'lunch');go(at+.55+.4*r(5),work,'work')}
    const off=16+2.6*r(6)
    if(r(7)<.45){go(off,closest(r(8)<.5?meals:fun,work,5,i,d,70),r(8)<.5?'dinner':'fun');go(off+1+1.1*r(9),home,'home')}
    else go(off,home,'home')
    if(r(10)<.3){const at=19.5+1.4*r(11);go(at,closest(fun,home,3,i,d,80),'walk');go(at+.35,home,'home')}
    return {home,trips}
   }
  }
  if(kind==='night'){
   go(15+3*r(2),closest(fun,home,4,i,d,60),'fun');go(18+r(3),home,'home')
   const work=workOf(i)
  go(20.6+1.6*r(4),work,'work');if(work>=0){go(23.4+r(6),closest(meals,work,4,i,d,70),'lunch');go(24.2+r(6),work,'work')}
   go(26+1.4*r(5),home,'home')
   return {home,trips}
  }
  // A guest, a student or somebody retired: one errand after another.
  let at=kind==='late'?16+3*r(2):7.5+3*r(2),here=home
  const last=kind==='late'?25+2.2*r(3):18.5+4*r(3)
  for(let n=0;at<last&&n<16;n++){
   const eat=at>11.4&&at<13.6||at>17.5&&at<22,to=closest(eat?meals:fun,here,2,i,d,100+n*9)
   if(to<0)break
   go(at,to,eat?at>16?'dinner':'lunch':'fun');here=to
   at+=.18+.75*r(20+n)
  }
  go(Math.max(at,last),home,'home')
  return {home,trips}
 }
 // ----------------------------------------------------------- the streets
 const X=i=>city.west+i*city.pitch[0],Y=j=>city.south+j*city.pitch[1]
 const zone=(i,j)=>i<0||j<0||i>=city.columns||j>=city.rows?-1:zones[4*(i+city.columns*j)]
 const closedWest=(i,j)=>zone(i,j)>=0&&!!zones[4*(i+city.columns*j)+1],closedSouth=(i,j)=>zone(i,j)>=0&&!!zones[4*(i+city.columns*j)+2]
 const busy=z=>z>=0&&(z<3||z===7||z===8)
 const signals=(i,j)=>busy(zone(i-1,j-1))||busy(zone(i,j-1))||busy(zone(i-1,j))||busy(zone(i,j))
 // Half a minute each way, with a pause between. The lamps read this too.
 const cycle=60,open=26
 const phase=(t,across)=>((across?t-30:t)%cycle+cycle)%cycle
 const untilGreen=(t,across)=>{const p=phase(t,across);return p<open-3?0:cycle-p}
 const lamp=(t,across)=>{const p=phase(t,across);return p<open?0:p<open+3?1:2}
 const post=(lot,off)=>lot.along?[lot.door[0],Y(lot.line)+lot.side*off[1]]:[X(lot.line)+lot.side*off[0],lot.door[1]]
 // A leg is a list of straight or curved pieces with times. On each piece the
 // speed changes evenly, so any moment can be worked out directly.
 const leg=begin=>({pieces:[],end:begin,begin,box:[1e9,1e9,-1e9,-1e9],length:0})
 function piece(q,a,b,time,v,gain,bend,length=Math.hypot(b[0]-a[0],b[1]-a[1])){
  if(!(time>1e-6))return
  q.pieces.push({a,b,bend,t:q.end,time,v,gain,length,s:q.length});q.end+=time;q.length+=length
  for(const p of bend?[a,b,bend]:[a,b]){q.box[0]=Math.min(q.box[0],p[0]);q.box[1]=Math.min(q.box[1],p[1]);q.box[2]=Math.max(q.box[2],p[0]);q.box[3]=Math.max(q.box[3],p[1])}
 }
 const wait=(q,at,seconds)=>piece(q,at,at,seconds,0,0,null,0)
 function find(q,t){
  const l=q.pieces;let a=0,b=l.length-1
  while(a<b){const mid=a+b+1>>1;if(l[mid].t<=t)a=mid;else b=mid-1}
  return l[a]
 }
 const spot={x:0,y:0,yaw:0,speed:0,s:0,piece:null}
 function at(q,t,out=spot){
  const p=find(q,t),u=limit(t-p.t,0,p.time),k=p.length?limit((p.v*u+p.gain*u*u/2)/p.length,0,1):0
  let dx=p.b[0]-p.a[0],dy=p.b[1]-p.a[1]
  if(p.bend){
   const [a,c,b]=[p.a,p.bend,p.b],j=1-k
   out.x=j*j*a[0]+2*j*k*c[0]+k*k*b[0];out.y=j*j*a[1]+2*j*k*c[1]+k*k*b[1]
   dx=j*(c[0]-a[0])+k*(b[0]-c[0]);dy=j*(c[1]-a[1])+k*(b[1]-c[1])
  }else{out.x=p.a[0]+dx*k;out.y=p.a[1]+dy*k}
  if(dx||dy)out.yaw=Math.atan2(dx,dy)
  else{const l=q.pieces,i=l.indexOf(p),o=l[i-1]||l[i+1];if(o){const e=i?o.b:o.bend||o.b,f=i?o.bend||o.a:o.a;out.yaw=Math.atan2(e[0]-f[0],e[1]-f[1])}}
  out.speed=p.length?p.v+p.gain*u:0;out.s=p.s+k*p.length;out.piece=p
  return out
 }
 // The moment on this leg that lies closest to a place, not before `from`.
 const other={x:0,y:0}
 function closestMoment(q,x,y,from=q.begin){
  let best=Infinity,when=from
  const look=(a,b,n)=>{for(let i=0;i<=n;i++){const t=a+(b-a)*i/n,p=at(q,t,other),d=(p.x-x)**2+(p.y-y)**2;if(d<best-1e-9){best=d;when=t}}}
  for(const p of q.pieces)if(p.length&&p.t+p.time>=from)look(Math.max(from,p.t),p.t+p.time,Math.ceil(p.length/6)+1)
  const span=8;look(Math.max(q.begin,when-span),Math.min(q.end,when+span),32)
  return {t:when,d:Math.sqrt(best)}
 }
 // On foot: out of the door, along the pavement, over the crossings with the
 // lights and in at the other door.
 function walk(i,from,to,begin,pace){
  const q=leg(begin),A=lots[from],B=lots[to],mine=.9*dice(i,0,17)-.45,foot=[footAvenue+mine,footStreet+mine],a=post(A,foot),b=post(B,foot),points=[A.door,a]
  const between=(list,u,v)=>{const lo=Math.min(u,v),hi=Math.max(u,v),mid=(lo+hi)/2;let best=0,least=Infinity;for(let k=0;k<=list;k++){const w=list===city.columns?X(k):Y(k),d=w>=lo&&w<=hi?0:Math.min(Math.abs(w-lo),Math.abs(w-hi));if(d+1e-3*Math.abs(w-mid)*dice(i,k,5)<least){least=d+1e-3*Math.abs(w-mid)*dice(i,k,5);best=k}}return best}
  if(A.along!==B.along)points.push(A.along?[b[0],a[1]]:[a[0],b[1]])
  else if(Math.abs(A.along?a[1]-b[1]:a[0]-b[0])>.1){
   const side=dice(i,to,6)<.5?1:-1
   if(A.along){const x=X(between(city.columns,a[0],b[0]))+side*foot[0];points.push([x,a[1]],[x,b[1]])}
   else{const y=Y(between(city.rows,a[1],b[1]))+side*foot[1];points.push([a[0],y],[b[0],y])}
  }
  points.push(b,B.door)
  for(let k=1;k<points.length;k++){
   let [x,y]=points[k-1];const [u,v]=points[k],across=Math.abs(u-x)>Math.abs(v-y)
   const go=(e,f)=>{const d=Math.hypot(e-x,f-y);if(d>.01){piece(q,[x,y],[e,f],d/pace,pace,0);x=e;y=f}}
   if(k>1&&k<points.length-1){
    const line=across?Math.round((y-city.south)/city.pitch[1]):Math.round((x-city.west)/city.pitch[0])
    const n=across?city.columns:city.rows,base=across?X:Y,half=(across?avenue:street)+.5,p=across?x:y,r=across?u:v,way=Math.sign(r-p)
    for(let g=way>0?0:n;g>=0&&g<=n;g+=way||n+1){
     // They wait in a loose group behind the kerb, not all on one spot.
     let start=base(g)-way*half
     const back=1.6*dice(i,g,8);if((start-way*back-p)*way>0)start-=way*back
     if((start-p)*way<=0||(r-start)*way<=half)continue
     if(!(across?signals(g,line):signals(line,g)))continue
     go(across?start:x,across?y:start)
     const hold=untilGreen(q.end,across);if(hold)wait(q,[x,y],hold+dice(i,g,7)*1.5)
    }
   }
   go(u,v)
  }
  return q
 }
 // Behind the wheel nobody is needed. The door is on the right, so a car
 // always arrives on that side. The way there has the fewest crossings.
 const steps=[[0,1],[1,0],[0,-1],[-1,0]] // north, east, south, west
 const blocked=(i,j,d)=>{ // may a car leave crossing i,j in this direction?
  if(d===0)return j>=city.rows||closedWest(i,j)
  if(d===2)return j<=0||closedWest(i,j-1)
  if(d===1)return i>=city.columns||closedSouth(i,j)
  return i<=0||closedSouth(i-1,j)
 }
 const dirOf=lot=>lot.along?lot.side>0?3:1:lot.side>0?0:2
 const reached=[]
 function plan(i,A,B){
  const n=city.columns+1,rows=city.rows+1,da=dirOf(A),db=dirOf(B),a=post(A,[laneAvenue,laneStreet]),b=post(B,[laneAvenue,laneStreet])
  const cell=(p,lot,ahead)=>{ // the crossing ahead of, or behind, this kerb
   const u=(p[0]-city.west)/city.pitch[0],v=(p[1]-city.south)/city.pitch[1],[x,y]=steps[dirOf(lot)]
   return lot.along?[x*ahead>0?Math.ceil(u):Math.floor(u),lot.line]:[lot.line,y*ahead>0?Math.ceil(v):Math.floor(v)]
  }
  const same=A.along===B.along&&A.line===B.line&&da===db
  if(same&&(b[0]-a[0])*steps[da][0]+(b[1]-a[1])*steps[da][1]>12&&cell(a,A,1).join()===cell(b,B,1).join())return {a,b,nodes:[],da,db}
  const [si,sj]=cell(a,A,1),[ei,ej]=cell(b,B,-1),key=(x,y,d)=>(x+n*y)*4+d
  reached.length=n*rows*4;reached.fill(-1)
  const start=key(si,sj,da),goal=key(ei,ej,db);reached[start]=start
  // The last move must point the way the car will stand.
  let queue=[start],found=-1
  const bias=Math.floor(dice(i,A.k,B.k)*2)
  for(let h=0;h<queue.length&&found<0;h++){
   const c=queue[h],d=c&3,m=c>>2,x=m%n,y=(m-x)/n
   if(x===ei&&y===ej&&(d+2&3)!==db){found=c;break}
   for(const turn of bias?[0,1,3]:[0,3,1]){
    const e=d+turn&3
    if(blocked(x,y,e))continue
    const u=x+steps[e][0],v=y+steps[e][1]
    if(u<0||v<0||u>=n||v>=rows)continue
    const k=key(u,v,e);if(reached[k]>=0)continue
    reached[k]=c;queue.push(k)
   }
  }
  if(found<0)return null
  const nodes=[]
  for(let c=found;;c=reached[c]){const m=c>>2;nodes.unshift([m%n,(m-m%n)/n]);if(c===start)break}
  return {a,b,nodes,da,db}
 }
 const cruise=[11.5,8.6],bendSpeed=4.6,push=1.9,brake=2.4
 // One straight stretch from speed u to speed w, as fast as allowed between.
 function stretch(q,a,b,u,w,top){
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.01)return u
  w=Math.min(w,Math.sqrt(u*u+2*push*L))
  const need=u>w?(u*u-w*w)/(2*L):0
  if(need>=brake){piece(q,a,b,2*L/(u+w),u,-need,null,L);return w}
  const v=Math.min(top,Math.sqrt((2*push*brake*L+brake*u*u+push*w*w)/(push+brake)))
  const rise=Math.max(0,(v*v-u*u)/(2*push)),fall=Math.max(0,(v*v-w*w)/(2*brake)),flat=Math.max(0,L-rise-fall)
  const on=d=>[a[0]+(b[0]-a[0])*d/L,a[1]+(b[1]-a[1])*d/L]
  if(rise>.01)piece(q,a,on(rise),2*rise/(u+v),u,push,null,rise)
  if(flat>.01)piece(q,on(rise),on(rise+flat),flat/v,v,0,null,flat)
  if(fall>.01)piece(q,on(rise+flat),b,2*fall/(v+w),v,-brake,null,fall)
  return w
 }
 function drive(i,from,to,begin,out=false,into=false){
  const A=lots[from],B=lots[to],way=plan(i,A,B);if(!way)return null
  const q=leg(begin),lane=(d,[x,y])=>d===0?[X(x)+laneAvenue,0]:d===2?[X(x)-laneAvenue,0]:d===1?[0,Y(y)-laneStreet]:[0,Y(y)+laneStreet]
  let here=way.a,u=0,d=way.da
  // Out of a garage and into one the car crosses the pavement.
  if(out)[here,u]=[way.a,stretch(q,A.door,way.a,0,0,2.5)]
  const nodes=way.nodes
  for(let k=0;k<nodes.length;k++){
   const [x,y]=nodes[k],next=k+1<nodes.length?steps.findIndex(e=>e[0]===nodes[k+1][0]-x&&e[1]===nodes[k+1][1]-y):way.db
   const [sx,sy]=steps[d],across=d%2===1,c=[X(x),Y(y)],mine=lane(d,nodes[k]),turn=next-d&3,top=cruise[across?1:0]
   const stop=(across?avenue:street)+8.1,line=e=>across?[c[0]-sx*e,mine[1]]:[mine[0],c[1]-sy*e]
   const ahead=line(stop),room=(ahead[0]-here[0])*sx+(ahead[1]-here[1])*sy
   const lit=signals(x,y),slow=turn?bendSpeed:lit?top:6.5
   if(room>.5){
    // Would it be green on arrival? If not, stop at the line and wait.
    const keep=q.pieces.length,saved=[q.end,q.length,[...q.box]],was=u
    u=stretch(q,here,ahead,u,slow,top)
    const hold=lit?untilGreen(q.end,across):0
    if(hold){
     q.pieces.length=keep;[q.end,q.length,q.box]=saved
     stretch(q,here,ahead,was,0,top)
     const more=untilGreen(q.end,across);if(more)wait(q,ahead,more+.4+dice(i,k,8))
     u=0
    }
    here=ahead
   }
   if(turn){
    const theirs=lane(next,nodes[k]),corner=across?[theirs[0],mine[1]]:[mine[0],theirs[1]],[tx,ty]=steps[next],r=turn===1?4.6:6.5
    const p=[corner[0]-sx*r,corner[1]-sy*r],e=[corner[0]+tx*r,corner[1]+ty*r]
    if((p[0]-here[0])*sx+(p[1]-here[1])*sy>.01){u=stretch(q,here,p,u,bendSpeed,bendSpeed);here=p}
    const L=r*1.6232,w=Math.max(u,1.5),v=Math.min(bendSpeed,Math.sqrt(w*w+2*push*L))
    piece(q,here,e,2*L/(w+v),w,(v*v-w*w)/(2*L),corner,L);u=v;here=e
   }
   d=next
  }
  u=stretch(q,here,way.b,u,0,cruise[d%2])
  if(into)stretch(q,way.b,B.door,0,0,2.5)
  return q
 }
 // Half an hour of a car: out of a garage, a few passengers, into another one.
 const fares=['office workers','a hotel guest','somebody to lunch','a family','parcels','a student','a couple to dinner','nobody, the next stop is a pickup']
 const wakeful=[.1,.06,.05,.05,.08,.2,.5,.85,1,.9,.8,.85,.95,.9,.8,.85,.95,1,1,.9,.75,.6,.4,.2]
 function shift(i,b){
  const h=((b*block/3600)%24+24)%24
  if(!bases.length||dice(i,b,1)>wakeful[Math.floor(h)])return null
  const base=n=>pick(bases,i,n,2),est=(p,q)=>45+(Math.abs(lots[p].x-lots[q].x)+Math.abs(lots[p].y-lots[q].y))/5
  const from=base(b),to=base(b+1),end=(b+1)*block-60,trips=[]
  if(from<0||to<0)return null
  return {from,to,end,est,trips,begin:b*block+dice(i,b,3)*150}
 }
 function nextFare(i,b,run,n,t,here){
  if(n>14)return null
  const to=pick(dice(i,b,30+n)<.6?works:homes,i,b,50+n*13)
  if(to<0||to===here||t+run.est(here,to)+40+run.est(to,run.to)>run.end)return null
  return to
 }
 // ---------------------------------------------------------- everyone's now
 const people=3600,cars=300,total=people+cars
 const until=new Float64Array(total),box=new Float32Array(total*4),legs=Array(total).fill(null),state=Array(total).fill(null)
 let clock=0,cursor=0,left=total,ready=false,stats={worked:0}
 const awake=new Map() // the few that differ from their day
 function rest(i,end){until[i]=end;legs[i]=null}
 function start(i,q,info){
  legs[i]=q;until[i]=q.end;state[i]=info
  for(let k=0;k<4;k++)box[4*i+k]=q.box[k]
 }
 const paceOf=i=>1.12+.42*dice(i,0,9)
 const far=(a,b)=>a<0||b<0?0:Math.abs(lots[a].x-lots[b].x)+Math.abs(lots[a].y-lots[b].y)
 // What somebody does at this moment, worked out from the date alone.
 function person(i,t){
  const d=Math.floor((t-dawn)/day),base=d*day,{home,trips}=dayOf(i,d),pace=paceOf(i)
  if(home<0)return rest(i,(d+1)*day+dawn)
  let here=home,free=base+dawn
  for(const [n,trip] of trips.entries()){
   const next=base+trips[n+1]?.at
   // Long over, whatever the lights did: only where it led matters.
   const longest=far(here,trip.to)*2/pace+240
   if(t>next&&next>Math.max(base+trip.at,free+45)+longest){here=trip.to;free=next-longest/2;continue}
   const begin=Math.max(base+trip.at,free+45)
   if(t<begin){state[i]={here,why:'stay'};return rest(i,begin)}
   if(trip.to===here)continue
   const q=walk(i,here,trip.to,begin,pace)
   if(t<q.end)return start(i,q,{from:here,to:trip.to,why:trip.why,arrive:q.end})
   here=trip.to;free=q.end
  }
  state[i]={here,why:'stay'};rest(i,(d+1)*day+dawn)
 }
 function car(id,t){
  const i=id-people
  const b=Math.floor(t/block),run=shift(i,b)
  if(!run)return rest(id,(b+1)*block)
  let here=run.from,at=run.begin
  if(t<at)return rest(id,at)
  for(let n=0;;n++){
   const to=nextFare(i,b,run,n,at,here)??run.to,home=to===run.to&&nextFare(i,b,run,n,at,here)==null
   const q=to===here?null:drive(i,here,to,at,n===0,home)
   if(!q)return rest(id,Math.max(t+1,(b+1)*block))
   const stay=home?0:12+dice(i,b,70+n)*16
   if(stay)wait(q,q.pieces.at(-1).b,stay)
   if(t<q.end)return start(id,q,{from:here,to,why:home?'garage':'fare',load:fares[Math.floor(dice(i,b,90+n)*fares.length)],arrive:q.end-stay})
   if(home)return rest(id,(b+1)*block)
   here=to;at=q.end
  }
 }
 const work=i=>i<people?person(i,clock):car(i,clock)
 // Only the ones whose moment has come. A jump in time touches everyone, so
 // that work is spread over a few frames and the rest stay out of sight.
 function advance(budget=1.2){
  const t0=performance.now();let worked=0,turn=total
  while(turn-->0){
   const i=cursor;cursor=(cursor+1)%total
   if(clock>=until[i]||legs[i]&&clock<legs[i].begin||clock<(since[i]||0)){
    if(awake.has(i)&&awake.get(i).held)continue
    awake.delete(i);since[i]=clock;work(i);worked++
    if(!(worked&3)&&performance.now()-t0>budget)break
   }
  }
  left-=total-Math.max(0,turn);stats.worked=worked;ready||=left<=0
 }
 const since=new Float64Array(total)
 const current=i=>legs[i]&&clock<until[i]+(awake.get(i)?.late||0)&&clock>=legs[i].begin
 function touching(i,x,y,r){return x>box[4*i]-r&&x<box[4*i+2]+r&&y>box[4*i+1]-r&&y<box[4*i+3]+r}
 // -------------------------------------------------------------- the people
 const first='Ada Alma Amir Anton Aria Bela Bo Bruno Cass Celia Chen Clara Dana Dev Dora Eli Elsa Emil Esme Ezra Farah Felix Finn Gia Gus Hana Hugo Ida Ines Iris Jae Jonas Juno Kai Kira Lars Leila Leo Lina Luca Maja Marco Maya Milo Mina Nia Nico Nils Noor Omar Otis Pia Priya Quinn Rafa Remy Rosa Sami Sol Tara Theo Uma Vera Viggo Wen Yara Yusuf Zane Zoe'.split(' ')
 const last='Abbott Akana Barros Bell Berg Blum Castell Cho Conti Cruz Dahl Diaz Drake Eklund Ellis Farrow Fenn Fox Garza Glass Hale Hart Hoang Holm Imani Ito Jansen Joshi Kato Kemp Klein Lam Larsen Lund Marsh Mehta Moreau Nash Novak Okoye Olsen Park Petit Pike Quill Reyes Rhodes Sato Shaw Silva Stone Tan Thorne Usman Vance Vega Voss Ward Weiss Wilde Xu Yates Young Zeller'.split(' ')
 const jobs=['Works in an office','Lives in the flats','Works at the hotel','','','Works in the yard','Librarian','Keeps the church','Works at the museum','Teacher','Nurse','Sells at the market','Runs the garage','Works in the tower']
 const looks=[]
 function dress(){
  if(looks.length)return
  const skins=[0xf0bd98,0x8a5638,0xc68a5e,0xf6d2b4,0x5c3826,0xe0a878],hair=[0x2a2026,0x4b2f26,0x8a5a34,0xd9a441,0xaaa59b,0x7a3d1e],coat=[0x3b4350,0x7a8794,0x8c3f3a,0x3f6b50,0xc9b08a,0x24435f,0xe6dfd0,0x5b4a6b,0xb4793f,0x2f3438,0x6f8f9c,0xa3506a]
  const legs_=[0x2b2a33,0x34507e,0x4b4652,0x6b5a48,0x3b3f55],cuts=['short','bun','cropped','bob','swept','ponytail','curls','braids','bald','short','bob','swept'],hats=['none','none','none','cap','none','brim','none','none','knit','none','none','none']
  // Two people with the same coat never share a face.
  const her=['clear','soft','bright','soft','bright','clear'],him=['lean','calm','hearty','boyish','strong','square','weathered']
  for(let k=0;k<24;k++){
   const r=n=>dice(k,3,n),dark=k%3===1
   const height=.92+.16*r(2)
   const woman=['bun','bob','ponytail','braids'].includes(cuts[k%12])||cuts[k%12]==='curls'&&k<12
   looks.push([characters.outfit({face:woman?her[(k+(k/12|0))%6]:him[(k+(k/12|0)*3)%7],body:woman?'woman':'man',skin:skins[k%6],hair:hair[(k*5+1)%6],streak:hair[(k*5+1)%6],coat:coat[k%12],lining:0xe6dfd0,shirt:[0xf6f0e6,0xc8d6e0,0xe8d9c0][k%3],trousers:legs_[(k*3)%5],boots:dark?0x2a2026:0x4a2f26,trim:coat[(k+5)%12],
    cut:cuts[k%12],hat:hats[(k*7)%12],beard:cuts[k%12]==='cropped'||cuts[k%12]==='bald'?1:0,build:.25+.5*r(1),height,shoulders:.9+.2*r(3),belly:r(4)<.25?.5:0,hem:k%4===0?.36:.13,open:.2+.4*r(5),smile:.2+.5*r(6)}),height])
  }
 }
 const cards=new Map(),byId=new Map()
 const nameOf=k=>{const l=lots[k];return !l?'home':({0:'the office',1:'the flats',2:'the hotel',3:'a rowhouse',4:'a house',5:'the yard',6:'the library',7:'the church',8:'the museum',9:'the school',10:'the hospital',11:'the market',12:'the garage',13:'the tower'}[l.kind])}
 const shopOf=(i,k,eat)=>{const l=lots[k],side=dice(i,k,4)<.5?0:1,w=l?.shops?city.shopAt?.(k,eat&&!l.eats.includes(side)?1-side:side):'';return w||nameOf(k)}
 const purposes={work:'On the way to work',lunch:'Out for lunch',dinner:'Off to dinner',fun:'Out and about',walk:'Evening walk',home:'Heading home'}
 function profile(i){
  let p=cards.get(i)
  if(p)return p
  const home=lots[homeOf(i)],pickOf=(l,k)=>l[Math.floor(dice(i,0,k)*l.length)]
  // The home is the fixed address a person is known by, as for everyone.
  const x=Math.round(home.door[0]*100)/100+i/1e6,y=Math.round(home.door[1]*100)/100,kind=4
  dress()
  const [look,tall]=looks[Math.floor(dice(i,0,12)*looks.length)]
  p={id:[kind,x,y].join(':'),who:'city.'+i,routine:i,name:pickOf(first,10)+' '+pickOf(last,11),place:'Juniper City',kind,x,y,look,tall,brave:dice(i,0,13),key:1e6+i,gait:0,phase:0,facing:0,
   traits:{...characters.ordinary,walk:paceOf(i),run:3+dice(i,0,14),chatty:.25+.4*dice(i,0,15),rest:240,follows:dice(i,0,16)<.3},
   get title(){const s=state[i];return legs[i]?purposes[s.why]||'':''},
   get says(){
    const s=state[i]||{},w=workOf(i),job=life(i)==='out'?'I have the day to myself.':jobs[lots[w]?.kind]?jobs[lots[w].kind]+', a short walk from home.':'I work around the corner.'
    const by=s.arrive?' I should be there by '+hour(s.arrive+(awake.get(i)?.late||0))+'.':''
    return [({work:'On my way to work.',lunch:'Lunch at '+shopOf(i,s.to,true)+'.',dinner:'Dinner at '+shopOf(i,s.to,true)+'.',fun:'Just off to '+shopOf(i,s.to)+'.',walk:'Stretching my legs before bed.',home:'Heading home for today.'}[s.why]||'Nice day for a walk.')+by,job]
   }}
  // Characters are read by their fixed address, also by a hit that arrives late.
  cards.set(i,p);byId.set(p.id,Object.create(p,{x:{value:x},y:{value:y}}))
  return p
 }
 const hour=t=>{const n=((t%day)+day)%day,h=Math.floor(n/3600),m=Math.floor(n%3600/60);return (h+11)%12+1+':'+String(m).padStart(2,'0')+(h<12?' AM':' PM')}
 const waking=(i,why='')=>{let w=awake.get(i);if(!w)awake.set(i,w={late:0,why});return w}
 // The people in sight, for trail.js. It treats them as it treats anyone.
 // `held(id)` says who is busy with something else: their day waits for them.
 // Slow computers draw fewer of them.
 const slow=()=>typeof earthBoot!=='undefined'&&earthBoot.state?.level===2,listed=[]
 let folk=new Map()
 function crowd(x,y,ground,dt,held){
  listed.length=0
  if(!usable())return listed
  const next=new Map()
  for(let i=0;i<people;i++){
   const w=awake.get(i)
   if(w){
    const p=cards.get(i)
    w.held=!!p&&held(p.id)
    if(w.held)w.late+=dt*Math.max(1,rate())
    if(!w.held&&!current(i)){awake.delete(i);continue}
   }else if(!legs[i]||!touching(i,x,y,seen)||!current(i))continue
   const o=w?.held?null:at(legs[i],clock-(w?.late||0)),p=profile(i)
   if(o){p.x=o.x;p.y=o.y;p.speed=o.speed;p.facing=Math.PI/2-o.yaw;p.phase=o.s*4.25%(2*Math.PI);p.gait=Math.min(1,o.speed/2.45)}
   const d=Math.hypot(p.x-x,p.y-y);if(d>seen&&!w?.held)continue
   if(!folk.has(i)&&!w&&held(p.id))waking(i)
   p.far=d;listed.push(p)
  }
  const shown=slow()?12:22
  if(listed.length>shown){listed.sort((a,b)=>a.far-b.far);listed.length=shown}
  for(const p of listed){next.set(p.routine,p);p.z=ground(p.x,p.y)}
  folk=next
  return listed
 }
 // Near the player a person really walks, with everything in the way. The day
 // is where they are going. A delay is carried along until they arrive.
 const goal={x:0,y:0}
 function follow(o,item,dt,step){
  const i=item.routine,q=legs[i];if(!q||dt<=0)return 0
  let w=awake.get(i),t=clock-(w?.late||0),p=at(q,t),d=Math.hypot(p.x-o.x,p.y-o.y)
  if(d>1.6&&!(o.asked>clock-.3*rate()&&o.asked<=clock)){
   o.asked=clock
   // Somewhere else than planned: join the way again at the closest point.
   w=waking(i,'delayed');const m=closestMoment(q,o.x,o.y,Math.max(q.begin,t-240));w.late=clock-m.t;t=m.t;p=at(q,t)
   d=m.d
  }
  // Somebody else may already stand on the very spot.
  if(d<.95&&!p.speed&&at(q,t+1.2,goal).speed===0){o.speed=0;return 0}
  at(q,Math.min(q.end,t+.9+(o.stuck||0)),goal)
  const pace=Math.max(p.speed,item.traits.walk)*(d>.8?1.35:1.04),moved=step(o,goal.x,goal.y,pace,dt)
  if(moved<.05&&p.speed){o.stuck=(o.stuck||0)+dt;if(w)w.late+=dt*.5}
  else o.stuck=Math.max(0,(o.stuck||0)-dt)
  if(o.stuck>5)o.stuck=0
  return moved
 }
 // ---------------------------------------------------------------- the cars
 const paint=[0xe8eaec,0x1d2024,0x8b9399,0xa3272d,0x244a7c,0x5c6a72,0xc9ccce,0x35503f,0xd2b48c,0xe0a020],mix=[0,0,0,1,1,2,3,3,4,5,5,5,6,7]
 const shape=[]
 const auto=i=>{
  let c=cards.get(i)
  if(!c){
   const n=i-people,style=mix[Math.floor(dice(n,0,20)*mix.length)]
   const f=new Float32Array(mesh.memory.buffer,mesh.motorSpec(style),3),[half,wide,high]=f
   c={routine:i,style,half,wide,high,mass:motorcar.bodies[style].mass,colour:paint[Math.floor(dice(n,0,21)*paint.length)],trim:0x10000|Math.floor(dice(n,0,22)*65535),bent:0,condition:null,x:0,y:0,z:0,yaw:0,v:0,vx:0,vy:0,spin:0,drift:0,rate:1,plate:'J'+(100+n)}
   cards.set(i,c)
  }
  return c
 }
 const wrecked=c=>!!c.condition&&(!c.condition[1]||things.able('vehicle',c.condition).move<.55)
 // What a car weighs up once something concerns it. The strongest wins, and
 // most of the time that is simply its route.
 function wants(c){
  const w=awake.get(c.routine),list=[{name:c.why||'Follow the route',weight:.3,rate:1}]
  if(!w)return list
  if(w.late>1)list.push({name:'Make up for lost time',weight:.35,rate:1.15})
  if(c.alarm>0)list.push({name:'Get away from danger',weight:Math.min(.69,decide.weight('car',c.routine,'safety',.1)),rate:1.5})
  if(c.gap<1)list.push({name:'Give way',weight:.9,rate:c.gap})
  if(c.loose)list.push({name:'Regain control',weight:.95,rate:0})
  const tires=c.condition?.filter((n,i)=>i>1&&!n).length||0
  if(tires)list.push({name:'Limp along on '+(tires>1?tires+' flat tires':'a flat tire'),weight:.7,rate:.35})
  if(wrecked(c))list.push({name:'Broken down',weight:1,rate:0})
  return list.sort((a,b)=>b.weight-a.weight)
 }
 const driving=[]
 let nearCars=[]
 // Room ahead in the lane, 0 to 1. Whoever is beside or behind does not count.
 function clearance(c,things_){
  const sin=Math.sin(c.yaw),cos=Math.cos(c.yaw),reach=c.half+2.5+c.v*1.7;let free=1,by=null
  for(const o of things_){
   if(o===c||o.car&&o.car===c)continue
   const dx=o.x-c.x,dy=o.y-c.y;if(Math.abs(dx)+Math.abs(dy)>40)continue
   const f=dx*sin+dy*cos-(o.r||.4),l=Math.abs(dx*cos-dy*sin)-(o.w??o.r??.4)
   if(l>c.wide+.35||f>reach)continue
   // Two that came to the same place in the queue: the higher number waits.
   const stacked=o.car&&f<c.half*.5&&f>-c.half*3&&o.car.routine<c.routine&&Math.abs(wrap(o.car.yaw-c.yaw))<.3
   if(f<c.half*.5&&!stacked)continue
   // Two that wait for each other: the lower number goes first.
   if(o.car&&o.car.rate<.05&&c.routine<o.car.routine&&Math.abs(wrap(o.car.yaw-c.yaw))>.7)continue
   const n=limit((f-c.half-1.2)/Math.max(1.5,reach-c.half-1.2),0,1)
   if(n<free){free=n;by=o}
  }
  return [free,by]
 }
 // Is there a wall, a post or a parked car at either end?
 function solid(c,x,y,way=0){
  for(const e of way?[way]:[1,-1]){
   const u=x+Math.sin(c.yaw)*c.half*e,v=y+Math.cos(c.yaw)*c.half*e
   if(mesh.footing(u,v,c.z+.7)>c.z+.45||mesh.ceiling(u,v,c.z+.5)<c.z+1.3)return true
  }
  return false
 }
 // A car that was pushed off its line slides, stops and steers back.
 function slide(c,dt,ground){
  const sin=Math.sin(c.yaw),cos=Math.cos(c.yaw);let f=c.vx*sin+c.vy*cos,l=c.vx*cos-c.vy*sin
  const ease=(n,a)=>Math.sign(n)*Math.max(0,Math.abs(n)-a*dt)
  f=ease(f,5);l=ease(l,7);c.spin*=Math.exp(-dt*2.2);if(Math.abs(c.spin)<.03)c.spin=0
  c.vx=f*sin+l*cos;c.vy=f*cos-l*sin
  const x=c.x,y=c.y,u=x+c.vx*dt,v=y+c.vy*dt
  // A wall takes the speed that is left.
  if(solid(c,u,v)){hit(c,Math.hypot(c.vx,c.vy),-c.vx,-c.vy);c.vx*=-.2;c.vy*=-.2}
  else{c.x=u;c.y=v;c.z+=(ground(u,v)-c.z)*Math.min(1,dt*8)}
  c.yaw+=c.spin*dt;c.v=Math.hypot(c.vx,c.vy)
  if(c.v>1&&typeof trail!=='undefined')trail.vehicleStep?.({heading:c.yaw,z:c.z,vz:0,contacts:4,pitch:0,roll:0,mass:c.mass,routine:c.routine,pendingHits:c.hits??=new Map()},x,y,c.z,c.x-x,c.y-y,dt)
  if(c.v<.05&&!c.spin){c.still=(c.still||0)+dt;if(c.still>1.5){c.loose=false;c.still=0;c.back=true}}
  else c.still=0
 }
 // Back to the lane: steer for a point a little way along the route.
 function rejoin(c,w,q,dt,ground,free){
  const m=closestMoment(q,c.x,c.y,Math.max(q.begin,clock-w.late-30));w.late=clock-m.t
  let look=m.t,p=at(q,look,goal)
  for(let n=0;n<14&&Math.hypot(p.x-c.x,p.y-c.y)<7&&look<q.end;n++)p=at(q,look+=.7,goal)
  const here=at(q,m.t),off=m.d,turn=wrap(here.yaw-c.yaw)
  if(off<.35&&Math.abs(turn)<.12){c.back=false;c.dx=c.x-here.x;c.dy=c.y-here.y;c.dyaw=wrap(c.yaw-here.yaw);return}
  const want=wrap(Math.atan2(p.x-c.x,p.y-c.y)-c.yaw),reverse=Math.abs(want)>1.9,top=(reverse?-2:3.2)*free
  c.v+=limit(top-c.v,-4*dt,2*dt)
  c.yaw+=limit(reverse?-want:want,-1,1)*Math.abs(c.v)*dt/3.1
  const u=c.x+Math.sin(c.yaw)*c.v*dt,v=c.y+Math.cos(c.yaw)*c.v*dt
  if(solid(c,u,v,Math.sign(c.v))){c.v=0;c.tries=(c.tries||0)+dt;if(c.tries>8){c.condition??=things.whole('vehicle');c.condition[1]=0}}
  else{c.x=u;c.y=v;c.z+=(ground(u,v)-c.z)*Math.min(1,dt*8)}
 }
 function traffic(x,y,ground,dt,company){
  driving.length=0;nearCars=[]
  if(!usable())return driving
  const cast=dt*Math.max(0,rate()),close=[]
  for(let i=people;i<total;i++){
   const w=awake.get(i),c0=cards.get(i),kept=c0&&(c0.loose||c0.back||wrecked(c0))
   if(kept){
    if(Math.hypot(c0.x-x,c0.y-y)>420){cards.delete(i);awake.delete(i);until[i]=0;continue} // towed away
    c0.runs=!wrecked(c0);c0.brakes=c0.loose
    driving.push(c0);close.push(c0);if(w)w.held=true;continue
   }
   if(w)w.held=false
   if(!legs[i]||!w&&!touching(i,x,y,carsSeen)||!current(i))continue
   const o=at(legs[i],clock-(w?.late||0)),d=Math.hypot(o.x-x,o.y-y);if(d>carsSeen)continue
   const c=auto(i),fade=Math.exp(-dt*1.5)
   c.dx=(c.dx||0)*fade;c.dy=(c.dy||0)*fade;c.dyaw=(c.dyaw||0)*fade
   c.x=o.x+c.dx;c.y=o.y+c.dy;c.yaw=o.yaw+c.dyaw;c.plan=o.speed;c.v=o.speed*c.rate;c.runs=true;c.brakes=o.piece.gain<0||o.speed<.2||c.rate<.9;c.z=ground(c.x,c.y);c.far=d;c.gap=1
   driving.push(c);if(d<near)close.push(c);else{c.rate=1;if(w&&w.late>0)w.late=Math.max(0,w.late-.15*cast)}
  }
  nearCars=close
  if(!close.length)return driving
  // Cars, and everyone and everything else that could be in the way.
  const around=company(close).concat(close.map(c=>({x:c.x,y:c.y,r:c.half*.75,w:c.wide,car:c})))
  for(const c of close){
   const q=legs[c.routine],w=awake.get(c.routine)
   c.alarm=Math.max(0,(c.alarm||0)-dt)
   if(c.loose){slide(c,dt,ground);continue}
   const [free,by]=clearance(c,around);c.gap=free;c.by=by
   if(wrecked(c)){c.v=Math.max(0,c.v-3*dt);if(c.v){c.x+=Math.sin(c.yaw)*c.v*dt;c.y+=Math.cos(c.yaw)*c.v*dt}waking(c.routine).held=true;continue}
   if(c.back){if(q)rejoin(c,waking(c.routine),q,dt,ground,free);continue}
   if(free<1&&!w)waking(c.routine,'give way')
   const wish=wants(c)[0],target=wish.rate
   c.rate+=limit(target-c.rate,-2.5*dt,.8*dt);if(target<.03&&c.rate<.08)c.rate=0
   const mine=awake.get(c.routine)
   if(mine&&c.plan!==undefined){
    mine.late=Math.max(0,mine.late+(1-c.rate)*cast)
    if(mine.late<=0&&c.rate>=1&&!(c.alarm>0)&&!c.condition)awake.delete(c.routine)
   }
   // Blocked for good, such as by a wreck: pull out around it.
   c.stuck=c.rate<.05&&c.plan>0?(c.stuck||0)+dt:0
   if(c.stuck>9&&mine){mine.late=Math.max(0,mine.late-9/Math.max(4,c.plan)-1);const p=at(q,clock-mine.late);c.dx=c.x-p.x;c.dy=c.y-p.y;c.stuck=0}
  }
  return driving
 }
 function smoke(c){globalThis.atmosphere?.emit?.('smoke',c.x,c.y,c.z+1.2,30,.25)}
 // Metal gives way from about 4 m/s. The side that was struck folds.
 function hit(c,speed,dx,dy){
  if(speed<4)return
  c.condition??=things.whole('vehicle')
  c.bent=1+(Math.abs(dx)>Math.abs(dy)?dx>0?0:2:dy>0?1:3)
  const was=c.condition[1]
  things.harm('vehicle',c.condition,1,things.hit('vehicle',Math.max(0,speed-5)*.08,'vehicle'),100)
  if(was&&!c.condition[1])smoke(c)
 }
 const outline=c=>physicalBodies.hull({x:c.x,y:c.y,yaw:c.yaw,z:c.z,low:.2,high:c.high,length:c.half,width:c.wide})
 // The outline other things meet, in the form buggy.bodies gives.
 function bodies(x,y,r=Infinity){
  if(!physicalBodies||!usable())return []
  return nearCars.filter(c=>!(Math.hypot(c.x-x,c.y-y)>=r)).map(c=>{
   const hull=outline(c),sin=Math.sin(c.yaw),cos=Math.cos(c.yaw)
   const velocity=c.loose?[c.vx,c.vy]:[sin*c.v,cos*c.v]
   return {hull,x:c.x,y:c.y,z:c.z,h:c.high,r:hull.reach,mass:c.mass,moving:c.v>.05,velocity,car:c,
    // Turns about its middle as a box of this size and weight.
    strike(nx,ny,j,x,y){
     const dv=j/c.mass;if(dv<.05)return
     if(!c.loose){[c.vx,c.vy]=velocity;c.spin=0;c.loose=true;waking(c.routine,'struck').held=true}
     c.vx+=nx*dv;c.vy+=ny*dv;c.still=0
     c.spin=limit(c.spin+((x-c.x)*ny-(y-c.y)*nx)*-dv/((c.half**2+c.wide**2)/3),-3,3)
     hit(c,dv,nx,ny)
    }}
  })
 }
 // The first car a round meets, and the part it strikes.
 function aimed(from,ray,reach){
  let best
  for(const c of nearCars){
   if(Math.hypot(c.x-from[0],c.y-from[1])>reach+4)continue
   const sin=Math.sin(c.yaw),cos=Math.cos(c.yaw),turn=v=>[v[0]*sin+v[1]*cos,v[0]*cos-v[1]*sin,v[2]],p=turn([from[0]-c.x,from[1]-c.y,from[2]-c.z]),v=turn(ray)
   const test=(lo,hi)=>{let a=-Infinity,b=Infinity;for(let k=0;k<3;k++){if(Math.abs(v[k])<1e-9){if(p[k]<lo[k]||p[k]>hi[k])return;continue}const m=(lo[k]-p[k])/v[k],n=(hi[k]-p[k])/v[k];a=Math.max(a,Math.min(m,n));b=Math.min(b,Math.max(m,n))}return a<=b&&a>0?a:undefined}
   let d=test([-c.half,-c.wide,.25],[c.half,c.wide,c.high]),part=0
   if(d!==undefined&&test([c.half*.45,-c.wide*.7,.35],[c.half*.95,c.wide*.7,.95])!==undefined)part=1
   for(let k=0;k<4;k++){const f=(k<2?1:-1)*c.half*.6,l=(k%2?1:-1)*c.wide*.92,w=test([f-.34,l-.13,0],[f+.34,l+.13,.68]);if(w!==undefined&&w<(d??Infinity)+.2){d=w;part=2+k}}
   if(d!==undefined&&d<(best?.d??reach))best={d,part,rig:c,name:label(c),material:'steel'}
  }
  return best
 }
 function pierce({rig:c,part},by){
  c.condition??=things.whole('vehicle')
  const was=c.condition[1],r=things.harm('vehicle',c.condition,part,by,100)
  waking(c.routine,'shot').held=wrecked(c);c.alarm=9
  if(was&&!c.condition[1])smoke(c)
  return r
 }
 // Anything loud makes the cars in earshot hurry on.
 function hear(x,y,reach){for(const c of nearCars)if(Math.hypot(c.x-x,c.y-y)<reach){c.alarm=6;waking(c.routine,'noise')}}
 // Wind and floods throw whatever they can move, a few times a second.
 let blown=0
 function blow(now){
  if(!alpine.airMoving&&!globalThis.slides?.moving||now-blown<.25&&now>=blown)return
  blown=now
  for(const o of bodies()){
   const go=alpine.flow(o.x,o.y,o.z,{mass:o.mass,grip:1,dry:true})?.go,hard=go?Math.hypot(go[0],go[1]):0
   if(hard>.5)o.strike(go[0]/hard,go[1]/hard,Math.min(3,hard*.5)*o.mass,o.x,o.y)
  }
 }
 // -------------------------------------------------------------- the frame
 const rate=()=>typeof skyTime==='undefined'?1:skyTime.speed
 const usable=()=>ready&&!!city&&rate()<=20&&rate()>=0
 // Called once a frame, before the people are gathered.
 let player=null,stamp=0
 function frame(m,q,x,y){
  const shared=typeof room!=='undefined'&&!!room||!!globalThis.groundId||(q.body||0)!==0||q.h>1200
  const dt=player===s?limit(s.time-stamp,0,.1):0;player=s;stamp=s.time
  if(!step(m,globalThis.metro,x,y,HOME_LON,shared)){driving.length=0;return}
  blow(s.time)
  traffic(x,y,(a,b)=>m.terrainLevel(a,b),dt,company)
  if(m.metroTraffic){
   const near=driving.length>48?[...driving].sort((a,b)=>a.far-b.far).slice(0,48):driving,f=new Float32Array(m.memory.buffer,m.metroTraffic(),1+7*48)
   f[0]=near.length;near.forEach((c,i)=>f.set([c.x,c.y,c.z+c.high/2,-c.yaw,c.high/2,c.style|c.bent<<4,c.colour],1+7*i))
  }
 }
 // Who a car near the player gives way to.
 function company(close,x,y){
  const list=[],beside=(x,y)=>close.some(c=>Math.abs(c.x-x)+Math.abs(c.y-y)<45)
  if(s.walk&&!s.rover&&!s.climb){const [x,y]=alpine.local(s);list.push({x,y,r:.4})}
  if(typeof trail!=='undefined')for(const o of trail.people())if(!o.down&&beside(o.x,o.y))list.push({x:o.x,y:o.y,r:.35})
  if(typeof buggy!=='undefined')for(const o of buggy.bodies(x,y,2500))if(!o.car&&beside(o.x,o.y))list.push({x:o.x,y:o.y,r:o.hull.length*.8,w:1.2})
  return list
 }
 function step(m,c,x,y,lon,shared){
  if(shared||!m?.metroTotal||!c||!c.inside(x,y,2500)){if(city){city=null;ready=false;nearCars=[];awake.clear()}return false}
  const total_=m.metroTotal()
  if(c!==city||mesh!==m||lots.length!==total_){
   if(!total_)return false
   mesh=m;city=c;survey(m,c);cards.clear();byId.clear();awake.clear();folk.clear();until.fill(0);since.fill(0);legs.fill(null);cursor=0;left=total;ready=false
   offset=lon/(2*Math.PI)*day;damage=-1
  }
  const v=m.impactVersion?.()??0
  if(v!==damage){
   damage=v;recount();for(let i=0;i<total;i++)if(legs[i]&&lost[state[i].to])until[i]=0}
  // After a jump in time everybody is looked up again before anyone shows.
  const next=(typeof skyTime==='undefined'?Date.now():skyTime.utc)/1000+offset
  if(Math.abs(next-clock)>120){ready=false;left=total}
  clock=next
  advance(ready||rate()>20?1:4)
  return true
 }
 // For cards and tests: where one of them is at any moment, straight from the date.
 function when(i,t){
  const keep=[clock,until[i],legs[i],state[i],[...box.subarray(4*i,4*i+4)]]
  clock=t;work(i);const q=legs[i],s=state[i],r={moving:!!q&&t<q.end&&t>=q.begin,leg:q,...s,until:until[i]}
  if(r.moving)Object.assign(r,at(q,t,{}))
  ;[clock,until[i],legs[i],state[i]]=keep;box.set(keep[4],4*i)
  return r
 }
 const label=c=>'Self-driving '+motorcar.styles[c.style]
 const purpose=c=>{const s=state[c.routine]||{},w=awake.get(c.routine);return wrecked(c)?'Broken down':s.why==='garage'?'Going back to the garage':'Taking '+(s.load||'somebody')+(s.arrive?' · there by '+hour(s.arrive+(w?.late||0)):'')}
 return {at,frame,step,crowd,follow,traffic,bodies,hull:c=>nearCars.includes(c)?outline(c):null,aimed,pierce,hear,wants,when,lamp:across=>rate()>20?across?2:0:lamp(clock,across),label,purpose,hour,wrecked,find:id=>byId.get(id),awake,people,cars,
  get driving(){return driving},get close(){return nearCars},get clock(){return clock},get ready(){return ready},
  get stats(){return {...stats,awake:awake.size,moving:legs.reduce((n,q,i)=>n+(q&&clock<until[i]?1:0),0),people:listed.length,cars:driving.length}}}
})()
