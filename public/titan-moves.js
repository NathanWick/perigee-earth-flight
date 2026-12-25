// What a Titan does with its body on purpose: the ways it walks when it leaves
// its route, and the moves it makes with its fists, feet and back. Everything
// here follows from times and places alone, so every player sees the same
// move. giants.js decides when, source/giants.h draws it. Metres at size one
// around the actor: ahead, left and up.
globalThis.titanMoves=(()=>{
 const TAU=2*Math.PI,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),sat=v=>Math.min(1,Math.max(0,v)),mix=(a,b,t)=>a+(b-a)*t
 const ease=(a,b,t)=>{const u=sat((t-a)/(b-a));return u*u*(3-2*u)}
 const lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))

 // --- Walking ------------------------------------------------------------
 // The shortest way from one place and heading to another without turning
 // tighter than radius r: a turn, a straight and a turn.
 function dubins([ax,ay,ah],[bx,by,bh],r){
  const dx=bx-ax,dy=by-ay,D=Math.hypot(dx,dy)/r,th=Math.atan2(dy,dx),a=ah-th,b=bh-th,mod=v=>{v%=TAU;return v<-1e-9?v+TAU:Math.max(0,v)}
  const sa=Math.sin(a),sb=Math.sin(b),ca=Math.cos(a),cb=Math.cos(b),cab=Math.cos(a-b);let best=null
  const offer=(t,p,q,k)=>{if(!best||t+p+q<best.t+best.p+best.q)best={t,p,q,k}}
  let v=2+D*D-2*cab+2*D*(sa-sb)
  if(v>=0){const w=Math.atan2(cb-ca,D+sa-sb);offer(mod(w-a),Math.sqrt(v),mod(b-w),[1,1])}
  v=2+D*D-2*cab+2*D*(sb-sa)
  if(v>=0){const w=Math.atan2(ca-cb,D-sa+sb);offer(mod(a-w),Math.sqrt(v),mod(w-b),[-1,-1])}
  v=-2+D*D+2*cab+2*D*(sa+sb)
  if(v>=0){const p=Math.sqrt(v),w=Math.atan2(-ca-cb,D+sa+sb)-Math.atan2(-2,p);offer(mod(w-a),p,mod(w-b),[1,-1])}
  v=-2+D*D+2*cab-2*D*(sa+sb)
  if(v>=0){const p=Math.sqrt(v),w=Math.atan2(ca+cb,D-sa-sb)-Math.atan2(2,p);offer(mod(a-w),p,mod(b-w),[-1,1])}
  return {...best,r,from:[ax,ay,ah],length:(best.t+best.p+best.q)*r}
 }
 // The same way as a smooth line: [x, y, heading] by distance along it.
 function track(from,to,r){
  const d=dubins(from,to,r),n=Math.max(4,Math.ceil(d.length/18)),raw=[]
  let [x,y,h]=from
  const step=d.length/n
  for(let i=0;i<=n;i++){
   raw.push([x,y])
   const u=(i+.5)*step/r,k=u<d.t?d.k[0]:u<d.t+d.p?0:d.k[1]
   const g=h+k*step/r/2;x+=step*Math.cos(g);y+=step*Math.sin(g);h+=k*step/r
  }
  // Round off where a turn begins and ends. Both ends stay where they are.
  const at=i=>i<0?[from[0]+i*step*Math.cos(from[2]),from[1]+i*step*Math.sin(from[2])]:i>n?[to[0]+(i-n)*step*Math.cos(to[2]),to[1]+(i-n)*step*Math.sin(to[2])]:raw[i]
  const line=[],wide=5
  for(let i=0;i<=n;i++){let X=0,Y=0,W=0;for(let j=-wide;j<=wide;j++){const w=wide+1-Math.abs(j),p=at(i+j);X+=w*p[0];Y+=w*p[1];W+=w}line.push([X/W,Y/W])}
  const out=new Float64Array(3*(n+1))
  for(let i=0;i<=n;i++){
   const a=i?line[i-1]:line[0],b=i<n?line[i+1]:line[n],q=i===0?from[2]:i===n?to[2]:Math.atan2(b[1]-a[1],b[0]-a[0])
   out[3*i]=line[i][0];out[3*i+1]=line[i][1];out[3*i+2]=i?out[3*i-1]+wrap(q-out[3*i-1]):q
  }
  return {length:d.length,at(s){
   const u=Math.min(n,Math.max(0,s/step)),i=Math.min(n-1,Math.floor(u)),f=u-i,j=3*i
   return {x:mix(out[j],out[j+3],f),y:mix(out[j+1],out[j+4],f),b:mix(out[j+2],out[j+5],f)}
  }}
 }
 // From speed v0 through speed c to speed v1, each change a smooth ramp.
 function law(v0,c,v1,a,b,m){
  const ramp=(from,to,span,u)=>{const x=sat(u/span);return span*(from*x+(to-from)*(x*x*x-x*x*x*x/2))}
  const first=ramp(v0,c,a,a),span=a+m+b
  return {span,total:first+c*m+ramp(c,v1,b,b),at(u){
   u=Math.min(span,Math.max(0,u))
   if(u<a)return [ramp(v0,c,a,u),mix(v0,c,ease(0,a,u))]
   if(u<a+m)return [first+c*(u-a),c]
   return [first+c*m+ramp(c,v1,b,u-a-m),mix(c,v1,ease(0,b,u-a-m))]
  }}
 }
 // Cover `total` with cruising speed c, in whatever time that takes.
 function byPace(total,v0,c,v1,ramp){
  let a=Math.max(.05,ramp*Math.abs(c-v0)/c),b=Math.max(.05,ramp*Math.abs(c-v1)/c)
  const need=(a*(v0+c)+b*(v1+c))/2
  if(need>total){a*=total/need;b*=total/need;return law(v0,c,v1,a,b,0)}
  return law(v0,c,v1,a,b,(total-need)/c)
 }
 // Cover `total` in exactly `span`. The cruising speed follows.
 function bySpan(total,v0,v1,span){
  const a=Math.min(1,span/2.5),c=(total-a*(v0+v1)/2)/(span-a)
  return {...law(v0,c,v1,a,a,span-2*a),cruise:c}
 }

 // Under somebody's control. From a place, a heading and a stride it walks on
 // towards the heading that was asked for, or comes to rest on both feet.
 // `go` is how many strides a second, `reach` metres a stride, `turn` the
 // fastest it turns. Steps of a fixed length make every computer agree.
 // Nobody at the reins for `hold` seconds, and it stops by itself. `r` in
 // `from` is how long its strides are now: they grow into a run and back.
 const DT=.05
 function helm(from,{way,go,reach,turn,hold,span}){
  const n=Math.ceil(span/DT),rows=new Float64Array(7*(n+1)),brake=.1*Math.max(1,(from.v||0)/.13)
  let {x,y,b,e,v=0,w=0,r=reach}=from,stop=null
  const put=i=>{const j=7*i;rows[j]=x;rows[j+1]=y;rows[j+2]=b;rows[j+3]=e;rows[j+4]=v;rows[j+5]=w;rows[j+6]=r}
  put(0)
  for(let i=1;i<=n;i++){
   let dv
   if(go>0&&i*DT<hold){v+=(go-v)*(1-Math.exp(-DT/1.1))}
   else if(v>0){
    // The next place where both soles are on the ground.
    // One that slows down for this step already takes no other.
    stop??=Math.ceil(2*(e+.8*brake*Math.min(1,(v/.09)**2)))/2
    v=e<stop-brake?Math.max(v,Math.min(.09,v+.05*DT)):Math.min(v,Math.max(.012,v*Math.sqrt(Math.max(0,stop-e)/Math.max(1e-6,stop-e+v*DT/2))))
   }
   r+=(reach-r)*(1-Math.exp(-DT/1.3))
   const off=wrap(way-b),want=v>0&&stop==null?Math.max(-turn,Math.min(turn,off*.9))*Math.min(1,v/.07):0
   w+=(want-w)*(1-Math.exp(-DT/.8))
   if(stop!=null)w*=Math.min(1,v/.05)
   dv=v*DT
   if(stop!=null&&e+dv>=stop){dv=stop-e;v=0;w=0}
   b+=w*DT;e+=dv
   // Turned away from where it should go, it steps nearly on the spot.
   const far=dv*r*(stop==null?mix(1,.1,ease(.5,2.1,Math.abs(off))):1)
   x+=far*Math.cos(b);y+=far*Math.sin(b)
   put(i)
  }
  const row=u=>{
   const i=Math.min(n-1,Math.max(0,Math.floor(u))),f=sat(u-i),j=7*i,r=k=>mix(rows[j+k],rows[j+7+k],f)
   return {x:r(0),y:r(1),b:r(2),e:r(3),rate:r(4),w:r(5),r:r(6)}
  }
  return {span:n*DT,at:u=>row(u/DT),end:row(n),place(q){
   if(q>=rows[7*n+3]){const l=row(n),d=(q-l.e)*l.r;return {x:l.x+d*Math.cos(l.b),y:l.y+d*Math.sin(l.b),b:l.b}}
   if(q<=rows[3]){const d=(q-rows[3])*rows[6];return {x:rows[0]+d*Math.cos(rows[2]),y:rows[1]+d*Math.sin(rows[2]),b:rows[2]}}
   let a=0,c=n;while(c-a>1){const i=(a+c)>>1;if(rows[7*i+3]<=q)a=i;else c=i}
   const d=rows[7*c+3]-rows[7*a+3];return row(a+(d>0?(q-rows[7*a+3])/d:0))
  }}
 }

 // --- Moves --------------------------------------------------------------
 // When each lands and when it is over, in seconds. What comes down on the
 // ground takes longer, so whoever stands there can get away. The blows between
 // two Titans follow each other as fast as a boxer's (`pace` 1).
 const slow=1.2,kinds={
  jab:{pace:1,hit:.36,end:.86},cross:{pace:1,hit:.48,end:1.12},hook:{pace:1,hit:.62,end:1.3},dig:{pace:1,hit:.56,end:1.15},
  upper:{pace:1,hit:.68,end:1.5},slam:{pace:1,hit:1.0,end:2.2},shove:{pace:1,hit:.66,end:1.7},kick:{pace:1,hit:.8,end:1.8},
  cover:{pace:1,end:.9},slip:{pace:1,end:.95},duck:{pace:1,end:1.05},flinch:{pace:1,end:1},reel:{pace:1,end:2.5},grapple:{pace:1,end:3.6},
  hammer:{hit:3.9,end:7.6,label:'HAMMER FIST'},both:{hit:4.4,end:8.6,label:'BOTH FISTS'},
  sweep:{hit:3.7,end:7.4,label:'SWEEPING HAND'},stomp:{pace:1.45,hit:3.1,end:6.4,label:'STOMP'},
  swat:{hit:2.2,end:4.8,label:'SWAT'},
  nod:{pace:1.5,end:3.4},clasp:{pace:1.5,end:6.4},wave:{pace:1.5,end:5},stare:{pace:1,end:6.6},knee:{pace:1,end:5.4},fall:{end:15},roar:{end:7.5}
 }
 for(const k of Object.values(kinds)){k.pace??=slow;k.end*=k.pace;if(k.hit)k.hit*=k.pace}
 // Where the bow and the turn of the waist take a point of the upright body.
 // The same as `turned` and `carry` in source/titan-body.h.
 // How deep it bends and squats goes by how high its hips are.
 const squat=body=>(body?.hinge??430)/430
 function turned(g,x,y,z){
  const c=Math.cos(g[9]),s=Math.sin(g[9]),d=Math.cos(g[11]),e=Math.sin(g[11]),X=x*c+z*s
  return [X*d-y*e,X*e+y*d,z*c-x*s]
 }
 function carry(g,x,y,z){
  const hinge=g.hinge??430
  const v=turned(g,x-g[2]*y,y+g[2]*x+g[1]*(z-hinge+20)+g[0],z-g[1]*y-hinge)
  return [v[0]+g[10],v[1],v[2]+hinge+g[8]]
 }
 // The other way: a direction as the bowed chest sees it.
 function within(g,x,y,z){
  const d=Math.cos(g[11]),e=Math.sin(g[11]),c=Math.cos(g[9]),s=Math.sin(g[9]),X=x*d+y*e
  return [X*c-z*s,y*d-x*e,z*c+X*s]
 }
 // One with low hips is near the ground already and bends down less.
 const near=body=>Math.min(1,squat(body)**3)
 // How deep it must bow and squat for a hand to get to a place.
 function stoop(body,side,at,twist){
  let best={q:0,d:Infinity}
  for(let q=0;q<=1.001;q+=.04){
   const g=Object.assign([0,0,0,0,0,0,0,0,-190*q*squat(body),1.25*q,-34*q,twist],{hinge:body.hinge}),p=carry(g,body.shoulder[0],side*body.shoulder[1],body.shoulder[2])
   const d=Math.hypot(p[0]-at[0],p[1]-at[1],p[2]-at[2])
   // A head never goes into the ground, so a long arm does the rest.
   if(q&&carry(g,body.headX+90,0,body.headZ)[2]<body.low)return best.q
   if(d<=.96*body.arm)return q
   if(d<best.d)best={q,d}
  }
  return best.q
 }
 const still=()=>({bend:0,drop:0,back:0,twist:0,sway:0,nod:0,jaw:0,hands:[{p:[0,0,0],w:0,curl:1.5,flat:0},{p:[0,0,0],w:0,curl:1.5,flat:0}],foot:null})
 const handOf=(P,side)=>P.hands[side>0?0:1]
 // Lay one intention for a hand over the last one.
 function hold(P,side,p,w,curl=1.5,flat=0){
  if(w<=0)return
  const h=handOf(P,side),v=w/(w+h.w*(1-w))
  h.p=h.w?lerp(h.p,p,v):p;h.curl=mix(h.curl,curl,h.w?v:1);h.flat=mix(h.flat,flat,h.w?v:1);h.w=w+h.w*(1-w)
 }
 // One whole posture passing into another.
 function between(a,b,u){
  const P=still();for(const k of ['bend','drop','back','twist','sway','nod','jaw'])P[k]=mix(a[k],b[k],u)
  P.hands=P.hands.map((_,i)=>{const x=a.hands[i],y=b.hands[i],w=mix(x.w,y.w,u),v=w?y.w*u/w:u;return {p:lerp(x.p,y.p,v),w,curl:mix(x.curl,y.curl,v),flat:mix(x.flat,y.flat,v)}})
  return P
 }
 function curve(a,b,c,u){return a.map((v,i)=>(1-u)*(1-u)*v+2*u*(1-u)*b[i]+u*u*c[i])}
 // A height given for a body whose shoulders are at 752, on this one.
 const high=(body,z)=>z+(body?body.shoulder[2]-752:0)*Math.min(1,Math.max(0,(z-300)/450))
 const bow=(P,q)=>{P.bend+=1.25*q;P.drop+=190*q;P.back-=34*q}
 const aside=at=>Math.max(-.8,Math.min(.8,Math.atan2(at[1],Math.max(60,at[0]))))
 // As far toward a place as the arm on that side goes, or a share of it.
 function reach(body,side,at,share){
  const s=[body.shoulder[0],side*body.shoulder[1],body.shoulder[2]],d=[at[0]-s[0],at[1]*.94+side*34-s[1],at[2]-s[2]],n=Math.hypot(...d)||1,l=Math.min(n,share*body.arm)
  return s.map((v,i)=>v+d[i]/n*l)
 }
 // From the wrist to the knuckles of a closed fist.
 const FIST=94
 // Where the wrist is when the knuckles touch `at`, coming from the shoulder,
 // or for `lift` and `side` more from below or from the side.
 function wristFor(body,side,at,across=0,lift=0){
  const s=[body.shoulder[0]+90,side*body.shoulder[1]*.6,body.shoulder[2]],d=[at[0]-s[0],at[1]-s[1]-side*across,at[2]-s[2]+lift],n=Math.hypot(...d)||1
  return at.map((v,i)=>v-d[i]/n*FIST)
 }
 // Thrown: slowly out of the guard, fastest where it lands, and home at once.
 const thrown=(u,k,from=.1)=>sat((u-from)/(k.hit-from))**1.7
 // One move, u seconds after it began. `at` is its target around the actor.
 const act={
  // Down it comes to look: hips low, chest between the knees, hands on the
  // ground on either side of you, the head last and closest.
  look(P,u,{q,floor,body}){
   const n=near(body)*q;P.bend+=1.07*n;P.drop+=232*n;P.back-=66*n
   for(const side of [1,-1]){const w=ease(.15,.8,q);hold(P,side,[mix(120,235,q),side*mix(330,376,q),mix(420,floor(235,side*376)+52,ease(.2,.95,q))],w,.18,1)}
  },
  // Down on one knee and one hand, while the open right hand goes to the ground.
  // giants.js places that hand.
  lay(P,u,{q,floor,body}){
   const n=near(body)*q;P.bend+=n;P.drop+=226*n;P.back-=52*n;P.twist-=.06*q
   const w=ease(.15,.8,q);hold(P,1,[mix(120,225,q),mix(330,372,q),mix(420,floor(225,372)+52,ease(.2,.95,q))],w,.18,1)
  },
  guard(P,u,{q,body}){
   P.bend+=.09*q;P.drop+=40*q
   for(const side of [1,-1])hold(P,side,[205+12*Math.sin(u*1.7+side),side*(118+8*Math.sin(u*1.3)),high(body,side>0?800:760)+14*Math.sin(u*1.9+side)],q)
  },
  hammer(P,u,{at,side,body}){
   const up=ease(0,2.5,u)*(1-ease(3.0,3.6,u)),down=sat((u-3.0)/.9)**1.8,back=ease(5.1,7.6,u),q=down*(1-back)
   const wrist=[at[0]-34,at[1],at[2]+94],turn=aside(at),deep=stoop(body,side,wrist,turn)
   P.bend-=.27*up;P.drop+=26*up;P.twist+=turn*(up*.5+q)+side*.30*up;bow(P,deep*q)
   const top=[-150,side*205,high(body,1175)]
   hold(P,side,curve(top,[at[0]*.8+150,mix(side*205,at[1],.6),high(body,1010)],wrist,down),ease(0,1.6,u)*(1-back),1.6)
   hold(P,-side,[210,-side*250,560],up*.8,1.1)
   P.jaw=Math.max(P.jaw,ease(2.3,3.2,u)*(1-ease(3.9,4.8,u)))
  },
  both(P,u,{at,body}){
   const up=ease(0,2.9,u)*(1-ease(3.4,4.1,u)),down=sat((u-3.4)/1)**1.8,back=ease(5.9,8.6,u),q=down*(1-back),turn=aside(at)
   P.bend-=.36*up;P.drop+=40*up;P.twist+=turn*(up*.6+q)
   let deep=0
   for(const side of [1,-1]){
    const n=Math.hypot(at[0],at[1])||1,wrist=[at[0]-34-side*54*at[1]/n,at[1]+side*54*at[0]/n,at[2]+94]
    deep=Math.max(deep,stoop(body,side,wrist,turn))
    hold(P,side,curve([-190,side*82,high(body,1195)],[at[0]*.8+170,wrist[1]*.7+side*20,high(body,1080)],wrist,down),ease(0,1.9,u)*(1-back),1.6)
   }
   bow(P,deep*q);P.jaw=Math.max(P.jaw,ease(2.6,3.6,u)*(1-ease(4.4,5.6,u)))
  },
  // A flat hand comes round just above the ground, from its own side across.
  sweep(P,u,{at,side,body}){
   const far=Math.max(230,Math.hypot(at[0],at[1])),mid=Math.atan2(at[1],at[0]),q=ease(0,2.4,u)*(1-ease(5.2,7.4,u)),f=ease(2.7,4.7,u),turn=aside(at)
   const way=mid+side*mix(1.15,-1.15,f),low=ease(1.2,2.7,u)*(1-ease(4.5,5.4,u)),wrist=[far*Math.cos(way)-40,far*Math.sin(way),at[2]+mix(330,82,low)]
   const deep=stoop(body,side,[far*Math.cos(mid),far*Math.sin(mid),at[2]+82],turn)
   P.twist+=(turn+side*mix(.5,-.5,f))*q;bow(P,deep*q)
   hold(P,side,wrist,q,.3);hold(P,-side,[90,-side*330,470],q*.7,.5)
  },
  stomp(P,u,{at,side,floor}){
   const lift=ease(0,1.9,u),fall=sat((u-2.5)/.6)**1.8,home=ease(4.3,6.3,u),up=lift*(1-fall)+.32*4*home*(1-home)
   P.foot={side,x:Math.max(-60,Math.min(330,at[0]-20)),y:side*Math.max(70,Math.min(330,side*at[1])),z:at[2]+235*up,w:ease(.1,1.9,u)*(1-home),up}
   P.sway-=side*58*ease(0,1.2,u)*(1-ease(4.6,6.2,u));P.bend+=.16*lift*(1-home)+.08*fall*(1-home);P.drop+=30*fall*(1-home)
   for(const s of [1,-1])hold(P,s,[40+60*lift,s*410,560+90*up],.75*lift*(1-home),.6)
  },
  // Up at a ship, wide open, the way one swats a fly.
  swat(P,u,{at,side,body}){
   const cock=ease(0,1.35,u),f=sat((u-1.55)/1.25),back=ease(3.2,4.8,u),n=Math.hypot(at[0],at[1])||1,reach=Math.min(n,470)
   const dir=[at[0]/n,at[1]/n],hit=[dir[0]*reach-30,dir[1]*reach,Math.min(1230,Math.max(240,at[2]))-20],start=[-90,side*455,hit[2]*.6+250],end=[hit[0]*.55,hit[1]-side*380,hit[2]-60]
   const p=f<.52?curve(start,[hit[0]*.7+60,side*400,hit[2]],hit,f/.52):curve(hit,[hit[0]+60,hit[1]-side*200,hit[2]],end,(f-.52)/.48)
   P.twist+=(aside(at)*.7+side*mix(.45,-.5,ease(.1,.9,f)))*cock*(1-back)
   if(hit[2]<560)bow(P,stoop(body,side,hit,aside(at))*cock*(1-back));else P.bend-=.12*cock*(1-back)
   hold(P,side,p,cock*(1-back),.22)
  },
  // Titan against Titan. Straight from the guard with the hand in front, a
  // quick turn of the shoulder behind it,
  jab(P,u,{at,side,body}){
   const k=kinds.jab,f=thrown(u,k,.06),back=ease(k.hit+.04,k.end,u),w=ease(0,.1,u)*(1-back)
   P.twist+=(aside(at)*.6-side*.52*f)*w;P.bend+=.05*f*w;P.drop+=22*w
   hold(P,side,lerp([190,side*120,high(body,800)],wristFor(body,side,at),f*(1-back)),ease(0,.08,u)*(1-ease(k.end-.25,k.end,u)),1.6)
  },
  // then from the back hand with the hips and the whole back in it.
  cross(P,u,{at,side,body}){
   const k=kinds.cross,f=thrown(u,k,.14),load=ease(0,.18,u)*(1-f),back=ease(k.hit+.07,k.end,u),w=ease(0,.14,u)*(1-back)
   P.twist+=(aside(at)*.6+side*(.34*load-.80*f))*w;P.bend+=(-.06*load+.12*f)*w;P.back+=(-24*load+30*f)*w;P.drop+=44*w;P.jaw=Math.max(P.jaw,.5*w)
   hold(P,side,lerp([110,side*180,high(body,790)],wristFor(body,side,at),f*(1-back)),ease(0,.12,u)*(1-ease(k.end-.3,k.end,u)),1.6)
  },
  // Round from the side with a bent arm, into the cheek,
  hook(P,u,{at,side,body}){
   const k=kinds.hook,f=thrown(u,k,.2),load=ease(0,.26,u)*(1-f),on=ease(k.hit,k.hit+.24,u),back=ease(k.hit+.16,k.end,u),w=ease(0,.18,u)*(1-back),hit=wristFor(body,side,at,-230)
   P.twist+=(aside(at)*.5+side*(.52*load-.68*f-.16*on))*w;P.bend+=(.03+.07*f)*w;P.drop+=(54*load+34)*w;P.sway+=side*(18*load-26*f)*w;P.jaw=Math.max(P.jaw,.6*w)
   hold(P,side,curve([70,side*330,high(body,740)],[at[0]*.62,at[1]*.4+side*440,at[2]-10],hit,f).map((v,i)=>v+(i===1?-side*60:i?-20:-30)*on),ease(0,.16,u)*(1-ease(k.end-.35,k.end,u)),1.6)
  },
  // or low, into the ribs.
  dig(P,u,{at,side,body}){
   const k=kinds.dig,f=thrown(u,k,.18),load=ease(0,.22,u)*(1-f),back=ease(k.hit+.1,k.end,u),w=ease(0,.16,u)*(1-back)
   P.twist+=side*(.40*load-.66*f)*w;P.bend+=(.10*load+.12*f)*w;P.drop+=(80*load+128*f)*w;P.sway+=side*22*load*w
   hold(P,side,curve([40,side*250,high(body,470)],[at[0]*.55,side*330,at[2]-40],wristFor(body,side,at,-150,20),f),ease(0,.14,u)*(1-ease(k.end-.35,k.end,u)),1.6)
  },
  // Up from the knees and under the chin.
  upper(P,u,{at,side,body}){
   const k=kinds.upper,load=ease(0,.34,u),f=thrown(u,k,.3),on=ease(k.hit,k.hit+.28,u),back=ease(k.hit+.3,k.end,u),w=ease(0,.2,u)*(1-back),hit=wristFor(body,side,at,0,260)
   P.drop+=(130*load*(1-f)-8*f)*w;P.bend+=(.32*load*(1-f)-.06*f-.14*on)*w;P.twist+=side*(.42*load*(1-f)-.42*f)*w;P.jaw=Math.max(P.jaw,w)
   hold(P,side,curve([60,side*210,high(body,430)],[at[0]*.62,side*120,at[2]-330],hit,f).map((v,i)=>v+(i>1?170:-50*(i===0))*on),ease(0,.18,u)*(1-ease(k.end-.4,k.end,u)),1.6)
  },
  // Both fists together from over the head.
  slam(P,u,{at,body}){
   const k=kinds.slam,up=ease(0,.6,u),f=sat((u-.62)/(k.hit-.62))**1.6,back=ease(k.hit+.3,k.end,u),w=ease(0,.4,u)*(1-back)
   P.bend+=(-.30*up*(1-f)+.24*f)*w;P.drop+=(20*up+62*f)*w;P.jaw=Math.max(P.jaw,w)
   for(const side of [1,-1])hold(P,side,curve([-60,side*90,high(body,1160)],[at[0]*.62,side*80,at[2]+300],[at[0]-60,at[1]+side*60,at[2]+88],f),w,1.6)
  },
  // Both palms against the chest, with the legs behind them.
  shove(P,u,{at,body}){
   const k=kinds.shove,load=ease(0,.36,u)*(1-ease(.4,.6,u)),f=ease(.4,k.hit,u),back=ease(k.hit+.3,k.end,u),w=ease(0,.3,u)*(1-back)
   P.bend+=(-.08*load+.16*f)*w;P.drop+=70*w;P.back+=(-40*load+46*f)*w
   for(const side of [1,-1])hold(P,side,lerp([130,side*190,high(body,660)],[at[0]-74,at[1]+side*112,at[2]],f),w,.12)
  },
  // The sole of a foot, for one whose legs are long enough.
  kick(P,u,{at,side}){
   const k=kinds.kick,up=ease(0,.42,u),f=sat((u-.4)/(k.hit-.4))**1.5,back=ease(k.hit+.12,k.hit+.42,u),home=ease(k.hit+.3,k.end,u),w=up*(1-home)
   P.foot={side,x:mix(mix(60,at[0]-128,f),70,back),y:side*mix(110,40,f),z:mix(230,at[2]-40,f)*(1-back)+190*back,w,up:w}
   P.sway-=side*52*w;P.bend-=.26*f*(1-back);P.back-=30*f*(1-back);P.twist+=side*.2*f*(1-back)
  },
  // --- What the other one does about it. Both forearms up,
  cover(P,u,{at,body}){
   const w=ease(0,.13,u)*(1-ease(.5,.9,u)),jolt=ease(.28,.35,u)*(1-ease(.36,.8,u)),low=at&&at[2]<.75*body.shoulder[2]?1:0
   P.bend+=(.10+.12*low)*w-.09*jolt;P.drop+=(46+44*low)*w;P.back-=34*jolt
   for(const side of [1,-1])hold(P,side,[side>0?196:216,side*(74+30*low),high(body,(side>0?900:850)-230*low)],w)
  },
  // out of the way to one side,
  slip(P,u,{side}){
   const w=ease(0,.26,u)*(1-ease(.5,.95,u))
   P.sway+=side*118*w;P.drop+=54*w;P.bend+=.10*w;P.twist+=side*.30*w
  },
  // or under it.
  duck(P,u){
   const w=ease(0,.28,u)*(1-ease(.55,1.05,u))
   P.drop+=172*w;P.bend+=.30*w;P.back-=70*w
  },
  // Hit: the head goes first, away from the fist, and the body after it.
  flinch(P,u,{side=1,power=1,blow}){
   const v=power*ease(0,.08,u)*(1-ease(.2,1,u)),head=power*ease(0,.06,u)*(1-ease(.12,.8,u))
   if(blow==='dig'){P.bend+=.30*v;P.back-=64*v;P.drop+=54*v;P.nod+=.2*head;return}
   const turn=blow==='hook'?.62:.22
   P.nod-=(blow==='hook'?.12:.42)*head;P.bend-=(blow==='hook'?.08:.24)*v;P.back-=40*v;P.twist-=side*turn*v;P.sway-=side*(blow==='hook'?46:10)*v;P.drop+=26*v
  },
  // Hard enough to lose its balance, arms out to find it again.
  reel(P,u,{side=1,power=1,blow,body}){
   const v=power*ease(0,.16,u)*(1-ease(.9,2.5,u)),rock=Math.cos(Math.max(0,u-.2)*2.4)
   P.bend-=(blow==='upper'?.40:.30)*v*rock;P.back-=60*v;P.twist-=side*.5*v*rock;P.sway-=side*40*v;P.nod-=.4*v*(1-ease(.3,1.2,u));P.drop+=50*v
   for(const s of [1,-1])hold(P,s,[20,s*(400+20*rock),high(body,700)+70*s*side*rock],.85*v,.4)
  },
  // Hands on each other's shoulders, heads apart, and who is the heavier.
  grapple(P,u,{gap,lead,body}){
   const w=ease(0,.45,u)*(1-ease(3,3.6,u)),push=Math.sin(u*2.6+.4)*(1-ease(2,2.6,u))+ease(2.3,2.9,u)
   P.bend+=(.12+.05*push*lead)*w;P.back+=(20+26*push*lead)*w;P.drop+=78*w;P.jaw=Math.max(P.jaw,.6*w);P.twist+=.06*Math.sin(u*2)*w
   for(const side of [1,-1])hold(P,side,side>0?[gap*.56+26*push*lead,150,high(body,900)]:[gap*.44+26*push*lead,-205,high(body,740)],w,.8)
  },
  // On one knee and one fist, and up again.
  knee(P,u,{floor}){
   const q=ease(0,.6,u)*(1-ease(3.6,5.4,u)),breath=Math.sin(u*2.2)
   P.bend+=(.62+.03*breath)*q;P.drop+=(196+6*breath)*q;P.back-=60*q;P.nod+=.34*q*(1-ease(2.2,3.4,u));P.twist+=.18*q
   hold(P,-1,[250,-150,mix(500,floor(250,-150)+84,ease(.2,1,q))],ease(.05,.6,q),1.6);hold(P,1,[150,170,430],q,.8)
  },
  // Titan and Titan, friends: a deep bow with a hand on the chest,
  nod(P,u,{side=1,body}){
   const w=ease(0,1.1,u)*(1-ease(2.2,3.4,u))
   P.bend+=.36*w;P.drop+=60*w;P.nod+=.34*w;P.back-=24*w
   hold(P,side,[118,side*30,high(body,640)],w,.5);hold(P,-side,[-40,-side*300,470],w*.7,.6)
  },
  // forearm in forearm, the other hand on the friend's shoulder,
  clasp(P,u,{gap,body}){
   const w=ease(0,1.2,u)*(1-ease(5.2,6.4,u)),grip=ease(.7,1.5,u),shake=Math.sin(u*3.1)*grip*(1-ease(4,5,u))
   P.bend+=(.17+.02*shake)*w;P.drop+=46*w;P.back+=26*w;P.nod+=.10*w;P.twist+=.24*w
   hold(P,-1,[gap/2+18,-6,high(body,700)+34*shake],w,.95);hold(P,1,[gap-150,150,high(body,860)],ease(1,2.2,u)*(1-ease(4.9,6,u)),.5)
  },
  // and one arm high, swung from side to side.
  wave(P,u,{side=1,body}){
   const w=ease(0,1,u)*(1-ease(4,5,u)),s=Math.sin(u*2.6)
   P.bend-=.10*w;P.sway+=16*s*w;P.nod-=.12*w
   hold(P,side,[60,side*(body.shoulder[1]+150+150*s),body.shoulder[2]+.80*body.arm-40*Math.abs(s)],w,.05)
  },
  // Face to face, and then a roar.
  stare(P,u,{lead,body}){
   const w=ease(0,1.9,u)*(1-ease(5.2,6.6,u)),roar=ease(lead>0?2.0:3.2,lead>0?2.7:3.9,u)*(1-ease(lead>0?3.4:4.8,lead>0?4.4:5.8,u))
   P.bend+=(.36-.05*roar)*w;P.drop+=66*w;P.jaw=Math.max(P.jaw,roar);P.nod-=.22*roar
   for(const side of [1,-1])hold(P,side,[-20,side*(400+40*roar),high(body,500)+70*roar],w*.9,1.5)
  },
  // Down on both hands. It stays there and heaves for breath.
  fall(P,u,{floor}){
   const q=ease(0,1.7,u)*(1-ease(10.5,15,u)),breath=Math.sin(u*1.3)
   P.bend+=(1.02+.03*breath)*q;P.drop+=(232+7*breath)*q;P.back-=46*q;P.nod+=.40*q
   for(const side of [1,-1])hold(P,side,[330,side*245,mix(520,floor(330,side*245)+56,ease(.3,1,q))],ease(.05,.55,q),.25,1)
  },
  roar(P,u,{body}){
   const w=ease(0,1.6,u)*(1-ease(6,7.5,u)),shake=Math.sin(u*9)*.012
   P.bend-=(.34+shake)*w;P.drop-=6*w;P.nod-=.34*w;P.jaw=Math.max(P.jaw,w)
   for(const side of [1,-1])hold(P,side,[-30,side*(505+10*Math.sin(u*3)),high(body,985)+26*Math.sin(u*2.2+side)],w,1.55)
  }
 }
 // --- A fight ------------------------------------------------------------
 // All of it from one number: who does what when, where both of them step, and
 // who is left standing. `near` is how close they can stand before their heads
 // meet, `wide` how far apart they keep while they look for an opening. Places
 // are metres from the middle, along the line they came on and across it.
 //  steps   {who,t,span,x,y,b}  both feet to a new place, facing b
 //  script  {who,kind,t,...}    `aim` head, chest or belly; `safe` is how the
 //          other one gets away with it: 'cover', 'slip' or 'duck'
 const combos=[['jab','jab','cross'],['jab','cross','hook'],['jab','dig','hook'],['jab','cross','dig','upper'],['dig','dig','hook','cross'],['jab','jab','hook','slam'],['hook','cross','hook'],['jab','cross','kick']]
 const aims={jab:'head',cross:'head',hook:'head',upper:'chin',dig:'belly',slam:'crown',shove:'chest',kick:'belly'}
 function duel(seed,edge,{near,wide,kicks=[false,false]}){
  let n=Math.floor(sat(seed)*4294967295)>>>0
  const roll=()=>{n=Math.imul(n^(n>>>15),0x2c1b3c6d)+0x9e3779b9>>>0;const v=Math.imul(n^(n>>>12),0x297a2d39)>>>0;return ((v^(v>>>15))>>>0)/4294967296}
  const won=roll()<.5+edge?0:1,script=[],steps=[],put=(who,kind,t,more)=>script.push({who,kind,t,...more})
  const at=[[-wide/2,0],[wide/2,0]],free=[0,0],face=[0,Math.PI];let t=0
  // Both feet of one of them, or of both, to new places. Whoever stays turns
  // along when the other one goes around it.
  const go=(from,span,to)=>{
   const start=[0,1].map(i=>Math.max(from,free[i]));to.forEach((p,i)=>{if(p)at[i]=p})
   for(const i of [0,1]){
    const b=face[i]+wrap(Math.atan2(at[1-i][1]-at[i][1],at[1-i][0]-at[i][0])-face[i])
    if(!to[i]&&Math.abs(b-face[i])<.1)continue
    face[i]=b;steps.push({who:i,t:start[i],span,x:at[i][0],y:at[i][1],b});free[i]=start[i]+span
   }
   return Math.max(...start)+span
  }
  const apart=()=>Math.hypot(at[1][0]-at[0][0],at[1][1]-at[0][1])
  // So far toward the other one, or away from it, and so far to its left.
  const along=(who,ahead,left=0)=>{const d=apart(),x=(at[1-who][0]-at[who][0])/d,y=(at[1-who][1]-at[who][1])/d;return [at[who][0]+ahead*x-left*y,at[who][1]+ahead*y+left*x]}
  const pair=(who,mine,other)=>who?[other,mine]:[mine,other]
  // Around each other, a step at a time, never the same way for long, and
  // slowly back to the middle.
  const circle=count=>{
   const way=roll()<.5?1:-1
   for(let i=0;i<count;i++){
    const span=.85+.25*roll(),turn=way*(.16+.14*roll()),d=mix(apart(),wide*(.94+.12*roll()),.7),mid=[0,1].map(j=>(at[0][j]+at[1][j])/2*.7),a=Math.atan2(at[1][1]-at[0][1],at[1][0]-at[0][0])+turn
    t=go(t,span,[-1,1].map(f=>[mid[0]+f*d/2*Math.cos(a),mid[1]+f*d/2*Math.sin(a)]))+.08+.2*roll()
   }
  }
  // One of them comes in and throws a run of blows. The other covers up,
  // slips away or takes it, and gives ground. The last one may be `heavy`.
  const attack=(by,list,heavy,luck=.45)=>{
   const foe=1-by;let side=roll()<.5?1:-1
   const lunge=Math.max(.72,(apart()-near)/600),first=kinds[list[0]].hit
   go(t,lunge,pair(by,along(by,apart()-near),null));t+=Math.max(.1,lunge-first+.05)
   let hit=t+first,open=true
   list.forEach((kind,i)=>{
    const k=kinds[kind],last=i===list.length-1,big=heavy&&last,safe=big||roll()>luck?null:kind==='slam'||kind==='dig'||kind==='kick'?'cover':roll()<.45?'cover':roll()<.6?'slip':'duck'
    if(i){hit=Math.max(hit+.34+.16*roll(),hit+k.hit+.03);side=roll()<.88?-side:side}
    put(by,kind,hit-k.hit,{side,aim:aims[kind],...(safe&&{safe}),...(big&&{big})})
    if(safe)put(foe,safe,hit-(safe==='cover'?.3:.34),{side:roll()<.5?1:-1})
    else put(foe,big?'reel':'flinch',hit-.02,{side,blow:kind,power:big?1.1:kind==='jab'?.65:1})
    open=!!safe
    // Every second blow drives it back a step, and the other one follows.
    if(!last&&i%2){const d=70+50*roll();go(hit+.04,.62,pair(by,along(by,d),along(foe,-d)))}
   })
   t=hit;return open
  }
  const stagger=(who,far,steps=2)=>{for(let i=0;i<steps;i++)t=go(t+.05,.66,pair(who,along(who,-far/steps,(roll()-.5)*70),null))}
  const apartAgain=()=>{const d=(wide-apart())/2;t=go(t+.25,.8,[along(0,-d),along(1,-d)])+.1}
  const pick=(by,big)=>{const l=combos[Math.floor(roll()*combos.length)].map(k=>k==='kick'&&!kicks[by]?'cross':k);return big?[...l.slice(0,3),['upper','hook','slam'][Math.floor(3*roll())]]:l}

  put(won,'stare',0,{lead:1});put(1-won,'stare',0,{lead:-1});t=6.3
  let by=roll()<.5?0:1;const rounds=5+Math.floor(2*roll()),down=2+Math.floor(2*roll())
  for(let r=0;r<rounds;r++){
   circle(1+Math.floor(3*roll()))
   if(r===down)by=won
   const heavy=r===down||roll()<.35,open=attack(by,pick(by,heavy),heavy)
   if(r===down){
    // Down on one knee. The other one steps back and waits for it to get up.
    stagger(1-by,wide-near,1);put(1-by,'knee',t);t=go(t+.3,.8,pair(by,along(by,-150),null));t+=3.6;by=1-by;continue
   }
   if(heavy){stagger(1-by,wide-near+120);by=1-by;continue}
   // Blocked, and answered at once.
   if(open&&roll()<.7){by=1-by;t+=.35;attack(by,pick(by,false).slice(0,2),false,.3)}
   else if(roll()<.55){
    // They get hold of each other. One of them is pushed off.
    t+=.75;put(0,'grapple',t,{lead:by?-1:1});put(1,'grapple',t,{lead:by?1:-1})
    const d=(roll()<.5?-1:1)*(70+60*roll());go(t+.7,.8,pair(by,along(by,d),along(1-by,-d)));go(t+1.8,.8,pair(by,along(by,120),along(1-by,-120)))
    t+=kinds.grapple.end-.5;put(by,'shove',t,{aim:'chest',side:1,big:true});t+=kinds.shove.hit;put(1-by,'reel',t-.02,{side:1,blow:'shove',power:.9});stagger(1-by,wide-near+60);by=1-by;continue
   }
   t+=.35;apartAgain();if(roll()<.6)by=1-by
  }
  // The end: blow after blow, and the last one it doesn't get up from soon.
  circle(2);attack(won,['jab','cross','dig','hook'],false,.15);t+=.2;attack(won,['cross','hook',roll()<.5?'upper':'slam'],true,.1);script.at(-2).final=true
  stagger(1-won,wide-near,1);put(1-won,'fall',t-.1);go(t+.5,.9,pair(won,along(won,-Math.max(0,near+330-apart())),null));put(won,'roar',t+2.6)
  script.sort((a,b)=>a.t-b.t);steps.sort((a,b)=>a.t-b.t)
  return {won,script,steps,span:t+kinds.fall.end+1}
 }
 // Two friends: a bow each, forearm in forearm, and they part with a roar or a
 // wave.
 function greet(seed){
  const script=[],put=(who,kind,t,more)=>script.push({who,kind,t,...more}),first=seed<.5?0:1,n=kinds.nod.end,c=kinds.clasp.end
  put(first,'nod',.4,{side:1});put(1-first,'nod',1.5,{side:1})
  let t=1.2+n;put(0,'clasp',t);put(1,'clasp',t);t+=c+.3
  const last=seed*7%1<.5?'roar':'wave';put(first,last,t,{side:-1});put(1-first,last,t+.8,{side:1})
  return {won:-1,script,span:t+.8+kinds[last].end+.6}
 }
 // Where one of them is, and where its soles are, from the steps of a fight.
 // Every step is one stride of its count, however short, so both feet leave the
 // ground once and land where they should. `from` is its place, heading and
 // count before the first one.
 function footwork(rows,from,k){
  const list=[];let {x,y,b,e}=from
  for(const r of rows){const c=b+wrap(r.b-b),q={t:r.t,span:r.span,from:[x,y,b],to:[r.x,r.y,c],e};list.push(q);x=r.x;y=r.y;b=c;e++}
  const first=from.e,find=t=>{let i=list.length;while(i&&list[i-1].t>t)i--;return list[i-1]}
  // Left foot ahead, as in any guard.
  const stand=([x,y,b],c)=>{const d=(Math.round(2*c)%2?78:-78)*k;return {x:x+d*Math.cos(b),y:y+d*Math.sin(b),b}}
  return {
   get end(){const q=list.at(-1);return q?{x:q.to[0],y:q.to[1],b:q.to[2],e:q.e+1}:from},
   at(t){
    const q=find(t);if(!q)return {...from,rate:0}
    const v=sat((t-q.t)/q.span),u=v*v*(3-2*v);return {x:mix(q.from[0],q.to[0],u),y:mix(q.from[1],q.to[1],u),b:mix(q.from[2],q.to[2],u),e:q.e+v,rate:.04*4*v*(1-v)}
   },
   // The sole that comes down on count c, or nothing before the fight.
   sole(c){const j=Math.round(2*(c-first));if(j<=0||!list.length)return null;return stand(list[Math.min(list.length-1,(j-1)>>1)].to,c)},
   // It leaves in the middle of things: no step after the one it is in.
   stop(t){while(list.length&&list.at(-1).t>t)list.pop()}
  }
 }
 return {slow,helm,track,byPace,bySpan,kinds,carry,squat,turned,within,still,between,act,duel,greet,footwork,stoop,wrap,aims}
})()
