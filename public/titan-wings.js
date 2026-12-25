// Umbra, a Titan that flies: part bird and dragon, part pterosaur, two and a
// half kilometres from wing to wing. It circles over its own country, swoops
// once a round, comes down to look at whoever is there, dives with its talons
// at whoever shot it, and can be ridden. Everything about where it is follows
// from the clock and the shared events. source/titan-wings.h draws the body.
// Metres and seconds. How a mover works: titan-kinds.js.
;(()=>{
 const TAU=2*Math.PI,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
 // titan-moves.js loads later.
 const track=(...a)=>titanMoves.track(...a),byPace=(...a)=>titanMoves.byPace(...a),bySpan=(...a)=>titanMoves.bySpan(...a)
 const sat=v=>Math.min(1,Math.max(0,v)),mix=(a,b,u)=>a+(b-a)*u,ease=(a,b,t)=>{const u=sat((t-a)/(b-a));return u*u*(3-2*u)}
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),len=Math.hypot
 // Standing, its back is this high above the ground. Size one.
 const TALL=390,TIGHT=900,PACE=125,BEAT=6.6,STAY=46
 // The first numbers of its shape, as in titan-wings.h.
 const PITCH=0,BANK=1,ARM=2,HAND=3,TIP=4,OPEN=5,PRESS=6,BENT=7,WAVE=8,STEER=9,NOD=10,TURN=11,RAISE=12,JAW=13,LEGS=14,KEEN=15,BREATH=16,UNDER=17,STAND=21,GRASP=22,GLOW=23,DUST=24
 const wild=o=>o.born<0

 // --- Its round ----------------------------------------------------------
 // A closed loop, a little longer than wide, with one swoop in it. Its height
 // follows the highest land below, long before it gets there.
 const NODES=72
 function round(o,G){
  if(o.round)return o.round
  const R=2300*Math.sqrt(o.k),shape=a=>R*(.86+.14*Math.cos(2*a+o.seed)),from=wild(o)?o.seed%TAU:o.dir+Math.PI
  const cx=wild(o)?o.homeX:o.homeX+shape(from)*Math.cos(o.dir),cy=wild(o)?o.homeY:o.homeY+shape(from)*Math.sin(o.dir)
  // Its low pass: over whoever called it, or anywhere.
  const dip=wild(o)?o.seed*2.7%TAU:from+.62
  const land=[],z=[]
  for(let i=0;i<NODES;i++){const a=i*TAU/NODES,r=shape(a);let h=-Infinity;for(const d of [-650,0,650])h=Math.max(h,G.terrain(cx+(r+d*o.k)*Math.cos(a),cy+(r+d*o.k)*Math.sin(a)));land.push(h)}
  for(let i=0;i<NODES;i++){let h=-Infinity;for(let d=-5;d<=5;d++)h=Math.max(h,land[(i+d+NODES)%NODES]);z.push(h+o.k*(900-430*ease(1.05,0,Math.abs(wrap(i*TAU/NODES-dip)))))}
  for(let n=0;n<4;n++){const w=z.slice();for(let i=0;i<NODES;i++)z[i]=(w[(i+NODES-1)%NODES]+2*w[i]+w[(i+1)%NODES])/4}
  const turn=PACE/(.86*R)
  return o.round={at(t){
   t+=o.skip||0
   const a=from+turn*(wild(o)?t%(TAU/turn*1e4):t-o.born),r=shape(a),d=-.28*R*Math.sin(2*a+o.seed),u=((a/TAU%1+1)%1)*NODES,i=Math.floor(u)
   return {x:cx+r*Math.cos(a),y:cy+r*Math.sin(a),z:smooth(z,i,u-i),b:Math.atan2(r*Math.cos(a)+d*Math.sin(a),d*Math.cos(a)-r*Math.sin(a)),v:turn*len(r,d),stand:0}
  }}
 }
 // Between nodes of a ring, without a kink.
 const spline=(a,b,c,d,f)=>b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))
 const smooth=(z,i,f)=>{const n=z.length,at=j=>z[(j%n+n)%n];return spline(at(i-1),at(i),at(i+1),at(i+2),f)}

 // --- A flight -----------------------------------------------------------
 // From one state to another along the ground, at the speeds of `law`, with a
 // height that clears the land and ends where it should. `up` is how high it
 // would like to fly in between.
 function flight(from,to,line,law,G,k,up){
  const n=Math.max(8,Math.ceil(line.length/(110*k))),land=[],z=[]
  for(let i=0;i<=n;i++){const p=line.at(line.length*i/n),s=Math.sin(p.b)*420*k,c=Math.cos(p.b)*420*k;land.push(Math.max(G.terrain(p.x,p.y),G.terrain(p.x-s,p.y+c),G.terrain(p.x+s,p.y-c)))}
  for(let i=0;i<=n;i++){
   const s=line.length*i/n,rest=line.length-s;let h=-Infinity;for(let d=-3;d<=3;d++)h=Math.max(h,land[clamp(i+d,0,n)])
   const near=Math.min(ease(0,1500*k,s),ease(0,1700*k,rest)),direct=mix(from.z,to.z,ease(0,1,s/line.length))
   z.push(Math.max(mix(direct,Math.max(direct,h+up*k),near),h+TALL*k*1.05*Math.min(1,.75+s/(500*k),.75+rest/(500*k))))
  }
  z[0]=from.z;z[n]=to.z
  for(let q=0;q<5;q++){const w=z.slice();for(let i=1;i<n;i++)z[i]=(w[i-1]+2*w[i]+w[i+1])/4}
  return {span:law.span,at(u){
   const [s,v]=law.at(u),p=line.at(s),f=s/line.length*n,i=Math.min(n-1,Math.floor(f)),q=j=>z[clamp(j,0,n)]
   return {...p,z:spline(q(i-1),q(i),q(i+1),q(i+2),f-i),v,stand:0}
  }}
 }
 // Back to its round, to meet the place where it would be by then anyway.
 function homeward(o,from,t,G){
  let best=null
  for(let span=14;span<=190;span+=4){
   const to=round(o,G).at(t+span),line=track([from.x,from.y,from.b],[to.x,to.y,to.b],TIGHT*.8*o.k)
   const law=bySpan(line.length,Math.max(12,from.v),to.v,span),cost=Math.abs(law.cruise-PACE)/PACE*60+span*.25
   if(law.cruise>45&&(!best||cost<best.cost))best={cost,to,line,law}
  }
  if(!best){const to=round(o,G).at(t+190),line=track([from.x,from.y,from.b],[to.x,to.y,to.b],TIGHT*.8*o.k);best={to,line,law:bySpan(line.length,Math.max(12,from.v),to.v,190)}}
  return flight(from,best.to,best.line,best.law,G,o.k,420)
 }
 // The best way over a point: any heading, but with a straight run at it.
 function run(from,x,y,k,far){
  const straight=Math.atan2(y-from.y,x-from.x);let best=null
  for(let i=0;i<16;i++){
   const b=straight+i*TAU/16,line=track([from.x,from.y,from.b],[x,y,b],TIGHT*.75*k),cost=line.length+(line.length<far*k?2*(far*k-line.length):0)
   if(!best||cost<best.cost)best={cost,line,b}
  }
  return best
 }
 // Flat, dry ground to stand on, in front of whoever called.
 function perch(o,from,x,y,G){
  const k=o.k,h0=G.terrain(x,y);let best=null
  for(const far of [860,1020,700])for(let i=0;i<24;i++){
   const a=i*TAU/24,b=a+Math.PI,u=x+far*k*Math.cos(a),v=y+far*k*Math.sin(a),h=G.terrain(u,v),cs=Math.cos(b),sn=Math.sin(b);let rough=0,wet=0
   for(const [f,l] of [[168,232],[168,-232],[-128,128],[-128,-128],[-700,0]]){const p=u+k*(f*cs-l*sn),q=v+k*(f*sn+l*cs);rough=Math.max(rough,Math.abs(G.terrain(p,q)-h));wet=Math.max(wet,G.wet(p,q))}
   if(rough>120*k||wet>4)continue
   const line=track([from.x,from.y,from.b],[u,v,b],TIGHT*.6*k),cost=line.length+9*rough+3*Math.abs(h-h0)+Math.abs(far-860)*k*2+(line.length<1500*k?3000*k:0)
   if(!best||cost<best.cost)best={cost,line,x:u,y:v,z:h+TALL*k,b}
  }
  return best
 }

 // --- At the reins -------------------------------------------------------
 // Ten steps a second from the last thing its rider asked for. Everybody
 // takes the same steps. It keeps flying by itself for a while.
 const DT=.1,HOLD=11,SLOW=62
 function helm(o,from,t,ask,G){
  const rows=[{...from,vz:from.vz||0,w:from.w||0}],k=o.k
  const next=(q,i)=>{
   const held=i*DT<HOLD,go=held?ask.go:0,lift=held?ask.lift:0,ground=G.terrain(q.x,q.y)+TALL*k,ahead=G.terrain(q.x+7*q.v*Math.cos(q.b),q.y+7*q.v*Math.sin(q.b))+TALL*k
   const down=q.stand>.5||q.down,r={...q},off=wrap(ask.way-q.b)
   if(ask.dive&&i*DT<ask.dive.span){
    // Straight at the place it was sent to, and up again.
    const p=ask.dive.at(i*DT);return {...p,stand:0,flare:0,vz:(p.z-q.z)/DT,w:wrap(p.b-q.b)/DT,down:false}
   }
   if(down&&!(go>0||lift>0)){
    r.v=q.v*Math.exp(-DT/.9);if(r.v<1)r.v=0;r.down=true;r.stand=Math.min(1,q.stand+DT/2.6);r.w=q.w*.8
    r.z=mix(q.z,ground,1-Math.exp(-DT/.5));r.vz=0
   }else{
    r.down=false;r.stand=Math.max(0,q.stand-DT/1.5)
    const free=1-r.stand,land=lift<0&&q.z<ground+260*k,pace=land?mix(14,SLOW,sat((q.z-ground)/(260*k))):go>0?mix(80,310,go):held?SLOW:105
    r.v=q.v+(pace*(.25+.75*free)-q.v)*(1-Math.exp(-DT/(pace>q.v?2.4:1.7)))
    const want=held&&go>0?clamp(off*.55,-.30,.30):held?0:.07
    r.w=q.w+(want*free-q.w)*(1-Math.exp(-DT/.9))
    // Up from the ground first, then as asked, and always over the next hill.
    const clear=Math.max(ground,ahead),low=q.z-ground;let vz=lift*(lift<0?95:80)*k**.5
    if(lift>=0&&low<330*k)vz=Math.max(vz,62*ease(0,.35,free)*sat((330*k-low)/(90*k)))
    if(q.z<clear+40*k&&!land)vz=Math.max(vz,Math.min(170,(clear+90*k-q.z)*.35))
    if(land)vz=-Math.min(60,5+.42*low)
    if(low>6000)vz=Math.min(vz,-20)
    r.vz=q.vz+(vz-q.vz)*(1-Math.exp(-DT/1.1));r.z=Math.max(q.z+r.vz*DT,Math.min(q.z,ground-2))
    if(land&&r.z<ground+4&&r.v<30){r.down=true;r.vz=0}
   }
   r.flare=clamp((q.flare||0)+(r.down||lift<0&&q.z<ground+330*k?DT:-DT)*.6,0,1)
   r.b=q.b+r.w*DT;r.x=q.x+r.v*DT*Math.cos(r.b);r.y=q.y+r.v*DT*Math.sin(r.b);return r
  }
  return {at(u){
   const f=Math.max(0,u)/DT,i=Math.floor(f);while(rows.length<i+2&&rows.length<4e4)rows.push(next(rows.at(-1),rows.length))
   const a=rows[Math.min(i,rows.length-1)],b=rows[Math.min(i+1,rows.length-1)],g=f-i,q={...b};for(const c of ['x','y','z','b','v','vz','w','stand','flare'])q[c]=mix(a[c]??0,b[c]??0,g)
   return q
  }}
 }
 // A dive for the reins: a curve from here over the target and up again.
 function swoop(from,[x,y,z],k){
  const d=len(x-from.x,y-from.y),b=d>1?Math.atan2(y-from.y,x-from.x):from.b,span=clamp(len(d,from.z-z)/250,3.4,14),v0=Math.max(70,from.v),end={x,y,z:z+305*k}
  const A=[v0*Math.cos(from.b),v0*Math.sin(from.b),from.vz||0],B=[205*Math.cos(b),205*Math.sin(b),0],P=[from.x,from.y,from.z],Q=[end.x,end.y,end.z]
  const spot=u=>{const s=u/span,h=s*s*(3-2*s);return P.map((p,i)=>mix(p,Q[i],h)+span*(s*(1-s)*(1-s)*A[i]-s*s*(1-s)*B[i]))}
  return {span,hit:span,at(u){u=Math.min(u,span);const p=spot(u),q=spot(Math.min(span,u+.05)),r=spot(Math.max(0,u-.05)),e=u>=span?.05:u<=0?.05:.1,X=(q[0]-r[0])/e,Y=(q[1]-r[1])/e;return {x:p[0],y:p[1],z:p[2],b:len(X,Y)>1?Math.atan2(Y,X):from.b,v:len(X,Y)}}}
 }

 // --- Where it is --------------------------------------------------------
 function state(o,t,G){
  if(!o.hp&&t>o.dead){
   // It drops out of the sky and lies where it fell, until it is dust.
   const p=o.wreck??=(()=>{const a=living(o,o.dead,G),b=living(o,o.dead-.5,G);return {...a,vz:clamp((a.z-b.z)*2,-60,40)}})(),u=t-o.dead
   const far=p.v*3.2*(1-Math.exp(-u/3.2)),x=p.x+far*Math.cos(p.b),y=p.y+far*Math.sin(p.b),g=G.terrain(x,y)+70*o.k,drop=Math.max(0,p.z-g),pull=clamp(2*drop/36,14,62)
   const z=p.z+Math.min(0,p.vz*Math.min(u,1.5)-pull*u*u/2+Math.max(0,p.vz)*1.5*0);o.crash??=o.dead+Math.min(6.2,Math.sqrt(2*drop/pull)+.2)
   return {x,y,z:Math.max(g,z),b:p.b,v:p.v*Math.exp(-u/3.2),stand:p.stand*(1-ease(0,2,u)),dead:u,vz:0}
  }
  if(o.hp&&o.wreck)o.wreck=o.crash=null
  return living(o,t,G)
 }
 function living(o,t,G){
  const e=o.trip
  if(!e)return round(o,G).at(t)
  // Just before an errand it came straight from where that began.
  if(t<e.at){const p=e.from,u=t-e.at;return {...p,x:p.x+u*p.v*Math.cos(p.b),y:p.y+u*p.v*Math.sin(p.b),z:p.z+u*(p.vz||0)}}
  if(e.helm){
   const over=e.over??e.said+HOLD+16
   if(t<over)return e.helm.at(t-e.at)
   e.back??=homeward(o,e.helm.at(over-e.at),over,G);const u=t-over
   return u<e.back.span?e.back.at(u):round(o,G).at(t)
  }
  let u=t-e.at
  if(u<e.there.span){const p=e.there.at(u);if(e.shift){const w=ease(e.shift.t,e.strike,t);p.x+=e.shift.d[0]*w;p.y+=e.shift.d[1]*w;p.z+=e.shift.d[2]*w}return perched(e,p,t)}
  u-=e.there.span
  if(u<e.stay)return perched(e,{...e.to,v:0},t)
  u-=e.stay
  if(u<e.back.span)return perched(e,e.back.at(u),t)
  return round(o,G).at(t)
 }
 // On its feet: from just after it touches down until it jumps off.
 const perched=(e,p,t)=>{if(e.stay)p.stand=ease(e.down-.4,e.down+2.4,t)*(1-ease(e.off-.5,e.off+1.1,t));if(e.stood)p.stand=Math.max(p.stand,e.stood*(1-ease(e.at+.2,e.at+1.8,t)));return p}
 // Free to do something else at t? Its way home can always be cut short.
 const free=(o,t)=>{const e=o.trip;return !e||t<e.at||(e.helm?t>=(e.over??e.said+HOLD+16):t>e.off+4)}
 const ridden=(o,t)=>{const e=o.trip;return e?.helm&&t>=e.at&&t<(e.over??e.said+HOLD+1)?e.who:null}
 const done=(o,t)=>{const e=o.trip;return !e||(e.helm?e.back&&t>(e.over??e.said+HOLD+16)+e.back.span:t>e.off+e.back.span)}

 // Comes down to look at somebody, or passes low over their head.
 function visit(o,t,[x,y,z],who,G){
  const from=living(o,t,G),k=o.k,spot=z<G.terrain(x,y)+60&&perch(o,from,x,y,G)
  if(!spot)return pass(o,t,[x,y,z+(z>G.terrain(x,y)+60?-260:560)*k],who,'pass',G)
  const law=byPace(spot.line.length,from.v,PACE*1.15,9,8.5),there=flight(from,spot,spot.line,law,G,k,430),e={kind:'look',who,at:t,there,to:{x:spot.x,y:spot.y,z:spot.z,b:spot.b},stay:STAY,down:t+law.span,off:t+law.span+STAY,target:[x,y,z]}
  e.back=homeward(o,{...e.to,v:0},e.off,G);e.stood=from.stand;e.from=from;o.trip=e
 }
 // One long run over a place. `hunt` has its talons out.
 function pass(o,t,at,who,kind,G){
  const from=living(o,t,G),k=o.k,hunt=kind==='hunt',to={x:at[0],y:at[1],z:at[2]+(hunt?305*k:0)}
  const best=run(from,to.x,to.y,k,hunt?1900:900),law=byPace(best.line.length,Math.max(40,from.v),hunt?168:PACE*1.1,hunt?196:PACE,4)
  to.b=best.b;to.v=hunt?196:PACE
  const e={kind,who,at:t,there:flight(from,to,best.line,law,G,k,hunt?560:420),to,stay:0,strike:t+law.span,off:t+law.span,down:Infinity,target:at}
  e.back=homeward(o,{...to},e.off,G);e.stood=from.stand;e.from=from;o.trip=e
 }

 // How it holds itself at t, for the engine and for whatever has to be met.
 const scratch=()=>new Float32Array(96)
 function pose(o,t,G){
  const p=state(o,t,G),k=o.k,e=o.trip&&t>=o.trip.at&&!done(o,t)?o.trip:null,g=o.shape??=scratch(),dead=p.dead
  let w,vz
  if(dead!=null||e?.helm&&p.w!=null){w=p.w||0;vz=p.vz||0}
  else{const a=living(o,t-1,G),b=living(o,t+1,G);w=wrap(b.b-a.b)/2;vz=(b.z-a.z)/2}
  // Such a weight takes seconds to lean over, also when it changes its mind.
  const lag=t-(o.leaned??-1e9),soft=lag>4?1:1-Math.exp(-Math.max(0,lag)*1.5);o.leaned=Math.max(t,o.leaned??t)
  w=o.leaning=mix(o.leaning??w,w,soft);vz=o.rising=mix(o.rising??vz,vz,soft)
  const stand=p.stand||0,air=1-stand,v=Math.max(p.v,1)
  // What is about to happen: a landing, a leap, a strike.
  const landing=e&&!e.helm&&e.stay?ease(e.down-7,e.down-1.5,t)*(1-ease(e.down+.5,e.down+3,t)):(p.flare||0)*(1-stand),leap=e?.stood?ease(e.at,e.at+1.4,t)*(1-ease(e.at+4,e.at+9,t)):e&&!e.helm&&e.stay?ease(e.off-1,e.off+.3,t)*(1-ease(e.off+5,e.off+10,t)):0
  const hit=e?.kind==='hunt'?e.strike:e?.dive,claws=hit!=null?ease(hit-5,hit-1.2,t)*(1-ease(hit+.8,hit+3.5,t)):0,stoop=hit!=null?ease(hit-7,hit-4,t)*(1-ease(hit-1.6,hit-.2,t)):0
  const slowly=1-ease(35,75,v),want0=air*sat(Math.max(.16+(vz+3)/34,slowly,landing*.95,leap)*(1-.95*stoop))
  const effort=o.work=mix(o.work??want0,want0,soft)
  const beat=TAU*t/BEAT+o.seed,down=Math.sin(beat),late=Math.sin(beat-.95),calm=Math.sin(t*.37+o.seed)
  let pitch=clamp(Math.atan2(vz,Math.max(v,45))*.8+.03+.42*landing+.20*leap+.02*late*effort,-.75,.72)*air+.13*stand
  let bank=clamp(Math.atan(v*w/9.81)*.85,-.95,.95)*air+.035*calm*air
  bank=o.bank=mix(o.bank??bank,bank,soft);g[PITCH]=pitch;g[BANK]=bank
  // One great stroke of both wings, on request.
  const blow=o.gust!=null&&dead==null?t-o.gust:9,raise=ease(0,1.1,blow)*(1-ease(1.1,2,blow)),press=ease(1.1,2,blow)*(1-ease(2.2,3.8,blow))
  const spread=1-ease(.15,1,stand),lift=stand*(1-ease(.25,1,stand))
  g[OPEN]=spread*(1-.08*stoop);g[BENT]=clamp(.16+.30*effort*(.5+.5*Math.sin(beat+1.7))+.95*stoop,0,1.2)
  g[ARM]=.15+.05*calm*(1-effort)+effort*(.10+.58*down)+.22*stoop+.3*lift
  g[HAND]=.05+effort*(.04+.66*late)-.10*stoop+.3*lift
  g[ARM]=mix(mix(g[ARM],.95,raise),-.62,press);g[HAND]=mix(mix(g[HAND],.75,raise),-.66,press)
  g[TIP]=.10+.05*(1-effort)-.17*effort*Math.cos(beat-1.2)+.06*landing
  g[PRESS]=(.13+.10*effort*Math.max(-.6,-Math.cos(beat-.3))+.14*landing+.012*Math.sin(t*2.3+o.seed))*air+.03
  g[WAVE]=(t*.92+o.seed)%(100*TAU);g[STEER]=clamp(-w*5,-.9,.9)*air+.18*Math.sin(t*.21+o.seed)
  g[LEGS]=Math.max(2*Math.max(landing,leap),1.55*claws);g[GRASP]=Math.max(claws,.6*landing);g[STAND]=stand
  g[BREATH]=Math.sin(t*.8+o.seed);g[RAISE]=0
  // Its eyes. In the air it looks where it goes, or at its prey.
  let aim=null
  if(o.hp){
   if(e?.kind==='look'&&t>e.at+2&&t<e.off-1||hit!=null&&t<hit-1.8&&!e.helm)aim=G.whereIs(e.who)||e.target
   else if(!e?.helm&&G.camera&&o.d<2600*k)aim=[G.camera.x,G.camera.y,G.camera.z]
  }
  let turn=clamp(w*3,-.5,.5)*air,nod=clamp(vz/v*.7,-.6,.4)*air
  if(aim){
   const dx=aim[0]-p.x,dy=aim[1]-p.y,dz=aim[2]-(p.z+160*k),a=wrap(Math.atan2(dy,dx)-p.b),n=Math.atan2(dz,Math.max(250*k,len(dx,dy)-420*k))
   if(Math.abs(a)<1.9||e){turn=clamp(a,-1.05,1.05);nod=clamp(n,-.95,.6)}
  }
  const q=1-Math.exp(-Math.min(.6,Math.max(0,t-(o.gazed??t-9)))*(e?1.9:.8));o.gazed=t
  g[TURN]=o.turned=mix(o.turned??turn,turn,q);g[NOD]=o.nodded=mix(o.nodded??nod,nod,q);g[KEEN]=o.keen=mix(o.keen||0,+!!aim,q)
  // On the ground its neck stands up, and comes down to look you in the eye.
  const lower=e?.stay?ease(e.down+7,e.down+12,t)*(1-ease(e.off-9,e.off-5,t)):0
  g[RAISE]=stand*mix(.92,.24,lower)+.10*landing
  const call=e?.stay?ease(e.down+3.2,e.down+4.2,t)*(1-ease(e.down+6,e.down+7.2,t)):0
  if(call){g[NOD]=mix(g[NOD],.55,call);g[RAISE]=mix(g[RAISE],1,call)}
  const cry=Math.max(call,o.cried!=null?ease(0,.5,t-o.cried)*(1-ease(2.2,3.6,t-o.cried)):0,hit!=null?ease(hit-3.5,hit-2,t)*(1-ease(hit+.5,hit+2,t)):0)
  g[JAW]=Math.max(cry,.06+.04*g[BREATH]);g[GLOW]=.85*cry
  if(dead!=null){
   const f=sat(dead/3),flat=ease(-1,1.2,t-o.crash)
   g[PITCH]=mix(pitch-.7*f*(1-flat),.02,flat);g[BANK]=mix(bank+.9*Math.sin(dead*.9)*f,.10,flat);g[OPEN]=1;g[BENT]=.35
   g[ARM]=mix(mix(g[ARM],1.0,f),-.10,flat);g[HAND]=mix(mix(g[HAND],1.2,f),-.03,flat);g[TIP]=mix(.4*f,.02,flat);g[PRESS]=-.12*(1-flat)
   g[RAISE]=0;g[NOD]=mix(.5*f,-.06,flat);g[TURN]=.4*flat;g[JAW]=.5;g[LEGS]=.4;g[STEER]=.3;g[GLOW]=0
   p.z-=330*k*ease(7,12.6,dead)
  }
  // The ground under its hands and feet, seen from the middle of its back.
  const cs=Math.cos(p.b),sn=Math.sin(p.b);let floor=0
  ;[[168,-232],[168,232],[-128,-128],[-128,128]].forEach(([f,l],i)=>{g[UNDER+i]=stand>0||landing>0?clamp((p.z-G.terrain(p.x+k*(f*cs-l*sn),p.y+k*(f*sn+l*cs)))/k,TALL-160,TALL+110):TALL})
  floor=G.terrain(p.x,p.y);const high=(p.z-floor)/k
  g[DUST]=Math.max(effort*ease(900,420,high)*(high<395&&stand>.9?0:1),dead!=null?ease(-.2,.2,t-o.crash)*(1-ease(5,13,dead)):0)
  Object.assign(o,{x:p.x,y:p.y,z:p.z,yaw:p.b,speed:p.v,high,effort,beat,airborne:stand<.5})
  const at=places(o,G),spot=i=>[o.x+k*(at[3*i]*cs-at[3*i+1]*sn),o.y+k*(at[3*i]*sn+at[3*i+1]*cs),o.z+k*at[3*i+2]]
  o.face=spot(0);o.eye=spot(1);o.saddle=spot(2);o.tips=[spot(3),spot(4)];o.feet=[spot(5),spot(6)]
  const since=t-o.last
  o.row=[o.x,o.y,o.z,k,o.yaw,o.kind,beat%TAU,Math.max(0,since),dead??-1,0,0,0,wild(o)?1:sat((t-o.born)/G.settle),0,0,0]
 }
 // Its joints come from the engine, so that nothing is worked out twice.
 function places(o,G){
  const m=G.m;if(!m?.wingPose)return [560,0,90,500,0,210,150,0,104,100,900,60,100,-900,60,-300,-90,-300,-300,90,-300]
  new Float32Array(m.memory.buffer,m.wingPose(),96).set(o.shape);return new Float32Array(m.memory.buffer,m.wingPlaces(),21)
 }

 // --- What others notice -------------------------------------------------
 function impacts(o,t,x,y,G){
  const e=o.trip,before=o.tick??t,now=a=>a>before&&a<=t&&t-before<1.2,k=o.k,d=len(o.x-x,o.y-y,(o.z-(G.camera?.z??o.z))*.8)
  if(!o.hp){if(now(o.crash)){G.burst(o,t,[o.x,o.y],330*k,x,y,1.8)}return}
  if(!wild(o)&&now(o.born+2.5))cry(o,x,y,1.3,t,G)
  // The push of its wings: heard on every beat, felt when it is low.
  if(o.gust!=null&&now(o.gust+1.8)){
   if(o.high<1500)G.burst(o,t,[o.x+260*k*Math.cos(o.yaw),o.y+260*k*Math.sin(o.yaw)],mix(330,190,o.high/1500)*k,x,y,1.4*(1-o.high/1900))
   whoosh(o,d,G,2)
  }
  const n=Math.floor((o.beat-1.2)/TAU);if(n!==o.beats&&o.effort>.22&&t-before<1&&o.beats!=null){whoosh(o,d,G);if(o.high<760&&o.airborne)G.shake(t,d,.10*o.effort*ease(2600,300,d))}
  o.beats=n
  // It circles in silence and calls now and then.
  const call=Math.floor((t+o.seed*9)/83);if(o.calls!=null&&call!==o.calls&&!e?.helm)cry(o,x,y,.8,t,G);o.calls=call
  if(!e||done(o,t))return
  if(e.stay){
   if(now(e.down+.7))for(const p of o.feet)G.burst(o,t,p,62*k,x,y,.75)
   if(now(e.down+2.1))for(const l of [232,-232])G.burst(o,t,[o.x+k*(168*Math.cos(o.yaw)-l*Math.sin(o.yaw)),o.y+k*(168*Math.sin(o.yaw)+l*Math.cos(o.yaw))],58*k,x,y,.6)
   if(now(e.down+3.4))cry(o,x,y,1.4,t,G)
   if(now(e.off))G.burst(o,t,[o.x,o.y],120*k,x,y,.7)
  }
  const hit=e.kind==='hunt'?e.strike:e.dive
  if(hit!=null){
   if(now(hit-3.2))cry(o,x,y,1.6,t,G)
   if(now(hit)&&!e.helm|| e.helm&&now(hit)){
    const at=aimOf(e),land=at[2]<G.terrain(at[0],at[1])+60*k
    if(land)G.burst(o,t,at,96*k,x,y,1.5);else G.shake(t,d,.5*ease(1500,100,d))
    if(!e.helm){const gap=reachOf(o,e,G);if(gap<0)G.hurt(gap,46,'TITAN CLAWS','Umbra’s talons');else if(gap<70*k)G.hurt(0,Math.round(G.canFly()?0:26*(1-gap/(70*k))+4),'SHOCK','Umbra · wind of its wings')}
   }
  }
  if(e.helm&&o.touched!==!!o.airborne){if(o.touched&&!o.airborne)for(const p of o.feet)G.burst(o,t,p,62*k,x,y,.75);o.touched=!!o.airborne}
 }
 // The place it strikes at, and how far this player is outside of it.
 const aimOf=e=>e.helm?e.spot:e.shift?e.target.map((v,i)=>v+e.shift.d[i]):e.target
 const RAKE=62
 function reachOf(o,e,G,who){
  const at=aimOf(e),q=who||(G.canFly()?G.pilot():G.camera&&[G.camera.x,G.camera.y,G.camera.z]);if(!q)return Infinity
  return len(q[0]-at[0],q[1]-at[1],Math.max(0,Math.abs(q[2]-at[2])-60*o.k))-RAKE*o.k
 }
 function cry(o,x,y,power,t,G){o.cried=t;G.voice(o,x,y,len(o.x-x,o.y-y),power)}
 function whoosh(o,d,G,power=o.effort){
  if(!G.sounds()||d>3200)return
  const bus=G.horizon(d,G.camera.x,G.camera.y,o),level=power/Math.sqrt(1+d/300)
  globalThis.fieldAudio?.play(ac,'wind',.42,.55*level,bus);G.tone(bus,38,19,1.5,.20*level,.5)
 }
 // A shriek on top of a roar.
 function voice(o,near,throat,G){
  const t=ac.currentTime,f=throat.frequency;throat.Q.value=.9
  f.setValueAtTime(700,t);f.linearRampToValueAtTime(2600,t+.7);f.linearRampToValueAtTime(500,t+4.4)
  for(const [a,b,l] of [[415,250,.030],[422,247,.026],[640,372,.014]])G.tone(throat,a,b,3.1,l*near,.28,'sawtooth')
  for(const [a,b,l] of [[72,38,.055],[73.4,37,.05],[109,55,.03]])G.tone(throat,a,b,4.6,l*near,.7,'sawtooth',.15)
 }

 // --- What it wants ------------------------------------------------------
 function wish(o,t,me,G){
  const e=o.trip,mine=o.prey===G.me&&t<o.wrath
  if(!wild(o)&&t-o.born<G.settle)return
  if(mine&&e?.kind==='hunt'&&e.who===G.me&&!e.shift&&e.strike-t<5.2&&e.strike-t>3.8){
   const a=me.ship?me.eye:me.ground;if(len(a[0]-e.target[0],a[1]-e.target[1],a[2]-e.target[2])>25&&t-(o.shifted||0)>3){o.shifted=t;G.post(o,'hammer',a)}
   return
  }
  if(G.driven===o||!free(o,t)&&!(mine&&e.kind!=='hunt'&&ridden(o,t)==null))return
  const d=len(o.x-me.x,o.y-me.y)
  const want=(name,drive,need,act)=>({name,type:'titan 5',seed:o.id,drive,need,act}),seen=o.visited??(wild(o)?-1e9:o.born-1e9)
  decide.pick(o,[
   mine&&want('Come after you','defend',1,()=>{if(d<7000&&t-(o.struck||-1e9)>6)G.ask(o,'hunt',me.ship?me.eye:me.ground);return true}),
   // Curious once in a while about somebody on the ground.
   !mine&&!me.ship&&d<3000*o.k&&t>(o.wrath>0?o.wrath+30:-1)&&want('Look at you','look',(t-seen)/(wild(o)?640:520),()=>{G.ask(o,'look',me.ground);return true}),
   want('Fly its round','rest',0,()=>true)])
 }
 function want(o,kind,t,a,event,G){
  const [,,,x,y,z,other]=a,e=o.trip,at=[x,y,z]
  if(kind==='ride')return drive(o,t,at,Math.round(other),event,G)
  if(kind==='hammer'||kind==='sweep'){
   const by=ridden(o,t)
   if(by!=null&&kind==='sweep'){if(by===event.author)o.gust=t;return}
   if(by!=null){
    if(by!==event.author||e.dive>t-1)return
    const from=e.helm.at(t-e.at),d=len(x-from.x,y-from.y);if(d>4000*o.k)return
    const dive=swoop({...from},at,o.k);Object.assign(e,{from,helm:helm(o,from,t,{...e.ask,dive,go:Math.max(.4,e.ask.go),way:dive.at(dive.span).b,lift:1},G),at:t,said:t,dive:t+dive.span,spot:at});return
   }
   if(kind==='hammer'&&e?.kind==='hunt'&&!e.shift&&e.who===event.author&&t<e.strike-1&&t>e.at){
    // It corrects its dive once, by no more than a few hundred metres.
    const d=at.map((v,i)=>v-e.target[i]),n=len(...d),f=Math.min(1,300*o.k/Math.max(1,n));e.shift={t,d:d.map(v=>v*f)}
    e.back=homeward(o,{...e.to,x:e.to.x+e.shift.d[0],y:e.to.y+e.shift.d[1],z:e.to.z+e.shift.d[2]},e.off,G)
   }
   return
  }
  // Somebody who shot it is worth breaking off a visit for.
  if(kind!=='look'&&kind!=='hunt'||!free(o,t)&&!(kind==='hunt'&&o.trip.kind!=='hunt'&&ridden(o,t)==null))return
  const from=living(o,t,G);if(len(x-from.x,y-from.y)>9000*o.k)return
  if(kind==='look'){if(t<o.wrath)return;o.visited=t;visit(o,t,at,event.author,G)}
  else{o.struck=t;pass(o,t,at,event.author,'hunt',G);o.struck=o.trip.strike}
  if(!wild(o))G.keep(o,o.trip.off+o.trip.back.span+20)
 }
 function drive(o,t,[x,y,z],code,event,G){
  const by=ridden(o,t),over=!!(code&65536);if(by!=null&&by!==event.author||over&&by==null)return
  const ask={way:(code&4095)/4096*TAU,go:(code>>12&15)/15,lift:(code>>17&3)-1}
  const p=living(o,t,G),q=living(o,t-.5,G);let from={...p,vz:p.vz??(p.z-q.z)*2,w:p.w??wrap(p.b-q.b)*2}
  // Heard of late, or lost on the way: it is where its rider says it is.
  if(len(p.x-x,p.y-y)>120*o.k+p.v*(1+1.5*Math.min(1,Math.max(0,event.age))))from={...from,x,y,z}
  if(over){Object.assign(o.trip,{over:t,back:homeward(o,from,t,G)});return}
  const dive=by!=null&&o.trip.dive>t?null:undefined;if(dive===null){Object.assign(o.trip,{said:t,ask});return}
  o.wrath=-1e12;o.trip={kind:'ride',from,who:event.author,at:t,said:t,ask,helm:helm(o,from,t,ask,G),dive:o.trip?.dive>t-4?o.trip.dive:undefined,spot:o.trip?.spot}
  if(!wild(o))G.keep(o,t+120)
 }
 function answer(o,t,event,G){o.prey=event.author;o.wrath=t+55;if(event.age<2&&G.camera&&t-(o.cried??-9)>4)cry(o,G.camera.x,G.camera.y,1,t,G)}
 function warning(o,t,who,G){
  const e=o.trip;if(e?.kind!=='hunt'||t<e.at)return null
  const eta=e.strike-t;if(eta>9||eta<-1)return null
  const at=aimOf(e),land=at[2]<G.terrain(at[0],at[1])+60*o.k,gap=reachOf(o,e,G,who)
  return {eta,gap,near:900*o.k,kind:'TALON DIVE',ring:land?[...at,RAKE*o.k]:null}
 }

 // --- Riding it ----------------------------------------------------------
 const host=(o,t,G)=>{
  const by=ridden(o,t),up=o.airborne,mine=G.driven===o
  return {z:o.z-(up?200:TALL)*o.k,h:(up?400:870)*o.k,r:330*o.k,reach:2300*o.k,on:mine,far:up,ask:up&&by==null?{label:'Call it down',do:()=>{
   if(t<o.wrath)return G.notify(o.name+' is angry with you')
   if(!free(o,t))return G.notify(o.name+' is already on its way')
   const [x,y]=G.local();o.wrath=Math.min(o.wrath,t);G.notify('You call '+o.name);G.post(o,'look',[x,y,G.terrain(x,y)])}}:null}
 }
 const seat=o=>({name:'Neck',yaw:Math.PI/2-o.yaw,at:o.saddle})
 function reins(o,G){
  let sent=-1e9,way=null,go=0,lift=0,struck=-1e9
  const post=(done=false)=>{
   const turn=((way??o.yaw)%TAU+TAU)%TAU;sent=G.now
   G.post(o,'ride',[o.x,o.y,Math.max(-1000,Math.min(19000,o.z))],(Math.round(turn/TAU*4096)&4095)+4096*Math.round(go*15)+65536*+done+131072*(lift+1))
  }
  return {flies:true,speed:()=>o.speed,words:{move:'fly',hammer:'dive',sweep:'wing blast',stomp:'climb',both:'call'},
   steer(dt,input){
    const t=G.now,by=ridden(o,t);if(!o.hp)return false
    if(by!=null&&by!==G.me){G.notify(o.name+' already has a rider');return false}
    const f=input.forward||0,l=input.side||0,push=Math.min(1,len(f,l)),want=push>.15?Math.PI/2-(s.yaw+Math.atan2(l,f)):null
    // Up and down by button, or by looking there while it flies on.
    const look=want!=null&&f>.3?s.tilt<-.16?1:s.tilt>.42?-1:0:0,rise=input.lift?Math.sign(input.lift):look
    const pace=want==null?0:Math.round((input.boost?1:mix(.12,.42,push))*15)/15,off=want==null?0:way==null?9:Math.abs(wrap(want-way)),gap=t-sent
    if(t<(o.trip?.helm&&o.trip.dive||0)+.2)return true
    if(by==null?gap>1.2:(pace!==go||rise!==lift)&&gap>.15||off>.06&&gap>.3||gap*Math.max(1,G.tempo(o))>HOLD-5){if(want!=null)way=want;go=pace;lift=rise;post()}
    return true
   },
   // Talons first at the place the player looks at.
   strike(kind){
    if(kind==='both')return this.call()
    const t=G.now
    if(kind==='sweep'){if(ridden(o,t)===G.me&&t-(o.gust??-9)>4)G.post(o,'sweep',[o.x,o.y,G.terrain(o.x,o.y)]);return}
    if(kind!=='hammer'||ridden(o,t)!==G.me||t-struck<5||!o.airborne)return
    const a=Math.PI/2-s.yaw,down=Math.max(.12,s.tilt+.02),far=clamp((o.z-G.terrain(o.x,o.y)+400*o.k)/Math.tan(down),900*o.k,3300*o.k),x=o.x+far*Math.cos(a),y=o.y+far*Math.sin(a)
    struck=t;way=a;G.post(o,'hammer',[x,y,G.terrain(x,y)])
   },
   call(){cry(o,G.camera?.x??o.x,G.camera?.y??o.y,1.4,G.now,G)},
   off(){go=0;lift=0;if(o.hp&&ridden(o,G.now)===G.me)post(true)},
   // Between its eyes, or behind the whole of it.
   lens(p,third,eye){
    const [x,y]=G.local(p),k=o.k,f=p.basis[2]
    if(!third)return [o.saddle[0]+40*k*Math.cos(o.yaw)-x,o.saddle[1]+40*k*Math.sin(o.yaw)-y,o.saddle[2]+70*k-eye]
    const far=1750*k*clamp((s.walkDistance||3.75)/3.75,.5,1.8),a=o.x-far*f[0],b=o.y-far*f[1];let z=o.z+230*k-far*f[2]
    for(const u of [0,.3,.6])z=Math.max(z,G.terrain(mix(a,o.x,u),mix(b,o.y,u))+45*k)
    return [a-x,b-y,z-eye]
   }}
 }
 const shadow=o=>o.tips?[[...o.tips[0],70*o.k],[...o.tips[1],70*o.k],[...o.face,52*o.k],[o.x,o.y,o.z,170*o.k]]:null

 // --- Its colours --------------------------------------------------------
 // Storm blue feathers and hide, an ashen belly, a crest like fire, and wings
 // of thin skin that the sun shines through. `part`, `u` along and `v` around
 // come with every corner of the mesh.
 const read='int part=int((hide.y+.3)/16.);float u=clamp((hide.y-float(part)*16.)/15.,0.,1.),v=hide.z/255.,up=.5-.5*cos(6.28318*v);'
 const paint=read+`
     float L=hide.x/255.;vec3 slate=vec3(.085,.125,.165),ash=vec3(.52,.47,.40),wine=vec3(.30,.055,.045),flame=vec3(.92,.30,.06),bone=vec3(.60,.52,.40);
     vec3 face=normalize(cross(dFdx(rel),dFdy(rel)));if(dot(face,rel)>0.)face=-face;
     vec3 beam=ambient*vec3(1.10,1.02,.92);
     if(part==3||part==14){
      float d=dot(face,solarRay),root=smoothstep(.62,.95,u),rib=abs(fract(u*5.+.5)-.5);
      vec3 skin=mix(mix(wine,vec3(.40,.13,.07),v),slate*1.25,.75*root+.25*(1.-v));
      skin*=.72+.28*smoothstep(0.,.10,rib);
      float vein=titanCrease(vec3(u*52.+5.*titanNoise(vec3(u*24.,v*4.,8.)),v*3.6+2.4*titanNoise(vec3(u*30.,v*6.,3.)),1.));vein=smoothstep(.86,.98,vein)*(1.-.45*v);
      vec3 through=mix(vec3(1.05,.34,.07),vec3(1.1,.62,.22),v)*(1.-.55*root);
      float back=max(0.,-d);
      return skin*beam*(.30+.80*max(0.,d)+.10*max(0.,face.z))*(1.-.35*vein)+through*beam*(.10+.72*back)*step(0.,-d)*(1.-.62*vein);
     }
     vec3 tone=slate;float gloss=0.;
     if(part<=2){
      float back=smoothstep(.24,.62,up+.10*(titanNoise(vec3(u*14.,v*9.,float(part)))-.5));tone=mix(ash,slate,back);
      float bar=smoothstep(.30,.62,titanNoise(vec3(u*22.+3.*up,up*2.,7.+float(part))));tone=mix(tone,mix(vec3(.05,.20,.24),slate*.45,bar),.55*back);
      if(part==2)tone=mix(tone,flame*.6,smoothstep(.72,1.,u)*back);
      if(part==1)tone=mix(tone,wine*1.5,.55*smoothstep(.35,.05,up)*smoothstep(.1,.6,u));gloss=.35;
     }else if(part==4)tone=mix(slate*1.5,slate,up);
     else if(part==5)tone=mix(slate*1.15,vec3(.34,.20,.14),u);
     else if(part==6)tone=mix(mix(ash*.8,slate,smoothstep(.2,.7,up)),vec3(.16,.13,.11),smoothstep(.6,.8,u));
     else if(part==7){tone=vec3(.20,.165,.13);gloss=.3;}
     else if(part==8){tone=mix(vec3(.12,.10,.09),vec3(.035,.035,.04),u);gloss=1.;}
     else if(part==9||part==10){
      float s=smoothstep(.16,.42,u);tone=mix(slate*.9,bone,s);tone=mix(tone,vec3(.10,.075,.07),smoothstep(.72,1.,u));
      tone=mix(tone,flame*.8,part==9?.55*smoothstep(.10,.02,abs(up-.55))*s*(1.-u):0.);tone*=.86+.28*titanNoise(vec3(u*7.,v*60.,2.));gloss=.8;
     }else if(part==11){float band=smoothstep(.35,.7,titanNoise(vec3(u*9.,up*3.,5.)));tone=mix(mix(wine*1.7,flame,smoothstep(.05,.45,u)),vec3(1.,.55,.12),.45*band);tone=mix(tone,vec3(.06,.03,.04),smoothstep(.80,1.,u));}
     else if(part==12){float rib=smoothstep(.10,.03,abs(v-.5));tone=mix(slate*1.7,vec3(.055,.18,.22),smoothstep(.2,.8,u));tone=mix(tone,slate*.45,smoothstep(.72,.95,u));tone=mix(tone,ash,.6*rib);gloss=.3;}
     else if(part==15){tone=mix(vec3(.46,.38,.27),vec3(.86,.80,.68),u);gloss=1.;}
     else if(part==13)tone=vec3(.42,.07,.06)*(1.-.5*u);
     vec3 lit=tone*beam*(.24+.98*L);
     vec3 ray=normalize(rel);lit+=beam*gloss*.35*pow(max(0.,dot(reflect(ray,face),solarRay)),18.);
     // Light that slips past its outline.
     lit+=beam*vec3(.35,.48,.62)*.22*pow(1.-abs(dot(ray,face)),4.);
     return lit;`
 // Down to a storey: scales on the hide, barbs on a feather, folds in the skin.
 const skin=read+`
      vec2 q=vec2(u,v)*(part==0?vec2(510.,560.):part==1?vec2(420.,270.):part==2?vec2(800.,150.):part==3||part==14?vec2(1900.,560.):part==4?vec2(560.,250.):part==5?vec2(600.,90.):part==6?vec2(380.,230.):part==9||part==10?vec2(380.,200.):part==11?vec2(420.,230.):part==12?vec2(130.,40.):vec2(90.,60.));
      vec3 w=vec3(q,float(part)*31.);
      if(part==3||part==14){
       float a=SHOW(26.),b=SHOW(8.);if(a>0.){float f=titanCrease(vec3(q.x/11.,q.y/64.,3.));height+=2.2*f*a;tone+=.20*(f-.6)*a;}
       if(b>0.){float f=titanCrease(vec3(q.x/6.,q.y/7.,9.));height+=.5*f*b;tone+=.16*(f-.6)*b;}
      }else if(part==12){
       float b=SHOW(5.),side=abs(v-.5);float f=.5+.5*cos((q.x-46.*side)*2.1);height+=.35*f*b;tone+=.30*(f-.5)*b;
      }else if(part==11){
       float b=SHOW(12.);float f=titanCrease(vec3(q.x/52.,q.y/8.,2.));height+=1.1*f*b;tone+=.22*(f-.6)*b;
      }else if(part==9||part==10||part==8){
       float b=SHOW(14.),e=SHOW(3.);float f=titanCrease(vec3(q.x/60.,q.y/6.5,2.));height+=.9*f*b;tone+=.18*(f-.6)*b;
       if(e>0.){float g=titanNoise(w/1.4);tone+=.16*(g-.5)*e;height+=.12*g*e;}
      }else{
       float a=SHOW(15.),b=SHOW(4.2),e=SHOW(1.2);
       if(a>0.){vec2 g=titanScale(w/vec3(17.,12.,17.));float c2=1.-smoothstep(.28,.72,g.x);height+=2.4*c2*a;tone+=(.30*(c2-.6)+.14*(g.y-.5))*a;}
       if(b>0.){vec2 g=titanScale(w/vec3(4.4,3.6,4.4));float c2=1.-smoothstep(.3,.7,g.x);height+=.5*c2*b;tone+=(.18*(c2-.6)+.08*(g.y-.5))*b;}
       if(e>0.){float g=titanNoise(w/.9);height+=.10*g*e;tone+=.14*(g-.5)*e;}
      }
      if(part==11)glow+=vec3(.55,.14,.02)*night*.35*smoothstep(.2,.6,u)*(1.-smoothstep(.75,.95,u))*(.6+.4*sin(t*.8+u*5.));
      if(part==13)glow+=vec3(.9,.26,.05)*.35*(1.-u);`

 titanKinds.add(5,{name:'Umbra',title:'The shadow that covers a valley',about:'Winged beast',body:'umbra',hint:'It circles, then comes down to look at you',
  size:k=>(Math.round(200*k)*10).toLocaleString('en-US')+' m from wing to wing',paint,skin,
  mover:{hurry(o,by){o.skip=(o.skip||0)+by;if(o.trip)for(const k of ['at','strike','down','off','said','over','dive'])if(o.trip[k]!=null)o.trip[k]-=by;if(o.tick)o.tick-=by},settle(o){o.skip=0;o.trip=null},
   home:(x,y,G)=>G.terrain(x,y)<3200,whereabouts:(o,t,G)=>state(o,t,G),pose,impacts,wish,want,answer,warning,voice,host,seat,reins,rider:ridden,shadow,distance:900,call:2600,falls:true}})
})()
