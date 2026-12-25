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
 // Nobody at the reins for `hold` seconds, and it stops by itself.
 const DT=.05
 function helm(from,{way,go,reach,turn,hold,span}){
  const n=Math.ceil(span/DT),rows=new Float64Array(6*(n+1)),brake=.1
  let {x,y,b,e,v=0,w=0}=from,stop=null
  const put=i=>{const j=6*i;rows[j]=x;rows[j+1]=y;rows[j+2]=b;rows[j+3]=e;rows[j+4]=v;rows[j+5]=w}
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
   const off=wrap(way-b),want=v>0&&stop==null?Math.max(-turn,Math.min(turn,off*.9))*Math.min(1,v/.07):0
   w+=(want-w)*(1-Math.exp(-DT/.8))
   if(stop!=null)w*=Math.min(1,v/.05)
   dv=v*DT
   if(stop!=null&&e+dv>=stop){dv=stop-e;v=0;w=0}
   b+=w*DT;e+=dv
   // Turned away from where it should go, it steps nearly on the spot.
   const far=dv*reach*(stop==null?mix(1,.1,ease(.5,2.1,Math.abs(off))):1)
   x+=far*Math.cos(b);y+=far*Math.sin(b)
   put(i)
  }
  const row=u=>{
   const i=Math.min(n-1,Math.max(0,Math.floor(u))),f=sat(u-i),j=6*i,r=k=>mix(rows[j+k],rows[j+6+k],f)
   return {x:r(0),y:r(1),b:r(2),e:r(3),rate:r(4),w:r(5)}
  }
  return {span:n*DT,at:u=>row(u/DT),end:row(n),place(q){
   if(q>=rows[6*n+3]){const l=row(n),d=(q-l.e)*reach;return {x:l.x+d*Math.cos(l.b),y:l.y+d*Math.sin(l.b),b:l.b}}
   if(q<=rows[3]){const d=(q-rows[3])*reach;return {x:rows[0]+d*Math.cos(rows[2]),y:rows[1]+d*Math.sin(rows[2]),b:rows[2]}}
   let a=0,c=n;while(c-a>1){const i=(a+c)>>1;if(rows[6*i+3]<=q)a=i;else c=i}
   const d=rows[6*c+3]-rows[6*a+3];return row(a+(d>0?(q-rows[6*a+3])/d:0))
  }}
 }

 // --- Moves --------------------------------------------------------------
 // When each lands and when it is over, in seconds. The heavy ones are slow: a
 // fist that falls a kilometre in half a second belongs to somebody small.
 // What they do with energy is quick, and so are the blows between two Titans
 // that have charged themselves (`pace`).
 //  fire   when a beam or a sphere leaves     hits  when each part of it lands
 //  shot   'beam', 'bolts' or 'sphere', see `lights` in giants.js
 const slow=1.5,kinds={
  beam:{pace:1,shot:'beam',fire:2.5,hit:2.9,stop:5.2,end:6.6,label:'ENERGY BEAM'},
  volley:{pace:1,shot:'bolts',fire:1.1,every:.38,fly:.6,hits:[1.7,2.08,2.46,2.84,3.22,3.6],hit:1.7,end:4.9,label:'ENERGY BOLTS'},
  sphere:{pace:1,shot:'sphere',fire:3.7,fly:2.0,hit:5.7,end:6.9,label:'ENERGY SPHERE'},
  struggle:{pace:1,shot:'beam',fire:2.5,end:11.4},
  charge:{pace:1,end:4.6},shield:{pace:1,end:4.4},dash:{pace:1,end:1.9},thrown:{pace:1,end:2.9},
  jab:{pace:1,hit:.5,end:1.05},upper:{pace:1,hit:.95,end:1.9},flinch:{pace:1,end:.95},cover:{pace:1,end:.95},
  hammer:{hit:3.9,end:7.6,label:'HAMMER FIST'},both:{hit:4.4,end:8.6,label:'BOTH FISTS'},
  sweep:{hit:3.7,end:7.4,label:'SWEEPING HAND'},stomp:{hit:3.1,end:6.4,label:'STOMP'},
  swat:{hit:2.2,end:4.8,label:'SWAT'},
  hook:{hit:1.9,end:3.9},slam:{hit:2.3,end:4.7},shove:{hit:1.7,end:3.8},
  nod:{end:3.4},clasp:{end:6.4},wave:{end:5},block:{end:3.6},reel:{end:3.4},clinch:{end:6},stare:{end:6.6},fall:{end:15},roar:{end:7.5}
 }
 for(const k of Object.values(kinds)){k.pace??=slow;k.end*=k.pace;if(k.hit)k.hit*=k.pace;k.hits??=k.hit?[k.hit]:[]}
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
 // A ray: drawn in, let go, held against its own push until `stop`.
 function ray(P,u,{at,body,arms=3},stop){
  const fire=kinds.beam.fire,load=ease(0,1.1,u),f=ease(fire-.18,fire+.12,u),back=ease(stop,stop+1.3,u),w=load*(1-back),shake=Math.sin(u*47)*f*(1-back)
  const down=Math.atan2(body.shoulder[2]-at[2],Math.hypot(at[0],at[1]))
  P.twist+=aside(at)*w;P.drop+=(66+26*f)*w;P.sway+=2.5*shake
  if(body.energy==='hands'&&arms===3){
   // Cupped at the hip, then both palms forward.
   P.twist-=.50*w*(1-f);P.bend+=(.14+.30*Math.max(-.6,down)*f)*w;P.back+=(-30+44*f)*w
   for(const side of [1,-1])hold(P,side,lerp([side>0?62:104,-body.shoulder[1]*.9+side*36,high(body,540)],reach(body,side,at,.94),f).map(v=>v+3*shake),w,.35-.25*f)
   P.jaw=Math.max(P.jaw,f*w)
   return
  }
  // From the body itself: leaning back to draw breath, then into the push.
  P.bend+=(-.26*(1-f)+(.16+.45*Math.max(-.7,down))*f)*w;P.back+=(-46*(1-f)+30*f)*w
  P.jaw=Math.max(P.jaw,(body.energy==='mouth'?.25+.75*f:.3)*w);P.nod+=(-.30*(1-f)+(body.energy==='chest'?-.1:.55*down)*f)*w
  for(const side of [1,-1])if(arms&(side>0?1:2))hold(P,side,[lerp([-70],[40],f)[0],side*(body.shoulder[1]+(body.energy==='chest'?190:120)),high(body,560)+20*shake],w,1.4)
 }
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
   P.bend+=.13*q;P.drop+=34*q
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
  // --- Energy. Where it comes from is up to each body (`energy` in
  // titan-kinds.js): cupped hands, the mouth, the eyes or the chest.
  beam(P,u,a){ray(P,u,a,kinds.beam.stop)},
  struggle(P,u,a){ray(P,u,a,kinds.struggle.end-1.3)},
  volley(P,u,{at,body,arms=3}){
   const k=kinds.volley,w=ease(0,.7,u)*(1-ease(4.0,4.9,u)),both=arms===3
   P.bend+=.12*w;P.drop+=56*w;P.twist+=.6*aside(at)*w
   for(const side of [1,-1]){
    if(!(arms&(side>0?1:2)))continue
    // Hand after hand, each thrown out open and snatched back.
    let push=0,turn=0
    for(let i=0;i<k.hits.length;i++)if(!both||(i%2?-1:1)===side){const v=u-k.fire-i*k.every;push=Math.max(push,ease(-.3,0,v)*(1-ease(.06,.42,v)))}
    turn=side*(.05-.34*push);P.twist+=turn*w
    hold(P,side,lerp([40,side*(body.shoulder[1]+60),high(body,640)],reach(body,side,at,.93),push),w,.5-.4*push)
   }
   P.jaw=Math.max(P.jaw,.4*w)
  },
  // Both hands high over the head, and a sun grows between them.
  sphere(P,u,{at,body}){
   const k=kinds.sphere,up=ease(0,1.5,u),f=ease(k.fire-.45,k.fire+.25,u),back=ease(5.1,6.9,u),w=up*(1-back),shake=5*Math.sin(u*37)*up*(1-f)
   const high=at[2]>1500
   P.bend+=(-.24*(1-f)+(high?-.30:.42)*f)*w;P.drop+=(30+(high?-6:58)*f)*w;P.jaw=Math.max(P.jaw,w*(1-.5*f));P.nod-=.30*w*(1-f);P.twist+=aside(at)*.6*w
   for(const side of [1,-1])hold(P,side,lerp([10+shake,side*165,body.shoulder[2]+.80*body.arm],reach(body,side,at,.9),f),w,.35-.25*f)
  },
  // The ground shakes, the arms sink, and the fire around it stands up.
  charge(P,u,{body}){
   const w=ease(0,.8,u)*(1-ease(3.7,4.6,u)),out=ease(2.3,2.7,u),shake=Math.sin(u*43)*(1-out)
   P.bend+=(.30*(1-out)-.30*out+.008*shake)*w;P.drop+=(104-50*out)*w;P.sway+=3*shake*w;P.nod-=.40*out*w;P.jaw=Math.max(P.jaw,out*w)
   for(const side of [1,-1])hold(P,side,lerp([120,side*(body.shoulder[1]+20),high(body,560)],[-60,side*(body.shoulder[1]+150),high(body,520)],out),w,1.6)
  },
  shield(P,u,{body}){
   const w=ease(0,.45,u)*(1-ease(3.5,4.4,u)),jolt=Math.sin(u*39)*ease(.8,1.2,u)*(1-ease(3,3.6,u))
   P.bend+=.20*w;P.drop+=76*w;P.back-=(22+7*jolt)*w
   for(const side of [1,-1])hold(P,side,[235+7*jolt,side*(92+3*jolt),high(body,840)],w,.1)
  },
  // Flat out through the air with the arms trailing.
  dash(P,u,{back}){
   const w=ease(0,.35,u)*(1-ease(1.3,1.9,u)),f=back?-1:1
   P.bend+=f*.62*w;P.drop+=20*w;P.nod-=f*.45*w
   for(const side of [1,-1])hold(P,side,[-250*f,side*300,600],w,1.5)
  },
  // Off its feet and backward, arms and legs behind.
  thrown(P,u,{side=1}){
   const w=ease(0,.18,u)*(1-ease(1.7,2.9,u))
   P.bend-=.56*w;P.back-=70*w;P.nod-=.5*w;P.twist-=side*.4*w;P.jaw=Math.max(P.jaw,w)
   for(const n of [1,-1])hold(P,n,[250,n*280,820],w,.3)
  },
  // Straight, short and fast, one after the other.
  jab(P,u,{at,side,body}){
   const f=ease(.12,.5,u),back=ease(.56,1.05,u),w=ease(0,.12,u)*(1-.5*back)
   P.twist+=side*mix(.30,-.52,f)*w*(1-back);P.bend+=(.10+.14*f)*w;P.back+=34*f*w*(1-back);P.drop+=50*w
   hold(P,side,lerp([90,side*190,high(body,790)],[at[0]-60,at[1]+side*22,at[2]],f*(1-back)),w,1.6)
   hold(P,-side,[180,-side*96,high(body,800)],w,1.6)
  },
  upper(P,u,{at,side,body}){
   const load=ease(0,.5,u),f=ease(.52,.98,u),back=ease(1.25,1.9,u),w=ease(0,.25,u)*(1-back)
   P.drop+=(120*load*(1-f)-10*f)*w;P.bend+=(.34*load*(1-f)-.30*f)*w;P.twist+=side*mix(.5,-.45,f)*w;P.jaw=Math.max(P.jaw,w)
   hold(P,side,curve([30,side*250,high(body,430)],[at[0]*.9,side*150,at[2]-250],[at[0]-40,at[1]*.4,at[2]+150],f),w,1.6);hold(P,-side,[110,-side*210,high(body,650)],w,1.5)
  },
  flinch(P,u,{side,power=1}){
   const v=power*ease(0,.1,u)*(1-ease(.25,.95,u))
   P.bend-=.30*v;P.back-=46*v;P.twist-=side*.46*v;P.nod-=.22*v;P.drop+=30*v
  },
  cover(P,u,{side,body}){
   const w=ease(0,.14,u)*(1-ease(.55,.95,u)),jolt=ease(.30,.38,u)*(1-ease(.4,.8,u))
   P.bend+=.16*w-.08*jolt;P.drop+=58*w;P.back-=26*jolt
   hold(P,1,[190-30*jolt,52,high(body,920)],w);hold(P,-1,[214-30*jolt,-42,high(body,850)],w)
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
  // Titan against Titan.
  hook(P,u,{at,side}){
   const cock=ease(0,1.15,u),f=sat((u-1.35)/1.1)**1.35,back=ease(2.6,3.9,u),w=cock*(1-back),hit=[at[0]-62,at[1]+side*52,at[2]-10]
   const p=f<.42?curve([-70,side*440,at[2]-90],[at[0]*.75,side*430,at[2]],hit,f/.42):curve(hit,[at[0]+70,at[1]-side*110,at[2]],[at[0]-60,at[1]-side*330,at[2]-70],(f-.42)/.58)
   P.twist+=side*mix(.62,-.72,ease(.05,.7,f))*w;P.bend+=(.05+.22*ease(0,.42,f))*w;P.sway+=side*24*(1-2*f)*w;P.drop+=40*w
   hold(P,side,p,w,1.6);hold(P,-side,[170,-side*110,820],w*.8,1.5);P.jaw=Math.max(P.jaw,.7*w)
  },
  slam(P,u,{at,body}){
   const up=ease(0,1.6,u)*(1-ease(1.55,2.1,u)),f=sat((u-1.55)/.75)**1.7,back=ease(3.2,4.7,u),w=ease(0,1.2,u)*(1-back)
   P.bend+=-.34*up+.52*f*(1-back);P.drop+=46*up+70*f*(1-back);P.jaw=Math.max(P.jaw,w)
   for(const side of [1,-1])hold(P,side,curve([-150,side*76,high(body,1200)],[at[0]*.6,side*70,high(body,1240)],[at[0]-40,at[1]+side*56,at[2]+84],f),w,1.6)
  },
  shove(P,u,{at,body}){
   const load=ease(0,1.2,u)*(1-ease(1.35,1.7,u)),f=ease(1.35,1.75,u),back=ease(2.5,3.8,u),w=ease(0,.9,u)*(1-back)
   P.bend+=-.10*load+.34*f*(1-back);P.drop+=70*w;P.back+=(-50*load+62*f)*(1-back)
   for(const side of [1,-1])hold(P,side,lerp([120,side*205,high(body,650)],[at[0]-88,at[1]+side*104,at[2]],f),w,.12)
  },
  block(P,u,{side,body}){
   const w=ease(0,.7,u)*(1-ease(2.5,3.6,u)),jolt=ease(1.0,1.2,u)*(1-ease(1.2,2.4,u))
   P.bend+=.10*w-.16*jolt;P.drop+=60*w+30*jolt;P.back-=34*jolt;P.twist-=side*.16*jolt
   hold(P,1,[185-40*jolt,62,high(body,930)],w);hold(P,-1,[215-40*jolt,-50,high(body,850)],w)
  },
  // The blow goes through the whole body and takes seconds to leave it.
  reel(P,u,{side,power=1,body}){
   const v=power*(u<.6?ease(0,.6,u):Math.exp(-(u-.6)*.95)*(1-ease(2.6,3.4,u))),rock=Math.cos(Math.max(0,u-.6)*2)
   P.bend-=.46*v*rock;P.back-=70*v;P.twist-=side*.58*v*rock;P.sway-=side*52*v;P.nod-=.35*v;P.drop+=46*v
   for(const s of [1,-1])hold(P,s,[-20,s*430,high(body,690)+60*s*side],.8*v,.4)
  },
  clinch(P,u,{gap,lead,body}){
   const w=ease(0,1.3,u)*(1-ease(5.1,6,u)),push=Math.sin(u*1.55+.4)*(1-ease(3.5,4.6,u))+ease(4.2,5.2,u)
   P.bend+=(.20+.13*push*lead)*w;P.back+=42*push*lead*w;P.drop+=88*w;P.jaw=Math.max(P.jaw,.6*w)
   for(const side of [1,-1])hold(P,side,[gap/2-46+38*push*lead,side*(172+14*Math.sin(u*2)),high(body,905)+44*Math.sin(u*1.4+side)*side*lead],w,.9)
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
 // The whole fight from one number: who does what when, what the other does,
 // and who is left standing. They stand `FAR` apart, let their energy fly, and
 // cross that ground in one leap to fight hand to hand. `dash` and `thrown` say
 // where it takes them: in to the middle, or back out to their place.
 const FAR=2300
 function duel(seed,edge){
  let n=Math.floor(sat(seed)*4294967295)>>>0
  const roll=()=>{n=Math.imul(n^(n>>>15),0x2c1b3c6d)+0x9e3779b9>>>0;const v=Math.imul(n^(n>>>12),0x297a2d39)>>>0;return ((v^(v>>>15))>>>0)/4294967296}
  const won=roll()<.5+edge?0:1,script=[],put=(who,kind,t,more)=>script.push({who,kind,t,...more}),side=()=>roll()<.5?1:-1
  put(won,'stare',0,{lead:1});put(1-won,'stare',0,{lead:-1})
  let t=8.6
  put(0,'charge',t);put(1,'charge',t+.7);t+=5.4
  // From a distance. Whoever is shot at raises a shield, or is a moment late.
  const shoot=(who,kind)=>{
   const k=kinds[kind],safe=roll()<.55
   put(who,kind,t,{blocked:safe})
   if(safe)put(1-who,'shield',t+k.hit-1.1)
   else if(kind==='volley')for(let i=0;i<3;i++)put(1-who,'flinch',t+k.hits[2*i],{side:i%2?1:-1,power:.8})
   else put(1-who,'reel',t+k.hit-.04,{side:side(),power:1.15})
   t+=Math.max(k.end-1.2,k.hit+2.2)
  }
  shoot(1-won,'volley');shoot(won,roll()<.5?'volley':'beam')
  // In the middle, blow on blow.
  const melee=(who,blows)=>{
   put(0,'dash',t,{to:'in'});put(1,'dash',t,{to:'in'});t+=1.75
   let last=side()
   for(let i=0;i<blows;i++){
    const by=roll()<.68?who:1-who,safe=roll()<.4;last=roll()<.85?-last:last
    put(by,'jab',t,{side:last,blocked:safe});put(1-by,safe?'cover':'flinch',t+(safe?.16:.46),{side:-last})
    t+=.72+.16*roll()
   }
   // The last one lifts the other off its feet.
   put(who,'upper',t,{side:-last});put(1-who,'thrown',t+.93,{side:last,to:'out'});put(who,'dash',t+2.0,{to:'out',back:true});t+=4.4
  }
  melee(roll()<.5?0:1,7+Math.floor(3*roll()))
  // Two beams meet. The place where they push against each other wanders,
  // and in the end it runs all the way back to one of them.
  put(won,'struggle',t,{lead:1,seed:roll()});put(1-won,'struggle',t,{lead:-1});script.at(-1).seed=script.at(-2).seed
  put(1-won,'thrown',t+kinds.struggle.end-1.6,{side:side()});t+=kinds.struggle.end+1.2
  if(roll()<.6)shoot(1-won,'sphere')
  melee(won,8+Math.floor(3*roll()))
  put(won,'sphere',t,{final:true});put(1-won,'fall',t+kinds.sphere.hit-.1);put(won,'roar',t+kinds.sphere.end+1.4)
  script.sort((a,b)=>a.t-b.t)
  return {won,script,span:t+kinds.sphere.hit+kinds.fall.end+1}
 }
 // Two friends: a bow each, forearm in forearm, then both send a sun up into
 // the sky, where they become one, and part with a roar or a wave.
 function greet(seed){
  const script=[],put=(who,kind,t,more)=>script.push({who,kind,t,...more}),first=seed<.5?0:1,n=kinds.nod.end,c=kinds.clasp.end
  put(first,'nod',.4,{side:1});put(1-first,'nod',1.5,{side:1})
  let t=1.2+n;put(0,'clasp',t);put(1,'clasp',t);t+=c+.3
  put(0,'sphere',t,{sky:true});put(1,'sphere',t,{sky:true});t+=kinds.sphere.end+.2
  const last=seed*7%1<.5?'roar':'wave';put(first,last,t,{side:-1});put(1-first,last,t+.8,{side:1})
  return {won:-1,script,span:t+.8+kinds[last].end+.6}
 }
 // Where two beams meet, from 0 at the one that loses to 1 at the winner.
 const meeting=(u,seed)=>{
  const k=kinds.struggle,f=sat((u-k.fire)/(k.end-1.7-k.fire)),calm=smoothly(f/.12)*(1-smoothly((f-.74)/.26))
  return .5+(.17*Math.sin(f*11+6*seed)+.09*Math.sin(f*23+17*seed))*calm-.5*smoothly((f-.72)/.28)
 }
 const smoothly=v=>{v=sat(v);return v*v*(3-2*v)}
 return {slow,helm,track,byPace,bySpan,kinds,carry,squat,turned,within,still,between,act,duel,greet,meeting,FAR,stoop,wrap}
})()
