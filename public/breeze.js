// The one wind near the ground, and how a body feels it. Its direction is
// that of the weather's own wind (atmosphere.js), which also carries clouds
// and smoke. Grass, bushes, trees, rain, bullets and the player all read it
// here, so a tree shows a shooter where the round will drift, and the gust
// that runs through the grass reaches the player when it gets there. Storms
// and blasts come from alpine.flow. Nothing here moves or slows anybody on
// foot: that is only flows.h.
// What is felt is shown by the body, its clothes, the hands, the lens, the
// sound and whatever the wind carries. Without air there is nothing.
globalThis.breeze=(()=>{
 // Storms in flows.h blow slower than real ones, in air that counts six times
 // as dense. For everything here that is a faster wind instead.
 const span=16,most=90,squall=2.45
 // Where it blows to, east and north. It turns slowly: the waves of a gust
 // are laid out from far away, and would slide sideways with a quick turn.
 const veer=.0015
 let heading=Math.atan2(.56,.83),upper=14,along=[.83,.56],turnedAt=null
 const sat=v=>Math.max(0,Math.min(1,v)),ease=(a,b,v)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t)}
 const mod=(v,n)=>v-n*Math.floor(v/n),toward=(a,b,dt,time)=>b+(a-b)*Math.exp(-dt/time)
 // Lulls and livelier minutes, between .55 and 1.45.
 const spell=t=>1+.27*Math.sin(t*.0231)+.18*Math.sin(t*.0597+1.7)
 // How hard it blows, for the grass and the trees. storm is their share of a
 // tornado or a dust front near by.
 const strength=(rain,storm,t)=>Math.min(1.8,.32*spell(t)*(.55+.45*upper/14)+.75*Math.max(0,rain||0)+(storm||0))
 // Direction, strength and time, as the shaders of all that grows take it.
 const leaves=(rain,storm,t)=>[along[0],along[1],strength(rain,storm,t),t%3600]
 function turn(q,dt){
  if(!globalThis.atmosphere?.wind||(q.body||0)||!Number.isFinite(q.lat))return
  const shared=typeof room!=='undefined'&&room,date=shared?weatherTime(q):globalThis.atmosphere.date??0
  const [x,y]=typeof alpine==='undefined'?[0,0]:alpine.local(q),[e,n]=globalThis.atmosphere.wind(x,y,date)
  upper=Math.hypot(e,n)
  if(!(upper>.01))return
  // In a hurricane or behind a dust front the plants show that wind, and a
  // gale hides how the waves of its gusts come round.
  const [u,v]=now.storm||[0,0],fierce=ease(5,20,Math.hypot(u,v)),base=metres(.3)/upper
  const goal=fierce?Math.atan2(n*base+v,e*base+u):Math.atan2(n,e),turning=veer+.05*fierce,left=Math.atan2(Math.sin(goal-heading),Math.cos(goal-heading))
  // After a journey or a skipped night it simply blows from elsewhere.
  const jumped=!turnedAt||Math.hypot(x-turnedAt[0],y-turnedAt[1])>20000||Math.abs(date-turnedAt[2])>1800
  heading+=jumped?left:Math.max(-turning*dt,Math.min(turning*dt,left))
  turnedAt=[x,y,date];along=[Math.cos(heading),Math.sin(heading)]
  heading=Math.atan2(along[1],along[0])
 }
 // The gust at a place, 0 to 1. The same waves as `breeze` in sward.js and
 // plants.js: change them together.
 function gust(x,y,t){
  const [a,b]=along,u=mod(x,1024),v=mod(y,1024),w=mod(t,3600),k=u*a+v*b
  const g=.5+.5*Math.sin(k*.245-w*1.9+1.7*Math.sin((v*a-u*b)*.0982+w*.31))
  return Math.max(0,g*g*(.45+.55*Math.sin(k*.0982-w*.7)))
 }
 const metres=power=>1.1+8.6*power // of wind a second
 const rainy=q=>typeof skyRules!=='undefined'&&skyRules.calm&&q.eventStorm?.kind!==9?0:q.rain
 // Metres a second at a place in the open. It blows harder on a high ridge
 // and some way above the ground.
 const pace=(q,g,high,above)=>metres(strength(rainy(q),0,q.time))*(.62+.75*g)*(1+.55*ease(900,3400,high)+.35*ease(0,60,above))
 // The moving air at any place near the player, for what flies through it.
 // Nothing without air. z is the height in the world.
 function at(q,x,y,z){
  if(typeof airDensity!=='function'||q.trip)return null
  const air=Math.min(1.6,airDensity({body:q.body,h:Math.max(0,z),trip:q.trip})/1.225)
  if(!(air>.0001))return null
  const m=typeof alpine==='undefined'?null:alpine.hydro?.(),here=(q.body||0)===(globalThis.groundId||0)
  const above=here&&m?.terrainLevel?Math.max(0,z-m.terrainLevel(x,y)):2
  const v=pace(q,gust(x,y,q.time),z,above)*(here&&m?.ceiling?.(x,y,z)<z+18?.1:1),storm=m&&alpine.flow?.(x,y,z,{tall:.1,dry:true})?.air
  return [along[0]*v+squall*(storm?.[0]||0),along[1]*v+squall*(storm?.[1]||0),squall*(storm?.[2]||0)]
 }
 // The share of a full push that air of this density gives at this speed.
 const press=(air,speed,full)=>1-Math.exp(-air*speed*speed/(full*full))
 const still=()=>({air:0,open:0,gust:0,wind:[0,0,0],felt:[0,0,0],push:0,blown:0,rush:0,lean:[0,0],shield:0,cold:0})
 let now=still(),actor=null,place=null,held=0,openAt=-9,open=1,groundAt=-9,ground='',leafy=false,carried=[0,0,0],clock=0,thumped=-9,crest=0
 const steady=()=>typeof motionFx!=='undefined'&&motionFx.steady
 // How much of the wind reaches a place: walls and rock keep it out.
 function shelter(q,m,x,y,feet){
  if(q.rover)return globalThis.weatherAudio?.cabin(q.rover,true)?.open??1
  if(!m?.ceiling||(q.body||0)!==(globalThis.groundId||0))return 1
  const ear=feet+1.6-(q.crouch||0),buried=!!alpine.belowRock?.(q)
  if(!buried&&m.ceiling(x,y,ear)>=ear+18)return 1
  return buried?0:.08+.75*ease(.1,.9,globalThis.weatherAudio?.room(m,x,y,feet,ear,buried).open??.2)
 }
 // What lies about here for the wind to pick up.
 function soil(q,m,x,y,feet){
  if((q.body||0)!==(globalThis.groundId||0)||!m?.surfaceMaterial)return ''
  if(q.body)return 'dust'
  if(m.waterDepth?.(x,y)>.035)return ''
  const k=m.surfaceMaterial(x,y,feet-.055)
  return k===8?'snow':k===7?'sand':k===5||k===6||k===9?'leaf':''
 }
 function step(q,dt){
  dt=Math.min(.1,Math.max(0,dt))
  const m=typeof alpine==='undefined'?null:alpine.hydro?.(),walker=q.walk&&!q.trip&&!q.exitHop
  if(actor!==q){actor=q;now=still();openAt=groundAt=-9;crest=0}
  clock+=dt;turn(q,dt)
  const jump=q.jump||0,grounded=(q.body||0)===(globalThis.groundId||0)
  let high=jump
  if(walker&&jump<30000&&grounded&&typeof alpine!=='undefined')high+=Math.max(0,Number.isFinite(q.feet)?q.feet:0)
  const air=walker&&!(q.swim&&q.dive>0)&&typeof airDensity==='function'?Math.min(1.6,airDensity({body:q.body,h:high,trip:q.trip})/1.225):0
  if(!air){
   if(now.air)now=still()
   return now
  }
  const [x,y]=typeof alpine==='undefined'?[0,0]:alpine.local(q)
  // Whoever is carried has no known height until the next frame.
  const feet=(Number.isFinite(q.feet)?q.feet:grounded&&m?.terrainLevel?.(x,y)||0)+jump
  const far=place&&Math.hypot(x-place[0],y-place[1])>60;place=[x,y]
  // Only a few looks a second: a wall is noticed soon enough.
  if(far||clock-openAt>.2){openAt=clock;held=jump>25?1:shelter(q,m,x,y,feet);if(far)open=held}
  open=toward(open,held,dt,.3)
  if(far||clock-groundAt>.7){
   groundAt=clock;ground=jump<14?soil(q,m,x,y,feet-jump):''
   leafy=ground==='leaf'&&!!m?.treeNear?.(x,y,9)
   now.cold=grounded&&!q.body&&m?.climateSample?ease(6,-2,new Float32Array(m.memory.buffer,m.climateSample(y,feet,.65),1)[0]):0
  }
  const storm=typeof alpine==='undefined'?null:alpine.flow?.(x,y,feet,{dry:true})?.air
  const g=gust(x,y,q.time),speed=pace(q,g,high,jump)
  const wind=[along[0]*speed*open,along[1]*speed*open,0]
  if(storm)for(let i=0;i<3;i++)wind[i]+=squall*storm[i]
  const own=[q.east||0,q.north||0,q.jv||0]
  const felt=q.rover&&open<.2?[0,0,0]:wind.map((v,i)=>v-own[i]*Math.max(.25,open))
  const w=now.wind.map((v,i)=>toward(v,wind[i],dt,.16)),f=now.felt.map((v,i)=>toward(v,felt[i],dt,.12))
  const flat=Math.hypot(w[0],w[1]),push=press(air,flat,14),slow=toward(now.blown,push,dt,1.1)
  const fast=Math.hypot(...f),flying=q.wings||q.falling||q.skydive
  // A gust rocks you with it, then you lean into what stays.
  const rock=flat>.01?(2.1*(push-slow)-.72*slow)/flat:0
  now={air,open,gust:g,wind:w,felt:f,storm:storm?[squall*storm[0],squall*storm[1]]:null,push,blown:slow,rush:press(air,fast,flying?95:14),cold:now.cold,
   lean:now.lean.map((v,i)=>toward(v,Math.max(-.17,Math.min(.17,.21*rock*w[i]))*(flying?.4:1),dt,.22)),
   shield:toward(now.shield,flying||q.swim||q.riding||q.rover?0:ease(.3,.52,slow),dt,.4)}
  for(let i=0;i<3;i++)carried[i]=mod(carried[i]+w[i]*dt,span)
  // The front of a strong gust is felt in the hands.
  const front=push*open
  if(front>.5&&front>crest+.13&&clock-thumped>1.6){thumped=clock;globalThis.instruments?.thump?.(.10+.16*front)}
  crest=Math.min(front,toward(crest,front,dt,.9))
  return now
 }
 // Seven numbers for the suit rig, in the body's own axes: the lean to the
 // right and ahead in metres, the raised arm, how much cloth and hair move,
 // the way they are blown, and the push of the wind alone.
 function pose(avatar,yaw,at=69){
  const {lean,felt,wind,shield,push,air}=now
  if(!air)return avatar.fill(0,at,at+7)
  const s=Math.sin(yaw),c=Math.cos(yaw),own=(e,n)=>[e*c-n*s,e*s+n*c]
  const [a,b]=own(...lean),[u,v]=own(felt[0],felt[1]),flat=Math.hypot(felt[0],felt[1])
  // Only a wind in the face is worth an arm.
  const [,ahead]=own(wind[0],wind[1]),face=ease(-.15,.55,-ahead/Math.max(.1,Math.hypot(wind[0],wind[1])))
  const wide=flat||1
  avatar.set([a,b,shield*face,cloth(),u/wide,v/wide,push],at)
 }
 const cloth=()=>now.air?ease(.03,.75,press(now.air,Math.hypot(...now.felt),13)):0
 // The lens. On foot it only rolls, so the reticle never leaves what it points
 // at. In fast flight the thickening air shakes it, most of all on the way
 // down from space.
 function sway(q,t){
  if(!now.air||steady()||q.scoped)return null
  if(q.wings||q.falling||q.skydive){
   const k=ease(.12,1,now.rush);if(!k)return null
   return {roll:k*(.0065*Math.sin(t*9.1)+.0045*Math.sin(t*21.7+1)+.008*Math.sin(t*2.3)),pitch:k*(.0021*Math.sin(t*13.3+.4)+.0013*Math.sin(t*28.1))}
  }
  const k=ease(.16,.85,now.push);if(!k)return null
  const c=Math.cos(q.yaw),s=Math.sin(q.yaw),side=now.lean[0]*c-now.lean[1]*s
  return {roll:k*(.09*side+.0038*Math.sin(t*1.7)+.0026*Math.sin(t*4.3+.7)),pitch:0}
 }
 // For the sound: how loud the open air is against a calm day, and the
 // flutter at the ears with the side it comes from, -1 left to 1 right.
 function sound(yaw){
  const {push,gust:g,felt,air,open}=now,flat=Math.hypot(felt[0],felt[1])||1
  const from=-(felt[0]*Math.cos(yaw)-felt[1]*Math.sin(yaw))/flat
  return {breeze:air?.55+.5*g+2.1*push:1,ears:Math.min(1,air)*open*ease(.05,.8,press(air,Math.min(flat,34),21)),side:Math.max(-1,Math.min(1,from))}
 }
 // ---- What the wind carries ----
 const rand=i=>{const v=Math.sin(i*127.1+3.7)*43758.5453;return v-Math.floor(v)}
 const tones={snow:['#f4f9ff'],sand:['#d9b483','#c69c68'],dust:['#c9936a','#b98560'],leaf:['#7f8f45','#a6a35a','#cbbd84'],fall:['#c2702c','#d99a35','#94502a'],mist:['#e6f3ff']}
 const dim=(hex,k)=>'rgb('+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*k)).join()+')'
 // Leaves turn by the date where the player is.
 function autumn(q){
  return globalThis.worldClimate?.calendar?.(q).season==='Autumn'
 }
 let fall=false,fallAt=-99
 function draw(p,pen,W,H){
  const {air,felt,wind,open,push,rush}=now,q=actor
  if(!air||!q||!p.walk||p.mirror||p.mapPose||p.godSurvey||p.tune||q.swim||q.rover||p.trip||q.scoped)return 0
  if(clock-fallAt>20){fallAt=clock;fall=autumn(q)}
  const jump=q.jump||0,fast=Math.hypot(...felt),low=jump<14&&ground,high=!low&&(q.wings||q.falling||q.skydive)
  if(!low&&!high)return breath(p,pen)
  // A calm day carries a leaf or two, a storm fills the air.
  const share=low?open*ease(ground==='leaf'?.02:.1,.5,push)*(ground==='leaf'&&!leafy?.6:1):ease(16,90,fast)*Math.min(1,2*air)
  const count=Math.round((typeof document!=='undefined'&&document.body?.classList.contains('lite')?.45:1)*most*share)
  const [x,y]=alpine.local(p),shoulder=p.shoulder||[0,0,0]
  const eye=(Number.isFinite(q.feet)?q.feet:0)+p.h,lit=.16+.84*ease(-.1,.2,p.sun?.[2]??1),kind=low?ground==='leaf'&&fall?'fall':ground:'mist'
  const colors=tones[kind].map(v=>dim(v,lit)),t=p.time
  let drawn=0
  pen.save();pen.lineCap='round'
  for(let i=0;i<count;i++){
   // Each fleck has its own place in a box that travels with the wind.
   const flit=low?.5*Math.sin(t*(1.1+rand(i+9))+i):0,life=.75+.5*rand(i+61)
   const put=(k,at,seed)=>mod(seed*span+carried[k]-at,span)-span/2
   const e=put(0,x,rand(i+1))+flit,n=put(1,y,rand(i+201))+.6*flit
   let z
   if(low){
    // Sand and snow run along the ground. Leaves tumble higher.
    const top=kind==='leaf'||kind==='fall'?3.4:.35+2.6*push
    z=jump-p.h+.05+top*rand(i+401)**1.7+.25*Math.sin(t*(1.7+rand(i))+2*i)*(top>3?1:.2)
    if(z<jump-p.h-jump+.03)z=.03-p.h
   }else z=put(2,eye,rand(i+401))
   const d=Math.hypot(e-shoulder[0],n-shoulder[1],z-shoulder[2])
   const alpha=ease(.7,1.8,d)*ease(8,5.5,Math.hypot(e,n,low?0:z))
   if(alpha<.02)continue
   const a=pointInView(p,e,n,z);if(!a||a[0]<-60||a[0]>W+60||a[1]<-60||a[1]>H+60)continue
   // Seen for a moment, so what flies by fast is a streak.
   const open_=Math.min(.02*life,.34/Math.max(1,fast)),b=pointInView(p,e-felt[0]*open_,n-felt[1]*open_,z-felt[2]*open_)||a
   const leaf=kind==='leaf'||kind==='fall',size=leaf?.017+.02*rand(i+77):kind==='mist'?.004:.0035+.005*rand(i+77)
   const wide=Math.max(.8,size*a[2]),run=Math.hypot(a[0]-b[0],a[1]-b[1])
   pen.strokeStyle=pen.fillStyle=colors[i%colors.length]
   pen.globalAlpha=alpha*(leaf?run<5*wide?.92:.62:kind==='mist'?.34*rush+.06:.6)
   if(leaf&&run<5*wide){
    const spin=t*(2.2+3*rand(i+5))+i
    pen.beginPath();pen.ellipse(a[0],a[1],1.5*wide,Math.max(.4,wide*Math.abs(Math.sin(spin*1.3))),spin,0,2*Math.PI);pen.fill()
   }else{
    pen.lineWidth=Math.min(5,wide);pen.beginPath();pen.moveTo(b[0],b[1]);pen.lineTo(a[0]+.01,a[1]);pen.stroke()
   }
   drawn++
  }
  pen.restore()
  return drawn+(breath(p,pen)||0)
 }
 // Breath shows in the cold, out of the mouth and away with the wind. A run
 // breathes faster.
 let puffs=[],breathed=0,cycle=0
 function breathe(q,dt){
  puffs=puffs.filter(b=>q.time-b.born<1.7&&q.time>=b.born)
  if(!now.air||now.cold<.05||q.swim||q.rover||q.wings||now.open===0&&!q.walk)return
  cycle+=dt*(.27+.4*ease(3,11,q.v||0))
  if(cycle%1>.32||clock-breathed<.07)return
  breathed=clock
  const [x,y]=alpine.local(q),yaw=q.yaw-(q.walkOrbit||0),e=Math.sin(yaw),n=Math.cos(yaw),feet=(Number.isFinite(q.feet)?q.feet:0)+(q.jump||0)
  puffs.push({x:x+e*.17,y:y+n*.17,z:feet+1.60-(q.crouch||0),e:e*.8+(q.east||0)*.8,n:n*.8+(q.north||0)*.8,born:q.time,seed:Math.random(),cold:now.cold})
 }
 let sprite=null,shade=-1
 function mist(light){
  const k=Math.round((.22+.78*light)*16)/16
  if(shade===k)return sprite
  shade=k;sprite=document.createElement('canvas');sprite.width=sprite.height=48
  const g=sprite.getContext('2d'),c=[232,240,248].map(v=>Math.round(v*k)).join(),f=g.createRadialGradient(24,24,0,24,24,24)
  f.addColorStop(0,'rgba('+c+',.75)');f.addColorStop(.5,'rgba('+c+',.33)');f.addColorStop(1,'rgba('+c+',0)')
  g.fillStyle=f;g.fillRect(0,0,48,48)
  return sprite
 }
 function breath(p,pen){
  if(!puffs.length)return 0
  const [x,y]=alpine.local(p),eye=alpine.height(p)+p.h,image=mist(ease(-.1,.2,p.sun?.[2]??1)),[u,v]=now.wind
  let drawn=0
  pen.save()
  for(const b of puffs){
   const t=p.time-b.born;if(t<0||t>1.7)continue
   // It leaves the mouth, stops within a step, and is then the wind's.
   const go=.22*(1-Math.exp(-t/.22)),drift=t-go,r=.03+.13*Math.sqrt(t)+.03*b.seed
   const a=pointInView(p,b.x+b.e*go+.55*u*drift-x,b.y+b.n*go+.55*v*drift-y,b.z+.05*t-eye);if(!a)continue
   const size=r*a[2],near=ease(.12,.5,1/a[2]*(pen.canvas?.height||800)/p.fov)
   pen.globalAlpha=b.cold*near*.34*ease(0,.08,t)*(.05/(.05+t*t*.12))*ease(1.7,.8,t)
   pen.drawImage(image,a[0]-size,a[1]-size,2*size,2*size);drawn++
  }
  pen.restore()
  return drawn
 }
 return {strength,leaves,gust,at,get heading(){return heading},get along(){return along},
  // The everyday wind for the engine's rain, which adds its own storms. In the
  // open, and none without air.
  rainWind:q=>{if(q.trip||typeof airDensity==='function'&&airDensity({body:q.body,h:0})<.1)return [0,0];const v=metres(strength(rainy(q),0,q.time))*(.8+.3*now.gust);return [along[0]*v,along[1]*v]},
  step(q,dt){step(q,dt);breathe(q,Math.min(.1,dt));return now},pose,sway,sound,draw,get now(){return now},get ground(){return ground},get puffs(){return puffs.length},reset(){actor=turnedAt=null;now=still();puffs=[]}}
})()
