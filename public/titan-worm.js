'use strict'
// How the great worm moves. Its head draws a line through the land, in the
// ground and over it, and the rest of its body follows along that very line,
// so it leaves the ground through the hole its head has made. Everything here
// comes from the clock and from shared events, so all players see one worm.
// Metres at size one unless a name says otherwise. source/titan-worm.h draws it.
globalThis.titanWorm=(()=>{
 const TAU=2*Math.PI,LENGTH=1500,GIRTH=84,POINTS=24,DEEP=-340,G=9.81,NODE=12
 const sat=v=>Math.max(0,Math.min(1,v)),mix=(a,b,u)=>a+(b-a)*u,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
 const smooth=(a,b,v)=>{const u=sat((v-a)/(b-a));return u*u*(3-2*u)}
 // Height over the ground by distance along it: [distance, height, slope].
 // Between a slope of 2*top/half and none lies exactly the arc of a throw.
 function profile(knots){
  return d=>{
   if(d<=knots[0][0])return knots[0][1]
   for(let i=1;i<knots.length;i++)if(d<knots[i][0]){
    const [a,p,m]=knots[i-1],[b,q,n]=knots[i],L=b-a,u=(d-a)/L,v=1-u
    return p*v*v*(1+2*u)+q*u*u*(3-2*u)+L*(m*u*v*v-n*u*u*v)
   }
   return knots.at(-1)[1]
  }
 }
 const arc=(at,top,half,floor=0)=>[[at-half,floor,2*(top-floor)/half],[at,top,0],[at+half,floor,-2*(top-floor)/half]]
 // Once around its country: far down, a leap, along the surface, a small leap,
 // and down again for longer than it is long, so that nobody sees it for a while.
 const round=[[0,DEEP,0],[2600,DEEP,0],...arc(3900,380,400),[4950,-150,0],[5600,8,0],[6200,16,0],
  ...arc(7000,150,333),[7800,6,0],[8500,14,0],[9150,DEEP,0]]
 const lap=profile(round)
 // A line of points a body length and more behind the head, up to where it
 // ends, with the time at every point.
 function line(){return {S:[],X:[],Y:[],Z:[],T:[]}}
 function add(l,x,y,z,v){
  const n=l.S.length
  if(!n){l.S.push(0);l.T.push(0)}
  else{const d=Math.hypot(x-l.X[n-1],y-l.Y[n-1],z-l.Z[n-1]);l.S.push(l.S[n-1]+d);l.T.push(l.T[n-1]+d/Math.max(.5,v))}
  l.X.push(x);l.Y.push(y);l.Z.push(z)
 }
 function find(list,v,hint=0){let a=0,b=list.length-1;while(b-a>1){const c=(a+b)>>1;if(list[c]<=v)a=c;else b=c}return a}
 function at(l,s){
  const n=l.S.length-1,i=Math.min(n-1,find(l.S,s)),u=(s-l.S[i])/Math.max(1e-6,l.S[i+1]-l.S[i]),f=l.loop?u:Math.max(0,Math.min(1,u))
  return [mix(l.X[i],l.X[i+1],f),mix(l.Y[i],l.Y[i+1],f),mix(l.Z[i],l.Z[i+1],f)]
 }
 // The way the line runs there, as a unit vector.
 function along(l,s,reach=10){
  const a=at(l,s-reach),b=at(l,s+reach),d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],n=Math.hypot(...d)||1
  return d.map(v=>v/n)
 }
 // The land under a line, without the small bumps a body this big ignores.
 function ground(land,x,y,b,k){
  let sum=0;for(const d of [-90,-45,0,45,90])sum+=land(x+k*d*Math.cos(b),y+k*d*Math.sin(b))
  return sum/5
 }
 // From speeds that were asked for to ones a body this heavy can have.
 function ease(v,d,most=13){
  for(let i=1;i<v.length;i++)v[i]=Math.min(v[i],Math.sqrt(v[i-1]**2+2*most*d[i]))
  for(let i=v.length-2;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[i+1]**2+2*most*d[i+1]))
  return v
 }
 // In a leap nothing pushes it, so it goes as fast as anything thrown.
 const thrown=(top,h,k)=>Math.sqrt(2*G*k*Math.max(0,top-h)+38*38)
 const CRUISE=58,UNDER=96
 // --- Its own round, for a worm nobody has called -------------------------
 function plan(o){
  // A closed loop around home. Length and shape follow from its number.
  const turn=o.id&1?1:-1,phase=o.seed,k=o.k,steps=720,pts=[]
  for(let i=0;i<=steps;i++){
   const a=turn*i/steps*TAU+o.dir,r=k*1560*(1+.20*Math.sin(2*a+phase)+.09*Math.sin(3*a+2.3*phase))
   pts.push([o.homeX+r*Math.cos(a),o.homeY+r*Math.sin(a)])
  }
  const far=[0];for(let i=1;i<=steps;i++)far.push(far[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]))
  return {pts,far,total:far[steps]}
 }
 function circuit(o,land){
  const {pts,far,total}=o.plan??=plan(o),k=o.k,n=Math.round(total/NODE)
  const spot=d=>{d=(d%total+total)%total;const i=find(far,d),u=(d-far[i])/(far[i+1]-far[i]);return [mix(pts[i][0],pts[i+1][0],u),mix(pts[i][1],pts[i+1][1],u)]}
  // The round is laid out for this length. A shorter or longer one gives way
  // in the part under ground.
  const slack=total/k-9900,H=d=>lap(d/k-(d/k>1300?slack:0))
  const rows=[],v=[],d=[0]
  for(let i=0;i<=n;i++){
   const e=total*i/n,[x,y]=spot(e),a=spot(e-8),b=spot(e+8),h=H(e)
   rows.push([x,y,ground(land,x,y,Math.atan2(b[1]-a[1],b[0]-a[0]),k)+k*h])
   const u=e/k-slack,leap=Math.abs(u-3900)<430?380:Math.abs(u-7000)<350?150:0
   v.push(leap?thrown(leap,h,k):mix(UNDER,CRUISE,smooth(-200,-40,h)))
   if(i)d.push(Math.hypot(rows[i][0]-rows[i-1][0],rows[i][1]-rows[i-1][1],rows[i][2]-rows[i-1][2]))
  }
  rows[n]=rows[0].slice()
  ease(v,d)
  // One body length of the round before, so that the tail has a way behind it.
  const l=line(),back=Math.min(n-1,Math.ceil((LENGTH+900)*k/NODE))
  for(let i=n-back;i<n;i++)add(l,...rows[i],v[i])
  const zero=l.S.length;for(let i=0;i<=n;i++)add(l,...rows[i],v[i])
  l.zero=l.T[zero];l.span=l.T[l.T.length-1]-l.zero
  // Where the whole body is under ground, as [from, to] on the clock of one round.
  l.dark=[l.T[find(l.S,l.S[zero]+(9150+LENGTH-9900+60)*k)]-l.zero,l.T[find(l.S,l.S[zero]+(2600+slack)*k)]-l.zero]
  return l
 }
 // --- Off its round -------------------------------------------------------
 // A new line that begins with where the body lies now.
 function begin(l,s,k){
  const q=line(),from=Math.max(0,s-(LENGTH+260)*k)
  for(let i=find(l.S,from);i<l.S.length&&l.S[i]<s-4;i++)add(q,l.X[i],l.Y[i],l.Z[i],60)
  add(q,...at(l,s),60)
  const t=q.T.at(-1);q.T=q.T.map(v=>v-t);q.head=q.S.at(-1)
  return q
 }
 // Along a way over the ground (a track of titan-moves.js) at the heights
 // of a profile. `pace` answers how fast by distance and height.
 function lay(q,track,H,pace,k,land,from=0,to=track.length){
  const n=Math.max(1,Math.ceil((to-from)/NODE)),rows=[],v=[],d=[0]
  const p=[q.X.at(-1),q.Y.at(-1),q.Z.at(-1)]
  for(let i=1;i<=n;i++){
   const e=from+(to-from)*i/n,g=track.at(e),h=H(e/k)
   rows.push([g.x,g.y,ground(land,g.x,g.y,g.b,k)+k*h]);v.push(pace(e/k,h))
   const a=i>1?rows[i-2]:p,b=rows[i-1];if(i>1)d.push(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]))
  }
  if(q.speed!=null)v.unshift(q.speed),d.splice(1,0,Math.hypot(rows[0][0]-p[0],rows[0][1]-p[1],rows[0][2]-p[2]))
  ease(v,d);if(q.speed!=null)v.shift()
  rows.forEach((r,i)=>add(q,...r,v[i]));q.speed=v.at(-1)
 }
 // How high over the ground the head is there and how steep it goes.
 function stand(l,s,land,k){
  const [x,y,z]=at(l,s),d=along(l,s),flat=Math.hypot(d[0],d[1]),b=flat>.05?Math.atan2(d[1],d[0]):null
  return {x,y,z,b,h:(z-ground(land,x,y,b||0,k))/k,slope:Math.max(-3,Math.min(3,d[2]/Math.max(.2,flat)))}
 }
 const RISE=280,TALL=440
 // Down, along under the ground and up again in front of somebody, where it
 // stands like a tower. From the surface it takes a whole body
 // length to get there, or its tail would still lie on the land somewhere else.
 function visit(l,s,speed,to,o,land){
  const k=o.k,q=begin(l,s,k),w=stand(l,s,land,k),b0=w.b??o.dir;q.speed=speed
  // Only a tail that lies on the land still has to be pulled in.
  const least=body(l,s,k).some(p=>p[2]>land(p[0],p[1])-110*k)?LENGTH+350:450
  let best
  for(let i=0;i<24;i++){
   const a=i*TAU/24,g=[to[0]-k*430*Math.cos(a),to[1]-k*430*Math.sin(a)]
   // Arrive sideways or head on, never from behind the player.
   for(const turn of [0,-1.2,1.2]){
    const b=a+turn,way=titanMoves.track([w.x,w.y,b0],[g[0]-k*RISE*Math.cos(b),g[1]-k*RISE*Math.sin(b),b],k*430)
    if(way.length<least*k)continue
    const cost=way.length+(turn?0:-60)*k
    if(!best||cost<best.cost)best={cost,way,b,g}
   }
  }
  if(!best)return null
  const L=best.way.length/k,H=profile([[0,w.h,w.slope],[Math.min(L*.45,Math.max(320,(w.h-DEEP)*1.25)),DEEP,0],[Math.max(L*.55,L-300),DEEP,0],[L,-RISE,0]])
  lay(q,best.way,H,(d,h)=>mix(250,CRUISE,smooth(-260,-20,h))*(1-.6*smooth(L-600,L,d)),k,land)
  // A quarter of a circle up, and then straight up.
  const base=land(best.g[0],best.g[1]),z0=q.Z.at(-1),cs=Math.cos(best.b),sn=Math.sin(best.b),x0=q.X.at(-1),y0=q.Y.at(-1)
  for(let i=1;i<=30;i++){const a=i/30*Math.PI/2;add(q,x0+k*RISE*Math.sin(a)*cs,y0+k*RISE*Math.sin(a)*sn,z0+(base-z0)*(1-Math.cos(a)),52)}
  q.pierce=q.S.at(-1)
  for(let i=1;i<=30;i++)add(q,best.g[0],best.g[1],base+k*TALL*i/30,mix(64,14,(i/30)**2))
  q.top=q.S.at(-1);q.arrive=q.T.at(-1);q.hold=17
  q.sink=11;q.end=q.arrive+q.hold+q.sink;q.low=q.pierce-150*k
  return q
 }
 // Under the ground to a place some way off from somebody, facing them.
 function stalk(l,s,speed,to,o,land){
  const k=o.k,q=begin(l,s,k),w=stand(l,s,land,k),b0=w.b??o.dir;q.speed=speed
  let best
  for(let i=0;i<24;i++){
   const a=i*TAU/24,g=[to[0]-k*820*Math.cos(a),to[1]-k*820*Math.sin(a)],way=titanMoves.track([w.x,w.y,b0],[...g,a],k*360)
   if(way.length>k*500&&(!best||way.length<best.length))best=way
  }
  const L=best.length/k,down=Math.max(300,(w.h+170)*1.25)
  lay(q,best,profile([[0,w.h,w.slope],[Math.min(L*.6,down),-170,0],[L,-170,0]]),(d,h)=>mix(170,CRUISE,smooth(-150,0,h)),k,land)
  q.end=q.T.at(-1);return q
 }
 // Straight at a place, up through it, over in an arc and down again.
 const LEAP={top:420,half:330}
 function burst(l,s,speed,to,o,land){
  const k=o.k,q=begin(l,s,k),w=stand(l,s,land,k),b0=w.b??o.dir;q.speed=speed
  const a=Math.atan2(to[1]-w.y,to[0]-w.x);let way=null
  // It aims to come up right there, on a line that ends well beyond.
  for(const off of [0,.35,-.35,.8,-.8,1.4,-1.4,2.2,-2.2,3.1]){
   const b=a+off,one=titanMoves.track([w.x,w.y,b0],[to[0],to[1],b],k*300)
   if(!way||one.length<way.length-40*k)way=one
  }
  const D=way.length/k,end=way.at(way.length),run=k*(2*LEAP.half+LENGTH+500)
  const track={length:way.length+run,at:d=>d<=way.length?way.at(d):{x:end.x+(d-way.length)*Math.cos(end.b),y:end.y+(d-way.length)*Math.sin(end.b),b:end.b}}
  const dip=Math.min(-120,-.42*Math.min(D,700)),mid=Math.max(D*.45,D-330)
  const knots=[[0,w.h,w.slope],[mid,dip,0],...arc(D+LEAP.half,LEAP.top,LEAP.half),[D+2*LEAP.half+420,DEEP,0]]
  lay(q,track,profile(knots),(d,h)=>d>D-150&&d<D+2*LEAP.half+80?thrown(LEAP.top,h,k):mix(150,CRUISE,smooth(-100,20,h)),k,land)
  q.end=q.T.at(-1);return q
 }
 // --- With a rider --------------------------------------------------------
 // A rider sits behind the head, so it keeps its back out of the ground,
 // except for what the rider asks for.
 const BACK=40
 const feats={
  // A bite: it rears and comes down with its whole head.
  hammer:{knots:[[0,null,null],...arc(330,130,230,20),[760,BACK,0]],top:130,down:560},
  // A leap.
  stomp:{knots:[[0,null,null],[140,-20,0],...arc(690,340,430,10),[1420,BACK,0]],top:340,down:1120},
  // Down, along under the ground, and out.
  sweep:{knots:[[0,null,null],[420,-190,0],[1050,-210,0],...arc(1690,420,330),[2380,BACK,0]],top:420,down:2020},
  // Up like a tower and down on its belly.
  both:{knots:[[0,null,null],[260,-90,0],...arc(760,560,300),[1480,BACK,0]],top:560,down:1060}
 }
 // Without a new order for `due` seconds nobody holds the reins any more.
 function helm(l,s,speed,{way,go,feat,rest},o,land){
  const k=o.k,q=begin(l,s,k),w=stand(l,s,land,k),DT=.12,due=q.due=feat||rest||Math.abs(w.h-BACK)>=25?42:16
  let x=w.x,y=w.y,b=w.b??way,v=speed,d=0,bend=0
  // What it is in the middle of goes on.
  let H,top=0,last=0
  if(feat){const f=feats[feat],kn=f.knots.map(n=>n.slice());kn[0]=[0,w.h,w.slope];H=profile(kn);last=kn.at(-1)[0];top=f.top;q.down=f.down}
  else if(rest){H=rest.H;d=rest.d;last=rest.last;top=rest.top;q.down=rest.down}
  else{last=Math.abs(w.h-BACK)<25?0:Math.max(260,Math.abs(w.h-BACK)*1.35);H=profile([[0,w.h,Math.min(2,w.slope)],[last||260,BACK,0]])}
  q.H=H;q.last=last;q.top=top;q.from=d;q.D=[d]
  for(let t=0;t<due+4;t+=DT){
   const h=H(d),flying=top&&h>12&&d<last,want=d<last?Math.max(go,h<-60?120:top>200?90:60):t>due-2?0:go
   if(flying)v=Math.max(v*.6,thrown(top,h,k))
   else v+=(want-v)*(1-Math.exp(-DT/(want>v?1.5:2.6)))
   if(v<.6&&!want)break
   const off=wrap(way-b),turn=Math.max(-1,Math.min(1,off*1.6))/(330*k)
   bend+=((flying?0:turn)-bend)*(1-Math.exp(-DT/.9))
   // The slope is steep in a leap: less of its way lies over the ground.
   const m=(H(d+2)-H(d-2))/4,e=v*DT/Math.hypot(1,m)
   b+=bend*e;x+=e*Math.cos(b);y+=e*Math.sin(b);d+=e/k
   add(q,x,y,ground(land,x,y,b,k)+k*H(d),v);q.D.push(d)
  }
  q.end=Infinity;return q
 }
 // How far the feat in progress has come, for the next order to go on with.
 function unfinished(q,s){
  if(!q.H||!q.last)return null
  const i=find(q.S,s)-find(q.S,q.head),d=q.D[Math.max(0,Math.min(q.D.length-1,i))]
  return d<q.last?{H:q.H,d,last:q.last,top:q.top,down:q.down||0,ready:d>(q.down||0)}:null
 }
 // Let go: it takes its body under ground, straight ahead.
 function leave(l,s,speed,o,land){
  const k=o.k,q=begin(l,s,k),w=stand(l,s,land,k),b=w.b??o.dir;q.speed=Math.max(8,speed)
  const track={length:k*(LENGTH+1100),at:d=>({x:w.x+d*Math.cos(b),y:w.y+d*Math.sin(b),b})}
  lay(q,track,profile([[0,w.h,w.slope],[Math.max(480,(w.h-DEEP)*1.3),DEEP,0]]),(d,h)=>mix(UNDER,CRUISE,smooth(-200,-20,h)),k,land)
  q.end=q.T.at(-1);return q
 }
 // How far along its line the head is, seconds after the line began, and how
 // fast it goes.
 function reached(q,t){
  if(q.arrive!=null&&t>q.arrive){
   const u=t-q.arrive-q.hold
   if(u<=0)return [q.top,0]
   const f=sat(u/q.sink),far=q.top-q.low
   return [q.top-far*f*f*(3-2*f),u<q.sink?-far*6*f*(1-f)/q.sink:0]
  }
  const T=q.T,n=T.length-1
  if(t>=T[n])return [q.S[n],0]
  const i=find(T,t),d=T[i+1]-T[i];return [mix(q.S[i],q.S[i+1],sat((t-T[i])/d)),(q.S[i+1]-q.S[i])/d]
 }
 // The body along a line: points from the lips to the tail, each with its place.
 function body(l,s,k,out=[]){
  for(let j=0;j<POINTS;j++)out[j]=at(l,s-j*LENGTH*k/(POINTS-1))
  return out
 }
 // Bend what stands over the ground toward somebody. `lean` is how far the
 // head has turned away from straight up, `way` where to on the chart.
 function bow(points,k,lean,way,reach=TALL){
  const step=LENGTH*k/(POINTS-1),n=Math.min(POINTS-2,Math.round(reach*k/step))
  if(n<2||!lean)return points
  const cw=Math.cos(way),sw=Math.sin(way);let p=points[n],from=p
  for(let j=n-1;j>=0;j--){
   const u=1-(j+.5)/n,a=lean*u**1.35,d=points[j].map((v,i)=>v-from[i])
   from=points[j]
   // Turned over in the upright plane that holds `way`.
   const c=Math.cos(a),f=Math.sin(a),h=d[0]*cw+d[1]*sw,add=h*(c-1)+d[2]*f
   p=[p[0]+d[0]+add*cw,p[1]+d[1]+add*sw,p[2]+d[2]*c-h*f]
   points[j]=p
  }
  return points
 }
 // How thick it is, by the share of its length from the lips.
 const girth=u=>GIRTH*(u<.05?mix(.80,1,smooth(0,.05,u)):1-.94*smooth(.40,1.02,u))
 return {LENGTH,GIRTH,POINTS,DEEP,TALL,LEAP,BACK,circuit,visit,stalk,burst,helm,unfinished,leave,reached,at,along,stand,body,bow,girth,find,feats}
})()
// How it lives. Where it is follows from the clock and from posted events: a
// round of its own country, or a run, one line of titanWorm above with the
// time it began. Between a run and its round, and wherever it changes from one
// to the other, all of it is under ground.
titanKinds.add(4,(()=>{
 const W=titanWorm,TAU=2*Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=(a,b,v)=>{const u=clamp((v-a)/(b-a),0,1);return u*u*(3-2*u)}
 const turn=a=>Math.atan2(Math.sin(a),Math.cos(a))
 const FALL=9,BURIED=52
 let G // what giants.js lends, the same for every worm
 const land=(x,y)=>G.terrain(x,y)
 const busy=(o,t)=>{const r=o.run;return !!r&&t>=r.at&&t<r.at+r.line.end}
 // Once it is down again it can do the next thing.
 const ready=w=>W.unfinished(w.l,w.s)?.ready!==false
 const ridden=(o,t)=>o.run?.kind==='ride'&&busy(o,t)?o.run.who:null
 // A straight way far below, for one that has only just been called.
 function deep(x,y,b,k){
  const l={S:[],X:[],Y:[],Z:[],T:[]},n=170,far=(W.LENGTH+400)*k
  for(let i=0;i<=n;i++){const d=far*(i/n-1),u=x+d*Math.cos(b),v=y+d*Math.sin(b);l.S.push(far*i/n);l.T.push(far*i/n/80);l.X.push(u);l.Y.push(v);l.Z.push(land(x,y)+W.DEEP*k)}
  return l
 }
 const start=(o,kind,t,line,more={})=>{if(!line)return null;holes(line,o);return o.run={kind,at:t,line,bent:bent(o,t),...more}}
 // Where the head goes through the ground, and how: [time, x, y, z, up, speed].
 // The land under a grazing back is not a hole.
 function holes(l,o){
  const list=l.holes=[],n=l.S.length;let last=-1e9
  for(let i=Math.max(1,l.head!=null?W.find(l.S,l.head):1);i<n;i++){
   const a=l.Z[i-1]-land(l.X[i-1],l.Y[i-1]),b=l.Z[i]-land(l.X[i],l.Y[i])
   if(a<0===b<0)continue
   const d=l.S[i]-l.S[i-1],steep=(l.Z[i]-l.Z[i-1])/Math.max(.01,d)
   if(Math.abs(steep)<.2||l.S[i]-last<150*o.k)continue
   last=l.S[i];const u=a/(a-b)
   list.push({t:l.T[i-1]+(l.T[i]-l.T[i-1])*u,x:l.X[i-1]+(l.X[i]-l.X[i-1])*u,y:l.Y[i-1]+(l.Y[i]-l.Y[i-1])*u,up:b>=0,speed:d/Math.max(.001,l.T[i]-l.T[i-1])})
  }
 }
 // --- The clock ----------------------------------------------------------
 const round=o=>{if(!o.round){o.round=W.circuit(o,land);holes(o.round,o);o.phase??=o.born<0?o.seed*23:0}return o.round}
 const lap=(o,t)=>{const l=round(o);return ((t+o.phase)%l.span+l.span)%l.span}
 // Bring the actor up to a time: a rider who has gone, a run that is over.
 function settle(o,t){
  if(!o.run&&o.born>=0&&!o.risen){
   // One that is called breaks out right there, across the view.
   o.risen=true;const b=o.dir+Math.PI/2*(o.id&1?1:-1),x=o.homeX-950*o.k*Math.cos(b),y=o.homeY-950*o.k*Math.sin(b),l=deep(x,y,b,o.k)
   start(o,'rise',o.born,W.burst(l,l.S.at(-1),70,[o.homeX,o.homeY],o,land))
  }
  const r=o.run
  if(r?.kind==='ride'&&t>r.at+r.line.due){const due=r.line.due,[s,v]=W.reached(r.line,due);start(o,'leave',r.at+due,W.leave(r.line,s,v,o,land))}
  const q=o.run
  if(q&&q.back==null&&t>=q.at+q.line.end){
   const over=q.at+q.line.end,l=round(o)
   // A called one is known to everybody here, so its round can wait for it.
   if(o.born>=0){o.phase=l.dark[0]-over;q.back=over+1}
   else{const w=lap(o,over);q.back=w>=l.dark[0]&&w<l.dark[1]-4?over:over+((l.dark[0]-w)%l.span+l.span)%l.span}
  }
 }
 // The line it is on, how far along, how fast, and whether it is its round.
 function track(o,t){
  settle(o,t);const r=o.run
  if(r&&t>=r.at&&(r.back==null||t<r.back)){const [s,v]=W.reached(r.line,t-r.at);return {l:r.line,s,v,r}}
  const l=round(o),[s,v]=W.reached(l,l.zero+lap(o,t));return {l,s,v,r:null}
 }
 // --- Its bearing --------------------------------------------------------
 // How far it has bent toward somebody, and where to. A new run takes over
 // what is left of that and lets go of it.
 function bent(o,t){
  const r=o.run;if(!r||o.poseLean==null)return null
  return {lean:o.poseLean,way:o.poseWay}
 }
 function lean(o,t,pts){
  const r=o.run,u=r?t-r.at:0
  if(r?.kind==='look'&&busy(o,t)){
   const l=r.line,at=G.whereIs(r.who)||r.target,since=u-l.arrive
   const amount=ease(-1.5,4.5,since)*ease(l.hold+.5,l.hold-3.5,since)
   // It feels its way around in slow circles before it is sure.
   const sway=.22*Math.sin(t*.7+o.seed)*ease(0,2,since)
   const want=Math.atan2(at[1]-pts[0][1],at[0]-pts[0][0]),near=o.gazed!=null&&t-o.gazed<1&&t>=o.gazed
   if(!near||o.gazeWay==null)o.gazeWay=want
   else o.gazeWay+=turn(want-o.gazeWay)*(1-Math.exp(-(t-o.gazed)*1.4))
   o.gazed=t
   o.poseLean=amount*(1.92+.10*Math.sin(t*.53+o.seed*2));o.poseWay=o.gazeWay+sway
  }else{
   const b=r?.bent,f=b?1-ease(0,5.5,u):0
   if(f>0){o.poseLean=b.lean*f;o.poseWay=b.way}else o.poseLean=0
  }
  if(o.poseLean>.01)W.bow(pts,o.k,o.poseLean,o.poseWay)
 }
 function jaws(o,t){
  const r=o.run,u=r?t-r.at:0,shot=ease(.3,1.1,t-o.last)*(1-ease(3.2,4.6,t-o.last));let open=.07+.05*Math.sin(t*.9+o.seed)
  if(r&&busy(o,t)){
   if(r.kind==='look'){const v=u-r.line.arrive;open=Math.max(open,ease(4.5,6.2,v)*ease(14.6,13,v))}
   else if(r.kind==='strike'||r.kind==='rise'){const h=r.line.holes.find(h=>h.up);if(h)open=Math.max(open,ease(h.t-1.6,h.t+.5,u)*ease(h.t+10,h.t+7,u))}
   else if(r.kind==='ride'){const h=r.line.holes.find(h=>h.t>u-3&&r.feat);if(h&&!h.up)open=Math.max(open,ease(h.t-3,h.t-1.2,u)*ease(h.t+.7,h.t,u));else if(h)open=Math.max(open,ease(h.t-1,h.t+.6,u)*ease(h.t+6,h.t+3,u))
    open=Math.max(open,ease(0,.6,t-(o.called??-9))*ease(3.6,2.6,t-(o.called??-9)))}
  }else if(!r||r.back!=null&&t>=r.back){
   const w=lap(o,t)+round(o).zero,h=round(o).holes.find(h=>h.up&&h.t>w-9);if(h)open=Math.max(open,.8*ease(h.t-1,h.t+1,w)*ease(h.t+8,h.t+5.5,w))
  }
  return clamp(open*(1-shot),0,1)
 }
 function pose(o,t,lent){
  G=lent
  const dead=o.hp?-1:t-o.dead,when=dead<0?t:o.dead,w=track(o,when),k=o.k
  const pts=W.body(w.l,w.s,k,o.points??=[]);lean(o,when,pts)
  if(dead>=0){
   // Nothing holds it up any more. Every part of it goes on the way it went,
   // falls as fast as anything falls, and then the land closes over it.
   const go=w.v*1.6*(1-Math.exp(-dead/1.6)),gone=ease(FALL,13,dead)*230*k
   o.floors??=pts.map((p,j)=>{const d=W.along(w.l,Math.max(1,w.s-j*W.LENGTH*k/(W.POINTS-1))),up=p[2]-land(p[0],p[1])
    // A tower topples the way it leaned, and doesn't fall into itself.
    const way=o.poseWay??o.dir,over=Math.abs(d[2])>.8&&up>0?up*.9:0;return {d,over:[over*Math.cos(way),over*Math.sin(way)]}})
   const topple=Math.min(1,dead/7)**2
   pts.forEach((p,j)=>{const f=o.floors[j],x=p[0]+f.d[0]*go+f.over[0]*topple,y=p[1]+f.d[1]*go+f.over[1]*topple,under=p[2]<land(p[0],p[1]),r=W.girth(j/(W.POINTS-1))*k
    pts[j]=[x,y,(under?p[2]:Math.max(Math.min(p[2],land(x,y)+r*.45),p[2]-4.4*dead*dead))-gone]})
  }else o.floors=null
  const h=pts[0],q=pts[1],z=land(h[0],h[1])
  o.x=h[0];o.y=h[1];o.z=z;o.speed=dead<0?w.v:0;o.w=w
  if(Math.hypot(h[0]-q[0],h[1]-q[1])>12*k)o.yaw=Math.atan2(h[1]-q[1],h[0]-q[0]);else o.yaw??=o.dir
  const step=W.LENGTH*k/(W.POINTS-1),u=Math.min(1,BURIED*k/step)
  o.face=h;o.eye=h.map((v,i)=>v+(q[i]-v)*u);o.jaw=dead<0?jaws(o,t):.55
  let hidden=true
  for(let j=0;j<W.POINTS;j++){
   const p=pts[j];o.shape[3*j]=p[0]-h[0];o.shape[3*j+1]=p[1]-h[1];o.shape[3*j+2]=p[2]-z
   if(hidden&&p[2]+(W.girth(j/(W.POINTS-1))+100)*k>land(p[0],p[1]))hidden=false
  }
  o.hidden=hidden;o.shape[72]=o.jaw;o.shape[73]=Math.abs(o.speed)
  o.row=[o.x,o.y,z,k,o.yaw,4,0,Math.min(99,t-o.last),dead,0,0,0,1,0,0,0]
 }
 // The next times its head comes through the ground.
 function ahead(o,t){
  const w=o.w,r=w?.r;if(!w||!o.hp)return []
  if(r)return r.line.holes.map(h=>({...h,at:r.at+h.t}))
  const l=round(o),now=t-lap(o,t);return l.holes.filter(h=>h.t>=l.zero).map(h=>({...h,at:now+h.t-l.zero}))
 }
 // --- What it does to the land and to whoever stands on it ----------------
 function impacts(o,t,x,y,lent){
  G=lent;const last=o.tick,k=o.k;o.tick=t
  if(!(t>last)||t-last>1.2)return
  const d=o.d
  if(!o.hp){
   if(last-o.dead<6&&t-o.dead>=6){G.shake(t,d,1.4*ease(5000,300,d));G.footfall(o,x,y,d,1.4);for(const j of [1,4,8]){const [u,v]=o.points[j];G.slam({t,x:u,y:v,z:land(u,v),a:o.yaw,r:110*k,k});G.m.pressDown?.(u,v,100*k)}}
   return
  }
  for(const h of ahead(o,t)){
   if(h.at<=last||h.at>t)continue
   const far=Math.hypot(h.x-x,h.y-y),z=land(h.x,h.y),power=(h.up?1.25:1)*clamp(h.speed/60,.5,1.4)
   G.slam({t,x:h.x,y:h.y,z,a:o.yaw,r:92*k,k:k*(h.up?1.25:1)});G.m.pressDown?.(h.x,h.y,130*k)
   G.shake(t,far,1.5*power*ease(6500,200,far));G.footfall({kind:4,x:h.x,y:h.y},x,y,far,1.5*power)
   globalThis.shockwave?.add({x:h.x,y:h.y,r:30*power*k})
   if(h.up&&(!o.run||o.run.kind!=='ride'))G.voice(o,x,y,far,o.run?.kind==='strike'?1.35:.9)
   // Whoever stands on the hole is thrown or swallowed. Further out the
   // ground alone knocks them down.
   const me=G.canFly()?G.pilot():[x,y,G.camera?.z??z],off=Math.hypot(h.x-me[0],h.y-me[1])-88*k,high=me[2]-z
   if(high<(h.up?410:90)*k&&off<=0&&(high<90*k||off<-20*k))G.hurt(0,h.up?96:88,'WORM','Undertow’s jaws')
   else if(high<20&&off<75*k)G.hurt(0,Math.round(4+30*(1-off/(75*k))),'SHOCK','Undertow · shock')
  }
  // The land feels it go by long before anybody sees it.
  const deepness=o.points[0][2]-land(o.x,o.y),near=ease(2600,150,d)*ease(-420*k,-60*k,deepness)*clamp(o.speed/55,0,1)
  if(near>.02&&t-(o.rumbled??-9)>1.05){
   o.rumbled=t;G.shake(t,0,.05+.30*near)
   if(G.sounds()){const bus=G.horizon(d,x,y,o),f=.9+.2*Math.random();G.tone(bus,34*f,27*f,2.6,.11*near,.7);G.tone(bus,51*f,38*f,2.2,.05*near,.6,'triangle')}
  }
  // Along the surface it lays down everything it goes over.
  if(deepness>-75*k&&deepness<70*k&&o.speed>6&&d<4500){
   const s=o.pressed;if(!s||Math.hypot(o.x-s[0],o.y-s[1])>70*k){o.pressed=[o.x,o.y];G.m.pressDown?.(o.x,o.y,84*k)}
  }
  if(o.run?.kind==='look'){const u=t-o.run.at-o.run.line.arrive,v=last-o.run.at-o.run.line.arrive;if(v<5&&u>=5)G.voice(o,x,y,d,1.3)}
 }
 // --- What somebody's presence makes it want -------------------------------
 // It has no eyes. It feels steps and wheels through the ground.
 let noise=0,heard=0
 function wish(o,t,me,lent){
  G=lent
  const dt=clamp(t-heard,0,1);heard=t
  if(dt>0)noise+=((me.ship?0:(s.v||0)>1.4||s.rover&&Math.abs(s.v||0)>1?1:0)-noise)*(1-Math.exp(-dt/(noise?6:1.2)))
  if(G.driven||s.climb)return
  settle(o,t)
  const angry=o.prey===G.me&&t<o.wrath,on=busy(o,t),kind=o.run?.kind
  if(ridden(o,t)!=null)return
  function chase(){
   if(on&&(kind==='strike'||kind==='rise'))return true
   if(me.ship){
    // It jumps at what flies low and slow.
    if(!on&&me.eye[2]-me.ground[2]<400*o.k&&o.d<2600*o.k)G.ask(o,'hammer',[me.x,me.y,land(me.x,me.y)])
    return true
   }
   if(on&&kind==='hunt')return true
   if(kind==='hunt'&&t<o.run.at+o.run.line.end+12&&Math.hypot(o.x-me.x,o.y-me.y)<1500*o.k)G.ask(o,'hammer',leadOf(me))
   else if(!on||kind==='look')G.ask(o,'hunt',[me.x,me.y,me.ground[2]])
   return true
  }
  const want=(name,drive,need,act)=>({name,type:'titan 4',seed:o.id,drive,need,act})
  decide.pick(o,[
   angry&&want('Come after you','defend',1,chase),
   !angry&&(on&&kind==='look'?want('Look for you','look',.9,()=>true):
    !on&&!me.ship&&t>=o.wrath&&noise>=.5&&!(o.born>=0&&t-o.born<12)&&o.d<2500*o.k&&want('Look for you','look',(t-o.met)/640,()=>{G.ask(o,'look',[me.x,me.y,me.ground[2]]);return true})),
   want('Dig its round','rest',0,()=>true)])
 }
 // Where somebody will be who keeps going, a few seconds on.
 const leadOf=me=>{const v=Math.min(9,s.v||0)*3,x=me.x+v*Math.sin(s.yaw),y=me.y+v*Math.cos(s.yaw);return [x,y,land(x,y)]}
 function want(o,kind,t,a,event,lent){
  G=lent;const [,,,x,y,z,other]=a,rider=ridden(o,t)
  if(kind==='ride'){
   const code=Math.round(other),done=code>=65536,way=(code&4095)/4096*TAU,go=(code>>12&15)*5
   if(rider!=null&&rider!==event.author||done&&rider==null)return
   let w=track(o,t)
   // Heard of late, or lost on the way: it is where its rider says it is.
   const at=W.at(w.l,w.s)
   if(Math.hypot(at[0]-x,at[1]-y)>220*o.k){const l=deep(x,y,way,o.k);for(let i=0;i<l.Z.length;i++)l.Z[i]=land(l.X[i],l.Y[i])+W.BACK*o.k;w={l,s:l.S.at(-1),v:go}}
   if(done){start(o,'leave',t,W.leave(w.l,w.s,w.v,o,land));o.met=t}
   else start(o,'ride',t,W.helm(w.l,w.s,w.v,{way,go,rest:rider!=null?W.unfinished(w.l,w.s):null},o,land),{who:event.author,way,go,feat:rider!=null&&W.unfinished(w.l,w.s)?o.run?.feat:null})
   o.wrath=-1e12;G.keep(o,t+300);return
  }
  if(rider!=null){
   if(rider!==event.author||!W.feats[kind])return
   const w=track(o,t);if(!ready(w))return
   start(o,'ride',t,W.helm(w.l,w.s,w.v,{way:o.run.way,go:Math.max(45,o.run.go),feat:kind},o,land),{who:rider,way:o.run.way,go:o.run.go,feat:kind});return
  }
  const on=busy(o,t),now=o.run?.kind
  if(on&&(now==='strike'||now==='rise'&&kind!=='look'||now==='rise'&&t<o.run.at+20))return
  const w=track(o,t),to=[x,y,z],mine=event.mine&&event.age<3
  if(kind==='look'){
   if(on&&now!=='rise')return
   if(!start(o,'look',t,W.visit(w.l,w.s,w.v,to,o,land),{who:event.author,target:to}))return
   o.met=t+o.run.line.end;if(mine)G.notify('Something under the ground has felt you')
  }else if(kind==='hunt'){
   start(o,'hunt',t,W.stalk(w.l,w.s,w.v,to,o,land),{who:event.author,target:to})
   if(mine)G.notify('Undertow is coming for you · Watch the ground')
  }else if(kind==='hammer'){
   start(o,'strike',t,W.burst(w.l,w.s,w.v,to,o,land),{who:event.author,target:to});G.keep(o,t+120)
  }
 }
 function answer(o,t,event,G){o.prey=event.author;o.wrath=t+75;if(event.age<2&&G.camera&&o.d)G.voice(o,G.camera.x,G.camera.y,o.d,1.1)}
 // The place where it will come up, marked in time to run.
 function warning(o,t,who,G){
  if(o.run?.kind==='ride'&&o.run.who===G.me)return null
  const h=ahead(o,t).find(h=>h.at>t&&h.at-t<6.5&&(h.up||h.at-t<4));if(!h)return null
  const gap=Math.max(0,Math.hypot(h.x-who[0],h.y-who[1])-90*o.k,(who[2]-land(h.x,h.y)-(h.up?400:80)*o.k))
  return {eta:h.at-t,gap,near:300*o.k,kind:h.up?'BELOW YOU':'ABOVE YOU',ring:[h.x,h.y,land(h.x,h.y),88*o.k]}
 }
 // The part of it that stands over the land, as a middle and three ends.
 function shadow(o){
  let a=-1,b=-1;o.points.forEach((p,j)=>{if(p[2]-o.k*20>land(p[0],p[1])){if(a<0)a=j;if(a>=0&&j-b<2||b<0)b=j}})
  if(a<0||b-a<2)return null
  const at=j=>{const p=o.points[clamp(Math.round(j),0,W.POINTS-1)];return [...p,W.girth(j/(W.POINTS-1))*o.k]}
  return [at((a+b)/2),at(a),at(b),at((3*a+b)/4)]
 }
 // A long breath out of a throat as wide as a street, over a note almost too
 // low to hear.
 function voice(o,near,throat,G){
  const ac=throat.context,t=ac.currentTime
  throat.frequency.setValueAtTime(110,t);throat.frequency.linearRampToValueAtTime(760,t+1.1);throat.frequency.linearRampToValueAtTime(190,t+4.8)
  for(const [a,b,v] of [[41,26,.07],[43.2,26.7,.06],[88,47,.035],[131,62,.018]])G.tone(throat,a,b,5.2,v*near,.5,'sawtooth')
  globalThis.fieldAudio?.play(ac,'thunder',.42,.42*near,throat);globalThis.fieldAudio?.play(ac,'rumble',.7,.5*near,throat)
 }
 // --- With a rider ---------------------------------------------------------
 // Behind its lips, up on the back. When it goes under, whoever holds on
 // stays on top of the earth it throws up.
 function seat(o){
  const step=W.LENGTH*o.k/(W.POINTS-1),i=Math.min(W.POINTS-3,Math.floor(150*o.k/step)),u=150*o.k/step-i,p=o.points,a=p[i],b=p[i+1]
  const c=a.map((v,n)=>v+(b[n]-v)*u),d=a.map((v,n)=>(v-b[n])/step),n=[-d[0]*d[2],-d[1]*d[2],1-d[2]*d[2]],l=Math.hypot(...n)||1,r=83*o.k
  // Straight up it holds on at the back of its neck.
  const w=ease(.05,.4,l),back=[-Math.cos(o.yaw),-Math.sin(o.yaw),0],at=c.map((v,m)=>v+r*(w*n[m]/l+(1-w)*back[m]))
  return {name:'Neck',yaw:Math.PI/2-o.yaw,at:[at[0],at[1],Math.max(at[2],land(at[0],at[1])+20*o.k)]}
 }
 function host(o,t,G){
  const far=o.d>560*o.k+20,h=Math.max(120*o.k,o.points[0][2]-o.z+90*o.k)
  return {h,r:170*o.k,reach:2600*o.k,far,ask:far&&!busy(o,t)?{label:'Call it over',do(){
   const [x,y]=G.local();if(t<o.wrath)return G.notify('Undertow is angry with you')
   G.notify('You stamp on the ground');G.post(o,'look',[x,y,land(x,y)])
  }}:null}
 }
 function reins(o,G){
  let sent=-1e9,asked=-1e9,way=null,go=0
  const post=(done=false)=>{const w=((way??o.yaw)%TAU+TAU)%TAU;const at=o.w?W.at(o.w.l,o.w.s):[o.x,o.y];G.post(o,'ride',[at[0],at[1],0],(Math.round(w/TAU*4096)&4095)+4096*Math.round(go/5)+65536*+done);sent=G.now}
  return {
   // Whoever lets go is thrown clear of the rings that slide by below.
   rise:22*o.k,
   words:{move:'steer',hammer:'bite',sweep:'dive',stomp:'leap',both:'tower'},
   steer(dt,input){
    if(!o.hp)return false
    const t=G.now,by=ridden(o,t)
    if(by!=null&&by!==G.me){G.notify('Undertow already has a rider');return false}
    const f=input.forward||0,l=input.side||0,push=Math.min(1,Math.hypot(f,l))
    const to=push>.15?Math.PI/2-(s.yaw+Math.atan2(l,f)):null,pace=to==null?0:input.boost?75:Math.round((25+30*push)/5)*5
    const off=to==null?0:way==null?9:Math.abs(turn(to-way)),gap=t-sent
    if(by==null?gap>1.2:pace!==go&&gap>.25||off>.06&&gap>.35||gap*Math.max(1,G.tempo(o))>8){if(to!=null)way=to;go=pace;post()}
    return true
   },
   strike(kind){
    const t=G.now;if(ridden(o,t)!==G.me||t-asked<.6||!W.feats[kind]||o.w&&!ready(o.w))return
    asked=t;G.post(o,kind,[o.x,o.y,o.z])
   },
   call(){o.called=G.now;G.voice(o,G.camera?.x??o.x,G.camera?.y??o.y,300,1.4)},
   off(){go=0;if(o.hp&&ridden(o,G.now)===G.me)post(true)},
   lens(p,third,eye){
    const [x,y]=G.local(p),k=o.k,f=p.basis[2],h=o.points[0]
    if(!third){const q=seat(o).at;return [q[0]-x,q[1]-y,q[2]+26*k-eye]}
    const far=900*k*clamp((s.walkDistance||3.75)/3.75,.6,1.7),n=Math.hypot(f[0],f[1])||1
    // A little to the side, so that its own back is not in the way.
    const a=h[0]-far*f[0]+210*k*f[1]/n,b=h[1]-far*f[1]-210*k*f[0]/n
    let z=h[2]+150*k-far*f[2];z=Math.max(z,o.z+230*k)
    for(const u of [0,.3,.6])z=Math.max(z,land(a+(h[0]-a)*u,b+(h[1]-b)*u)+60*k)
    return [a-x,b-y,z-eye]
   }
  }
 }
 // Where on the skin a pixel lies: metres from the lips and the way around.
 const PLACE=`float part=floor(hide.z/64.),lit=clamp((hide.z-64.*part-1.)/61.,0.,1.),row=hide.y-50.,plate=floor(row/5.),f=row-5.*plate;
  float share=f<1.?.16*f:f<2.?mix(.16,.55,f-1.):f<3.?mix(.55,.88,f-2.):f<4.?mix(.88,.985,f-3.):mix(.985,1.,f-4.);
  float far=part>.5?(row<0.?row*3.11:row):row<0.?row*3.11:(plate+share)*44.1176,way=hide.x*.024649;
  vec3 at=vec3(far,cos(way)*84.,sin(way)*84.);`
 // Open country only: no lake or river worth the name in its way.
 function home(x,y,G){
  for(let i=0;i<24;i++){const a=i*TAU/12,r=i<12?1500:2300;if(G.wet(x+r*Math.cos(a),y+r*Math.sin(a))>.5)return false}
  return true
 }
 function whereabouts(o,t,lent){G=lent;const w=track(o,t),p=W.at(w.l,w.s);return {x:p[0],y:p[1]}}
 return {name:'Undertow',title:'The hunger under the hills',about:'Giant worm',
  hint:'It feels your steps · Stand still and it passes by',body:'worm',
  size:k=>(Math.round(W.LENGTH*k/10)*10).toLocaleString('en-US')+' m long',
  paint:`${PLACE}
  // The hide is dry and cracked like the bed of a lake, dark along the back.
  if(part<.5)col=mix(vec3(.68,.47,.28),vec3(.45,.30,.175),smoothstep(.2,.9,.5+.5*cos(way)))*(.80+.42*titanNoise(at/vec3(150.,70.,70.)));
  else if(part<1.5){float vein=1.-smoothstep(0.,.08,abs(titanNoise(at/17.)-.5));col=mix(vec3(.47,.15,.12),vec3(.27,.06,.07),titanNoise(vec3(far/7.,at.yz/19.)))*mix(1.,.45,smoothstep(20.,150.,far))+vec3(.12,.02,.03)*vein;}
  else if(part<2.5)col=mix(vec3(.46,.33,.20),vec3(1.,.90,.68),smoothstep(0.,150.,hide.y));
  else{vec3 q=vec3(hide.xy*1.6,hide.w);col=mix(vec3(.27,.19,.12),vec3(.50,.375,.25),titanNoise(q/34.)*.6+titanNoise(q/9.)*.4);}
  col*=(vec3(.50,.60,.73)+lit*vec3(.71,.57,.38))*.92;`,skin:`${PLACE}
  float a=SHOW(40.),b=SHOW(13.),c=SHOW(4.2),d=SHOW(1.3);
  if(part<.5){
   // Folds run around it, close together where one ring slides under the next.
   if(a>0.){float v=titanCrease(vec3(at.x/21.,at.yz/95.));height+=3.*v*a;tone+=.22*(v-.6)*a;}
   if(b>0.){float v=titanCrease(vec3(at.x/7.5,at.yz/44.)+3.);height+=1.1*v*b;tone+=.22*(v-.6)*b;
    vec2 w=titanCrack(at/vec3(17.,12.,12.)+.8*titanNoise(at/23.));tone+=b*(.12*(w.y-.5)-.18*(1.-smoothstep(.02,.14,w.x)));}
   if(c>0.){vec2 w=titanCrack(at/vec3(4.6,3.4,3.4));tone+=c*(.12*(w.y-.5)-.2*(1.-smoothstep(.02,.16,w.x)));height+=.35*smoothstep(0.,.3,w.x)*c;}
   if(d>0.){float v=titanNoise(at/1.3);height+=.16*v*d;tone+=.16*(v-.5)*d;}
   // Long scars where rock has dragged along it, and dust that stays on top.
   tone+=.18*smoothstep(.72,.80,titanNoise(vec3(far/210.,at.yz/17.)));
   col=mix(col,vec3(1.22,1.,.70)*dot(col,vec3(.62)),smoothstep(.35,.85,titanNoise(at/37.+7.)*.5+.6*n.z)*.6);
   // Each ring is worn smooth on its lip, and packed with dirt under it.
   if(far>0.)tone+=.16*smoothstep(.62,.93,share)-.34*smoothstep(.16,0.,share)-.26*smoothstep(.965,1.,share);
   // At night its heat shows through the folds behind the head.
   glow+=vec3(1.,.27,.06)*night*.5*(1.-smoothstep(0.,.10,share))*step(0.,far)*(1.-smoothstep(60.,520.,far))*(.7+.3*sin(t*1.3-far*.02));
  }else if(part<1.5){
   float v=titanCrease(vec3(far/9.,at.yz/33.));tone+=.34*(v-.6)*b;height+=2.*v*b;
   // Heat from deep inside. It breathes.
   glow+=vec3(1.,.24,.05)*smoothstep(15.,150.,far)*(.34+.16*sin(t*1.3+far*.05));
   // Wet: the sky lies on it.
   float edge=1.-abs(dot(n,normalize(rel)));col+=surfaceHorizon.rgb*edge*edge*.10;
  }else if(part>2.5){vec3 q=vec3(hide.xy*1.6,hide.w);float v=titanNoise(q/11.),w=titanNoise(q/3.4),u=titanNoise(q/1.1);tone+=.34*(v-.5)*b+.34*(w-.5)*c+.24*(u-.5)*d;height+=2.*v*b+.7*w*c+.2*u*d;}`,
  // Everything it is in the middle of began a little earlier.
  mover:{hurry(o,by){o.phase=(o.phase??(o.born<0?o.seed*23:0))+by;if(o.run){o.run.at-=by;if(o.run.back!=null)o.run.back-=by}if(o.tick)o.tick-=by},settle(o){o.run=null;o.phase=o.seed*23},
   distance:1250,home,whereabouts,pose,impacts,wish,want,answer,warning,shadow,voice,host,seat,reins,rider:ridden,track}}
})())
