// Nuclear bursts and asteroid impacts as lit volumes, the light they throw on
// the land and the shock front that crosses it. world-events.js says which
// blasts exist and how old they are (worldEvents.blasts). Lengths are metres
// around the eye.
//
// Four passes share a copy of the finished scene and its depth:
//  scene  Relights every visible surface, darkens the picture while the eye is
//         dazzled, bends the view through the shock front and raises its dust.
//  stop   Notes in a small picture how far the eye sees along each ray.
//  march  Gathers fireball, cap, stem, dust and ejecta along each view ray in a
//         picture of the same size that keeps running totals at four depths,
//         and ends where the ray meets the scene.
//  lay    Blends those totals over the scene by the distance of each pixel.
globalThis.blastModel=(()=>{
 const sat=v=>Math.min(1,Math.max(0,v)),ramp=(a,b,v)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t)}
 const kilotons=[0,15,100,1000,10000,50000]
 // A cloud stands thick for three and a half minutes, then thins to nothing.
 const thick=210,gone=300
 // A cloud that has to make room for newer ones thins out from `leave` on.
 // A smaller source may bring its own two times, as `lasts`.
 const clears=6,ends=q=>q.lasts?.[1]??gone,life=q=>q.sea?560:Math.min(ends(q),(q.leave??ends(q))+clears)
 // The bright start lasts half as long again as the measurements say: light
 // and heat run on a slower clock until the fireball has had its time, and
 // stay that much late.
 const late=(t,span)=>t<1.5*span?t/1.5:t-.5*span
 // Everything the picture needs about one blast at its present age. Rise
 // speeds, fireball sizes and pulse times follow Glasstone and Dolan, "The
 // Effects of Nuclear Weapons", scaled by the crater the game digs.
 function shape(q){
  if(q.sea)return seaShape(q)
  if(q.rubble)return rubbleShape(q)
  const nuclear=q.kind===2,t=Math.max(0,q.time),r=q.r
  const size=nuclear?r:r*1.5,pace=Math.sqrt(size/1100)
  // The second, long pulse of light peaks later for a larger yield.
  const peak=nuclear?Math.min(1.6,.0417*kilotons[q.power]**.44):.16+.1*pace
  const glow=late(t,4*peak+2*pace)
  const climb=(nuclear?155:120)*(size/1100)**.7
  const rise=climb*85*(1-Math.exp(-t/85))*(1-Math.exp(-(t+.02)/(2.2*pace+.5)))
  const ball=size*(nuclear?.78:.72)*(1-Math.exp(-1.9*(t/(1.1*pace+.12))**.5))
  // Clouds that met have moved each other (mingle).
  const lift=q.sway?.z||0
  const burst=q.burst||0,cap=ball+.25*(rise+.5*lift),turn=ramp(1.5*pace,9*pace+2,glow)
  const cool=nuclear?15*pace+3:9*pace+.9
  const heat=Math.exp(-glow/cool),pulse=nuclear?Math.exp(-glow/.022)*1.2+.5*Math.exp(-glow/peak)+2*(glow/peak)**2/(1+(glow/peak)**3.1):1.7*Math.exp(-glow/(.35+pace))
  const fade=(1-ramp(q.lasts?.[0]??thick,ends(q),t))*(1-ramp(0,clears,t-(q.leave??gone)))
  const speed=1.75*Math.sqrt(r*9.81)
  // Seconds until the front of an air burst reaches the ground.
  const reach=burst/343
  return {nuclear,t,glow,r,size,pace,peak,burst,rise:burst+rise+lift,ball,
   // How far the dust under it has been drawn up toward the cloud.
   dustTop:burst?(burst+rise)*ramp(reach+.2,reach+5*pace+2,t):1e9,
   cap,turn,heat,pulse,fade,
   skirt:size*(.75+2.1*(1-Math.exp(-t/(13*pace+4))))*(1-Math.exp(-t/(.9*pace+.1)))*(burst?ramp(.7*reach,reach+1.5,t):1),
   // Thrown up at first, then the dust settles and thins.
   skirtHeight:size*(.05+.17*(1-Math.exp(-t/(4*pace+.5))))*(1-.5*ramp(9*pace+4,48*pace+16,t))*(1-.6*ramp(70,180,t)),
   // Rock thrown from an impact flies as one spreading, falling curtain.
   curtain:nuclear?0:ramp(0,.12,t)*(1-ramp(1.45*speed/9.81,2.1*speed/9.81,t)),
   throwOut:speed*.68*t,throwUp:Math.max(0,speed*.8*t-4.905*t*t)+.18*r*(1-Math.exp(-t*3)),
   mist:(q.airless?0:q.wet?1:.24)*ramp(.25*pace+.05,.9*pace+.2,t)*(1-ramp(2.2*pace+.8,5.5*pace+1.4,t))*(nuclear?1:.7)}
 }
 // A burst 27 m under a lagoon, after the measurements of July 1946: a hollow
 // column of a million tons of water 600 m across and 1,800 m high, a cloud of
 // condensed air around it for about three seconds, a crown that spreads at the
 // top, and from ten seconds on the fallen water running outward as fog. The
 // plain picture in source/fleet-view.h uses the same sizes.
 function seaShape(q){
  const t=Math.max(0,q.time),size=600,out=v=>1-Math.exp(-v)
  const fall=ramp(14,75,t),height=1850*out(t/3.4)*(1-.78*fall),wide=310*out(t/.9)*(1+.55*fall)
  const crown=820*ramp(1.6,22,t)*(1+.35*ramp(25,200,t)),crownAt=1250+1000*out(Math.max(0,t-2)/16)+260*ramp(40,220,t)
  // The real fog went on over the islands. Here it stops off the beach, so
  // that whoever fired the bomb can go on watching.
  const surge=t>7?280+1130*out((t-7)/52):0,surgeHeight=(150+330*ramp(20,230,t))*ramp(7,17,t)
  const mist=330*Math.max(0,t-.35)+200
  return {sea:true,nuclear:true,t,r:q.r,size,pace:.6,peak:.1,burst:0,rise:0,ball:60,heat:0,mist:0,turn:0,cap:1,curtain:0,
   pulse:.62*Math.exp(-t/.22),fade:1-ramp(400,560,t),floor:0,skirt:surge,skirtHeight:surgeHeight,dustTop:1e9,
   height,wide,stand:1-ramp(28,95,t),crown,crownAt,crownLeft:1-ramp(110,270,t),surge,surgeHeight,surgeLeft:1-.75*ramp(130,480,t),
   mist0:Math.min(mist,1500),mistLeft:ramp(.35,.9,t)*(1-ramp(2.3,5.2,t)),
   top:Math.max(height*1.25,crownAt+crown*.8,t<5.4?Math.min(mist,1500)*.75:0,surgeHeight*1.5)}
 }
 // Everything that blows up, whoever keeps it. The ground view, the globe and
 // the shared flow of the clouds all read this one list.
 const all=()=>[...globalThis.worldEvents?.blasts?.()||[],...globalThis.crossroads?.blasts?.()||[],...typeof giants==='undefined'?[]:giants.demises?.()||[]]
 // Where the front meets the ground, sampled in a ring, fine enough to follow
 // hills and few enough to ask for every frame. An air burst meets it in a
 // circle smaller than its front. Past 12 km nobody can tell.
 const fronts=48
 function rim(q,m){
  const R=Math.sqrt(Math.max(0,(q.front||0)**2-(q.burst||0)**2))
  q.quiet=R>12000
  if(q.time<=0||q.quiet)return
  q.ring??=new Float32Array(fronts)
  for(let i=0;i<fronts;i++){
   const a=(i/fronts-.5)*2*Math.PI
   q.ring[i]=m.terrainLevel(q.x+R*Math.cos(a),q.y+R*Math.sin(a))-q.z
  }
 }
 // A mountain that falls down. No heat, so nothing climbs: the dust wells up
 // around the body while it drops, rolls outward along the ground and sinks
 // back under its own weight.
 function rubbleShape(q){
  const t=Math.max(0,q.time),size=q.r,pace=Math.sqrt(size/1100),out=v=>1-Math.exp(-v)
  const up=out((t/3.4)**1.5),sink=ramp(12,80,t),cap=size*(.14+1.08*up+.50*out(t/22))
  return {nuclear:false,t,glow:t,r:size,size,pace,peak:1,burst:0,rise:size*(.18*up-.12*out(t/9)-.62*sink),ball:cap,dustTop:1e9,cap,turn:0,heat:0,pulse:0,age:.12,
   fade:ramp(0,.8,t)*(1-ramp(q.lasts?.[0]??thick,ends(q),t)),
   skirt:.25*size+1.12*cap,skirtHeight:size*.11*out(t/4),
   curtain:0,throwOut:0,throwUp:0,mist:0,heap:1}
 }
 // The land under a blast, on a square grid, and how its dust moves over it.
 // The blast throws the dust outward. From then on it is a cloud heavier than
 // air: it runs down slopes, climbs them badly, drains off ridges and lies
 // deepest in valleys. Whatever has a `land` is drawn this way, near and far.
 const cells=64,rays=48,widest=2.85
 const bearing=Float32Array.from({length:cells*cells},(_,i)=>((Math.atan2((i/cells|0)-(cells-1)/2,i%cells-(cells-1)/2)/(2*Math.PI)+1)%1)*rays)
 // Survey some rows. While the bomb still falls a few each frame are enough.
 function survey(q,m,rows=cells){
  if(q.sea)return null
  const land=q.land??={half:1.6*widest*(q.kind===2?q.r:q.r*1.5),row:0,z:new Float32Array(cells*cells),wet:new Uint8Array(cells*cells),fill:null,lowest:0,highest:0,
   rim:new Float32Array(rays),speed:new Float32Array(rays),time:0,data:null}
  const step=2*land.half/(cells-1)
  for(;land.row<cells&&rows>0;land.row++,rows--)for(let i=0;i<cells;i++){
   const x=q.x-land.half+i*step,y=q.y-land.half+land.row*step,k=land.row*cells+i
   land.z[k]=m.terrainLevel(x,y)-q.z;land.wet[k]=m.waterDepth(x,y)>.05?1:0
  }
  if(land.row===cells&&!land.fill){
   // How far a place lies below the land around it: more in a valley, less
   // than nothing on a ridge.
   const wide=5,blur=(from,to,along,across)=>{
    for(let j=0;j<cells;j++)for(let i=0;i<cells;i++){
     let sum=0
     for(let k=-wide;k<=wide;k++)sum+=from[Math.max(0,Math.min(cells-1,i+k))*along+j*across]
     to[i*along+j*across]=sum/(2*wide+1)
    }
    return to
   }
   land.fill=blur(blur(land.z,new Float32Array(cells*cells),1,cells),new Float32Array(cells*cells),cells,1).map((v,i)=>v-land.z[i])
   land.lowest=Math.min(0,...land.z);land.highest=Math.max(0,...land.z)
  }
  return land.fill?land:null
 }
 function height(land,x,y){
  const k=(cells-1)/(2*land.half),u=Math.max(0,Math.min(cells-1.001,(x+land.half)*k)),v=Math.max(0,Math.min(cells-1.001,(y+land.half)*k))
  const i=u|0,j=v|0,a=u-i,b=v-j,z=land.z,n=j*cells+i
  return (z[n]*(1-a)+z[n+1]*a)*(1-b)+(z[n+cells]*(1-a)+z[n+cells+1]*a)*b
 }
 // Where the dust of two blasts meets: the way there, how far, and how hard
 // they press, 0 to 1.
 function border(q,b,mate,time){
  const x=mate.x-q.x,y=mate.y-q.y,d=Math.hypot(x,y),then=mate.time-(q.time-time)
  if(d<1||then<=0||mate.sea)return null
  const far=shape({...mate,time:then}).skirt,over=b.skirt+far-d
  if(over<=0)return null
  return {x:x/d,y:y/d,at:Math.max(.12*d,Math.min(.88*d,(d*d+b.skirt**2-far**2)/(2*d))),press:sat(over/(.6*Math.min(b.skirt,far)+1))}
 }
 // Let the dust run up to the present age of the blast. Fixed steps from the
 // burst on, so it lies the same however often anybody looks.
 function flow(q){
  const land=q.land
  if(!land?.fill)return null
  const step=.25,now=Math.max(0,q.time),mates=q.mates||[]
  if(now<land.time){land.time=0;land.rim.fill(0);land.speed.fill(0)}
  while(land.time+step<=now){
   const a=shape({...q,time:land.time}),b=shape({...q,time:land.time+step}),blown=Math.max(0,b.skirt-a.skirt),probe=.06*b.size+20,tall=Math.max(10,b.skirtHeight)
   // Wind of other blasts shifts all of it (buffet).
   const gust=q.gusts?.get(Math.round(land.time/step))
   for(let i=0;i<rays;i++){
    const at=i/rays*2*Math.PI,c=Math.cos(at),n=Math.sin(at),r=land.rim[i]
    const drop=(height(land,c*(r-probe),n*(r-probe))-height(land,c*(r+probe),n*(r+probe)))/(2*probe)
    // Dusty air is about a quarter heavier than clean air.
    let v=land.speed[i]+step*2.4*Math.max(-1,Math.min(1,drop))
    v/=1+step*(.02*Math.abs(v)/tall*4+.02)
    // Uphill only the blast itself carries it, and not as far.
    land.speed[i]=v=Math.max(v,-.55*blown/step)
    land.rim[i]=Math.max(.35*b.skirt,Math.min(.94*land.half,r+blown+v*step+(gust?gust[0]*c+gust[1]*n:0)))
   }
   // Dust of another blast stands in the way. Neither passes the line where
   // they meet.
   for(const mate of mates){
    const wall=border(q,b,mate,land.time+step)
    if(wall)for(let i=0;i<rays;i++){
     const at=i/rays*2*Math.PI,ahead=Math.cos(at)*wall.x+Math.sin(at)*wall.y
     if(ahead>.05&&land.rim[i]>1.12*wall.at/ahead){land.rim[i]=1.12*wall.at/ahead;land.speed[i]=Math.min(0,land.speed[i])}
    }
   }
   // Neighbours pull each other along.
   const r=land.rim.slice()
   for(let i=0;i<rays;i++)land.rim[i]=.9*r[i]+.05*(r[(i+1)%rays]+r[(i+rays-1)%rays])
   land.time+=step
  }
  return land
 }
 // Four numbers for each cell: height of the land, how far the dust reaches
 // that way, how deep it lies here, and steam where there was water.
 function lie(q,b){
  const land=flow(q),t=b.t,rest=ramp(3*b.pace,22*b.pace+6,t),tall=Math.max(1,b.skirtHeight)
  if(!land)return null
  const out=land.data??=new Float32Array(4*cells*cells),begun=t<.25?b.skirt:0,late=(t-land.time)
  const ahead=late>0?Math.max(0,b.skirt-shape({...q,time:land.time}).skirt):0
  let far=0
  for(let i=0;i<rays;i++)far=Math.max(far,land.rim[i])
  for(let k=0;k<cells*cells;k++){
   const a=bearing[k],i=a|0,f=a-i,r=begun||land.rim[i%rays]*(1-f)+land.rim[(i+1)%rays]*f+ahead+late*(land.speed[i%rays]*(1-f)+land.speed[(i+1)%rays]*f)
   out[4*k]=land.z[k];out[4*k+1]=Math.max(1,r)
   out[4*k+2]=1+rest*(Math.max(.3,Math.min(2.4,1+land.fill[k]/(1.6*tall)))-1);out[4*k+3]=land.wet[k]
  }
  // It piles up along that line.
  const pitch=2*land.half/(cells-1)
  for(const mate of q.mates||[]){
   const wall=border(q,b,mate,t)
   if(wall)for(let k=0;k<cells*cells;k++){
    const off=(((k%cells)*pitch-land.half)*wall.x+((k/cells|0)*pitch-land.half)*wall.y-wall.at)/(.3*b.size)
    if(off>-2.5&&off<2.5)out[4*k+2]*=1+1.9*wall.press*Math.exp(-off*off)
   }
  }
  land.far=Math.max(begun,far+ahead)*1.02
  return land
 }
 // Clouds near each other are one flow. A growing fireball pushes its
 // neighbour aside. Then each rising cloud draws in the air around it, and the
 // other with it, until they stand in one column that climbs higher than
 // either would alone. `sway` is how far this has moved a cloud, in metres.
 // `push` is shockwave.sweep, the wind of the others. `moved` hears of every
 // shift that did not come from a front.
 const nearby=3
 // The wind of other blasts in a cloud. It is strongest low down, close to
 // where they went off, so it cuts the stem, drives the dust along the ground
 // and moves the cap least. `sway.low` and `sway.mid` are metres at the foot
 // and halfway up, beside x and y at the cap. `sway.torn` is how much smoke is
 // gone at those three heights and `sway.way` where the wind blew. A cloud
 // that still boils closes its wounds, an old one stays in rags.
 const still=()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,low:[0,0],mid:[0,0],torn:[0,0,0],way:[0,0]})
 const firm=.12,shove=.9
 // How much a cloud gives way to a wave, by how old it was when the other one
 // went off. Two that go off together are one updraft and hold together
 // against each other's wind, or they would never join.
 const yields=(q,b,w)=>firm+(1-firm)*ramp(3*b.pace,20*b.pace,q.time-w.age)
 function buffet(q,b,time,dt,late,push){
  const sway=q.sway??=still(),top=b.sea?b.crownAt:b.rise
  if(!sway.low)Object.assign(sway,{...still(),...sway})
  const calm=b.sea?1:ramp(10*b.pace,26*b.pace+6,b.t),heed=b.sea?null:w=>yields(q,b,w)
  // Fresh smoke pours into the holes for as long as it boils.
  if(calm<1)sway.torn=sway.torn.map(v=>v*Math.exp(-dt*(1-calm)/(6*b.pace)))
  const at=(e,n,h,i)=>{
   let [u,v,torn=0]=push(q.x+e,q.y+n,h,dt,q.wave,late,heed)
   if(torn>0){
    const was=sway.torn[i],now=sway.torn[i]=1-(1-was)*(1-torn),far=Math.hypot(u,v)
    // The front itself hits smoke like a wall. What it tears it also throws,
    // within seconds, long before the wind behind it has blown out.
    if(!b.sea&&far>0){const hit=shove*b.cap*(now-was)/far;u+=u*hit;v+=v*hit}
   }
   sway.way[0]+=u;sway.way[1]+=v
   return [u,v]
  }
  let [u,v]=at(...sway.low,.05*top,0)
  sway.low[0]+=u;sway.low[1]+=v
  if((u||v)&&!b.sea){
   const k=Math.floor(time/.25),old=(q.gusts??=new Map()).get(k)||[0,0]
   q.gusts.set(k,[old[0]+u,old[1]+v])
  }
  ;[u,v]=at(...sway.mid,.5*top,1);sway.mid[0]+=u;sway.mid[1]+=v
  ;[u,v]=at(sway.x,sway.y,top,2);sway.x+=u;sway.y+=v
 }
 // Where the axis of a cloud stands at each height, 0 at the ground and 1 at
 // the cap, for a cap that leans by `lean`: lean*k*k + low*(1-k)^2 +
 // bend*2k(1-k), which passes through the three places of `buffet`.
 function bow(q){
  const s=q.sway
  if(!s?.low)return [0,0,0,0]
  return [...s.low,...[0,1].map(i=>2*(s.mid[i]-.25*s.low[i]-.25*[s.x,s.y][i]))]
 }
 // The front of another blast as it passes through a cloud. Seen from the foot
 // of the cloud: where it went off, how far it has come, how deep it shoves the
 // smoke and over what length that builds up. Along the ground a front stands
 // upright, so it blows aside far more than up. The side that is hit first caves
 // in at the moment the ring arrives, the middle deepest, where a jet of air
 // follows, and the far side bulges last. `shoved` moves one point of smoke;
 // the march shader does the same backwards.
 // The rim of the ring is seen a little ahead of the part of it that is in
 // the cloud, hence 1.08.
 const blows=2,keeps=.45
 function struck(q,b,list){
  if(b.sea||!list?.length)return []
  const [u,v]=[(q.sway?.x||0),(q.sway?.y||0)],out=[]
  for(const w of list){
   if(w.id===q.wave||w.of===q.wave&&q.wave)continue
   const x=w.x-q.x,y=w.y-q.y,z=w.burst||0,front=1.08*shockwave.speed*w.age,near=Math.hypot(x-u,y-v,.7*b.rise-z)
   if(front<near-3*b.cap-b.rise)continue
   const deep=1.25*b.cap*Math.sqrt(shockwave.shreds(shockwave.peak(w.r,near)))*yields(q,b,w)
   if(deep>.02*b.cap)out.push({x,y,z,front,deep,long:.5*b.cap})
  }
  return out.sort((a,b)=>b.deep-a.deep).slice(0,blows)
 }
 const dent=(h,gone)=>{
  if(gone<=0)return 0
  const x=gone/h.long
  return h.deep*(keeps*(1-Math.exp(-2*x))*Math.exp(-gone/7000)+(1-keeps)*x*Math.exp(1-x))
 }
 function shoved(list,b,x,y,z){
  let e=0,n=0,u=0
  for(const h of list){
   const dx=x-h.x,dy=y-h.y,dz=z-h.z,d=Math.max(1,Math.hypot(dx,dy,dz)),far=dent(h,h.front-d)*jet(h,b,x,y)/Math.max(Math.hypot(dx,dy,.35*dz),.2*d)
   e+=dx*far;n+=dy*far;u+=.35*dz*far
  }
  return [x+e,y+n,z+u]
 }
 // Deepest on the line from the burst through the middle of the cloud.
 function jet(h,b,x,y){
  const l=Math.max(1,Math.hypot(h.x,h.y)),off=(x*h.y-y*h.x)/l/b.cap
  return .65+.55*Math.exp(-3*off*off)
 }
 // Which way the wind drew it out and by how much, for the cap.
 function drawn(q){
  const s=q.sway,far=s?.way?Math.hypot(...s.way):0
  return far>1?[s.way[0]/far,s.way[1]/far,.55*Math.sqrt(s.torn[2])]:[0,0,0]
 }
 function mingle(list,dt,push,moved){
  const live=list.filter(q=>!q.sea&&q.time>=0&&q.time<life(q))
  for(const q of live){
   const size=q.r*(q.kind===2?1:1.5)
   q.mates=live.filter(p=>p!==q&&Math.hypot(p.x-q.x,p.y-q.y)<5*(size+p.r)).sort((a,b)=>Math.hypot(a.x-q.x,a.y-q.y)-Math.hypot(b.x-q.x,b.y-q.y)).slice(0,nearby)
  }
  if(!(dt>0)||live.length<2&&!push)return
  const steps=Math.min(400,Math.ceil(dt/.1)),h=dt/steps
  for(let n=1;n<=steps;n++){
   const now=live.map(q=>{
    const time=q.time-(steps-n)*h
    if(time<=0)return null
    const sway=q.sway??=still(),b=shape({...q,time}),c=shape({...q,time:time+.1})
    return {q,sway,b,time,x:q.x+sway.x,y:q.y+sway.y,z:q.z+b.rise,climb:(c.rise-b.rise)*10,grow:(c.cap-b.cap)*10,to:[0,0,0]}
   }).filter(Boolean)
   for(const a of now)for(const o of now){
    if(a===o||!a.q.mates.includes(o.q))continue
    const x=o.x-a.x,y=o.y-a.y,z=o.z-a.z,flat=Math.hypot(x,y),d=Math.hypot(flat,z),both=a.b.cap+o.b.cap
    if(flat>1){
     // Out of the way of what grows, into the draught of what climbs.
     const crowd=Math.max(0,1-d/both),apart=.6*crowd*o.grow
     const draw=.2*o.climb*o.b.cap/Math.max(d,.8*o.b.cap)*ramp(.1*both,.45*both,flat)*ramp(.5*o.b.pace,4*o.b.pace+1,o.b.t)
     a.to[0]+=x/flat*(draw-apart);a.to[1]+=y/flat*(draw-apart)
    }
    // Shared heat lifts both. The lower one is drawn up through the higher.
    const joined=1-ramp(.35*both,.95*both,flat)
    a.to[2]+=joined*(.22*Math.min(a.climb,o.climb)+.35*o.climb*ramp(.1*both,.7*both,z)*ramp(1,5,a.b.t))
   }
   const ease=1-Math.exp(-h/1.4)
   for(const {q,sway,to,b,time} of now){
    if(live.length>1){
     sway.vx+=(to[0]-sway.vx)*ease;sway.vy+=(to[1]-sway.vy)*ease;sway.vz+=(to[2]-sway.vz)*ease
     sway.x+=sway.vx*h;sway.y+=sway.vy*h;sway.z+=sway.vz*h
     if(moved&&(sway.vx||sway.vy))moved(q,sway.vx*h,sway.vy*h)
    }
    if(push)buffet(q,b,time,h,(steps-n)*h,push)
   }
  }
 }
 return {all,rim,shape,life,thick,ramp,sat,survey,flow,lie,height,cells,mingle,buffet,bow,drawn,struck,shoved,blows,keeps,nearby}
})()
// `bare` is for the globe, which has no depth to share. It draws the cloud
// alone and works out from the curve of the ground what hides it.
globalThis.blastPass=(gl,small,bare=false)=>{
 const NOISE=12,DEPTH=12,LAYERS=14,PHOTO=10,FLASH=15,GROUND=PHOTO,STOP=LAYERS,RING=48,MAX=4
 const {shape,ramp}=blastModel
 const full='void main(){uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(uv*2.-1.,0.,1.);}'
 const common=`
  uniform vec2 lens;
  uniform mat3 axes,back; // to the view, turned over, and from it
  vec3 burn(float x){
   vec3 c=mix(vec3(.16,.012,.0),vec3(.95,.22,.02),smoothstep(0.,.34,x));
   c=mix(c,vec3(1.,.62,.19),smoothstep(.28,.62,x));
   return mix(c,vec3(1.,.965,.86),smoothstep(.55,1.,x));
  }`
 const volume=`
  uniform vec3 base;     // ground zero
  uniform vec4 body;     // height of the cap, its radius, how far it has rolled into a ring, lowest ground
  uniform vec4 foot;     // dust radius, dust height, size, bound
  uniform vec2 lean;     // drift of the cap with the wind
  uniform vec2 globe;    // radius of the round ground and what the eye sees of it, 0 for flat land
  // How far along a ray something solid stands, by the depth picture in which
  // the scene stores .05 over its distance and the sky nothing.
  float solid(vec3 ray,float away,float near){
   float t=near>0.?.05/near*away:1e9;
   if(globe.x>0.){
    // The near side of the round ground, from an eye globe.y above it.
    float b=dot(ray,vec3(base.xy,base.z-globe.x)),d=b*b-globe.y;
    if(d>0.&&b>0.)t=globe.y/(b+sqrt(d));
   }
   return t;
  }
  const vec3 SLICES=vec3(.22,.45,.7);
  vec2 span(vec3 eye,vec3 ray){
   float a=max(dot(ray.xy,ray.xy),1e-7),b=dot(eye.xy,ray.xy),c=dot(eye.xy,eye.xy)-foot.w*foot.w,d=b*b-a*c;
   if(d<=0.)return vec2(1.,0.);
   d=sqrt(d);
   float z=abs(ray.z)<1e-6?1e-6:ray.z;
   float u=(body.w-eye.z)/z,v=(body.x+1.25*body.y-eye.z)/z;
   return vec2(max(max((-b-d)/a,min(u,v)),0.),min((-b+d)/a,max(u,v)));
  }`
 const sources={
  // How much of its way through the volume each ray of the small picture has to
  // go: as far as the farthest thing seen in the pixels it will be spread over.
  stop:['out vec2 uv;'+full,common+volume+`
  in vec2 uv;uniform highp sampler2D depth;uniform vec2 pitch;out vec4 pixel;
  void main(){
   pixel=vec4(1.);
   vec3 look=vec3((uv*2.-1.)*lens,1.),ray=back*normalize(look);
   vec2 range=span(-base,ray),size=vec2(textureSize(depth,0));
   if(range.y<=range.x)return;
   // The lay pass reads farther around a pixel close to the cloud.
   float wide=length(base.xy)<1.25*foot.w?1.25:.75,far=0.;
   for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){
    vec2 at=clamp(uv+vec2(x,y)*wide*pitch,vec2(0.),vec2(.9999));
    vec3 there=vec3((at*2.-1.)*lens,1.);float away=length(there);
    far=max(far,solid(back*there/away,away,texelFetch(depth,ivec2(at*size),0).r));
   }
   pixel=vec4(clamp((far-range.x)/(range.y-range.x),0.,1.));
  }`],
  march:['out vec2 uv;'+full,common+volume+`
  in vec2 uv;
  layout(location=0) out vec4 one;
  layout(location=1) out vec4 two;
  layout(location=2) out vec4 three;
  layout(location=3) out vec4 four;
  uniform sampler3D noise;
  uniform sampler2D stop;
  uniform vec3 sun,ambient,dust,haze;
  uniform vec4 fire;     // heat, light on the dust, age over its whole life, opacity
  uniform vec4 curtain;  // strength, reach, height, crater radius
  uniform vec3 flow;     // roll of the ring, climb of the stem, seed
  uniform vec2 air;      // haze per metre, wet
  uniform float steps,dustTop;
  uniform float heap;    // 1 for dust that wells up in uneven heaps, 0 for a round cap
  uniform sampler2D ground; // land, reach of the dust, its depth, steam (blastModel.lie)
  uniform vec2 plot;        // half the width of that square, its highest land
  // The wind of other blasts (blastModel.buffet): where it has put the foot and
  // the middle of the axis, how much it tore away at foot, middle and cap,
  // which way it blew and how far it has drawn out the cap.
  uniform vec4 bow;uniform vec3 torn,gale;
  vec2 axis(float k){float j=min(k,1.),i=1.-j;return lean*k*k+bow.xy*i*i+bow.zw*2.*i*j;}
  // Drawn out before the wind, flattened on the side it came from.
  vec2 drawnOut(vec2 q,vec3 g){float a=dot(q,g.xy);return q-g.xy*a*(a>0.?g.z:-1.4*g.z);}
  // Fronts of other blasts inside it (blastModel.struck): where they went off
  // and how far they have come, then how deep and over what length they shove.
  uniform int blows;
  uniform vec4 blow[${blastModel.blows}];uniform vec2 heft[${blastModel.blows}];
  // Where the smoke at p was before they came. ridge: how hard it is pressed
  // together there by a front that is just passing.
  vec3 unshoved(vec3 p,out float ridge){
   vec3 from=p;ridge=0.;
   for(int i=0;i<blows;i++){
    vec3 v=p-blow[i].xyz;float d=max(length(v),1.),s=blow[i].w-d;
    if(s<=0.)continue;
    float x=s/heft[i].y,off=(p.x*blow[i].y-p.y*blow[i].x)/max(length(blow[i].xy),1.)/body.y;
    float far=heft[i].x*(.65+.55*exp(-3.*off*off))*(${blastModel.keeps}*(1.-exp(-2.*x))*exp(-s/7000.)+(1.-${blastModel.keeps})*x*exp(1.-x));
    v.z*=.35;from-=v/max(length(v),.2*d)*far;
    ridge+=min(1.,heft[i].x/heft[i].y)*exp(-3.*x);
   }
   return from;
  }
  // Clouds close to this one: middle and radius of the cap, then how far it has
  // rolled into a ring, its age and the light it throws.
  uniform int mates;
  uniform vec4 mate[${blastModel.nearby}];uniform vec3 mood[${blastModel.nearby}],pull[${blastModel.nearby}];
  float capOf(vec2 q,float z,float R,float turn,float age){
   float ringR=.47*R*turn,tube=R-ringR,squash=1.+.34*turn+.35*age*turn,rho=length(q);
   float ring=length(vec2(rho-ringR,z*squash))-tube;
   vec2 e=vec2(rho/(ringR+.42*tube+1.),(z-.12*R)*squash/(.86*tube));
   return min(ring,mix(ring,(length(e)-1.)*min(ringR+.42*tube,.86*tube),turn));
  }
  // Height of the land here. Well above every hill nothing needs to know.
  vec4 below(vec3 p){
   float hold=1.-smoothstep(.6*foot.z,1.3*foot.z,p.z-plot.y);
   if(plot.x<=0.||hold<=0.)return vec4(0.,foot.x,1.,0.);
   vec4 g=textureLod(ground,(p.xy/plot.x*.5+.5)*(1.-1./GRID)+.5/GRID,0.);
   g.x*=hold;
   return g;
  }
  float billow(vec3 p){return textureLod(noise,p,0.).r;}
  float soft(vec3 p){return textureLod(noise,p,0.).g;}
  void main(){
   vec3 ray=normalize(back*vec3((uv*2.-1.)*lens,1.)),eye=-base;
   one=two=three=four=vec4(0.);
   vec2 range=span(eye,ray);
   if(range.y<=range.x)discard;
   float H=body.x,R=body.y,turn=body.z,S=foot.z,reach=range.y-range.x,end=range.x+reach*texelFetch(stop,ivec2(gl_FragCoord.xy),0).r;
   float ringR=.47*R*turn,tube=R-ringR,squash=1.+.34*turn+.35*fire.z*turn;
   float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   vec3 light=normalize(vec3(sun.xy,max(sun.z,.1)));
   float day=smoothstep(-.12,.12,sun.z);
   float t=range.x,left=1.,border=range.x+SLICES.x*reach;
   int slot=0;
   vec3 sum=vec3(0.);
   for(float i=0.;i<steps&&t<end&&left>.012;i++){
    vec3 p=eye+ray*t;float ridge=0.;
    if(blows>0)p=unshoved(p,ridge);
    float k=clamp(p.z/max(H,1.),0.,1.3);
    vec2 q=p.xy-axis(k),qc=drawnOut(q,gale);
    float rho=length(q),rc=length(qc);
    // Signed distances, metres, negative inside.
    vec2 c=vec2(rc-ringR,(p.z-H)*squash);
    float ring=length(c)-tube;
    // The dome closes over the top of the ring.
    vec2 e=vec2(rc/(ringR+.42*tube+1.),(p.z-H-.12*R)*squash/(.86*tube));
    float dome=(length(e)-1.)*min(ringR+.42*tube,.86*tube);
    float cap=min(ring,mix(ring,dome,turn)),share=1.,beyond=0.;
    if(heap>0.)cap-=heap*R*min(.24,1.25*(soft(p/R*.21+flow.z)-.53)+.42*(soft(p/R*.55-flow.z)-.5));
    if(mates>0){
     float other=1e6;
     for(int k=0;k<mates;k++)other=min(other,capOf(drawnOut(p.xy-mate[k].xy,pull[k]),p.z-mate[k].z,mate[k].w,mood[k].x,mood[k].y));
     // Where caps touch they are one cloud. Each volume draws its own side
     // of it, and both fade across the seam.
     float band=.2*tube,melt=.45*tube,f=clamp(.5+.5*(other-cap)/melt,0.,1.);
     share=smoothstep(-band,band,other-cap);
     beyond=(cap-other-band)*.5;
     cap=mix(other,cap,f)-melt*f*(1.-f);
    }
    // Dust and steam lie on the land, not on a level.
    vec4 g=below(p);
    float h=p.z-g.x,deep=foot.y*g.z*(1.+.6*g.w);
    // A stem that narrows in the middle and opens at both ends.
    float waist=S*(.17+.2*fire.z)+.30*S*exp(-max(h,-.2*S)/(.22*S))+.36*tube*smoothstep(.45,1.02,k);
    // Torn smoke spreads out before it thins.
    float loose=k<.5?mix(torn.x,torn.y,2.*k):mix(torn.y,torn.z,min(2.*k-1.,1.));
    waist*=1.+1.3*loose*(1.-smoothstep(.75,1.05,k));
    float stem=max(rho-waist,max(p.z-min(H,dustTop),-h-.2*S));
    // Dust rolls outward along the ground with a thick, rounded edge.
    float along=length(p.xy)/g.y;
    float roll=deep*(.38+.85*smoothstep(.3,.85,along))*sqrt(max(1.-pow(along,5.),0.));
    float skirt=max((h-roll)*(plot.x>0.?.72:1.),(length(p.xy)-g.y)*.8)*.8;
    float near=min(cap,min(stem,skirt));
    float veil=1e6;
    if(curtain.x>0.){
     // An inverted cone of thrown rock.
     float up=max(p.z,0.)/max(curtain.z,1.);
     float at=curtain.w*.72+curtain.y*(.42+.58*up)+.1*curtain.w*up;
     veil=max(abs(rho-at)*.7-(.07*curtain.w+.09*curtain.y)*(1.2-.5*up),(p.z-1.25*curtain.z)*.7);
     near=min(near,veil);
    }
    float grain=max(.035*R,.028*S)+min(.006*t,.06*R);
    // Seen from above the dust is a thin sheet. Take several looks at it on the
    // way down, or half of the rays step right over it.
    if(skirt<min(cap,stem))grain=min(grain,max(.35*deep,4.)/max(abs(ray.z),.2));
    // Shoved smoke has steeper sides than the plain shape.
    if(blows>0)near*=near>0.?.35:1.;
    if(heap>0.&&near>0.)near*=.6;
    // Leap to the torn surface, then keep an even pace so that its folds show
    // no trace of where each ray happened to start.
    float rim=.34*max(tube*step(cap,min(stem,skirt)+.1*tube),.6*deep);
    // Past the seam the neighbour draws. Pass over it without looking closer.
    if(beyond>0.)near=max(near,min(rim+grain+beyond,min(min(stem,skirt),veil)));
    float stride=near>rim+grain?near-rim:grain*(1.+2.2*smoothstep(0.,.5*tube,-near));
    bool last=t+stride>=border;
    if(last)stride=max(border-t,.05);
    if(t+stride>end){stride=max(end-t,.05);last=false;}
    float at=t+stride*jitter;
    p=eye+ray*at;
    if(blows>0)p=unshoved(p,ridge);
    if(near<rim+grain){
     k=clamp(p.z/max(H,1.),0.,1.3);q=p.xy-axis(k);rho=length(q);h=p.z-g.x;
     qc=drawnOut(q,gale);rc=length(qc);
     vec2 dir=q/max(rho,.01),dirCap=qc/max(rc,.01);
     // Follow the overturning ring: up through the middle, out over the top
     // and back in underneath.
     vec2 o=vec2(rc-ringR,p.z-H);
     float turned=flow.x*turn,cs=cos(turned),sn=sin(turned);
     vec2 w=vec2(o.x*cs-o.y*sn,o.x*sn+o.y*cs);
     // Keep the folds as wide on the inner side as on the rim.
     vec3 u=vec3(dirCap*(1.25*R+w.x),w.y)/R;
     u=mix(vec3(qc,o.y)/R,u,turn*(1.-.35*fire.z)*smoothstep(.15,.75,rc/R))+flow.z;
     // A young fireball burns through the dust it stands in.
     float isCap=cap<mix(.14,.4,smoothstep(.45,.7,fire.x))*tube||cap<=min(stem,skirt)?1.:0.;
     vec3 v=vec3(q/S*.9,p.z/S*.55-flow.y)+flow.z;
     vec3 s=vec3(dir*(rho-g.y*.8)/S,h/S)*1.5+flow.z;
     bool low=isCap<.5&&skirt<stem;
     vec3 a=isCap>.5?u*.5:low?s:v;
     // Smoke that the wind has torn hangs in streaks along it.
     float rip=low?torn.x:isCap>.5?torn.z:loose;
     a.xy-=gale.xy*dot(a.xy,gale.xy)*.3*rip;
     float warp=soft(a*.7+.37);
     float big=billow(a+.10*warp),fine=billow(a*2.7+.3*big),tiny=1.;
     #ifndef LITE
     tiny=at<30.*R?billow(a*6.3-.2*fine):.5;
     float puff=big*.55+fine*.29+tiny*.16;
     #else
     float puff=big*.64+fine*.36;
     #endif
     float swell=isCap>.5?tube*.62*min(1.,.25+2.2*turn+.4*fire.z+.45*heap):low?deep*mix(1.9,1.,fire.x):waist*.75;
     vec2 cc=vec2(rc-ringR,(p.z-H)*squash);
     // How deep the sample lies under the torn surface.
     float shell=isCap>.5?cap:min(cap,min(stem,skirt));
     float d=(puff-.47)*swell-shell;
     if(rip>.004){
      // It is eaten away from the side the wind came from and full of holes.
      float thick=isCap>.5?tube:low?deep:waist,face=clamp(.5-.5*dot(isCap>.5?qc/R:low?p.xy/g.y:q/waist,gale.xy),0.,1.);
      d-=rip*thick*(.15+.7*face*face+(isCap>.5?1.15:.8)*smoothstep(.42,.70,soft(a*.62+.71)*.7+big*.3));
     }
     float sigma=smoothstep(0.,.10*swell+min(.004*at,.05*R),d)*(isCap>.5?9./tube:low?2.6/deep*mix(1.,.45,smoothstep(.08,.5,fire.z)):5./waist);
     float rooted=smoothstep(-.12*S,.02*S,h+.05*S);
     float rays=0.;
     if(veil<.05*curtain.w&&curtain.x>0.){
      // Streaks of debris along the paths of the thrown rock.
      float up=p.z/max(curtain.z,1.);
      float streak=soft(vec3(dir*1.9,flow.z)),clod=billow(vec3(dir*4.3,.16*up+flow.z)),fleck=billow(vec3(dir*9.,.7*up-fire.z));
      // Long fingers of different height, solid at the foot, ragged above.
      float tip=.35+1.1*streak;
      rays=curtain.x*smoothstep(tip,tip*.25,up)*smoothstep(.12,.62,.55*clod+.45*fleck+.28*(1.-up))*smoothstep(.04*curtain.w,-.05*curtain.w,veil);
      sigma=max(sigma,rays*7./curtain.w);
     }
     sigma*=rooted*fire.w;
     if(isCap>.5)sigma*=share;
     sigma*=1.-(isCap>.5?.72:.8)*rip;
     sigma*=1.+1.5*ridge;
     // Leave a little sight to whoever stands inside.
     sigma*=.10+.90*smoothstep(3.,90.,at);
     if(sigma*stride>.0004){
      float dim=clamp(d/(.5*swell),0.,1.);
      vec3 n=isCap>.5?normalize(vec3(dirCap*cc.x,cc.y)+vec3(0.,0.,.15*tube)):low?normalize(vec3(dir*.45,1.)):normalize(vec3(dir,.12));
      // Relief from the billows: brighter where they bulge to the sun.
      #ifdef LITE
      float lean2=(puff-.5)*1.1;
      #else
      float lean2=(big-billow(a+light*(isCap>.5?.085:.12)+.10*warp))*1.15+(puff-.5)*.75;
      #endif
      float lit=clamp(.40+.42*dot(n,light)+lean2,0.,1.)*(1.-.45*dim)+.1*n.z;
      float under=isCap>.5?.74+.26*smoothstep(-.75,.35,cc.y/tube):1.;
      lit=clamp(lit*under,0.,1.);
      // Soil in the stem and the skirt. The cap whitens as water freezes out
      // high up, over the brown of burnt air.
      vec3 soil=mix(dust,vec3(.55,.47,.40),.35);
      vec3 smoke=mix(vec3(.60,.47,.39),vec3(.96,.93,.89),clamp(1.25*fire.z+.25*n.z*fire.z+air.y*.6,0.,1.));
      vec3 tint=isCap>.5?mix(smoke,soil,max(.8*heap,.45*curtain.w/max(curtain.w,S)*step(.5,curtain.w))):mix(soil,vec3(.86,.90,.93),max(air.y,g.w*smoothstep(1.2*foot.y,.2*foot.y,h-deep))*.85);
      if(rays>.02)tint=mix(tint,dust*.52,min(1.,rays*1.5));
      vec3 dark=tint*mix(vec3(.62,.62,.66),vec3(.24,.225,.25),day),bright=min(tint*vec3(1.22,1.18,1.10),vec3(1.));
      vec3 col=mix(dark,bright,min(1.,lit+.3*ridge))*ambient*(1.+.12*ridge);
      // Light of the fireball on everything around it.
      vec3 toFire=vec3(lean,H)-p;
      float gap=length(toFire)/R;
      float throwLight=fire.y*(.25+.75*clamp(dot(n,toFire/(gap*R+1.))*.5+.6+lean2,0.,1.))/(1.+gap*gap*1.3);
      col+=tint*vec3(1.,.55,.22)*throwLight;
      // And that of the others.
      for(int k=0;k<mates;k++){
       vec3 there=mate[k].xyz-p;float r=length(there)/mate[k].w;
       col+=tint*vec3(1.,.62,.3)*mood[k].z*(.2+.8*clamp(dot(n,there/(r*mate[k].w+1.))*.5+.5+lean2,0.,1.))/(1.+r*r*1.3);
      }
      // White hot at first. Then the fire shows through cooler folds, and
      // last in the core of the ring.
      float hot=isCap>.5?smoothstep(1.05,.1,length(cc)/tube*(.75+.25*turn)):.8*smoothstep(1.6*R,.2*R,H-p.z)*smoothstep(waist,.1*waist,rho)*turn;
      float glow=fire.x*(1.95-.45*turn)*(.68+.5*hot)-(1.-fire.x)*(puff*1.2-.40)-.10*turn*(1.-hot);
      glow+=(1.-day)*.3*fire.x*(1.-puff);
      // The first flash has no folds to see, only light.
      glow=mix(glow,1.2,smoothstep(.74,.92,fire.x));
      if(low||rays>.05)glow=0.;
      col=mix(haze*ambient,col,exp(-at*air.x*.7));
      // Fire cuts through haze that hides plain smoke.
      col=mix(col,burn(clamp(glow,0.,1.))*(.62+.38*smoothstep(.15,.5,glow)),smoothstep(.02,.34,glow)*exp(-at*air.x*.04));
      float gone=1.-exp(-sigma*stride);
      sum+=min(col,vec3(1.))*gone*left;left*=1.-gone;
     }
    }
    t+=stride;
    if(last){
     vec4 total=vec4(sum,1.-left);
     if(slot==0)one=total;else if(slot==1)two=total;else if(slot==2)three=total;
     slot++;
     border=slot==1?range.x+SLICES.y*reach:slot==2?range.x+SLICES.z*reach:1e9;
    }
   }
   four=vec4(sum,1.-left);
   if(slot<3)three=four;
   if(slot<2)two=four;
   if(slot<1)one=four;
  }`],
  // The same walk through a column of water, its crown, the short-lived
  // condensation around it and the ring of fog that runs out over the sea.
  sea:['out vec2 uv;'+full,common+volume+`
  in vec2 uv;
  layout(location=0) out vec4 one;
  layout(location=1) out vec4 two;
  layout(location=2) out vec4 three;
  layout(location=3) out vec4 four;
  uniform sampler3D noise;
  uniform sampler2D stop;
  uniform vec3 sun,ambient,haze;
  uniform vec4 column;   // height, radius, how much still stands, light from below
  uniform vec4 crown;    // height, radius, how much is left, seconds since the burst
  uniform vec4 surge;    // reach, height, how much is left, opacity of everything
  uniform vec2 mist;     // reach and strength of the condensation
  uniform float air,steps;
  float billow(vec3 p){return textureLod(noise,p,0.).r;}
  float soft(vec3 p){return textureLod(noise,p,0.).g;}
  void main(){
   vec3 ray=normalize(back*vec3((uv*2.-1.)*lens,1.)),eye=-base;
   one=two=three=four=vec4(0.);
   vec2 range=span(eye,ray);
   if(range.y<=range.x)discard;
   float reach=range.y-range.x,time=crown.w,end=range.x+reach*texelFetch(stop,ivec2(gl_FragCoord.xy),0).r;
   float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   vec3 light=normalize(vec3(sun.xy,max(sun.z,.12)));
   float day=smoothstep(-.12,.12,sun.z);
   float t=range.x,left=1.,border=range.x+SLICES.x*reach;
   int slot=0;
   vec3 sum=vec3(0.);
   float tube=.50*crown.y,ringR=.52*crown.y;
   for(float i=0.;i<steps&&t<end&&left>.012;i++){
    vec3 p=eye+ray*t;
    vec2 q=p.xy-lean*clamp(p.z/2000.,0.,1.2);
    float rho=length(q),k=p.z/max(column.x,1.);
    // The skin of the column flares at the foot and toward the top.
    float trunk=column.y*(.86+.22*k*k+.55*smoothstep(.62,1.02,k)*smoothstep(4.,16.,time)+.30*exp(-p.z/(.35*column.y+1.)));
    float stem=column.z>.01?max(rho-trunk,p.z-column.x*1.06):1e6;
    vec2 cc=vec2(rho-ringR,(p.z-crown.x)*1.28);
    float head=crown.y>5.&&crown.z>.01?length(cc)-tube:1e6;
    float veil=mist.y>.01?length(vec3(q,p.z*1.55-.1*mist.x))-mist.x:1e6;
    float along=rho/max(surge.x,1.);
    float roll=surge.y*(.30+.95*smoothstep(.35,.86,along))*sqrt(max(1.-pow(along,6.),0.));
    float fog=surge.x>1.?max(p.z-roll,(rho-surge.x)*.8)*.8:1e6;
    float near=min(min(stem,head),min(veil,fog));
    #ifdef LITE
    float grain=13.+.012*t;
    #else
    float grain=7.+.006*t+.03*time;
    #endif
    float rim=near==stem?.30*column.y:near==head?.36*tube:near==veil?.16*mist.x:.6*surge.y;
    float stride=near>rim+grain?near-rim:grain*(1.+2.4*smoothstep(0.,.3*column.y+60.,-near));
    bool last=t+stride>=border;
    if(last)stride=max(border-t,.05);
    if(t+stride>end){stride=max(end-t,.05);last=false;}
    float at=t+stride*jitter;
    p=eye+ray*at;
    if(near<rim+grain&&p.z>-12.){
     q=p.xy-lean*clamp(p.z/2000.,0.,1.2);rho=length(q);
     vec2 dir=q/max(rho,.01);
     bool isStem=near==stem,isHead=near==head,isVeil=near==veil;
     vec3 a;float swell;
     if(isStem){a=vec3(q/column.y*.95,p.z/column.y*.30-.55*log(1.+time*.5)+.012*time);swell=.52*column.y;}
     else if(isHead){float turned=.55*log(1.+time*.35),cs=cos(turned),sn=sin(turned);vec2 o=vec2(rho-ringR,p.z-crown.x);
      a=vec3(dir*(1.1*crown.y+o.x*cs-o.y*sn),o.x*sn+o.y*cs)/crown.y*.72;swell=1.05*tube;}
     else if(isVeil){a=vec3(q,p.z*1.4)/mist.x*.8;swell=.26*mist.x;}
     else{a=vec3(dir*(rho-surge.x*.8),p.z)/(2.3*surge.y+140.)+vec3(dir*.9,0.);swell=surge.y*1.15;}
     float big=billow(a),fine=billow(a*2.9+.3*big),tiny=.5;
     #ifndef LITE
     tiny=at<9000.?billow(a*7.1-.2*fine):.5;
     float puff=big*.52+fine*.30+tiny*.18;
     #else
     float puff=big*.62+fine*.38;
     #endif
     if(isStem){
      // Jets outrun the rest of the crest.
      float spike=billow(vec3(dir*.7,.3))*.6+billow(vec3(dir*1.9,.7))*.4;
      puff-=smoothstep(.62+.5*spike,1.+.35*spike,p.z/max(column.x,1.))*.9;
     }
     float d=(puff-.44)*swell-near;
     float sigma=smoothstep(0.,.10*swell+.004*at,d);
     if(isStem)sigma*=8./column.y*mix(smoothstep(.15,.75,puff)*.35,1.,column.z)*smoothstep(0.,.25,column.z);
     else if(isHead)sigma*=6./tube*crown.z*mix(smoothstep(.2,.8,puff),1.,crown.z);
     else if(isVeil)sigma*=5./mist.x*mist.y*mix(smoothstep(.35,.75,puff),1.,mist.y);
     else sigma*=2.6/surge.y*surge.z;
     sigma*=surge.w*smoothstep(-10.,4.,p.z);
     // Leave a little sight to whoever stands inside.
     sigma*=.10+.90*smoothstep(3.,90.,at);
     if(sigma*stride>.0004){
      vec3 n=isStem?normalize(vec3(dir,.10)):isHead?normalize(vec3(dir*cc.x,cc.y+.15*tube)):isVeil?normalize(vec3(q,p.z*2.)):normalize(vec3(dir*.55*smoothstep(.4,1.,along),1.));
      #ifdef LITE
      float relief=(puff-.5)*1.2;
      #else
      float relief=(big-billow(a+light*.10))*1.25+(puff-.5)*.85;
      #endif
      float lit=clamp(.46+.40*dot(n,light)+relief,0.,1.);
      if(isHead)lit*=.72+.28*smoothstep(-.8,.3,cc.y/tube);
      // Coral mud from the crater greys the foot of the column.
      vec3 tint=mix(vec3(.97,.98,1.),vec3(.80,.79,.74),isVeil?0.:.55*exp(-max(p.z,0.)/260.));
      vec3 dark=tint*mix(vec3(.60,.62,.68),vec3(.50,.56,.64),day),bright=min(tint*vec3(1.08,1.06,1.03),vec3(1.));
      vec3 col=mix(dark,bright,lit)*ambient;
      col+=vec3(.85,.95,1.)*column.w*exp(-length(p)/420.);
      col=mix(haze*ambient,col,exp(-at*air*.7));
      float gone=1.-exp(-sigma*stride);
      sum+=min(col,vec3(1.))*gone*left;left*=1.-gone;
     }
    }
    t+=stride;
    if(last){
     vec4 total=vec4(sum,1.-left);
     if(slot==0)one=total;else if(slot==1)two=total;else if(slot==2)three=total;
     slot++;
     border=slot==1?range.x+SLICES.y*reach:slot==2?range.x+SLICES.z*reach:1e9;
    }
   }
   four=vec4(sum,1.-left);
   if(slot<3)three=four;
   if(slot<2)two=four;
   if(slot<1)one=four;
  }`],
  lay:['out vec2 uv;'+full,common+volume+`
  in vec2 uv;uniform sampler2DArray layers;uniform highp sampler2D depth;uniform sampler2D stop;uniform vec2 texel,used;out vec4 pixel;
  // The start of each ray is shifted in a pattern that repeats every three
  // pixels of the small picture. In or close to a cloud that picture is spread
  // over the whole view and the pattern would show as a weave, so there the
  // average of nine evens it out.
  float within;
  vec4 total(float i){
   vec2 at=uv*used,o=texel*vec2(.5,.25);vec4 nine=vec4(0.);
   if(within>0.)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)nine+=texture(layers,vec3(clamp(at+vec2(x,y)*texel,.5*texel,used-.5*texel),i))/9.;
   if(within>=1.)return nine;
   vec4 two=.5*(texture(layers,vec3(min(at+o,used-.5*texel),i))+texture(layers,vec3(min(at-o,used-.5*texel),i)));
   return mix(two,nine,within);
  }
  void main(){
   vec3 look=vec3((uv*2.-1.)*lens,1.);
   float away=length(look),near=texelFetch(depth,ivec2(gl_FragCoord.xy),0).r;
   vec2 range=span(-base,back*look/away);
   if(range.y<=range.x)discard;
   within=1.-smoothstep(1.,1.25,length(base.xy)/foot.w);
   float reach=range.y-range.x,t=solid(back*look/away,away,near)-range.x;
   if(t<=0.)discard;
   if(t>=reach)pixel=total(3.);
   else{
    t/=reach;
    int i=t<SLICES.x?0:t<SLICES.y?1:t<SLICES.z?2:3;
    // The last total ends at the scene, not at the end of its slice. Smoke low
    // over the ground is therefore all there, wherever the slices happen to
    // fall as the eye climbs or turns.
    float from=i==0?0.:SLICES[i-1],to=min(i==3?1.:SLICES[i],texture(stop,min(uv*used,used-.5*texel)).r);
    pixel=mix(i==0?vec4(0.):total(float(i-1)),total(float(i)),clamp((t-from)/max(to-from,1e-4),0.,1.));
   }
   if(pixel.a<.003)discard;
   pixel.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.*pixel.a;
  }`],
  // How much of the fireball the land leaves in view is counted once per
  // corner from the depth of the scene, so a hill also hides the glare.
  scene:[`uniform highp sampler2D depth;uniform vec4 glare[${MAX}];uniform vec2 extent[${MAX}];uniform int count;
  out vec2 uv;flat out float seen[${MAX}];
  void main(){
   for(int k=0;k<${MAX};k++){
    seen[k]=0.;
    if(k>=count||glare[k].z<=0.)continue;
    ivec2 size=textureSize(depth,0);
    for(int i=0;i<24;i++){
     float a=2.39996*float(i),r=sqrt((float(i)+.5)/24.);
     vec2 at=glare[k].xy+r*extent[k]*vec2(cos(a),sin(a));
     vec2 in01=clamp(at,vec2(0.),vec2(.999));
     float near=texelFetch(depth,ivec2(in01*vec2(size)),0).r;
     seen[k]+=near*glare[k].z<.05?1./24.:0.;
    }
   }
   uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(uv*2.-1.,0.,1.);
  }`,common+`
  in vec2 uv;flat in float seen[${MAX}];out vec4 pixel;
  uniform highp sampler2D depth;uniform sampler2D photo;uniform sampler3D noise;
  uniform int count;
  uniform vec3 ambient,dust;
  uniform vec4 lamp[${MAX}];    // where the light stands and its reach
  uniform vec4 shine[${MAX}];   // its colour, and the size of the source
  uniform vec4 glare[${MAX}];uniform vec2 extent[${MAX}];
  uniform vec4 zero[${MAX}];    // ground zero and the radius of the front
  uniform vec4 front[${MAX}];   // strength, thickness, height, condensation radius
  uniform vec2 veil[${MAX}];    // condensation strength, wet
  uniform vec4 ground[${RING}];  // height of the land under each front
  uniform float lift[${MAX}];    // height of the burst over ground zero
  uniform vec4 mood;            // dazzle, dust in the air around the eye, clock, shadows
  uniform vec2 pixelSize;
  uniform vec2 area;            // used part of the copy
  // The shadows that the strongest light throws around the eye, from the
  // silhouettes that also shade the sun (shadow-maps.js). A room is lit
  // through its windows alone.
  uniform highp sampler2DArrayShadow flash;
  uniform vec4 flashFrame;      // the eye in the map and one over its width
  uniform vec4 flashTilt;       // sideways per metre of climb, texels to spread an edge, depth scale
  // Each tap compares with its own point on the lit face, so light that
  // grazes a wall cannot stripe it.
  float open1(vec3 p,vec3 n,float spread){
   vec2 q=(p.xy-flashTilt.xy*p.z)*flashFrame.w+.5;float sum=0.,facing=dot(n,vec3(flashTilt.xy,1.));
   vec2 lean=-n.xy/(max(abs(facing),.04)*(facing<0.?-1.:1.));
   for(int i=0;i<TAPS;i++){
    float a=2.39996*float(i),r=sqrt((float(i)+.5)/float(TAPS))*spread;vec2 o=r*vec2(cos(a),sin(a));
    sum+=texture(flash,vec4(q+o,0.,(p.z+clamp(dot(lean,o)/flashFrame.w,-.9,.9))*flashTilt.w+.5));
   }
   return 1.-sum/float(TAPS);
  }
  float within(vec3 p){
   vec2 q=(p.xy-flashTilt.xy*p.z)*flashFrame.w;
   return 1.-smoothstep(.40,.485,max(abs(q.x),abs(q.y)));
  }
  vec3 scene(vec2 at){return texture(photo,clamp(at,vec2(.001),vec2(.999))).rgb;}
  float level(int k,vec2 d){
   float a=(atan(d.y,d.x)/6.2831853+.5)*${RING}.;
   int i=int(floor(a))%${RING};
   return mix(ground[i][k],ground[(i+1)%${RING}][k],fract(a));
  }
  void main(){
   vec3 look=vec3((uv*2.-1.)*lens,1.);float away=length(look);
   vec3 ray=back*look/away;
   float near=texelFetch(depth,ivec2(gl_FragCoord.xy),0).r;
   // Beyond 25 km the depth is too coarse to place anything.
   bool sky=near<2e-6;
   float d=sky?1e7:.05/near*away;
   vec3 P=ray*d;
   vec2 bend=vec2(0.);float lip=0.;
   for(int k=0;k<count;k++){
    vec4 z=zero[k];
    if(front[k].x<=0.||z.w<1.)continue;
    // The front is a sphere of squeezed air. Seen from outside, its rim
    // bends what lies behind it.
    float along=dot(z.xyz,ray),miss=length(ray*along-z.xyz),out2=length(z.xyz);
    if(out2>z.w&&along>0.&&along<d){
     float w=.022*z.w+4.,x=(miss-z.w)/w,rim=exp(-x*x)+.35*exp(-(x+2.6)*(x+2.6)*.3)*step(x,0.);
     vec3 side=(ray*along-z.xyz)/max(miss,1.);
     vec3 screen=side*axes;
     bend+=screen.xy*rim*front[k].x*.022/lens;
     lip+=rim*front[k].x*step(-.02*z.w-lift[k],(ray*along-z.xyz).z);
    }
   }
   vec3 src=scene(uv+bend),col=src;
   float alpha=texelFetch(photo,ivec2(gl_FragCoord.xy),0).a;
   // What the surface would look like in white light.
   vec3 paint=min(src/(ambient+.06),vec3(1.));
   vec3 N=vec3(0.,0.,1.);
   if(!sky){
    N=cross(dFdx(P),dFdy(P));
    N*=(dot(N,ray)>0.?-1.:1.)/max(1e-9,length(N));
   }
   float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   vec3 more=vec3(0.),halo=vec3(0.);
   for(int k=0;k<count;k++){
    vec3 L=lamp[k].xyz-P;float gap=length(L);L/=max(gap,1.);
    float power=max(shine[k].r,max(shine[k].g,shine[k].b));
    if(power>.003){
     float fall=1./(1.+(gap*gap)/(lamp[k].w*lamp[k].w));
     if(!sky){
      float face=mix(mix(.22,1.,clamp(dot(N,L)*1.15+.12,0.,1.)),.72,smoothstep(1500.,6000.,d));
      float mapped=0.;
      if(k==0&&flashFrame.w>0.){
       vec3 p=P+N*.045+L*.05+flashFrame.xyz;
       mapped=within(p);
       if(mapped>0.)face*=mix(1.,mix(.035,1.,open1(p,N,flashTilt.z)),mapped);
      }
      #ifndef LITE
      if(mood.w>0.&&mapped<1.&&power*fall>.05){
       // Walk from the surface toward the light through the depth picture.
       float block=0.,len=min(gap*.6,.16*d+20.);
       for(float i=0.;i<9.;i++){
        float f=(i+.3+.7*jitter)/9.;f*=f;
        vec3 v=(P+N*.004*d+L*len*f)*axes;
        if(v.z<.2)break;
        vec2 at=v.xy/(v.z*lens)*.5+.5;
        if(at.x<0.||at.y<0.||at.x>1.||at.y>1.)break;
        float s=texelFetch(depth,ivec2(at*vec2(textureSize(depth,0))),0).r,deep=s>0.?.05/s:1e9;
        if(deep<v.z*.994-.05&&deep>v.z*.8-3.){block=1.;break;}
       }
       face*=1.-.82*block*mood.w*(1.-mapped)*smoothstep(2.,5.,d);
      }
      #endif
      more+=paint*shine[k].rgb*fall*face;
     }
     #ifndef LITE
     // Fine dust in the air of a room shows the way of the light.
     if(k==0&&flashFrame.w>0.&&power*fall>.05){
      float far2=min(d,16.),beam=0.;
      for(int i=0;i<20;i++){
       vec3 p=ray*far2*(float(i)+.5)/20.+flashFrame.xyz;
       vec2 q=(p.xy-flashTilt.xy*p.z)*flashFrame.w;
       if(max(abs(q.x),abs(q.y))<.48)beam+=1.-texture(flash,vec4(q+.5,0.,p.z*flashTilt.w+.5));
      }
      more+=shine[k].rgb*fall*beam/20.*far2*.006;
     }
     #endif
     // Light scattered by the air on its way here.
     float ang=length((uv-glare[k].xy)*lens/max(vec2(lens.y),vec2(1e-4)));
     float disc=max(extent[k].y,.004);
     if(glare[k].z>0.){
      float g=ang/disc;
      halo+=shine[k].rgb*seen[k]*(.75*exp(-g*g*.35)+.30/(1.+g*g*.55)+.05/(1.+ang*ang*9.));
     }
     if(sky)more+=shine[k].rgb*.16*fall*(.5+.5*max(dot(ray,normalize(lamp[k].xyz)),0.))*vec3(1.,.9,.8);
    }
   }
   // The eye closes down against the glare, then recovers. Behind a hill
   // there is little to close down for.
   float open=0.;for(int k=0;k<count;k++)open=max(open,seen[k]);
   col*=1.-mood.x*(.2+.8*min(1.,open*2.));
   col+=more;
   col+=lip*(.05+.10*ambient)*vec3(.9,.97,1.);
   // Dust kicked up along the ground by the front.
   vec3 kicked=mix(dust,vec3(.8,.72,.62),.25)*(ambient*.92)+.35*more;
   for(int k=0;k<count;k++){
    vec4 z=zero[k],f=front[k];
    if(veil[k].x>.004){
     // A shell of cloud condenses in the thin air behind the front.
     float R2=f.w,b=dot(z.xyz,ray),c=dot(z.xyz,z.xyz)-R2*R2,q=b*b-c;
     if(q>0.){
      float s=sqrt(q),a0=max(b-s,0.),a1=min(b+s,d);
      if(a1>a0){
       float in2=max(q-R2*R2*.13,0.);
       vec3 hit=ray*(b-s>0.?b-s:b+s)-z.xyz;
       float curl=textureLod(noise,hit/R2*1.1,0.).r*.6+textureLod(noise,hit/R2*2.9,0.).g*.4;
       float shell=(2.*s-2.*sqrt(in2))/(R2*.75);
       float seenPart=clamp((a1-a0)/max(2.*s,1.),0.,1.);
       float amount=clamp(shell,0.,1.)*seenPart*veil[k].x*smoothstep(.30,.72,curl+.18*veil[k].y+.10)*smoothstep(-.02,.10,(hit.z+lift[k])/R2);
       col=mix(col,vec3(.93,.95,.97)*(ambient*.9+.08)+shine[k].rgb*.25,min(.86,amount));
      }
     }
    }
    if(f.x<=0.||z.w<3.)continue;
    // Raised dust on the ground the front has already crossed.
    if(!sky){
     vec2 q=P.xy-z.xy;float rr=length(q),behind=z.w-length(P-z.xyz);
     float grit=textureLod(noise,vec3(q/(f.y*7.)+.13*mood.z,mood.z*.05),0.).r;
     float cover=step(0.,behind)*exp(-behind/(f.y*3.5))*f.x*(1.-veil[k].y*.6);
     col=mix(col,kicked,clamp(cover*(.35+.9*grit),0.,.85));
     // The pressure jump itself, a bright line racing over the land.
     float line=behind/(.006*z.w+2.5);
     col+=exp(-line*line)*f.x*(.10*ambient+.05);
    }
    // And the rolling wall of it, standing at the front.
    float a=dot(ray.xy,ray.xy),b=dot(z.xy,ray.xy),c=dot(z.xy,z.xy);
    float G=sqrt(max(z.w*z.w-lift[k]*lift[k],0.));
    if(G<3.)continue;
    for(int side=1;side>=0;side--)for(int j=1;j>=0;j--){
     float R2=G-float(j)*f.y*.55,q=b*b-a*(c-R2*R2);
     if(q<=0.)continue;
     float t=(b+(side==1?1.:-1.)*sqrt(q))/max(a,1e-6);
     if(t<=1.||t>d+f.y*.3)continue;
     vec3 hit=ray*t-z.xyz+vec3(0.,0.,lift[k]);
     float g=level(k,hit.xy),tall=f.z*(j==0?.75:1.15),u=(hit.z-g)/tall;
     if(u>1.6||u<-3.)continue;
     vec2 dir=hit.xy/R2;
     vec3 n=vec3(dir*R2/(tall*3.2),hit.z/(tall*1.6)-.35*mood.z+float(j)*.4);
     float puff=textureLod(noise,n,0.).r*.62+textureLod(noise,n*2.6+.3,0.).r*.38;
     float body2=smoothstep(0.,.42,puff*1.25-max(u,0.)*.75-.12);
     float amount=body2*f.x*.62*smoothstep(1.,28.,t)*smoothstep(-.4*f.y,.3*f.y,d-t+f.y*.4);
     vec3 shade=mix(kicked,vec3(.86,.91,.95)*(ambient*.95),veil[k].y*.8)*(.66+.62*puff)*(.86+.2*clamp(u,0.,1.));
     col=mix(col,shade,clamp(amount,0.,.92));
    }
   }
   // Wind and grit around the eye after the front has passed.
   if(mood.y>.003){
    float thick=1.-exp(-min(d,1500.)*.012*mood.y);
    float gust=textureLod(noise,vec3(ray.xy*.8+vec2(mood.z*.22,0.),ray.z+mood.z*.06),0.).g;
    col=mix(col,kicked*(.8+.4*gust),clamp(thick*(.55+.7*gust),0.,.9)*min(1.,mood.y*1.6));
   }
   col+=halo;
   // Roll off toward white instead of clipping.
   vec3 over=max(col-.72,vec3(0.));
   col=min(col,vec3(.72))+.28*(1.-exp(-over/.28));
   pixel=vec4(col+(jitter-.5)/255.,max(alpha,.0));
  }`]
 }
 // Compile while the bomb is still falling and ask for the result only when
 // it is needed, so the browser can do the work beside the game.
 // The march for bursts under water is only built when one is on its way.
 const programs=[{},{}]
 function begin(lite,sea=false){
  const set=programs[+lite]
  for(const [name,[vertex,fragment]] of Object.entries(sources)){
   if(set[name]||name===(sea?'march':'sea'))continue
   const p=gl.createProgram(),parts=[[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]].map(([type,src])=>{
    const shader=gl.createShader(type)
    gl.shaderSource(shader,'#version 300 es\n'+(lite?'#define LITE\n':'')+'precision highp float;precision highp int;precision highp sampler3D;precision highp sampler2DArray;\n#define TAPS '+(lite?5:12)+'\n#define GRID '+blastModel.cells+'.\n'+src)
    gl.compileShader(shader);gl.attachShader(p,shader);return shader
   })
   gl.linkProgram(p)
   set[name]={p,parts}
  }
  return set
 }
 function finish(lite,list){
  const sea=list.some(q=>q.sea),land=list.some(q=>!q.sea)
  const set=sea?begin(lite,true):begin(lite)
  if(sea&&land)begin(lite)
  for(const [name,v] of Object.entries(set)){
   if(v.at||name==='sea'&&!sea||name==='march'&&!land)continue
   if(!gl.getProgramParameter(v.p,gl.LINK_STATUS))throw Error(v.parts.map(s=>gl.getShaderInfoLog(s)).join('\n')+gl.getProgramInfoLog(v.p))
   v.at={}
   for(let i=gl.getProgramParameter(v.p,gl.ACTIVE_UNIFORMS);i--;){const n=gl.getActiveUniform(v.p,i).name;v.at[n]=gl.getUniformLocation(v.p,n)}
   v.parts.forEach(s=>gl.deleteShader(s));v.parts=[]
  }
  return set
 }
 // Rounded cells with sharp creases (red) and smooth waves (green), both
 // repeating. The creases are what makes smoke look like cauliflower.
 let noise
 function makeNoise(){
  const N=48,cells=6,data=new Uint8Array(N*N*N*2),one=new Float32Array(N*N*N)
  let seed=7127
  const rand=()=>(seed=seed*16807%2147483647)/2147483647
  const points=Float32Array.from({length:cells**3*3},rand),lattice=Float32Array.from({length:cells**3},rand)
  const cell=(a,b,c)=>(a+cells)%cells+cells*((b+cells)%cells+cells*((c+cells)%cells)),ease=t=>t*t*(3-2*t)
  const waves=new Float32Array(N*N*N)
  for(let z=0,i=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++,i++){
   const u=x*cells/N,v=y*cells/N,w=z*cells/N,a=u|0,b=v|0,c=w|0
   let best=9
   for(let n=-1;n<2;n++)for(let m=-1;m<2;m++)for(let l=-1;l<2;l++){
    const j=3*cell(a+l,b+m,c+n),dx=a+l+points[j]-u,dy=b+m+points[j+1]-v,dz=c+n+points[j+2]-w,d=dx*dx+dy*dy+dz*dz
    if(d<best)best=d
   }
   one[i]=Math.max(0,1-best*1.05)
   const p=ease(u-a),q=ease(v-b),r=ease(w-c),row=(m,n)=>lattice[cell(a,b+m,c+n)]*(1-p)+lattice[cell(a+1,b+m,c+n)]*p
   waves[i]=(row(0,0)*(1-q)+row(1,0)*q)*(1-r)+(row(0,1)*(1-q)+row(1,1)*q)*r
  }
  const at=(g,x,y,z)=>g[x%N+N*(y%N+N*(z%N))]
  for(let z=0,i=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++,i++){
   data[2*i]=255*Math.min(1,.68*one[i]+.32*at(one,2*x,2*y,2*z)+.02)
   data[2*i+1]=255*(.67*waves[i]+.33*at(waves,2*x,2*y,2*z))
  }
  noise=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+NOISE);gl.bindTexture(gl.TEXTURE_3D,noise)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1)
  gl.texImage3D(gl.TEXTURE_3D,0,gl.RG8,N,N,N,0,gl.RG,gl.UNSIGNED_BYTE,data)
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.bindTexture(gl.TEXTURE_3D,null)
 }
 const plain=(target,unit,texture,filter)=>{
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(target,texture)
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(target,k,filter)
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(target,k,gl.CLAMP_TO_EDGE)
 }
 let ground=null
 // The shape of the dust changes with every frame, the picture of it is tiny.
 function plot(land){
  gl.activeTexture(gl.TEXTURE0+GROUND)
  if(ground)gl.bindTexture(gl.TEXTURE_2D,ground)
  else{
   ground=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,ground)
   gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,blastModel.cells,blastModel.cells);plain(gl.TEXTURE_2D,GROUND,ground,gl.LINEAR)
  }
  if(!land)return
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,blastModel.cells,blastModel.cells,gl.RGBA,gl.FLOAT,land.data)
 }
 // A smoothed canvas can only be copied into its own format. Phones have no
 // alpha there.
 let layers,fb,halt,halted,W=0,H=0,copy,photo,deep,sw=0,sh=0
 function resize(w,h){
  if(w===W&&h===H)return
  W=w;H=h
  if(layers)gl.deleteTexture(layers)
  fb??=gl.createFramebuffer();layers=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+LAYERS);gl.bindTexture(gl.TEXTURE_2D_ARRAY,layers)
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA8,w,h,4)
  plain(gl.TEXTURE_2D_ARRAY,LAYERS,layers,gl.LINEAR)
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
  const all=[0,1,2,3].map(i=>gl.COLOR_ATTACHMENT0+i)
  all.forEach((a,i)=>gl.framebufferTextureLayer(gl.FRAMEBUFFER,a,layers,0,i))
  gl.drawBuffers(all)
  if(halt)gl.deleteTexture(halt)
  halted??=gl.createFramebuffer();halt=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+STOP);gl.bindTexture(gl.TEXTURE_2D,halt)
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGB10_A2,w,h)
  plain(gl.TEXTURE_2D,STOP,halt,gl.LINEAR);gl.bindTexture(gl.TEXTURE_2D,null)
  gl.bindFramebuffer(gl.FRAMEBUFFER,halted)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,halt,0)
 }
 function snapshot(w,h,target,colour){
  if(w!==sw||h!==sh){
   sw=w;sh=h
   for(const t of [photo,deep])if(t)gl.deleteTexture(t)
   copy??=gl.createFramebuffer();photo=gl.createTexture();deep=gl.createTexture()
   gl.activeTexture(gl.TEXTURE0+PHOTO);gl.bindTexture(gl.TEXTURE_2D,photo);gl.texStorage2D(gl.TEXTURE_2D,1,gl.getContextAttributes()?.alpha===false?gl.RGB8:gl.RGBA8,w,h)
   plain(gl.TEXTURE_2D,PHOTO,photo,gl.LINEAR)
   gl.activeTexture(gl.TEXTURE0+DEPTH);gl.bindTexture(gl.TEXTURE_2D,deep);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH24_STENCIL8,w,h)
   plain(gl.TEXTURE_2D,DEPTH,deep,gl.NEAREST)
   gl.bindFramebuffer(gl.FRAMEBUFFER,copy)
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,photo,0)
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.TEXTURE_2D,deep,0)
  }
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,target);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,copy)
  gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.DEPTH_BUFFER_BIT|(colour?gl.COLOR_BUFFER_BIT:0),gl.NEAREST)
 }
 // Try the copy once. A browser that refuses it keeps the painted sprites.
 if(bare){
  deep=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+DEPTH);gl.bindTexture(gl.TEXTURE_2D,deep)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
  plain(gl.TEXTURE_2D,DEPTH,deep,gl.NEAREST);gl.bindTexture(gl.TEXTURE_2D,null)
 }else{
  while(gl.getError()&&!gl.isContextLost());
  snapshot(gl.drawingBufferWidth,gl.drawingBufferHeight,null,true)
  const ok=!gl.getError()&&gl.checkFramebufferStatus(gl.DRAW_FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  gl.activeTexture(gl.TEXTURE0+DEPTH);gl.bindTexture(gl.TEXTURE_2D,null)
  gl.activeTexture(gl.TEXTURE0+PHOTO);gl.bindTexture(gl.TEXTURE_2D,null)
  for(const t of [photo,deep])gl.deleteTexture(t)
  photo=deep=null;sw=sh=0
  if(!ok)throw Error('The scene cannot be copied')
 }
 let failed=false,lite=false
 const ready=new Set()
 function warm(level,sea=false){
  lite=small||level===2
  if(!failed&&!ready.has(sea)){begin(lite,sea);if(!noise)makeNoise();ready.add(sea)}
 }
 const dot=(a,i,v)=>a[i]*v[0]+a[i+1]*v[1]+a[i+2]*v[2]
 // Part of the view a blast can cover, in the -1..1 range.
 function bounds(v,axes,lens,wide,top,low=-.3*wide){
  let a=1,b=1,c=-1,d=-1,behind=0,past=15
  for(let i=0;i<8;i++){
   const q=[v[0]+(i&1?wide:-wide),v[1]+(i&2?wide:-wide),v[2]+(i&4?top:low)],depth=dot(axes,6,q),u=dot(axes,0,q),t=dot(axes,3,q)
   past&=(u<-lens[0]*depth?1:0)|(u>lens[0]*depth?2:0)|(t<-lens[1]*depth?4:0)|(t>lens[1]*depth?8:0)
   if(depth<1){behind++;continue}
   const sx=u/(depth*lens[0]),sy=t/(depth*lens[1])
   a=Math.min(a,sx);c=Math.max(c,sx);b=Math.min(b,sy);d=Math.max(d,sy)
  }
  // With a corner behind the eye the rest may still lie wholly past one edge
  // of the view. Then it is out of sight and costs nothing.
  if(behind===8||past)return null
  if(behind)return [-1,-1,1,1]
  a=Math.max(-1,a);b=Math.max(-1,b);c=Math.min(1,c);d=Math.min(1,d)
  return c>a&&d>b?[a,b,c,d]:null
 }
 // list: blasts nearest first, each with its place `at` around the eye.
 function draw(list,view){
  if(failed||!list.length)return false
  warm(view.level,!!list[0].sea)
  let set
  try{set=finish(lite=small||view.level===2,list)}
  catch(error){failed=true;console.warn('Blast volume',error);return false}
  const {axes,back=axes,lens,w,h,target,sun,ambient}=view
  const all=list.map(q=>({q,at:q.at,...shape(q)}))
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.disable(gl.BLEND);gl.bindVertexArray(null)
  gl.disable(gl.SCISSOR_TEST)
  const busy=bare?null:lights(all,view)
  // The nearest strong light also throws the shadows of what stands about.
  const cast=busy&&busy.shine[0]>.03?view.casters?.(busy.lamp.subarray(0,3)):null
  if(cast){gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.bindVertexArray(null)}
  if(!bare)snapshot(w,h,target,busy)
  const use=({p,at})=>{gl.useProgram(p);gl.uniformMatrix3fv(at.axes,false,axes);gl.uniformMatrix3fv(at.back,false,back);gl.uniform2fv(at.lens,lens);return at}
  const bind=(unit,kind,texture)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(kind,texture)}
  // The volume and the depth copy share a unit number for different kinds of
  // texture, which WebGL allows as long as one program does not use both.
  if(busy){
   const at=use(set.scene)
   gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.viewport(0,0,w,h)
   bind(DEPTH,gl.TEXTURE_2D,deep);bind(PHOTO,gl.TEXTURE_2D,photo)
   bind(LAYERS,gl.TEXTURE_2D_ARRAY,null);bind(LAYERS,gl.TEXTURE_3D,noise)
   gl.uniform1i(at.depth,DEPTH);gl.uniform1i(at.photo,PHOTO);gl.uniform1i(at.noise,LAYERS)
   bind(FLASH,gl.TEXTURE_2D_ARRAY,cast?.texture||null);gl.uniform1i(at.flash,FLASH)
   gl.uniform4fv(at.flashFrame,cast?.frame||[0,0,0,0])
   // A wide source softens an edge by its own angle, as three metres off.
   if(cast)gl.uniform4f(at.flashTilt,...cast.tilt,Math.max(1.2*cast.texel,Math.min(.35,2.2*busy.shine[3]/Math.hypot(...busy.lamp.subarray(0,3))))*cast.frame[3],cast.tall)
   gl.uniform1i(at.count,busy.count);gl.uniform3fv(at.ambient,ambient);gl.uniform3fv(at.dust,view.dust)
   for(const k of ['lamp','shine','glare','zero','front'])gl.uniform4fv(at[k+'[0]'],busy[k])
   for(const k of ['extent','veil'])gl.uniform2fv(at[k+'[0]'],busy[k])
   gl.uniform1fv(at['lift[0]'],busy.lift);gl.uniform4fv(at['ground[0]'],busy.ground);gl.uniform4fv(at.mood,busy.mood)
   gl.drawArrays(gl.TRIANGLES,0,3)
   bind(LAYERS,gl.TEXTURE_3D,null);bind(PHOTO,gl.TEXTURE_2D,null);bind(DEPTH,gl.TEXTURE_2D,null);bind(FLASH,gl.TEXTURE_2D_ARRAY,null)
  }
  // Farthest first. All share one allowance of pixels.
  // A distant or thin wind keeps the cap over its stem.
  const leaning=b=>{
   const k=b.sea?Math.min(b.t,200):.55*b.t*blastModel.sat(b.rise/b.size),[u,v]=b.q.wind||[0,0]
   return [u*k+(b.q.sway?.x||0),v*k+(b.q.sway?.y||0)]
  }
  const drawn=all.filter(b=>b.q.time>=0&&b.fade>0).map(b=>{
   const lean=leaning(b)
   if(b.sea){
    const wide=Math.max(b.wide*1.7,b.crown*1.2,b.surge*1.12,b.mistLeft?b.mist0*1.15:0)+Math.hypot(...lean)
    return Object.assign(b,{lean,column:b.wide,wide,clear:(view.above?.75:1)*(1-.7*(b.q.sway?.torn?.[2]||0)),box:bounds(b.at,axes,lens,wide,b.top)})
   }
   b.land=blastModel.lie(b.q,b)
   b.low=-.3*b.size+(b.land?.lowest||0)
   b.bow=blastModel.bow(b.q);b.gale=blastModel.drawn(b.q)
   b.blows=blastModel.struck(b.q,b,globalThis.shockwave?.waves)
   const bulge=b.blows.reduce((n,h)=>n+1.2*h.deep,0)
   const aside=Math.max(Math.hypot(...lean),Math.hypot(b.bow[0],b.bow[1]),Math.hypot(b.bow[2],b.bow[3]))
   const wide=Math.max(b.cap*(b.heap?1.4:1.12)/(1-b.gale[2])+aside+bulge,(b.land?.far||b.skirt)*1.12,b.curtain?b.r+b.throwOut*1.25:0)
   // From God mode the cloud lets a little of the ground through, and thins
   // to a haze around a camera it has swallowed.
   let clear=view.show??1
   if(view.above){
    const swallowed=(1-ramp(.9,1.5,Math.hypot(b.at[0],b.at[1])/wide))*(1-ramp(1,1.3,-b.at[2]/(b.rise+b.cap*1.25)))
    clear*=.92*(1-.94*swallowed*ramp(1,6,b.t))
   }
   return Object.assign(b,{lean,wide,clear,box:bounds(b.at,axes,lens,wide,b.rise+b.cap*1.25,b.low)})
  }).filter(b=>b.box&&b.clear>.01).sort((a,b)=>Math.hypot(...b.at)-Math.hypot(...a.at))
  const most=Math.min(lite?.25:.5,Math.sqrt((lite?34000:150000)/(w*h)))
  resize(Math.max(8,Math.round(w*most)),Math.max(8,Math.round(h*most)))
  for(const b of drawn){
   const box=b.box,cover=(box[2]-box[0])*(box[3]-box[1])*.25*w*h
   const scale=Math.min(most,Math.sqrt((lite?8000:42000)/(view.share||drawn.length)/Math.max(1,cover)))
   const cw=Math.min(W,Math.max(8,Math.round(w*scale))),ch=Math.min(H,Math.max(8,Math.round(h*scale)))
   const clip=(W,H,pad)=>{
    const x=Math.max(0,Math.floor((box[0]*.5+.5)*W)-pad),y=Math.max(0,Math.floor((box[1]*.5+.5)*H)-pad)
    gl.scissor(x,y,Math.min(W,Math.ceil((box[2]*.5+.5)*W)+pad)-x,Math.min(H,Math.ceil((box[3]*.5+.5)*H)+pad)-y)
   }
   const place=at=>{
    gl.uniform3fv(at.base,b.at)
    if(at.globe)gl.uniform2f(at.globe,view.globe||0,view.globe?b.at[0]**2+b.at[1]**2+b.at[2]*(b.at[2]-2*view.globe):0)
    if(b.sea){gl.uniform4f(at.body,b.top,0,0,-6);gl.uniform4f(at.foot,1,1,20,b.wide)}
    else{
     gl.uniform4f(at.body,b.rise,Math.max(1,b.cap),b.turn,b.low)
     gl.uniform4f(at.foot,Math.max(1,b.skirt),b.skirtHeight,b.size,b.wide)
    }
    if(at.lean)gl.uniform2fv(at.lean,b.lean)
   }
   bind(LAYERS,gl.TEXTURE_2D_ARRAY,null);bind(STOP,gl.TEXTURE_2D,null);bind(DEPTH,gl.TEXTURE_2D,deep)
   gl.bindFramebuffer(gl.FRAMEBUFFER,halted);gl.viewport(0,0,cw,ch);gl.disable(gl.BLEND)
   gl.enable(gl.SCISSOR_TEST);clip(cw,ch,3)
   let at=use(set.stop);place(at);gl.uniform1i(at.depth,DEPTH);gl.uniform2f(at.pitch,1/cw,1/ch)
   gl.drawArrays(gl.TRIANGLES,0,3)
   bind(DEPTH,gl.TEXTURE_2D,null);bind(STOP,gl.TEXTURE_2D,halt);bind(NOISE,gl.TEXTURE_3D,noise)
   gl.bindFramebuffer(gl.FRAMEBUFFER,fb);clip(cw,ch,2)
   gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.clearColor(0,0,0,1)
   at=use(b.sea?set.sea:set.march);place(at)
   gl.uniform1i(at.noise,NOISE);gl.uniform1i(at.stop,STOP);gl.uniform3fv(at.sun,sun);gl.uniform3fv(at.ambient,ambient);gl.uniform3fv(at.haze,view.haze)
   gl.uniform1f(at.steps,lite?b.sea?46:34:72)
   if(b.sea){
    gl.uniform4f(at.column,Math.max(1,b.height),Math.max(1,b.column),b.stand,(view.soft?.5:1.4)*Math.exp(-b.t/.35))
    gl.uniform4f(at.crown,b.crownAt,b.crown,b.crownLeft,b.t);gl.uniform4f(at.surge,b.surge,Math.max(1,b.surgeHeight),b.surgeLeft,b.fade*b.clear)
    gl.uniform2f(at.mist,b.mist0,b.mistLeft);gl.uniform1f(at.air,view.air)
   }else{
    gl.uniform3fv(at.dust,view.dust)
    gl.uniform4f(at.fire,b.heat,Math.min(2.4,(.9*b.pulse+1.5*b.heat)*(view.soft?.6:1)),b.age??Math.min(1,b.t/65),b.fade*b.clear)
    gl.uniform4f(at.curtain,b.curtain,b.throwOut,Math.max(1,b.throwUp),b.nuclear?0:b.r)
    // Without heat to roll it over, a cloud still churns slowly.
    const seed=b.q.x*.0137+b.q.y*.0071+(b.q.rubble?.035*Math.sqrt(b.t):0)
    gl.uniform3f(at.flow,2.6*Math.log1p(b.t/(3.2*b.pace+1.2)),.42*Math.log1p(b.t/3)+.006*b.t,seed-Math.floor(seed))
    gl.uniform2f(at.air,view.air,b.q.wet?1:0);gl.uniform1f(at.dustTop,b.dustTop);gl.uniform1f(at.heap,b.heap||0)
    gl.uniform4fv(at.bow,b.bow);gl.uniform3fv(at.torn,b.q.sway?.torn||[0,0,0]);gl.uniform3fv(at.gale,b.gale)
    gl.uniform1i(at.blows,b.blows.length)
    if(b.blows.length){
     gl.uniform4fv(at['blow[0]'],b.blows.flatMap(h=>[h.x*(view.east||1),h.y,h.z,h.front]));gl.uniform2fv(at['heft[0]'],b.blows.flatMap(h=>[h.deep,h.long]))
    }
    // Only its neighbours need the longer way through the shader.
    const near=(b.q.mates||[]).filter(q=>q.time>=0&&!q.gone).map(q=>({q,...shape(q)})).filter(o=>o.fade>0)
    gl.uniform1i(at.mates,near.length)
    if(near.length){
     gl.uniform4fv(at['mate[0]'],near.flatMap(o=>{const [u,v]=leaning(o);return [(o.q.x-b.q.x)*(view.east||1)+u,o.q.y-b.q.y+v,o.q.z-b.q.z+o.rise,Math.max(1,o.cap)]}))
     gl.uniform3fv(at['pull[0]'],near.flatMap(o=>blastModel.drawn(o.q)))
     gl.uniform3fv(at['mood[0]'],near.flatMap(o=>[o.turn,o.age??Math.min(1,o.t/65),Math.min(2.4,(.9*o.pulse+1.5*o.heat)*(view.soft?.6:1))]))
    }
    plot(b.land);gl.uniform1i(at.ground,GROUND);gl.uniform2f(at.plot,b.land?.half||0,b.land?.highest||0)
   }
   gl.drawArrays(gl.TRIANGLES,0,3)
   globalThis.eventAtlas?.drew(b.q.event||'strikes',{pixels:Math.round(cover*scale*scale),steps:lite?b.sea?46:34:72},b.q)
   gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.viewport(0,0,w,h)
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);clip(w,h,4)
   at=use(set.lay);place(at)
   // The smoke is gathered, so the land under it makes room for the stops.
   bind(STOP,gl.TEXTURE_2D,null);bind(GROUND,gl.TEXTURE_2D,halt)
   bind(NOISE,gl.TEXTURE_3D,null);bind(DEPTH,gl.TEXTURE_2D,deep);bind(LAYERS,gl.TEXTURE_2D_ARRAY,layers)
   gl.uniform1i(at.layers,LAYERS);gl.uniform1i(at.depth,DEPTH);gl.uniform1i(at.stop,GROUND)
   gl.uniform2f(at.texel,1/W,1/H);gl.uniform2f(at.used,cw/W,ch/H)
   gl.drawArrays(gl.TRIANGLES,0,3)
   bind(DEPTH,gl.TEXTURE_2D,null)
  }
  bind(GROUND,gl.TEXTURE_2D,null)
  gl.disable(gl.SCISSOR_TEST);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthMask(true)
  return true
 }
 const data={lamp:new Float32Array(4*MAX),shine:new Float32Array(4*MAX),glare:new Float32Array(4*MAX),extent:new Float32Array(2*MAX),
  zero:new Float32Array(4*MAX),front:new Float32Array(4*MAX),veil:new Float32Array(2*MAX),lift:new Float32Array(MAX),ground:new Float32Array(RING*MAX),mood:new Float32Array(4)}
 // Light and front of the strongest blasts, or null once they no longer
 // change the scene.
 function lights(all,{axes,lens,soft,above,level,clock,echoes=[]}){
  const out=data
  let dazzle=0,grit=0,any=false
  const picks=all.map(b=>{
   const d=Math.hypot(...b.at),q=b.q
   let power,reach,at,size
   if(q.time<0){
    // An asteroid outshines the sun on its way in.
    at=b.at.map((v,i)=>v+q.direction[i]*q.range);size=Math.max(6,q.r*.2)
    power=q.kind===1?1.5*ramp(26000,1500,q.range):0;reach=q.r*17
   }else{
    at=[b.at[0],b.at[1],b.at[2]+b.rise*.9+.12*b.size];size=Math.max(b.ball*.8,1)
    power=(b.nuclear?2.6:2.1)*Math.min(1.6,b.pulse)+1.15*b.heat*b.heat;reach=b.size*(b.nuclear?6.5:8)
   }
   power*=soft?.3:1
   // The front loses its force with distance.
   const F=q.front||0,force=q.time>0?Math.min(1,1.25/(1+(F/(b.size*5.5))**2))*ramp(.02,.4,q.time)*(q.quiet?0:1):0
   const seen=power/(1+(Math.hypot(...at)/reach)**2)
   return {b,q,d,at,size,power,reach,F,force:force<.03?0:force,seen}
  }).sort((a,b)=>b.seen+b.force-a.seen-a.force).slice(0,MAX)
  out.ground.fill(0)
  picks.forEach((v,i)=>{
   const {b,q,at,size,power,F,force}=v,c=q.time<0?0:1-b.heat
   out.lamp.set([...at,v.reach],4*i)
   out.shine.set(b.sea?[power*.86,power,power*.97,size]:[power,power*(.93-.42*c),power*(.82-.66*c),size],4*i)
   const depth=dot(axes,6,at),front=depth>1
   out.glare.set(front?[dot(axes,0,at)/(depth*lens[0])*.5+.5,dot(axes,3,at)/(depth*lens[1])*.5+.5,Math.max(1,depth-size),0]:[0,0,0,0],4*i)
   out.extent.set(front?[.5*size/(depth*lens[0]),.5*size/(depth*lens[1])]:[0,0],2*i)
   const wide=Math.min(140,7+.035*F),tall=Math.min(95,6+.026*F)*Math.sqrt(Math.max(.05,force))
   out.lift[i]=b.burst;out.zero.set([b.at[0],b.at[1],b.at[2]+b.burst,F],4*i);out.front.set([force*(above?.6:1),wide,tall,b.size*(1.05+.42*b.t/(b.pace+.3))],4*i)
   out.veil.set([force?b.mist:0,q.wet?1:0],2*i)
   if(force&&q.ring)q.ring.forEach((z,j)=>out.ground[4*j+i]=z)
   if(power>.01||force||b.mist>.004)any=true
   if(q.time>=0){
    const near=v.seen/(.35+v.seen)
    dazzle=Math.max(dazzle,near*(b.sea?.16:.74)*ramp(0,.12,q.time)*(1-ramp(1.5*b.pace+.8,8*b.pace+3,q.time)))
    const since=(F-v.d)/343
    if(since>0&&!above&&!q.airless)grit=Math.max(grit,Math.min(1,1.5*force)*ramp(0,.25,since)*Math.exp(-since/3.2)*(q.wet?.35:1))
   }
  })
  if(!any)return null
  // Fronts born where others met show like theirs, as far as there is room.
  let count=picks.length
  for(const w of echoes){
   if(count===MAX)break
   const F=w.front,force=Math.min(1,1.25/(1+(F/(w.r*5.5))**2))*(1-ramp(9000,12000,F)),i=count
   if(force<.05)continue
   out.lamp.set([0,0,1,1],4*i);out.shine.set([0,0,0,1],4*i);out.glare.set([0,0,0,0],4*i);out.extent.set([0,0],2*i)
   out.lift[i]=w.burst;out.zero.set([w.at[0],w.at[1],w.at[2]+w.burst,F],4*i)
   out.front.set([force*(above?.6:1),Math.min(140,7+.035*F),Math.min(95,6+.026*F)*Math.sqrt(force),1],4*i);out.veil.set([0,0],2*i)
   w.ring.forEach((z,j)=>out.ground[4*j+i]=z);count++
  }
  out.mood.set([soft?.4*dazzle:dazzle,grit,clock%997,1])
  return Object.assign(out,{count})
 }
 return {draw,warm,get failed(){return failed}}
}
