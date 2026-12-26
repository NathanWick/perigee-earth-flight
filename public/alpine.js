// One surface model feeds the CPU and GPU. The on-foot camera and all
// characters use the same height queries, even across a network rendezvous.
const alpine=(()=>{
 let settling=false
 const overhead={active:false,levels:5,bakes:0,reuses:0}
 let avatar,waterSeconds=0,waterDebt=0,cellCost=4e-4,floodWork=0,stepSlice=.25,waterRevision,hydraulicCPU=0,waterCost=0,floodGap=0,floodGapAt=-1e9,routeSince=0
 let m,config,nHull,screen,renderer,image,pen
 let indoors=false,severe=false,stalled=0,sampleAt=0,slowFrames=0,samples=0,chronic=0,checks=0
 // Scale just the world, never the HUD, simulation or picking. Use
 // multiple sustained misses to step down, a longer stable run to step up.
 // A healthy display locked to 60 Hz must not be treated as overloaded.
 function resolution(handheld=false){
  let last=0,n=0,late=0,fast=0,rung=0,clean=0,mode=-1
  // A display locked to its refresh rate hides how much headroom is left.
  // Raising the scale is therefore a trial. If the machine misses again
  // soon after, wait far longer before the next one. Otherwise the picture
  // resizes every few seconds forever on hardware between two rungs.
  // A phone warms up and slows down as it is played, so it waits longer
  // before each trial and keeps its settled size after a pause.
  const PATIENCE=handheld?48:6,PATIENCE_MAX=384
  let patience=PATIENCE,trial=0
  function lower(ratios){
   if(trial)patience=Math.min(PATIENCE_MAX,patience*8)
   trial=clean=0
   rung=Math.min(ratios.length-1,rung+1)
  }
  // Balanced keeps at least 54% of the pixel budget, including after
  // automatic software fallback. Performance allows a deeper reduction.
  const balanced=[1,.87,.735],performanceRatios=[1,.82,.68]
  return (t,quality,hardware,playing)=>{
   const ratios=quality===2?performanceRatios:balanced
   const profile=quality+3*Number(hardware),dt=Math.max(1,t-last-hydraulicCPU)
   // last is zero after a menu or a flight. Resume at the settled scale.
   if(mode!==profile||last&&dt>1500&&!handheld){mode=profile;rung=trial=0;patience=PATIENCE;last=0}
   if(!playing||!last||dt>1500||dt<=0||quality===1){
    last=playing?t:0;n=late=fast=clean=0
    return playing&&quality!==1?ratios[rung]:1
   }
   last=t
   if(dt>18.8)late++
   if(dt<12)fast++
   // Respond to sustained stalls without waiting a second for a full window.
   if(dt>50&&n>=5&&late>=5){n=late=fast=0;lower(ratios)}
   if(++n===(hardware?48:24)){
    if(late>=(hardware?9:5)||(hardware&&fast>=21&&fast<38&&late>=4)){
     lower(ratios)
    }else{
     // A trial that holds for this long has proved itself.
     if(trial&&++trial>48){trial=0;patience=PATIENCE}
     if(late>=3)clean=0
     else if(++clean>=patience&&rung){rung--;clean=0;trial=1}
    }
    n=late=fast=0
   }
   return ratios[rung]
  }
 }
 const adjust=resolution(typeof earthBoot!=='undefined'&&!!earthBoot.state.mobile)
 // Some browsers emulate WebGL in software. Observe actual presentation
 // intervals. One shader compile, paused tab or time jump cannot trigger this.
 function slowSurface(now,visible,automatic){
  const dt=now-sampleAt-hydraulicCPU
  if(!automatic||!visible||!sampleAt){
   sampleAt=visible&&automatic?now:0
   stalled=samples=slowFrames=chronic=checks=0
   return false
  }
  sampleAt=now
  // Repeated multi-second frames on an emulated GPU are real
  // presentation stalls. A single compilation pause is insufficient.
  stalled=dt>=550?stalled+1:0
  if(stalled>=4)return true
  if(dt>1800){samples=slowFrames=chronic=checks=0;return false}
  // Some emulated graphics drivers sustain 8–10 FPS without hitting
  // the severe-stall cutoff. Require four poor windows in a row.
  if(dt>85)chronic++
  if(dt>180)slowFrames++
  if(++samples<12)return false
  checks=chronic>=9?checks+1:0
  const switchOver=slowFrames>=9||checks>=4
  samples=slowFrames=chronic=0
  return switchOver
 }
 const ride=q=>m?.landingHeight?.(...local(q),q.yaw,q.h)??3.25
 const chartScale=p=>p.walk?1:p.chartEast??mix(1,Math.max(.175,Math.cos(p.lat))/Math.cos(HOME_LAT),smooth(45,480,p.h))
 const local=p=>[(p.lon-HOME_LON)*R*Math.cos(HOME_LAT),(p.lat-HOME_LAT)*R]
 // The engine reports origins and active gauges in chart metres. Use the
 // same projection as local(), then a great-circle bearing across the seam.
 const waterNames=['','Water release','Pour','Pond','Surface flow','Shaft outlet','Withdrawal',
  'Impact wave','Basin inlet','River inlet','River change','Tunnel flow','Reservoir fill','Receding water','Channel flow','Runoff']
 // Copy the read-only port. It is reused on every poll, while map
 // projections need a stable snapshot between simulation updates.
 // Moving water reaches the ground mesh through short surveys between
 // frames. Each redraw then waits for a change that is large enough to see.
 let waterTime=0,surveyed=0
 function surveyWater(){
  waterTime=0
  if(!m.waterSlice)return
  // Slow frames are few, so each one does more, or far water stays behind.
  const start=performance.now(),most=Math.min(8,Math.max(1.8,.06*(start-surveyed)))
  surveyed=start
  while(m.waterSlice(64)&&performance.now()-start<most);
  waterTime=performance.now()-start
  if(typeof costScope!=='undefined'&&costScope.on)costScope.measure('Water survey',performance.now()-start)
 }
 // Time spent on one kind of event, for its card (event-atlas.js).
 const cost=(id,work)=>globalThis.eventAtlas?eventAtlas.charge(id,work):work()
 // A pass that the Effects Studio can leave out to see what it costs.
 const part=(id,work)=>globalThis.effectStudio?.part?effectStudio.part(id,work):work()
 function waterEvents(){
  if(!m?.waterEvents)return []
  const at=m.waterEvents(),data=new Int32Array(m.memory.buffer,at,256*3)
  const events=[]
  for(let i=0;data[i];i+=3)events.push([data[i],data[i+1],data[i+2]])
  if(!globalThis.groundId)for(const f of globalThis.atmosphere?.runoffSites||[])events.push([15,f.x,f.y])
  return events
 }
 function waterSources(view,full=false,events=waterEvents()){
  if(!Number.isFinite(view?.lat)||!Number.isFinite(view?.lon))return ''
  const lines=new Set(),rad=Math.PI/180
  function record(kind,x,y){
   const lat=HOME_LAT+y/R,lon=HOME_LON+x/(R*Math.cos(HOME_LAT)),a=lon-view.lon
   const east=Math.sin(a)*Math.cos(lat)
   const north=Math.cos(view.lat)*Math.sin(lat)-Math.sin(view.lat)*Math.cos(lat)*Math.cos(a)
   const dot=Math.sin(view.lat)*Math.sin(lat)+Math.cos(view.lat)*Math.cos(lat)*Math.cos(a)
   const d=R*Math.atan2(Math.hypot(east,north),dot)
   const dir=['N','NE','E','SE','S','SW','W','NW'][(8+Math.round(Math.atan2(east,north)/(45*rad)))%8]
   const range=d<1?'here':(d<1000?Math.round(d)+' m':(d/1000).toFixed(d<10000?1:0)+' km')+' '+dir
   const longitude=Math.atan2(Math.sin(lon),Math.cos(lon))
   const coord=(v,pos,neg)=>(Math.abs(v)/rad).toFixed(5)+'°'+(v<0?neg:pos)
   lines.add(waterNames[kind]+' · '+range+(full?' · '+coord(lat,'N','S')+' '+coord(longitude,'E','W'):''))
  }
  for(const event of events)record(...event)
  if(full)return [...lines].join('\n')
  return lines.size?lines.values().next().value+(lines.size>1?' +'+(lines.size-1):''):''
 }
 // A flooded gallery can be underneath dry terrain. Resolve the water
 // plane and the bottom in the player's current vertical interval only.
 function caveLine(q,x,y){
  return Number.isFinite(q.feet)&&m?.caveWater?m.caveWater(x,y,q.feet):-1e7
 }
 function underground(q,x,y){
  return Number.isFinite(q.feet)&&(m?.ceiling?.(x,y,q.feet)<9999||m?.ceiling?.(x,y,q.feet+.92)<9999)
 }
 function swimSite(q,x,y){
  if(!m?.swimBounds?.(x,y,q.feet??1e7))return null
  const floor=m.swimFloor(),roof=m.rockTop(),line=Math.max(floor,m.swimLine())
  return {floor,roof,line,depth:Math.max(0,line-floor)}
 }
 function swimSpace(q,recover=false){
  const [x,y]=local(q),site=swimSite(q,x,y)
  if(!site||!recover||!q.swim||!Number.isFinite(q.feet))return site
  if(site.floor<=q.feet+.53&&site.roof>=q.feet+1.96)return site
  // Old saves can be centred inside an open cell with a shoulder
  // inside its neighbour. Move only within the same metre of water.
  const inset=a=>Math.max(Math.floor(a)+.48,Math.min(Math.floor(a)+.52,a))
  const a=inset(x),b=inset(y)
  for(const [i,j] of [[a,y],[x,b],[a,b]]){
   const safe=swimSite(q,i,j)
   if(!safe||safe.depth<.025||safe.floor>q.feet+.53||safe.roof<q.feet+1.96)continue
   chartMove(q,i-x,j-y)
   return safe
  }
  return site
 }
 function water(q,site=swimSpace(q)){
  if(!m)return 0
  if(site)return site.depth
  const [x,y]=local(q),z=caveLine(q,x,y)
  if(z> -1e6)return Math.max(0,z-m.footing(x,y,z+.025))
  if(Number.isFinite(q.feet)&&globalThis.highways?.routes.length&&m.highwayDeck(x,y)>m.terrainLevel(x,y)&&q.feet>=m.highwayDeck(x,y)-.35)return 0
  return underground(q,x,y)?0:m.waterDepth(x,y)
 }
 function line(q,site=swimSpace(q)){
  if(site)return site.line
  const [x,y]=local(q),z=caveLine(q,x,y)
  if(z> -1e6)return Math.max(z,m.footing(x,y,z+.025))
  return underground(q,x,y)?m.footing(x,y,q.feet+.98):m.seaLine(x,y,m.terrainLevel(x,y))
 }
 // Keep sub-centimetre camera motion even when the longitude is
 // millions of metres away from zero. Each chart spans 8 km.
 function chart(p){
  const a=p.lon*R,b=p.lat*R,i=Math.floor(a/8192),j=Math.floor(b/8192)
  return [i,j,a-i*8192,b-j*8192,Math.max(.18,Math.cos(p.lat))]
 }
 // Keep the fractional eye position through the WASM boundary once
 // float coordinates are spaced a few centimetres or more apart.
 function walkingGround(x,y){
  return m.walkHeight&&Math.max(Math.abs(x),Math.abs(y))>=524288?m.walkHeight(x,y):m.elevation(x,y)
 }
 function height(p,e=0,n=0){
  if(!m)return 0
  if((p.body||0)!==(globalThis.groundId||0)){
   if(!m.otherFloor||!solid(p.body))return 0
   const [i,j,x,y,c]=chart(p)
   return m.otherFloor(p.body,i,j,x+e/c,y+n)
  }
  const [x,y]=local(p)
  if(!e&&!n&&Number.isFinite(p.anchor))return p.anchor
  if(!e&&!n&&p.walk&&Number.isFinite(p.feet))return p.feet
  if(!e&&!n&&p.walk===false)return m.terrainLevel(x,y)
  const z=p.walk?stoneFloor(p,x,y,e,n,walkingGround(x+e,y+n)):m.elevation(x+e,y+n)
  return p.walk&&typeof fieldcraft!=='undefined'&&fieldcraft.timberFloor?fieldcraft.timberFloor(x+e,y+n,z):z
 }
 // A loose boulder is part of the ground under a walker, in the very shape
 // that is drawn.
 function stoneFloor(p,x,y,e,n,z){
  if((p.mounted??(p.riding||p.rover||p.wings))||Math.abs(e)>4||Math.abs(n)>4||!m.contactSites||!m.contactStamp)return z
  return stoneTop(stoneContacts(x,y).rocks,x+e,y+n,z)
 }
 // The list only says which rocks are close. The engine knows their shape.
 function stoneTop(rocks,x,y,z){
  if(rocks)for(const o of rocks){
   const a=x-o.x,b=y-o.y,r=1.45*o.r
   // An older dig can leave a boulder's site far from the present ground.
   if(a*a+b*b<r*r&&Math.abs(o.z-z)<2.2)return Math.max(z,m.rockTread(x,y,z))
  }
  return z
 }
 // Keep the volume in front of the ship until it clears the upper deck.
 // Stars and the globe itself fill the sky of a world without air. The flight
 // renderer draws both behind this one, so leave its sky out here.
 const openSky=p=>!!renderer&&!!m&&!!p.body&&p.body===(globalThis.groundId||0)&&(kind(p.body)===1||kind(p.body)===3)&&typeof gpuRender!=='undefined'&&!!gpuRender&&!earthBoot.state.mobile&&!p.mapPose&&!p.godSurvey
 // Above the haze of the lowlands the air is clear, as flightClarity in earth.cpp.
 const clearAir=p=>Math.max(p.shipView?smooth(100,1600,p.h):0,p.godSurvey||p.mapPose||p.body&&[1,3].includes(kind(p.body))?0:smooth(200,900,p.h))
 // The ground is drawn for a dozen kilometres around, but from high up one
 // sees hundreds. There the globe stays drawn behind it, with the same coast,
 // sea, sky and clouds as from farther up. 1 leaves the ground only near the eye.
 // Drawing both costs time, so only computers that wear the enhanced look do it.
 // It comes in low down, where the globe is as hazy as the land in front of it.
 // Higher up only the air changes, a little with every metre.
 const beyond=p=>!!renderer&&!!m&&!!globalThis.enhanced?.look&&!(p.body||0)&&!globalThis.groundId&&typeof gpuRender!=='undefined'&&!!gpuRender&&!earthBoot.state.mobile&&!p.mapPose&&!p.godSurvey&&!p.diveView&&!p.tune&&!p.mirror&&!p.depthLens?smooth(450,750,p.h):0
 // The sky above the horizon goes over to the globe's much later than the
 // land, and whatever stands on the ground stays whole until the globe takes over.
 const handover=(p,low,high)=>earthBoot.state.mobile?0:Math.max(.86*(1-weight(p)),beyond(p)*smooth(low,high,p.h))
 const skyShare=p=>handover(p,1700,6000),standing=p=>handover(p,4000,6000)
 // How far the ground hides the globe below it completely, in chart metres.
 const solidReach=p=>openSky(p)&&weight(p)===1&&m.surfaceHorizon?.45/Math.max(1e-6,new Float32Array(m.memory.buffer,m.surfaceHorizon(),4)[3]):0
 // From high up the ground is as dark as the same place on the globe, so
 // dark seas stay dark on the way down. On foot it is a little brighter.
 function groundTone(p){
  if(p.body!==1||typeof lunarSky==='undefined'||!lunarSky.atlas)return 1
  const lon=Math.atan2(Math.sin(p.lon),Math.cos(p.lon))
  let sum=0
  for(const [a,b] of [[0,0],[.006,0],[-.006,0],[0,.006],[0,-.006]])sum+=lunarSky.albedo(lon+a,Math.max(-1.55,Math.min(1.55,p.lat+b)))
  const map=.5+((sum/5-.24)*1.0055-.5)*1.34
  return mix(1,Math.max(.4,Math.min(1.5,(.13+map)*1.62)),.4+.6*smooth(60,2500,p.h))
 }
 const weight=p=>m&&p.body===(globalThis.groundId||0)?(smooth(8200,p.walk?6050:4750,(p.walk&&p.jump!=null?p.jump+1.72:p.h)/(p.blendScale||1))):0
 // Exact nested lattices in the same metre chart as the surface renderer.
 // Only one slice (1,024 points) per frame, including during a fast descent.
 const bands=[[128,22000,16800,3800],[32,14500,11500,3500],[8,8200,5800,1950]]
   .map(([step,start,far,near])=>({step,start,far,near,ready:null,job:null,fade:0,frames:new Map()}))
 let serial=0,lastEye=null
 // Retain complete keyframes by grid centre, with an independent
 // dirty set of 16 x 16 sample blocks at each resolution. The journal
 // supplies a known footprint. Unknown revisions take the cold path.
 const cacheStats={restored:0,sampled:0,patched:0}
 function surfaceEdit(before,x,y,r){
  if(!m||![before,x,y,r].every(Number.isFinite))return
  if(typeof groundDetail!=='undefined')groundDetail.touched(before,x,y,r)
  const rev=m.worldRevision()
  for(const b of bands){
   const s=b.step
   for(const t of b.frames.values()){
    if(t.rev!==before)continue
    t.rev=rev
    const span=r+2*s+8
    const lo=(v,c)=>Math.max(0,Math.floor(((v-c-span)/s+64)/16))
    const hi=(v,c)=>Math.min(7,Math.floor(((v-c+span)/s+64)/16))
    for(let j=lo(y,t.y);j<=hi(y,t.y);j++)for(let i=lo(x,t.x);i<=hi(x,t.x);i++)
     t.dirty.add(i+8*j)
   }
   if(b.ready?.dirty.size)b.ready=null
  }
 }
 function remember(b,t){
  const key=t.x+','+t.y
  b.frames.delete(key);b.frames.set(key,t)
  if(b.frames.size>6)b.frames.delete(b.frames.keys().next().value)
  b.ready=t;b.job=null
 }
 function survey(p){
  const [x,y]=local(p)
  const active=m&&(p.body||0)===(globalThis.groundId||0)&&p.h<=22000
  const revision=active?m.worldRevision():0,sun=p.sun||[-.62,-.55,.56]
  const bare=+(typeof festive!=='undefined'&&!festive)
  let budget=1024
  const result=[]
  for(const b of bands){
   const s=b.step
   if(!active||p.h>b.start){
    b.ready=b.job=null;b.fade=0;result.push(null);continue
   }
   const offset=t=>Math.max(Math.abs(t.x-x),Math.abs(t.y-y))/s
   if(b.ready&&(offset(b.ready)>61||b.ready.rev!==revision)){b.ready=null;b.fade=0}
   if(b.job&&(offset(b.job)>46||b.job.rev!==revision))b.job=null
   const a=b.ready
   const relight=a&&(bare!==a.bare||sun.some((v,i)=>Math.abs(v-a.sun[i])>(i===2?.08:.13)))
   if(budget&&!b.job&&(!a||offset(a)>16||relight)){
    const moving=lastEye&&Math.max(Math.abs(x-lastEye.x),Math.abs(y-lastEye.y))<3*s
    const reuse=moving&&a&&!relight
    // Estimate the centre at publication. A shifted page needs only its
    // exposed strips, usually four frames vs sixteen for a full survey.
    const center=(v,old)=>{
     const ahead=moving?Math.max(-28*s,Math.min(28*s,(v-old)*(reuse?5:16))):0
     return Math.round((v+ahead)/(16*s))*(16*s)
    }
    const t=b.job={dirty:new Set(),x:center(x,lastEye?.x),y:center(y,lastEye?.y),rev:revision,
      sun:reuse?a.sun:sun.slice(),bare,id:++serial,data:new Uint16Array(16384),color:new Uint8Array(65536),rects:[]}
    const add=(x0,x1,y0,y1)=>{if(x1>x0&&y1>y0)t.rects.push({x0,x1,y0,y1})}
    const saved=b.frames.get(t.x+','+t.y)
    if(saved&&saved.rev===revision&&saved.bare===bare&&
       sun.every((v,i)=>Math.abs(v-saved.sun[i])<=(i===2?.08:.13))){
     if(!saved.dirty.size){
      remember(b,saved);cacheStats.restored++
     }else{
      // Publish only after every intersecting block is fresh. Use a
      // new id so the worker and the GPU see the same atomic change.
      t.sun=saved.sun;t.data.set(saved.data);t.color.set(saved.color)
      for(const n of saved.dirty){
       const i=n%8*16,j=(n>>3)*16
       add(i,i+16,j,j+16)
      }
      cacheStats.patched+=saved.dirty.size
     }
    }else if(reuse){
     const dx=(t.x-a.x)/s,dy=(t.y-a.y)/s
     const l=Math.max(0,-dx),r=Math.min(128,128-dx),u=Math.max(0,-dy),v=Math.min(128,128-dy)
     for(let j=u;j<v;j++){
      const i=j*128+l,k=i+dx+128*dy
      t.data.set(a.data.subarray(k,k+r-l),i)
      t.color.set(a.color.subarray(4*k,4*(k+r-l)),4*i)
     }
     add(0,128,0,u);add(0,128,v,128);add(0,l,u,v);add(r,128,u,v)
    }else add(0,128,0,128)
   }
   if(budget&&b.job){
    const t=b.job
    while(t.rects.length){
     const rect=t.rects[0],{x0,x1,y0,y1}=rect,w=x1-x0
     if(budget<w)break
     const end=Math.min(y1,y0+Math.floor(budget/w))
     m.approachRows(y0,end,t.x,t.y,...t.sun,t.bare,s,x0,x1)
     const z=new Uint16Array(m.memory.buffer,m.approachHeights(),16384)
     const rgb=new Uint8Array(m.memory.buffer,m.approachColors(),65536)
     for(let j=y0;j<end;j++){
      const i=j*128+x0
      t.data.set(z.subarray(i,i+w),i)
      t.color.set(rgb.subarray(4*i,4*(i+w)),4*i)
     }
     cacheStats.sampled+=w*(end-y0)
     budget-=w*(end-y0)
     rect.y0=end
     if(end===y1)t.rects.shift()
    }
    if(!t.rects.length)remember(b,t)
   }
   const t=b.ready
   if(!t){result.push(null);continue}
   b.fade=Math.min(1,b.fade+.065)
   const weight=smooth(b.far,b.near,p.h)*smooth(61,32,offset(t))*smooth(0,1,b.fade)
   result.push({dx:x-t.x,dy:y-t.y,step:s,id:t.id,data:t.data,color:t.color,weight})
  }
  lastEye=active?{x,y}:null
  if(!result[0])return null
  return {...result[0],eye:height(p),children:result.slice(1)}
 }
 // The 2048 × 1536 cover atlas samples earth every 16 × 13 km in this
 // chart. Keep the 1 km and 256 m surveys around the camera, plus their
 // 4 km parent. Geographic keys survive changes of height or view angle.
 // Six 64 KiB pages per scale, plus one working copy. All weather, light,
 // water and user edits are composited separately in scene.js / world.js.
 const regions=[4096,1024,256].map(step=>({step,pages:new Map(),ready:null,job:null,fade:0}))
 let pendingRegion,idleRegion,track
 function fillRegion(){
  const b=pendingRegion,t=b?.job
  if(!t)return false
  const {x,y,rects,color}=t,r=rects[0]
  m.orbitalRows(r.j,r.j+1,x,y,b.step,r.l,r.r)
  const k=r.j*128+r.l
  color.set(new Uint8Array(m.memory.buffer,m.approachColors()+4*k,4*(r.r-r.l)),4*k)
  if(++r.j===r.end)rects.shift()
  if(rects.length)return true
  b.pages.set(t.key,t)
  if(b.pages.size>6)b.pages.delete(b.pages.keys().next().value)
  b.ready=t;b.job=pendingRegion=null
  if(typeof earthChart!=='undefined'&&earthChart.camera)earthChart.wake?.()
  if(globalThis.earthStudio?.active)earthStudio.refresh?.()
  return false
 }
 function scheduleSurvey(){
  if(idleRegion!=null)return
  idleRegion=typeof requestIdleCallback==='function'?requestIdleCallback(idleSurvey,{timeout:180}):setTimeout(idleSurvey,16)
 }
 function idleSurvey(deadline){
  idleRegion=null
  if(!pendingRegion||globalThis.groundId||document.hidden||globalThis.earthStudio?.pose?.tune?.some(Boolean))return
  const end=performance.now()+(deadline?3:1.5)
  while(fillRegion()&&(!deadline||deadline.timeRemaining()>1)&&performance.now()<end){}
  if(pendingRegion)scheduleSurvey()
 }
 function regional(p){
  pendingRegion=null
  if(!m?.orbitalRows||p.body||globalThis.groundId||p.tune?.some(Boolean)||!Number.isFinite(p.h+p.lat+p.lon))return []
  const [x,y]=local(p)
  // Predict one short background fill ahead. Measure actual chart motion
  // so sideways travel works and turning in place never shifts a survey.
  // Ignore jumps, duplicate draws at the same clock tick and map poses.
  if(p.mapPose||!Number.isFinite(p.time))track=null
  else if(!track||track.time!==p.time){
   const dt=track?p.time-track.time:0
   const moving=dt>0&&dt<.5&&Math.hypot(x-track.x,y-track.y)<15000*dt
   const lead=moving?.35/dt:0
   track={x,y,time:p.time,u:moving?(x-track.x)*lead:0,v:moving?(y-track.y)*lead:0}
  }
  const order=p.h>130000?[0,1,2]:p.h>27000?[1,0,2]:[2,1,0]
  const lots=globalThis.civic?.places
  const recipe=[m.racewayEnabled?.(-1),lots?.[0]?.x,lots?.[1]?.x,globalThis.farmland?.lot?.y,globalThis.townland?.lot?.y].join('/')
  for(const i of order){
   const b=regions[i],s=b.step
   // Cap the lead at eight cells. The page still covers the full
   // footprint and a predicted neighbour reuses three quarters of it.
   const centre=(v,lead)=>Math.round((v+Math.max(-8*s,Math.min(8*s,lead)))/(32*s))*32*s
   const dx=centre(x,track?.u||0),dy=centre(y,track?.v||0)
   const key=recipe+'/'+dx+'/'+dy
   const a=b.ready
   if(a&&(Math.max(Math.abs(a.x-x),Math.abs(a.y-y))>61*s||a.recipe!==recipe)){
    b.ready=null;b.fade=0
   }
   if(b.job?.key!==key)b.job=null
   if(b.ready?.key===key)continue
   const cached=b.pages.get(key)
   if(cached){
    b.pages.delete(key);b.pages.set(key,cached);b.ready=cached
    continue
   }
   if(pendingRegion)continue
   pendingRegion=b
   if(b.job)continue
   const t=b.job={x:dx,y:dy,step:s,recipe,key,id:++serial,color:new Uint8Array(65536),rects:[]}
   const add=(l,r,j,end)=>{if(l<r&&j<end)t.rects.push({l,r,j,end})}
   if(b.ready){
    // A pan across a key line uncovers only the outside strips. Copy
    // the complete overlap bit for bit before scheduling the rest.
    const u=(dx-a.x)/s,v=(dy-a.y)/s
    const l=Math.max(0,-u),r=Math.min(128,128-u),top=Math.max(0,-v),end=Math.min(128,128-v)
    for(let j=top;j<end;j++){
     const k=4*((j+v)*128+l+u)
     t.color.set(a.color.subarray(k,k+4*(r-l)),4*(128*j+l))
    }
    add(0,128,0,top);add(0,128,end,128);add(0,l,top,end);add(r,128,top,end)
   }else add(0,128,0,128)
  }
  if(pendingRegion){
   if(typeof document!=='undefined')scheduleSurvey()
   else fillRegion()
  }
  return regions.map(b=>{
   if(!b.ready)return null
   const {x:u,y:v,id,color,step}=b.ready
   b.fade=p.mapPose?1:Math.min(1,b.fade+.075)
   return {dx:x-u,dy:y-v,step,id,color,weight:smooth(0,1,b.fade)}
  })
 }
 // The far field is a reduction of the *uncarved* four-metre height
 // samples used by countryRock. Carry the extrema separately so a single
 // summit doesn't vanish into the mean. Filter channels after reduction.
 // Store signed slope and prominence per footprint. A ridge keeps its
 // position and sign as the footprint grows. Differencing AFTER filtering
 // avoids averaging away opposing faces or leaving isolated bright specks.
 let shapeMips
 function landforms(){
  if(shapeMips)return shapeMips
  const raw=new Float32Array(m.memory.buffer,m.reliefData(),2048*2048)
  let prev
  const levels=[]
  const encode=v=>128+Math.round(Math.max(-1,Math.min(1,v))*127)
  for(let n=512;n;n>>=1){
   const z=new Float32Array(n*n),mask=2*n-1,dx=8192/n
   const out=new Uint8Array(n*n*4)
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    let sum=0
    if(!prev){
     for(let y=0;y<4;y++){
      const k=(4*j+y)*2048+4*i
      sum+=raw[k]+raw[k+1]+raw[k+2]+raw[k+3]
     }
     sum/=16
    }else{
     for(let y=-1;y<=2;y++){
      const a=((2*j+y)&mask)*2*n,x=2*i
      sum+=(prev[a+((x-1)&mask)]+3*(prev[a+x]+prev[a+x+1])+prev[a+((x+2)&mask)])*(y===0||y===1?3:1)
     }
     sum/=64
    }
    z[j*n+i]=sum
   }
   const at=(i,j)=>z[(j&(n-1))*n+(i&(n-1))]
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=j*n+i,w=at(i-1,j),e=at(i+1,j),s=at(i,j-1),b=at(i,j+1)
    out[k*4]=encode((e-w)*.5/dx)
    out[k*4+1]=encode((b-s)*.5/dx)
    out[k*4+2]=encode((4*z[k]-w-e-s-b)/dx)
    // A second, broader support preserves crests whose two flanks
    // would otherwise resolve as a single zero-gradient texel.
    out[k*4+3]=encode((4*z[k]-at(i-4,j)-at(i+4,j)-at(i,j-4)-at(i,j+4))/(4*dx))
   }
   levels.push(out);prev=z
  }
  return shapeMips=levels
 }
 async function reliefPyramid(upload,pause){
  const src=new Float32Array(m.memory.buffer,m.reliefData(),2048*2048)
  // Classify each 4 m sample BEFORE filtering. Averaging heights first
  // would flatten steep facets, then falsely admit trees on the crags.
  const stone=new Uint32Array(m.memory.buffer,m.rock(),2048*2048)
  let prev,materials
  for(let size=512,level=0;size;size>>=1,level++){
   const data=new Uint8Array(size*size*4),out=new Uint8Array(data.length)
   for(let j=0;j<size;j++){
    for(let i=0;i<size;i++){
     let sum=0,lo=Infinity,hi=-Infinity
     const k=(j*size+i)*4
     let bare=0,rough=0,shine=0,mean=0
     if(!level){
      for(let v=0;v<4;v++){
       let a=(j*4+v)*2048+i*4
       for(let u=0;u<4;u++){
        const index=a+u,z=src[index],shade=stone[index]
        const row=index&~2047
        const gx=(src[row+((index+1)&2047)]-src[row+((index-1)&2047)])*.125
        const gy=(src[(index+2048)&4194303]-src[(index-2048)&4194303])*.125
        const tilt=1-1/Math.sqrt(1+gx*gx+gy*gy)
        bare+=smooth(330,460,z)
        rough+=smooth(.10,.60,tilt+.07)
        shine+=((shade&255)+(shade>>8&255)+(shade>>16&255))/765
        mean+=tilt
        sum+=z;lo=Math.min(lo,z);hi=Math.max(hi,z)
       }
      }
      sum/=16
      out[k]=Math.round(bare*255/16);out[k+1]=Math.round(rough*255/16)
      out[k+2]=Math.round(shine*255/16);out[k+3]=Math.round(mean*255/16)
     }else{
      // Centred binomial low-pass with wrap at the relief period. The
      // four weights sum to 8, preserving area and the centre of mass.
      const mask=2*size-1
      for(let v=-1;v<=2;v++)for(let u=-1;u<=2;u++){
       const n=(((2*j+v)&mask)*size*2+((2*i+u)&mask))*4
       const w=(u===0||u===1?3:1)*(v===0||v===1?3:1)
       bare+=materials[n]*w;rough+=materials[n+1]*w
       shine+=materials[n+2]*w;mean+=materials[n+3]*w
      }
      out[k]=Math.round(bare/64);out[k+1]=Math.round(rough/64)
      out[k+2]=Math.round(shine/64);out[k+3]=Math.round(mean/64)
      for(let v=0;v<2;v++)for(let u=0;u<2;u++){
       const k=((j*2+v)*size*2+i*2+u)*4
       sum+=(prev[k]*256+prev[k+1])/32-256
       lo=Math.min(lo,prev[k+2]*5-256);hi=Math.max(hi,prev[k+3]*5-256)
      }
      sum/=4
     }
     const a=Math.max(0,Math.min(65535,Math.round((sum+256)*32)))
     data[k]=a>>8;data[k+1]=a&255
     data[k+2]=Math.max(0,Math.floor((lo+256)/5));data[k+3]=Math.min(255,Math.ceil((hi+256)/5))
    }
    if(size>=256&&j%24===23)await pause()
   }
   upload(level,size,data,out);prev=data;materials=out
  }
 }


 // Inflate the landscape by the span of the hull, with a gradual
 // approach to slopes. Buildings are handled separately as breakable voxels.
 function clearance(q,ground){
  if((q.body||0)!==(globalThis.groundId||0))return 0
  if(!m)return 0
  const [x,y]=local(q)
  let limit=0
  const ox=Math.floor(x/2)*2,oy=Math.floor(y/2)*2
  for(let j=oy-20;j<=oy+20;j+=2)for(let i=ox-20;i<=ox+20;i+=2){
   const r=(i+.5-x)**2+(j+.5-y)**2
   if(r>400)continue
   const h=m.terrainLevel(i+.5,j+.5)-ground
   if(h>0)limit=Math.max(limit,(h+1.35)*smooth(20,7.5,Math.sqrt(r)))
  }
  return limit
 }
 // How far under water the lens is, for a swimmer and for a sinking vehicle.
 function eyeDepth(p){
  if(p.swim)return Math.max(0,p.dive+p.h-config[2])
  if(!p.walk||p.mirror||!s.rover?.wet||s.rover.sub)return 0
  const w=physicalBodies.water(m,config[0],config[1])
  return w?Math.max(0,w.top-config[21]-config[2]):0
 }
 function boom(q,heading,length,ray,z){
  if(!m)return ray
  const [x,y]=local(q),a=Math.sin(heading),b=Math.cos(heading)
  let low=-1.48
  for(let i=1;i<=Math.ceil(length);i++){
   let h=q.body?height(q,-i*a,-i*b):m.terrainLevel(x-i*a,y-i*b)
   // Once the roof goes under, the lens follows it down.
   if(q.rover?.sink>1.7)h=physicalBodies.bed(m,x-i*a,y-i*b,h)
   h+=1.15-z
   if(i*i+h*h>length*length&&h<0)continue
   if(h>0&&i<5)continue
   low=Math.max(low,Math.atan2(h,i))
  }
  return Math.max(ray,low)
 }
 // Five vec4s shared with source/lighting.h, in local east/north/up
 // metres. Never bake the orbiting camera direction into the spotlight.
 let emitters
 function sceneLights(p,offworld=false){
  if(!m.lightData){emitters??=new Float32Array(20);return}
  emitters??=new Float32Array(m.memory.buffer,m.lightData(),20)
  emitters.fill(0)
  const settings=globalThis.shipLights
  const power=2*sat((settings?.beam||0)/2)
  const pool=settings?.landing===false?0:1.84*smooth(.11,-.18,p.sun[2])*smooth(37,8,p.clearance||0)
  if(!power&&!pool||p.mirror||p.zooCam||p.tune)return
  let pose=p.lampPose
  if(!pose){
   if(!p.ship||config[16]!==1)return
   // The camera can be outside the cockpit and on a different storey.
   if(!offworld&&underground(p,...local(p)))return
   const dx=config[17],dy=config[18],yaw=config[19]
   if(dx*dx+dy*dy>(power?8000**2:98**2))return
   const z=offworld?config[119]+3.25:m.parkedHeight(config[112],config[113],yaw)+(p.ship.altitude||0)
   pose={center:[dx,dy,z-config[21]-config[2]],forward:[Math.sin(yaw),Math.cos(yaw),0],up:[0,0,1]}
  }
  const {center,forward,up}=pose
  const angle=Math.max(3,Math.min(40,settings?.angle??12))*RAD
  const tilt=Math.max(-45,Math.min(90,settings?.tilt??8))*RAD
  const dir=add(mul(forward,Math.cos(tilt)),up,-Math.sin(tilt))
  // A narrower optic concentrates the same luminous flux. The response
  // is compressed for display and softened by rain along the beam.
  const intensity=1.46*power*Math.sqrt(.21/Math.tan(angle))/(1+1.3*(p.weather?.[1]||0))
  emitters.set(center);emitters[3]=pool
  emitters.set(dir,4);emitters[7]=intensity
  emitters.set(forward,8);emitters[11]=Math.tan(angle)**2
  // Slots 12–15 are filled at the actual held flame by handGeometry.
  emitters.set(up,16)
 }
 let warmBlasts=null,blastReady=null,parting=[0,0,1e5]
 function setupGPU(canvas){
  const mobile=earthBoot.state.mobile
  const gl=canvas.getContext('webgl2',{stencil:true,alpha:!mobile,premultipliedAlpha:true,antialias:mobile?earthBoot.state.level!==2:earthBoot.state.level===1,
   preserveDrawingBuffer:mobile,powerPreference:mobile?'default':'high-performance'})
  if(!gl)return null
  // Avoid seconds-long frames on software WebGL. Explicit GPU mode
  // still lets a player opt in, including on emulated adapters.
  if(earthBoot.state.surface==='auto'){
   const info=gl.getExtension?.('WEBGL_debug_renderer_info')
   if(info&&/SwiftShader|llvmpipe|softpipe|Software Rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))return null
  }
  globalThis.chipWork?.meet(gl)
  const program=gl.createProgram()
  function attach(type,src,destination=program){
   const shader=gl.createShader(type)
   gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+src)
   gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
   gl.attachShader(destination,shader);gl.deleteShader(shader)
  }
  // Shared with the trees in trees.js.
  const blastShader=`
   // Blast waves around the camera: burst point and crater radius, then age.
   // Lean of a stem at a place, as weather::shockLean in source/storms.h.
   uniform vec4 shock[8];
   uniform int shocks;
   vec2 blastLean(vec3 foot){
    vec2 sum=vec2(0.);
    for(int i=0;i<shocks;i++){
     vec4 w=shock[2*i];
     vec3 to=vec3(foot.xy-w.xy,shock[2*i+1].y);
     float d=max(1.,length(to)),t=shock[2*i+1].x-d/343.;
     if(t<=0.||t>45.)continue;
     float k=max(.5,d/w.w),top=max(0.,min(110.,250./(k*sqrt(sqrt(k))))-2.);
     float hold=.5+1.5*min(3.5,.35+.0011*w.w+.00012*d);
     float over=max(0.,t-.8*hold),a=t*t/(hold*hold);
     float swing=smoothstep(0.,.28,t)*(1./(1.+a+.5*a*a+.17*a*a*a)+.3*clamp((top-30.)/60.,0.,1.)/(1.+t*t*.004))*(1.-smoothstep(30.,45.,t))
      -.3*sin(min(2.1*over,60.))/(1.+over*over*.35);
     sum+=to.xy/max(1.,length(to.xy))*(1.2*top/(top+38.)*swing);
    }
    return sum;
   }
   // A stem of this height bends more towards its top and keeps its length.
   vec3 bent(vec2 lean,float height,float top){
    float a=length(lean);
    if(a<.001)return vec3(0.);
    float turn=min(1.35,a*(.4+.6*top));
    return vec3(lean/a*sin(turn)*height,(cos(turn)-1.)*height);
   }`
  attach(gl.VERTEX_SHADER,`
   layout(location=0) in vec3 pos;
   layout(location=1) in vec4 color;
   layout(location=2) in vec3 normal;
   layout(location=3) in float nozzle;
   layout(location=4) in vec4 rootHeight;
   layout(location=5) in vec4 leafTurn;
   layout(location=6) in vec4 profile;
   uniform vec3 forestMist,forestSun;
   uniform vec3 shipCenter;
   uniform float eastRatio;
   uniform vec2 focal;
   uniform mat3 axes,back,prior;
   uniform vec3 translation;
   uniform vec4 craft[4];
   uniform int pass;
   uniform float breeze;
   uniform vec3 walker;
   uniform vec3 camera;
   out vec3 paint,point;
   out float receiveSun;
   out vec3 pelage;
   uniform vec4 titan[12];
   // Four Titans of 22 joints: three rows from the eye to the skin, then how
   // high the joint sits on a body at rest (bind in titan-body.h).
   layout(std140) uniform TitanBones{vec4 titanBone[352];};
   uniform float titanMist[12];
   uniform float titanSize[12];
   uniform vec4 titanTurn[12];
   out vec4 titanHide;
   out vec2 flank;
   uniform vec2 rimStep;
   uniform int terrain;
   ${blastShader}
   ${globalThis.waves?`uniform vec2 fieldPhase;${waves.vertex}`:''}
   ${globalThis.waterChip?.shader||''}
   ${globalThis.bodyChip?.shader||''}
   void main(){
    ${globalThis.waterChip?.main||''}
    ${globalThis.bodyChip?.main||''}
    paint=color.rgb;receiveSun=color.a;pelage=vec3(0.);titanHide=vec4(0.);flank=vec2(0.);
    // Codes 209..239 stand for 255 and carry the broad slope (crag-land.h).
    if(terrain==1&&pass<2&&color.a>.818&&color.a<.939){flank=vec2((color.a*255.-209.)/20.,1.);receiveSun=1.;}
    // Codes 2..60 are water: whether it is, metres to the shore, inland or not.
    if(terrain==1&&pass<2&&color.a<.243){
     float code=color.a*255.;
     titanHide=vec4(1.,code<43.?(code-2.)*2.:max(0.,code-44.)*5.,code<43.?0.:1.,0.);receiveSun=1.;
    }
    if(pass==0&&color.a>.312&&color.a<.815){
     ivec4 v=ivec4(color*255.+.5);
     int bits=(v.a-80)*64+(v.r&3)+4*(v.g&3)+16*(v.b&3);
     pelage=vec3(float(bits&63)/15.,float((bits>>6)&31)*.1,float(1+(bits>>11)));
     receiveSun=1.;
    }
    // Code 78 is the bark of a tree the engine draws itself. The low bits of
    // red and green name the species.
    if(color.a>.304&&color.a<.308){
     ivec4 v=ivec4(color*255.+.5);
     pelage=vec3(0.,0.,-50.-float((v.r&3)+4*(v.g&3)));receiveSun=1.;
    }
    // Code 64 is stone that the engine draws itself, such as the bed of an ore.
    if(color.a>.2530&&color.a<.2565){pelage=vec3(0.,0.,-68.);receiveSun=1.;}
    // Code 79 is a cut log. Each corner says where it lies on the bark.
    if(color.a>.3085&&color.a<.312){
     ivec4 v=ivec4(color*255.+.5);
     int bits=(v.r&7)|((v.g&7)<<3)|((v.b&15)<<6);
     float along[16]=float[16](0.,.25,.5,.75,1.,1.5,2.,2.5,3.,4.,5.,6.,8.,10.,13.,17.);
     paint=vec3((v.rgb&ivec3(248,248,240))+ivec3(4,4,8))/255.;
     pelage=vec3(float(bits&15)/8.,along[bits>>6]/1.3,-80.-float((bits>>4)&3));receiveSun=1.;
    }
    // Codes 66..77 tag only dynamic, non-emissive giant triangles. The low
    // bits of the color name the joint. Rock, hide and windows are laid out
    // from that joint, so they swing, turn and roll with the limb.
    if(pass==0&&color.a>.257&&color.a<.304){
     ivec4 v=ivec4(color*255.+.5);
     int who=v.a-66,joint=(v.r&3)+4*(v.g&3)+16*(v.b&3);
     vec4 frame=titan[who];
     float family=floor(frame.w/16.),a=frame.w-16.*family;
     vec3 d=back*pos-frame.xyz;
     // A limb that came off lies any way it fell.
     vec4 turn=titanTurn[who];d-=2.*cross(turn.xyz,turn.w*d-cross(turn.xyz,d));
     vec3 q=vec3(mat2(cos(a),-sin(a),sin(a),cos(a))*d.xy,d.z);
     titanHide.w=d.z;flank.x=d.z;
     // Other kinds than those with legs give their place on the skin in the
     // color itself: part, along, around and light (titan-kinds.js).
     if(family>3.5)q=vec3(v.rgb);
     else if(who<4){
      int at=4*(who*22+min(joint,21));vec4 g=vec4(back*pos,1.);
      q=vec3(dot(titanBone[at],g),dot(titanBone[at+1],g),dot(titanBone[at+2],g));
      flank.x=titanBone[at+3].x+q.z;
      q.z+=float(joint)*317.;
     }
     titanHide.xyz=q;
     // Below half size the skin shrinks with the body.
     if(titanSize[who]<.5&&family<3.5){titanHide/=titanSize[who];flank.x/=titanSize[who];}
     // Hidden by mist while it arrives and at the edge of sight.
     pelage=vec3(titanMist[who],0.,6.+family);
     receiveSun=1.;
    }
    point=pos;
    if(pass==6&&color.a>.31&&color.a<.816){
     int code=int(color.a*255.+.5)-80;
     pelage=vec3(float(code&1),float((code>>1)&1),-1.-float(code>>2));
     receiveSun=1.;
    }
    if(pass==1||pass==3||pass==6){
     vec3 delta=prior*pos;delta.x*=eastRatio;delta+=translation;
     if(pass==3&&color.a<1.){
      delta.x+=.31875*color.a*sin(breeze+dot(vec2(.37,.64),delta.xy));
      // Grass and crops part around someone walking through them.
      vec2 away=delta.xy-walker.xy;
      float gap=length(away),push=min(.62,color.a*.95)*(1.-smoothstep(.16,.95,gap))*step(abs(delta.z-walker.z-.5),1.6);
      delta.xy+=away/max(gap,.04)*push;delta.z-=.38*push;
      if(shocks>0)delta+=bent(blastLean(delta),color.a*1.6,1.);
      receiveSun=1.;
     }
     if(pass==6){
      // Codes from 208 give a point's height in its tree. The distant crowns
      // below them are painted whole, so they move as one.
      int code=int(color.a*255.+.5);
      if(shocks>0&&code>79){
       float up=code>207?float(code-208):code<255?8.:0.;
       delta+=bent(blastLean(delta),up,clamp(up/12.,0.,1.));
      }
      if(code>207)receiveSun=1.;
     }
     point=transpose(axes)*delta;
    }
    if(pass==7){
     float angle=leafTurn.w;
     mat2 rotate=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
     float spread=mix(profile.y,profile.x,smoothstep(.04,.17,length(pos.xy)));
     vec3 offset=vec3(rotate*pos.xy*spread,pos.z)*rootHeight.w;
     offset.x*=eastRatio;
     // Every tree is a little stiffer or softer, and trembles while it blows.
     if(shocks>0){
      vec2 over=blastLean(rootHeight.xyz)*(.85+.05*angle);
      over*=1.+.06*sin(9.*shock[1].x+angle*7.);
      offset+=bent(over,offset.z,clamp(pos.z,0.,1.));
     }
     point=transpose(axes)*(rootHeight.xyz+offset);
     vec3 n=normalize(vec3(rotate*normal.xy,normal.z*spread));
     float k=clamp(dot(n,forestSun)*.78+.2+n.z*.18,0.,1.);
     vec3 base=color.a<.5?color.rgb*(255./128.)*leafTurn.rgb:color.rgb;
     vec3 lit=base*(vec3(.50,.60,.73)+k*vec3(.71,.57,.38))+vec3(4.,5.,8.)/255.;
     paint=mix(lit,forestMist,profile.z);
     receiveSun=1.;
    }
    if(pass==2||pass==4){
     vec3 delta,n,lightDir,col;
     if(pass==4){
      // Same tagged vertices, axle and articulated normals as spaceship().
      vec3 q=pos*.00025;
      n=normal;
      if(nozzle>.5){
       mat2 swivel=mat2(craft[0].w,craft[1].w,-craft[1].w,craft[0].w);
       vec2 pivot=vec2(-4.,.11);
       q.yz=pivot+swivel*(q.yz-pivot);
       n.yz=swivel*n.yz;
      }
      mat3 basis=mat3(craft[0].xyz,craft[1].xyz,craft[2].xyz);
      delta=back*shipCenter+basis*q;
      n=basis*n;
      lightDir=craft[3].xyz;
      col=color.rgb*255.;
      if(color.b>color.r&&color.a>0.)col=mix(vec3(14,64,86),vec3(114,238,255),nozzle>.5?craft[2].w:1.);
     }else{
      vec2 r=craft[0].yz;
      mat2 heading=mat2(r,vec2(-r.y,r.x));
      delta=craft[1].xyz+vec3(heading*pos.xy,pos.z)*craft[0].x;
      n=vec3(heading*normal.xy,normal.z);
      lightDir=craft[2].xyz;
      col=color.b>color.r&&color.a>0.?vec3(14,64,86):color.rgb*255.;
     }
     point=transpose(axes)*delta;
     float k=clamp(dot(n,lightDir)*.65+.34+n.z*.27,0.,1.);
     col=col*(vec3(.5,.60,.73)+k*vec3(.71,.57,.38))+vec3(4,5,8);
     float rim=1.-abs(dot(n,normalize(delta)));
     col+=vec3(31,50,74)*rim*rim;
     paint=clamp((pass==4?col:mix(col,craft[3].xyz,craft[0].w))/255.,0.,1.);
     receiveSun=1.;
    }
    gl_Position=vec4(point.xy*focal,.1-point.z,point.z);
    if(rimStep.x>0.){
     float angle=float(gl_InstanceID)*.7853981634;
     gl_Position.xy+=vec2(cos(angle),sin(angle))*rimStep*point.z;
    }
   }`)
  attach(gl.FRAGMENT_SHADER,`
   precision highp int;
   in vec3 paint,point;
   in float receiveSun;
   uniform sampler2D imprints;
   uniform vec3 trackOrigin;
   in vec3 pelage;
   in vec4 titanHide;
   in vec2 flank;
   uniform vec4 titanShade[8];
   uniform int titanShades;
   uniform vec3 camera;
   uniform mat3 back;
   uniform int terrain;
   uniform vec2 cutOrigin,fieldPhase;
   uniform float wet,chartEast;
   uniform vec4 handoff; // height, share of the globe in things, land and sky
   uniform vec4 surfaceHorizon;
   uniform vec2 immersion;
   uniform vec4 caveLight;
   uniform float airLayer;
   uniform float clarity;
   uniform vec3 solarRay;
   uniform vec2 sunSlope;
   uniform vec3 ambient;
   uniform vec4 emitters[5];
   float fireFalloff(float r){
    float fall=max(0.,1.-r/196.);
    return fall*fall/(1.+r/48.)+.55*fall/(1.+.65*r);
   }
   float shipLight(vec3 ray){
    vec3 q=ray-emitters[0].xyz;
    float glow=0.;
    if(emitters[0].w>0.){
     vec3 axis=emitters[4].xyz,forward=emitters[2].xyz;
     float down=-dot(q,axis)-.254;
     if(down>.12&&down<22.){
      vec2 start=vec2(abs(dot(q,cross(forward,axis))),dot(q,forward))-vec2(3.02,.71);
      vec2 span=vec2(3.68,-3.35);
      vec2 d=start-span*clamp(dot(start,span)/dot(span,span),0.,1.);
      float radius=.32+down*.84,rim=max(0.,1.-dot(d,d)/(radius*radius));
      glow=emitters[0].w*rim*rim*smoothstep(.12,.75,down)*(1.-smoothstep(13.,22.,down))/(1.+.063*down*down);
     }
    }
    if(emitters[1].w>0.){
     vec3 path=q-emitters[2].xyz*3.5;
     float along=dot(path,emitters[1].xyz);
     if(along>0.){
      float d2=dot(path,path);
      float edge=max(0.,d2-along*along)/(3.+emitters[2].w*along*along);
      float lobe=1.-smoothstep(.19,1.25,edge)+.19*(1.-smoothstep(0.,4.,edge));
      float haze=max(0.,1.-d2/64000000.);
      glow+=emitters[1].w*lobe*smoothstep(0.,1.5,along)*haze*haze/(1.+d2*.00000032);
     }
    }
    return glow;
   }
   uniform vec4 truckFrame;
   uniform vec3 truckOffset;
   uniform vec4 hearth[16];
   ${shadowMaps.shader}
   uniform int fireCount;
   uniform highp sampler2D grass,rock,cuts,channels,forms;
   ${typeof earthChart==='undefined'?'uniform highp sampler2DArray district; float reserveSupply(vec2 p){return 1.;} float formLight(vec4 h,vec3 s,float w){return 0.;} float terrainLight(vec2 p,float px,float d,vec3 s,float r){return 1.;} vec3 streamTint(float d,float g){return vec3(0.);} vec3 drainage(vec2 p,float s,bool v,vec2 dx,vec2 dy){return vec3(0.,9999.,0.);} vec3 drainage(vec2 p,float s,bool v){return vec3(0.,9999.,0.);} struct RockChart {vec3 a,b,c;vec4 weight;vec2 raw;}; RockChart rockChart(vec2 p){return RockChart(vec3(p,0.),vec3(p,0.),vec3(p,0.),vec4(0.,0.,0.,1.),p);} vec4 groundSlope(vec4 s,float r){return s;}':earthChart.waterShader}
   uniform vec3 depthLens;uniform vec4 lensBox;
   ${titanShader}
   ${typeof metro==='undefined'?'':metro.ground}
   ${typeof groundDetail==='undefined'?'uniform vec2 detailMix;float detailShare(float dist){return 0.;}vec4 detailGround(vec2 ray,float width){return vec4(0.);}':groundDetail.shader}
   uniform vec3 offworld; // another planet, one without air, and its local tone
   ${typeof footprints==='undefined'?'':footprints.shader}
   ${typeof regolith==='undefined'?'':regolith.ground}
   ${typeof mountainside==='undefined'?'':mountainside.shader}
   out vec4 outColor;
   uniform vec4 rimInk;
   uniform int pass;
   ${globalThis.waves?waves.fragment:''}
   uniform highp sampler2DArray crowns; // distant forests, or the bark of trees.js
   uniform vec4 boles[32];uniform int boleCount; // below zero without that bark
   ${globalThis.treeline?.barkInk||'vec3 barkInk(vec2 uv,vec2 dx,vec2 dy,float id,vec3 bark,inout vec3 n,vec3 up){return bark;}'}
   // The same bark as on standing trunks, and the light on its ridges.
   vec3 barkCoat(vec3 col,vec2 uv,float id,vec3 n,vec3 up,float shade){
    vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
    vec3 rough=n,key=normalize(vec3(sunSlope,1.));
    // The sky's own glow lies on top of the wood.
    const vec3 glow=vec3(.016,.020,.031);
    col=barkInk(uv,dx,dy,id,max(col-glow,vec3(0.)),rough,up);
    vec2 k=clamp(vec2(dot(n,key),dot(rough,key))*.78+.2+vec2(n.z,rough.z)*.18,0.,1.);
    return col*(vec3(.50,.60,.73)+k.y*(1.-shade)*vec3(.71,.57,.38))/(vec3(.50,.60,.73)+k.x*vec3(.71,.57,.38))+glow;
   }
   ${globalThis.rocks?.ink||'vec4 stoneInk(vec3 p,float lod,float id,inout vec3 n,float rough){return vec4(.54);} float stoneCloud(vec3 p){return .5;}'}
   // The stone of public/rocks.js on anything else. The colour stays, the
   // surface breaks it up and catches the light.
   vec3 stoneCoat(vec3 col,vec3 rel,vec3 n,float id,float size,float amount){
    // An even part of the 1024 m that the camera's own place wraps at.
    vec3 p=vec3(fieldPhase+vec2(rel.x/chartEast,rel.y),camera.z+rel.z)/size,rough=n;
    vec4 t=stoneInk(p,log2(max(length(dFdx(rel)),length(dFdy(rel)))*float(textureSize(crowns,0).x)/size)-.6,id,rough,1.25*amount);
    vec3 key=normalize(vec3(sunSlope,1.));
    vec2 k=clamp(vec2(dot(n,key),dot(rough,key))*.78+.2+vec2(n.z,rough.z)*.18,0.,1.);
    float patch_=texture(grass,(p.xy+p.z)*size/32.).g*1.3-.1;
    vec3 c=(.42+1.08*t.r)*mix(vec3(.86,.87,.90),vec3(1.12,1.09,1.03),t.a)*mix(vec3(.90,.92,.96),vec3(1.09,1.04,.96),patch_);
    c*=(vec3(.50,.60,.73)+k.y*vec3(.71,.57,.38))/(vec3(.50,.60,.73)+k.x*vec3(.71,.57,.38));
    return col*mix(vec3(1.),c,amount);
   }
   // Bare faces, too steep for soil. Farther off the mountainside takes over.
   // steep: the slope of the place, not of its triangle, or every patch of rock
   // would end along the edges of the mesh.
   vec3 rockFace(vec3 col,vec3 rel,float dist,float steep){
    vec3 n=normalize(cross(dFdx(rel),dFdy(rel)));if(n.z<0.)n=-n;
    if(dist>260.||steep<.42)return col;
    // Turf and snow lie on it where they can hold on.
    // Snow that is still there after the mountainside hides the rock under it.
    float turf=smoothstep(.02,.10,col.g-max(col.r,col.b)),snow=smoothstep(.60,.76,min(col.r,min(col.g,col.b)));
    float bare=smoothstep(.45,1.05,steep-.35*turf)*(1.-snow)*(1.-smoothstep(60.,260.,dist));
    return bare>.01?stoneCoat(col,rel,n,3.+${globalThis.rocks?.first??7}.,3.2,bare):col;
   }
   vec3 soilGrain(vec2 offset,float dist){
     vec2 patchUV=(fieldPhase+offset)/1024.;
     vec3 tuft=texture(grass,mat2(19.,-8.,8.,19.)*patchUV).rgb;
     vec2 flow=vec2(tuft.g-tuft.b,tuft.r-tuft.g);
     vec2 weave=mat2(97.,51.,-51.,97.)*patchUV+.008*flow;
     vec3 fibre=texture(grass,weave).rgb;
     float grit=texture(grass,mat2(173.,-237.,237.,173.)*patchUV).g;
     float closeUp=1.-smoothstep(6.,78.,dist);
     float blade=dot(fibre-vec3(.43,.45,.23),vec3(.35,.34,.1));
     return 1.+closeUp*(clamp(.43*(tuft.g-.45)+blade+.27*(grit-.45),-.28,.29)
             +vec3(.12,-.09,-.18)*(tuft.r-tuft.b-.2));
   }
   void main(){
    if(immersion.x<0.){outColor=vec4(paint,1.);return;}
    if(rimInk.a>0.){outColor=rimInk;return;}
    vec3 col=paint;
    if(pelage.z>9.5)col=titanPaint(int(pelage.z-5.5),titanHide,back*point);
    vec3 streetGlow=vec3(0.);
    vec4 pool=vec4(0.); // open water here: how much of it, metres to the shore, inland, haze
    if(pelage.z<-66.&&pelage.z>-70.){
     vec3 rel=back*point,n=normalize(cross(dFdx(rel),dFdy(rel)));if(dot(n,rel)>0.)n=-n;
     if(boleCount>=0)col=stoneCoat(col,rel,n,${globalThis.rocks?.first??7}.,1.6,1.-smoothstep(25.,60.,length(rel)));
    }else if(pelage.z<-49.){
     if(boleCount>=0){
      vec3 rel=back*point,n=normalize(cross(dFdx(rel),dFdy(rel)));if(dot(n,rel)>0.)n=-n;
      if(pelage.z<-70.){
       // Along the log is where its second coordinate grows.
       vec3 a=dFdx(rel),b=dFdy(rel);vec2 g=vec2(dFdx(pelage.y),dFdy(pelage.y)),h=vec2(dFdx(pelage.x),dFdy(pelage.x));
       vec3 up=(b*h.x-a*h.y)*sign(g.y*h.x-g.x*h.y);
       float kind=-80.-pelage.z;
       col=barkCoat(col,pelage.xy,kind>2.5?5.:floor(kind+.5),n,length(up)>1e-9?normalize(up):vec3(0.,0.,1.),0.);
      }else{
       int kind=int(-pelage.z-49.5);
       float id=kind==0||kind==15?0.:kind==1?4.:kind==2||kind==7||kind==9?3.:kind==8?5.:kind==10||kind==11?2.:kind==14?6.:1.;
       // Find the trunk this belongs to, also while it falls or lies. Its
       // bark is laid out from the root, exactly as on the standing model.
       float best=.9;bool giant=false;vec2 uv=vec2((fieldPhase.x+rel.x/chartEast+rel.y+fieldPhase.y)*1.1,(camera.z+rel.z)/1.3);vec3 up=vec3(0.,0.,1.);
       for(int i=0;i<8;i++){
        if(i>=boleCount)break;
        vec4 q=vec4(rel,1.),rule=boles[i*4+3];vec3 p=vec3(dot(boles[i*4],q),dot(boles[i*4+1],q),dot(boles[i*4+2],q));
        if(p.z<rule.z||p.z>rule.w)continue;
        float wide=rule.x-rule.y*p.z,off=length(p.xy)/wide-1.;off=off>0.?off*.6:-off;
        if(off<best){
         // The rows shrink with the height, which tells the giants apart.
         best=off;giant=dot(boles[i*4+2].xyz,boles[i*4+2].xyz)<.00226;up=normalize(boles[i*4+2].xyz);
         uv=giant?vec2(atan(p.y,p.x)*1.4323945+2.25,p.z*15.5+1.24):vec2(atan(p.y,p.x)*.4774648+.75,p.z*11.+.88);
        }
       }
       // The shade of its own crown stays on a trunk while it is cut.
       vec3 key=normalize(vec3(sunSlope,1.));
       float shade=sunStrength>0.?.84*sunStrength*sunShade(rel+n*.05+key*.04,-n.xy/max(.25,abs(n.z))):0.;
       col=barkCoat(col,uv,id,n,up,shade);
      }
     }
    }else if(pelage.z<-.5){
     float coverage=texture(crowns,vec3(pelage.xy,-1.-pelage.z)).r;
     if(coverage<.32)discard;
     col*=max(.71,coverage*(255./195.));
    }
    bool spring=terrain!=1&&receiveSun>.821&&receiveSun<.843;
    if(terrain!=0||spring){
     vec3 delta=back*point;
     vec3 world=camera+vec3(delta.x/chartEast,delta.yz);
     float dist=length(point);
     if(terrain==1){
     // Rasterised rock and this per-pixel mask round the same rim in
     // different ways. Keep under a pixel of turf over the shared edge,
     // or the sky shows through as a dotted line around every cut.
     vec2 cell=vec2(delta.x/chartEast,delta.y)+cutOrigin+256.;
     vec2 rim=clamp(.75*fwidth(cell),.004,.12);
     vec2 index=floor(cell);
     if(all(greaterThanEqual(index,vec2(1.)))&&all(lessThan(index,vec2(511.)))&&texelFetch(cuts,ivec2(index),0).r>.5){
      ivec2 lo=ivec2(floor(cell-rim)),hi=ivec2(floor(cell+rim));
      if(min(min(texelFetch(cuts,lo,0).r,texelFetch(cuts,hi,0).r),min(texelFetch(cuts,ivec2(lo.x,hi.y),0).r,texelFetch(cuts,ivec2(hi.x,lo.y),0).r))>.5)discard;
     }
     float t=length(delta.xy)*(mix(.000115,.000067,smoothstep(120.,1650.,camera.z))*(1.-.68*clarity)+.00058*wet*(1.-.75*clarity));
     float fog=1.-(1.-smoothstep(7000.,14400.,length(delta.xy)/(1.+clarity)))/(1.+t+t*t);
     float veil=airLayer*.000041*(1.-.75*clarity)*length(delta.xy)*smoothstep(240.,1900.,length(delta.xy))*(1.-smoothstep(180.,3100.,camera.z));
     fog=airLayer<0.?0.:1.-(1.-fog)/(1.+veil);
     vec3 haze=mix(vec3(.7569,.851,.918),vec3(.475,.545,.608),wet);
     float paged=detailShare(dist);
     if(paged>0.){
      vec2 ray=vec2(delta.x/chartEast,delta.y);
      vec4 close=detailGround(ray,max(length(dFdx(ray)),length(dFdy(ray))));
      // On bare dust the survey's edge would show as a square from high up.
      if(offworld.y>0.)close*=1.-smoothstep(260.,950.,dist);
      if(close.a>.002)col=mix(col,mix(close.rgb/close.a,haze,fog),close.a*paged);
     }
     // Everything below is painted from surveys of the Earth: its cliffs,
     // valleys, rivers and streets. No other planet may wear them.
     if(offworld.x>0.){
      ${typeof regolith==='undefined'?'':'if(offworld.y>0.||offworld.x>1.5)col=airlessGround(col,offworld.x-1.,world.xy,fieldPhase+vec2(delta.x/chartEast,delta.y),vec2(delta.x/chartEast,delta.y),dist,sunSlope,clamp((solarRay.z+.03)/.13,0.,1.))*offworld.z;'}
     }else if(titanHide.x>.5&&immersion.x<=0.){
      // Water. Nothing that belongs to the ground may show on it.
      pool=vec4(1.,titanHide.yz,fog);
     }else{
     if(world.x< -1800.&&world.x> -5400.&&abs(world.y)<1800.&&world.z>28.&&dist<1100.){
      float b=world.z+.031*world.x+1.6*sin(.047*world.y)+.24*sin(.31*world.x+.16*world.y);
      float layer=.10*sin(b*1.4)+.055*sin(b*4.)+.25*smoothstep(.81,.98,sin(b*.62));
      float w=(1.-smoothstep(410.,1100.,dist))*smoothstep(29.,46.,world.z)*(1.-smoothstep(1200.,1800.,max(abs(world.x+3600.),abs(world.y))));
      col=col*(1.+w*layer)+vec3(.125,.047,.008)*w;
     }
     RockChart sites=rockChart(world.xy);
     vec4 sw=sites.weight;
     float rockLod=log2(max(1.,max(length(dFdx(delta.xy)),length(dFdy(delta.xy)))/4.));
     // Steep faces carry their own rock (mountainside.js). Spend nothing there
     // on the wide textures it would cover.
     vec3 stepX=dFdx(delta),stepY=dFdy(delta),face=cross(stepX,stepY);
     face*=(face.z<0.?-1.:1.)/max(1.e-12,length(face));
     float grade=length(face.xy)/max(face.z,.05);
     // Triangles turn at every edge. The broad slope of the place does not.
     // Only a real wall, a dug one for instance, is judged by its own triangle.
     if(flank.y>.01)grade=mix(grade,max(flank.x/flank.y,grade*smoothstep(1.4,2.4,grade)),flank.y);
     float craggy=${typeof mountainside==='undefined'?'0.':'smoothstep(.55,.85,grade)*(1.-smoothstep(3500.,6500.,dist))'};
     vec3 stone=vec3(0.);
     if(craggy<1.){
     if(sw.w>0.)stone+=sw.w*textureLod(rock,(world.xy+2.)/8192.,rockLod).rgb;
     if(sw.w<1.)stone+=sw.x*textureLod(rock,(sites.a.xy+2.)/8192.,rockLod).rgb
       +sw.y*textureLod(rock,(sites.b.xy+2.)/8192.,rockLod).rgb
       +sw.z*textureLod(rock,(sites.c.xy+2.)/8192.,rockLod).rgb;
     }
     stone=mix(stone,vec3(.434),craggy);
     float zone=max(abs(world.x),abs(world.y));
     float wild=max(smoothstep(1840.,2290.,abs(world.x-7200.)),smoothstep(1830.,2210.,abs(world.y)));
     float zoneMix=max(1.-smoothstep(1220.,1800.,zone),min(wild,smoothstep(5400.,5950.,zone)));
     vec2 city=(world.xy+vec2(90112.,40960.))/131072.;
     vec2 margin=min(city,1.-city);
     float urban=${globalThis.builtWorld?'0.':'1.'}*smoothstep(0.,5900.,min(margin.x,margin.y)*131072.)*smoothstep(6000.,10800.,max(abs(world.x-1800.)-1800.,abs(world.y)))*step(2.,float(textureSize(district,0).x));
     zoneMix*=1.-urban;
     float rockWeight=(1.-smoothstep(1200.,2500.,world.z))*smoothstep(210.,455.,world.z)*(.42+.46*smoothstep(8.,88.,dist))*zoneMix;
     col*=1.+smoothstep(85.,180.,world.z)*zoneMix*(1.-rockWeight)*.38*(dot(stone,vec3(.607))-.79);
     // The far rock texture contains baked snow from the old repeated
     // terrain. Use it for grain only where the climate has its own colour.
     float climate=${globalThis.builtWorld?'1.':'smoothstep(10500.,26500.,zone)*(1.-urban)'};
     rockWeight*=1.-climate;
     col=mix(col,mix(stone,haze,fog),rockWeight);
     float grain=texture(grass,world.xy/1970.).r+.51*texture(grass,world.xy/5760.).r-.65;
     col*=1.+.37*grain*smoothstep(65.,225.,dist)*(1.-smoothstep(1800.,6200.,dist));
     // The global camera may be millions of metres from Pinecrest. All
     // frequencies below are integer windings of the same 1024 m torus.
     // Wrap the camera in JS double precision, then add local rays. Rotate
     // and bend the fine fibres with the coarse layer to break up tiling.
     col*=soilGrain(delta.xy,dist);
     // Far triangles may span a whole stream. Recover its coverage
     // until the native animated water can resolve both banks.
     vec2 chartRay=vec2(delta.x/chartEast,delta.y);
     vec2 pdx=dFdx(chartRay),pdy=dFdy(chartRay);
     float width=max(length(pdx),length(pdy));
     vec4 shape=vec4(vec2(128./255.),128./255.,128./255.);
     float formed=0.;
     if(dist>50.&&fog<.999){
      vec3 key=normalize(vec3(sunSlope,1.));
      float slopes=craggy<1.?mix(terrainLight(world.xy,width,dist,key,.38+.36*zoneMix),1.,craggy):1.;
      if(climate>0.){
       // A small mip bias preserves distant relief at grazing angles.
       float lod=log2(max(1.,width/(16.+7.*smoothstep(800.,3000.,dist))));
       shape=vec4(0.);formed=climate;
       if(sw.w>0.)shape+=sw.w*textureLod(forms,(world.xy+2.)/8192.,lod);
       if(sw.w<1.)shape+=sw.x*groundSlope(textureLod(forms,(sites.a.xy+2.)/8192.,lod),sites.a.z)
          +sw.y*groundSlope(textureLod(forms,(sites.b.xy+2.)/8192.,lod),sites.b.z)
          +sw.z*groundSlope(textureLod(forms,(sites.c.xy+2.)/8192.,lod),sites.c.z);
       slopes*=1.+formLight(shape,key,width)*climate*smoothstep(110.,660.,dist);
      }
      // Keep the terrain's own ridges and parallax. Recover contrast lost
      // in interpolated lighting while letting haze separate successive ranges.
      float ridge=smoothstep(800.,2800.,dist)*(1.-smoothstep(8000.,14000.,dist));
      float relief=mix(1.-fog,sqrt(max(0.,1.-fog)),ridge);
      col*=mix(1.,clamp(slopes,.48,1.52),relief*smoothstep(50.,460.,dist));
     }
     ${typeof mountainside==='undefined'?'':`// The slopes across a valley. The mesh gives the face, the survey its folds.
     col=mountainside(col,delta,vec3(fieldPhase+chartRay,world.z),face,grade,stepX,stepY,dist,shape,formed,grain,fog,haze,vec3(sunSlope,1.),1.);`}
     // Close to a bare face its cracks and grain go on top of the mountain's
     // own colour, and leave with distance, so walking up to it shows no edge.
     if(boleCount>=0)col=rockFace(col,delta,dist,grade);
     if(urban>0.&&dist>260.){
      vec3 info=textureLod(district,vec3(city,0.),log2(max(1.,width/128.))).rgb;
      float w=urban*smoothstep(260.,1300.,dist);
      col=mix(col,mix(vec3(.23,.25,.275),haze,fog),min(.58,info.b*2.)*w);
     }
     if(trackOrigin.z>0.){
      vec2 uv=(world.xy-trackOrigin.xy)/4096.;
      if(all(greaterThan(uv,vec2(.001)))&&all(lessThan(uv,vec2(.999)))){
       // A river runs on over the mark.
       float mark=textureLod(imprints,uv,0.).r*(1.-clamp((receiveSun*255.-240.)/15.,0.,1.));
       float edge=smoothstep(.01,.19,mark)*(1.-smoothstep(.23,.49,mark));
       vec3 soil=(col*.43+vec3(.12,.064,.029))*mix(1.25,.73,mark);
       col=mix(col,soil,smoothstep(.28,.8,mark)*(1.-fog))+.054*edge*(1.-fog);
      }
     }
     // Maintain the water material under the low-altitude surface rings.
     // Let the native animated surface and underwater lighting take over.
     // Alpha 240..255 controls both chart overlays. A flooded basin
     // keeps its native textured surface as the old channel submerges.
     // Neither survey may overwrite a dry crest as the camera backs up.
     float surveyWater=clamp((receiveSun*255.-240.)/15.,0.,1.);
     if(dist>48.&&immersion.x<.01&&surveyWater>0.){
      vec3 water=drainage(world.xy,width,false,pdx,pdy);
      // Keep the survey for unresolved streams and the bank itself.
      // Where several terrain samples fit between here and the bank,
      // reveal the same shaded surface on both sides of a river mouth.
      float footprint=max(width,dist*.012);
      float interior=smoothstep(.5,3.,-water.y/footprint);
      float river=water.x*surveyWater*(1.-interior);
      // The same colours as the water of the mesh beside it (groundPaint).
      vec3 stream=mix(vec3(.02,.42,.52),vec3(.26,.76,.75),clamp(.30+.17*grain+.42*smoothstep(-18.,0.,water.y),0.,1.));
      river*=.94*smoothstep(48.,118.,dist);
      col=mix(col,mix(stream,haze,fog),river);pool=vec4(river,max(0.,-water.y),1.,fog);
     }
     vec2 chart=(world.xy+vec2(6148.))/vec2(16384.,12288.);
     if(dist>300.&&all(greaterThan(chart,vec2(.0)))&&all(lessThan(chart,vec2(1.)))){
      float water=textureLod(channels,chart,log2(max(1.,width/8.))).r;
      water=mix(water,sqrt(water),smoothstep(14.,64.,width))*reserveSupply(world.xy);
      water*=surveyWater*smoothstep(300.,1100.,dist);
      col=mix(col,mix(vec3(.055,.59,.67),haze,fog),water);if(water>pool.x)pool=vec4(water,20.,1.,fog);
     }
     ${typeof metro==='undefined'?'':`if(cityFrame.w>0.&&abs(world.z-cityFrame.z)<.05+dist*.0004){
      vec2 p=cityFrame.xy+vec2(delta.x/chartEast,delta.y),q=min(p,vec2(${metro.span.map(v=>v.toFixed(1)).join()})-p);
      if(q.x>-12.&&q.y>-9.){
       vec4 street=cityGround(p,max(length(dFdx(p)),length(dFdy(p))),dist);
       streetGlow=street.rgb*street.a*(1.-fog);
       col=mix(street.rgb*(vec3(.50,.60,.73)+(.38+.78*max(0.,solarRay.z))*vec3(.71,.57,.38)),haze,fog);
      }
     }`}
     }
     }
     vec2 lean=vec2(0.);
     float openSky=1.;
     if(terrain==2||spring){
      // Eroded rock has its own range in the material byte. Both
      // oblique projections include height, so vertical cuts get the
      // same fine detail as floors without stretching a ground texture.
      if(spring){
       float flow=clamp((receiveSun*255.-210.)*.25,0.,1.);
       vec3 face=cross(dFdx(delta),dFdy(delta));
       face/=max(.0000001,length(face));
       float wall=1.-smoothstep(.07,.64,abs(face.z));
       vec2 uv=fieldPhase+delta.xy;
       float t=immersion.y;
       vec2 current=vec2(0.,1.);
       if(terrain==0){
        int dir=int(round(flow*4.));
        current=dir==1?vec2(1.,0.):dir==2?vec2(-1.,0.):dir==4?vec2(0.,-1.):current;
        flow=step(1.,float(dir));
       }
       uv-=current*t*(.067+.52*flow);
       // Project the ripples down the exposed sides of a cascade too.
       uv=mix(uv,vec2(dot(fieldPhase+delta.xy,abs(face.yx)),world.z+t*1.76),wall);
       vec2 bend=texture(grass,uv/27.+vec2(t*.012,0.)).rg-.48;
       vec2 rip=texture(grass,uv*vec2(.078,.21)+.43*bend).rg-.48;
       float wave=texture(grass,uv*vec2(.18,.49)+rip*.41+vec2(-t*.037,t*.046)).g;
       vec3 ray=normalize(delta);
       vec3 n=normalize(mix(vec3(.18*rip+.075*bend,1.),face+vec3(.08*rip,.05*bend.x),wall));
       vec3 reflection=reflect(ray,n);
       float fresnel=pow(1.-abs(dot(ray,n)),3.);
       float sparkle=pow(max(0.,dot(reflection,normalize(vec3(-.37,.76,.4)))),49.);
       float caustic=smoothstep(.61,.91,wave+.54*rip.r+.27*bend.r);
       col=col*(.77+.51*wave+.18*rip.x)+vec3(.46,.68,.69)*caustic*(.21+.64*fresnel+.15*flow);
       col+=vec3(.29,.47,.53)*(fresnel*(.27+.59*wave)+sparkle*.52);
       col+=vec3(.07,.26,.32)*(wall*(.36+wave)+.18*flow);
       if(wall>.01){
        // Long, descending filaments break up the face of an exposed
        // cascade. Keep the standing surface and its reflections intact.
        vec2 fall=vec2(uv.x*1.25+.09*bend.x,world.z*.135+t*.51);
        float jets=texture(grass,fall).g;
        float spray=texture(grass,fall*vec2(2.,1.6)+vec2(.018*rip.x,t*.12)).g;
        float white=smoothstep(.42,.79,.64*jets+.36*spray);
        col=mix(col*vec3(.69,.81,.88),vec3(.82,.96,.98),.72*white*wall);
       }
       if(immersion.x>0.)col+=vec3(.06,.15,.15)*max(0.,ray.z);
       openSky=0.;
      }
      if(receiveSun>.845&&receiveSun<.994){
       openSky=clamp((receiveSun*255.-216.)/24.,0.,1.);
       float edge=smoothstep(240.,246.,receiveSun*255.),lip=smoothstep(246.,252.,receiveSun*255.);
       vec3 p=vec3(fieldPhase+vec2(delta.x/chartEast,delta.y),world.z);
       vec2 a=vec2(.0625*p.x+.03125*p.y,.03125*p.y-.017*p.z);
       vec2 b=vec2(.09375*p.y-.0625*p.x,.085*p.z+.015625*p.y);
       vec3 ridges=texture(grass,a*.125).rgb-vec3(.44,.48,.20);
       vec3 grit=texture(grass,b+.024*ridges.rg).rgb-vec3(.44,.48,.20);
       vec3 grain=texture(grass,vec2(.3125*p.x+.52*p.z,.390625*p.y-.26*p.z)).rgb-vec3(.44,.48,.20);
       // Carry the hillside grain around the lip. Deep in the gallery
       // use irregular mineral veins without repeated horizontal bands.
       float layer=.24*ridges.g-.09*smoothstep(.1,.32,grit.r-grain.g);
       float detail=.49*grit.g+.35*grain.r+.24*grain.b;
       // Rock that a dig or a crater laid open to the sky keeps its own
       // relief. Only the lip hands over to the hillside's material.
       float w=(1.-lip)*(1.-.6*smoothstep(28.,120.,dist))*(1.-smoothstep(150.,270.,dist));
       col*=clamp(1.+w*(layer+.50*ridges.r+detail),.52,1.48);
       // Mineral seams follow the same folded rock across floor and wall.
       vec3 rockNormal=cross(dFdx(delta),dFdy(delta));
       rockNormal/=max(length(rockNormal),.000001);
       float bed=p.z+1.48*ridges.r+.41*grit.g+.09*grain.b;
       float calcite=smoothstep(.83,.995,sin(bed*4.8+.8*ridges.b))*smoothstep(-.12,.2,ridges.g);
       float damp=w*(1.-openSky)*smoothstep(-.12,.16,grit.r+grain.r*.22);
       col*=1.+w*(.12*sin(bed*2.21)+.31*calcite);
       float sheen=1.-min(1.,abs(dot(rockNormal,normalize(delta))));
       col+=damp*vec3(.048,.079,.083)*sheen*sheen;
       if(edge>0.){
        vec3 normal=cross(dFdx(delta),dFdy(delta));
        float slope=1.-abs(normal.z)/max(length(normal),.000001);
        col*=mix(vec3(1.),soilGrain(delta.xy+vec2(.27,-.47)*world.z*slope,dist),edge);
        // Where the lip runs out into the hill it is the hill's own rock.
        ${typeof mountainside==='undefined'?'':`if(lip>0.){
        vec3 face=rockNormal*(rockNormal.z<0.?-1.:1.);
        float country=texture(grass,world.xy/1970.).r+.51*texture(grass,world.xy/5760.).r-.65;
        vec3 hill=mountainside(col,delta,p,face,length(face.xy)/max(face.z,.05),dFdx(delta),dFdy(delta),dist,vec4(128./255.),0.,country,0.,vec3(0.),vec3(sunSlope,1.),1.);
        if(boleCount>=0)hill=rockFace(hill,delta,dist,length(face.xy)/max(face.z,.05));
        col=mix(col,hill,lip);
        }`}
       }
       col+=w*(1.-openSky)*vec3(.045,.024,.008)*max(0.,grit.r+ridges.b);
      }
      if(caveLight.w>0.&&receiveSun>.82&&receiveSun<.994){
       vec2 tilt=vec2(.146,-.072);
       vec2 path=delta.xy+tilt*delta.z;
       vec2 lamp=caveLight.xy+tilt*(21.4+caveLight.z);
       float k=dot(path,lamp)/(.001+dot(path,path)),s=clamp(k,0.,1.);
       vec2 span=path*s-lamp;
       float l=s*delta.z-caveLight.z,wide=1.62-smoothstep(1.,21.,l)*.62;
       float d=dot(span,span)/wide;
       float beam=1.-smoothstep(0.,31.,d)+.33*(1.-smoothstep(0.,108.,d));
       beam*=caveLight.w*(.58+.42*smoothstep(0.,16.,l))*smoothstep(-2.,.15,l)*smoothstep(0.,5.,dist)*smoothstep(-.22,.22,k)*(1.-smoothstep(.78,1.28,k));
       float shafts=texture(grass,span*.071+vec2(.004*s,0.)).g;
       col+=vec3(.30,.449,.52)*beam*(.69+.68*shafts);
       if(spring)col+=vec3(.27,.47,.57)*caveLight.w*(1.-smoothstep(0.,7.,distance(caveLight.xy,delta.xy)));
      }
      // Fade reflected light with the dark of the cave too. The same curve
      // as depths::dark in source/cave-depths.h.
      if(spring){
       float away=max(0.,length(delta)-18.)/110.;
       col=mix(col,vec3(.039,.043,.051),max(1.-1./(1.+away*away),smoothstep(180.,270.,length(delta))));
      }
      vec3 n=cross(dFdx(delta),dFdy(delta));
      float slope=dot(n,vec3(sunSlope,1.));
      if(abs(slope)>1.e-12)lean=-n.xy/slope;
     }
     ${typeof footprints==='undefined'?'':'if(bootMarks.x>0.&&!spring&&openSky>.5&&dist<bootMarks.w)col=bootPrints(col,fieldPhase+vec2(delta.x/chartEast,delta.y),delta,dist);'}
     // Contact shade follows the suspension plane and fades on jumps.
     if(truckOffset.z<99.&&dist<28.){
      vec3 v=delta+truckOffset;
      vec2 lr=vec2(dot(v.xy,truckFrame.xy),dot(v.xy,vec2(truckFrame.y,-truckFrame.x)));
      float gap=dot(lr,truckFrame.zw)-v.z;
      float shade=(1.-smoothstep(1.98,3.2,abs(lr.x)))*(1.-smoothstep(.68,1.61,abs(lr.y)));
      col*=1.-.47*shade*(1.-smoothstep(0.,2.2,gap))*smoothstep(-.8,-.12,gap);
     }
     if(sunStrength>0.&&receiveSun>.6){
      float shade=sunShade(delta,lean)*sunStrength;
      if(receiveSun>.605&&receiveSun<.743)shade*=smoothstep(155.,189.,receiveSun*255.);
      col*=1.-vec3(.59,.49,.32)*shade*openSky*(terrain==2?.68:1.);
     }
    }
    if(titanShades>0&&pelage.z<5.5&&(receiveSun>.6||terrain!=0)&&caveLight.w<=0.)col*=1.-vec3(.50,.43,.30)*titanEclipse(back*point);
    if(point.z<25000.){
     float energy=0.;
     vec3 rel=back*point;
     if(point.z<128.&&(emitters[3].w>0.||fireCount>0)){
      if(emitters[3].w>0.){
       vec3 delta=rel-emitters[3].xyz;
       energy=emitters[3].w*fireFalloff(dot(delta,delta));
      }
      // A face turned away stays dark. Thin roofs are slimmer than the
      // tolerance in the shadow map.
      vec3 facing=cross(dFdx(rel),dFdy(rel));
      facing*=(dot(facing,rel)>0.?-1.:1.)/max(1.e-12,length(facing));
      // Rounded rock bulges past the plain faces that cast its shadow.
      bool rough=receiveSun>.845&&receiveSun<.994;
      for(int k=0;k<16;k++){
       if(k>=fireCount)break;
       vec3 delta=rel-hearth[k].xyz;
       float r=dot(delta,delta);
       if(r>=196.)continue;
       float reach=terrain!=0&&lampSlot[k]>=0?lampReach(lampSlot[k],delta,facing,rough?.24:.03)*(rough?1.:.1+.9*smoothstep(-.02,.1,-dot(facing,delta)/max(.1,sqrt(r)))):1.;
       energy+=hearth[k].w*fireFalloff(r)*reach;
      }
     }
     float light=min(energy,2.6)*(terrain==2&&receiveSun>.82&&receiveSun<.946?1.45:1.-.72*ambient.r);
     if(receiveSun<.245||receiveSun>.255){
      float spot=emitters[0].w+emitters[1].w>0.?shipLight(rel):0.;
      vec3 reflected=spring?max(ambient,vec3(.29,.38,.43)):ambient;
      col=col*reflected+streetGlow*vec3(1.05,.76,.44)+(col+.065)*(vec3(.84,.50,.21)*light+vec3(.77,.92,1.)*spot);
      // Soft highlight rolloff keeps snow and pale clothing legible.
      vec3 shoulder=max(col-.76,vec3(0.));
      col=min(col,vec3(.76))+.24*shoulder/(.24+shoulder);
     }
    }
    if(pelage.z>5.5){
     col=mix(titanSkin(col,titanHide,flank.x,int(pelage.z-5.5),back*point),surfaceHorizon.rgb,min(1.,pelage.x*1.06));
    }else if(pelage.z>.5){
     // Fur follows the spine, feather barbs lean, scales interlock.
     vec2 uv=pelage.xy;
     float family=floor(pelage.z+.5);
     float fade=1.-smoothstep(6.,30.,point.z);
     vec2 q=uv*vec2(19.,29.);
     q.x+=.5*mod(floor(q.y),2.);
     vec2 cell=fract(q)-.5;
     float grains=texture(grass,uv*vec2(.32,1.28)).g-.46;
     float coat=.095*sin(12.*uv.x+2.7*cos(8.*uv.y))+.55*grains;
     if(family==1.){
      // Short strands that lie along the body, broken up so they never
      // join into rings on a smooth round flank.
      float strands=texture(grass,uv*vec2(1.3,8.7)+grains*.05).g+.6*texture(grass,uv.yx*vec2(17.,2.9)).g-.74;
      coat=.05*sin(9.*uv.x+2.*cos(7.*uv.y))+.22*grains+.34*strands;
     }
     // Birds have feathers of their own, so theirs is only a hint.
     else if(family==4.)coat+=.022*sin(91.*uv.x+63.*uv.y+3.6*abs(sin(17.*uv.y)));
     else {
      float rim=smoothstep(.31,.49,length(cell));
      coat+=.105-.19*rim+.12*cell.y;
      if(family==2.)col+=vec3(.015,.061,.071)*max(0.,1.-2.*length(cell))*fade;
     }
     col*=1.+clamp(coat,-.34,.31)*fade;
    }
    float opacity=1.;
    // Titans fade into the haze as a whole. Leaving out pixels looks like grain.
    if(pelage.z>5.5){
     opacity=1.-smoothstep(.62,1.,pelage.x);
     if(opacity<.004)discard;
    }
    // Storm triangles carry optical density in a reserved vertex range.
    if(terrain==0&&receiveSun>.202&&receiveSun<.245){
     vec3 w=back*point;
     vec2 cell=(w.xy+fieldPhase)*.015625+vec2(.021,-.013)*w.z;
     float curl=texture(rock,cell+vec2(-.063,.029)*immersion.y).g;
     float density=(receiveSun*255.-52.)*.065+.13;
     opacity=clamp(density*(.68+.69*curl),.065,.81)*smoothstep(.4,3.,point.z);
     if(opacity<.001)discard;
     col*=.87+curl*.29;
    }
    // Dust and cloud around a guardian. The rim of each puff is alpha 1.
    if(terrain==0&&pass==0&&receiveSun<=.036&&receiveSun>.003){
     vec3 w=back*point;
     vec3 cell=vec3(w.xy+fieldPhase-immersion.y*vec2(5.,2.),w.z+camera.z);
     // Close by the billows are finer, or a small puff is a smooth ball.
     float close=1.-smoothstep(250.,1100.,length(point)),mid=titanNoise(cell/31.),fine=titanNoise(cell/12.);
     float curl=mix(.6*titanNoise(cell/83.)+.28*mid+.12*fine,.34*mid+.4*fine+.26*titanNoise(cell/4.7),close);
     float body=clamp((receiveSun*255.-1.)/8.,0.,1.);
     opacity=clamp(body*(2.-body)*smoothstep(.30,.86,curl+.42*body),0.,.93);
     if(opacity<.012)discard;
     col*=.86+.24*curl;
    }
    ${!globalThis.waves?'':`if(pool.x>.004&&immersion.x<=0.){
     vec3 path=back*point;float mirror;
     vec2 rel=vec2(path.x/chartEast,path.y);
     float pixel=sqrt(length(dFdx(path.xy))*length(dFdy(path.xy)));
     Sea w=seaAt(fieldPhase+rel,rel,pixel,pool.y,pool.z,0.,immersion.y);
     col=mix(col,seaLit(col,w,normalize(path),ambient,wet,mirror),pool.x*(1.-pool.w));
    }`}
    // Low mist has its own wind drift. Keep the near field crisp and
    // suppress it indoors, in caves, underwater and above the valleys.
    if(airLayer>0.&&terrain==1&&immersion.x<=0.&&camera.z<1850.&&length(point)>46.){
     vec3 delta=back*point;
     float d=length(delta);
     vec2 site=(fieldPhase+delta.xy)/1024.;
     float drift=texture(grass,site*2.+vec2(.002,.0008)*immersion.y).g;
     float patchy=smoothstep(.17,.73,drift+.17*sin(site.x*18.849556+site.y*37.699112+.07*immersion.y));
     float layer=(1.-smoothstep(40.,335.,delta.z))*(1.-smoothstep(280.,1850.,camera.z));
     float fog=layer*smoothstep(46.,520.,d)*(1.-smoothstep(1700.,5300.,d))*(.029+.154*wet)*(.45+.77*patchy);
     col=mix(col,mix(vec3(.71,.821,.89),vec3(.56,.63,.68),wet)*ambient,fog);
    }
    bool sea=receiveSun>.036&&receiveSun<.201&&terrain==0;
    if(sea||immersion.x>0.){
     vec3 path=back*point;
     float d=length(path);
     vec3 ray=path/max(.01,d);
     vec2 uv=fieldPhase+path.xy;
     float t=immersion.y;
     float below=immersion.x;
     ${!globalThis.waves?'':`if(sea&&below<=0.){
      // The surface near the eye, by the same rule as the water beyond it. The
      // graphics card's version says how much foam the current makes, the
      // engine's has it in its colour.
      vec2 rel=vec2(path.x/chartEast,path.y);
      float pixel=sqrt(length(dFdx(path.xy))*length(dFdy(path.xy))),mirror;
      bool told=titanHide.x>.5;
      Sea w=seaAt(fieldPhase+rel,rel,pixel,told?titanHide.y:99.,told?titanHide.z:.4,told?titanHide.w:smoothstep(.51,.94,paint.r),t);
      vec3 facet=cross(dFdx(path),dFdy(path));
      float lip=1.-smoothstep(.21,.75,abs(facet.z)/max(1e-9,length(facet)));
      col=mix(seaLit(col,w,ray,ambient,wet,mirror),col*ambient,lip);
      opacity=clamp((receiveSun*255.-10.)/40.*(1.+mirror)+w.foam*.8,0.,1.);
     }else `}if(sea){
      vec2 drift=texture(grass,uv/28.+vec2(t*.008,-t*.012)).rg-.47;
      uv+=drift*.78+vec2(.45*sin(.92*uv.y+t),.39*cos(.52*uv.x-.86*t));
      // Ripple normals, angle-dependent sky reflection and sun glitter.
      float fine=1.-smoothstep(11.,48.,d);
      vec2 slope=texture(grass,uv/13.+drift*.28-vec2(.027,.014)*t).rg-.46;
      // Independent travelling wavelets ride the longer swell. Texture
      // filtering attenuates distant facets instead of aliasing a sine lattice.
      vec2 capillary=texture(grass,mat2(.22,.13,-.13,.22)*uv+slope*.25+vec2(.083,-.047)*t).rg-.46;
      vec2 ripples=3.2*slope+fine*(3.9*capillary+vec2(.38,-.27)*sin(dot(uv,vec2(2.,3.))+2.9*t+drift.r*6.));
      // Give the exposed moving lip a real face normal. Blend only a
      // little geometric slope into the top so triangles don't glitter.
      vec3 facet=cross(dFdx(path),dFdy(path));
      facet/=max(1e-9,length(facet));
      if(facet.z<0.)facet=-facet;
      float lip=1.-smoothstep(.21,.92,facet.z);
      vec3 swell=mix(vec3(0.,0.,1.),facet,.26+.74*lip);
      vec3 normal=normalize(swell+vec3(ripples*(.061+.04*wet),0.));
      vec3 r=reflect(ray,normal);
      float spec=pow(max(0.,dot(r,solarRay)),164.);
      float grazing=pow(1.-min(1.,abs(dot(normal,ray))),4.);
      float foam=smoothstep(.51,.94,paint.r);
      float froth=smoothstep(.19,.55,paint.r+.11*ripples.x+drift.g*.71)*(1.-smoothstep(9.,25.,d));
      float skyshine=smoothstep(.02,.58,r.z);
      vec3 reflection=mix(vec3(.26,.55,.66),vec3(.67,.85,.93),skyshine);
      col=mix(col,reflection*ambient,grazing*.37*(1.-lip)*(1.-foam));
      col=mix(col,ambient*vec3(.84,1.,.98),froth*(.52+.25*foam));
      col+=ambient*(.026*ripples.y+.018*ripples.x+.061*grazing+foam*.063*ripples.x);
      col+=vec3(1.,.88,.7)*spec*1.25*smoothstep(.01,.24,solarRay.z)*(1.-wet);
      if(below>0.)col=mix(col,vec3(.6,.93,.96)*ambient,smoothstep(.40,.96,ray.z)*.83);
      opacity=clamp((receiveSun*255.-10.)/40.*(1.+grazing*.43+foam*.2),0.,1.);
      opacity=mix(opacity,1.,smoothstep(0.,.56,below));
     }
     if(below>0.){
      vec2 p=uv+path.z*vec2(.28,.18);
      vec2 h=p+vec2(.29*sin(2.24*p.y+t),.35*cos(1.68*p.x-.85*t));
      float c=sin(3.2*h.x+t)+cos(3.69*h.y-.68*t)+sin(2.44*(h.x+h.y)+.84*t);
      float caustic=(1.-smoothstep(.025,.37,abs(c)))*(.48+.52*sin(1.47*p.x+.66*t))*(1.-smoothstep(9.,21.,d));
      vec3 atten=exp(-vec3(.145,.047,.033)*d);
      vec3 blue=mix(vec3(.013,.16,.26),vec3(.085,.53,.6),smoothstep(-.62,.85,ray.z));
      float shafts=pow(.5+.5*sin(17.*ray.x+13.*ray.y+.54*t+sin(21.*ray.y+t)),4.);
      blue*=ambient*(.98+.26*shafts)*exp(-.052*below);
      vec3 lit=col*(vec3(.84,.98,1.)+caustic*.38)*(1.-.31*smoothstep(0.,13.,below));
      col=mix(col,mix(blue,lit,atten),smoothstep(0.,.4,below)*smoothstep(.19,.78,d));
     }
    }
    // Match the fully lit atmospheric background after lighting, water
    // and urban detail. Keep even the smallest chart inside its mesh.
    float veil=0.,edge=1.,under=handoff.z;
    if(terrain==1){
     vec2 p=(back*point).xy;
     vec2 chart=p/vec2(chartEast,1.);
     float reach=9000.*(1.+clarity);
     float r=max(dot(p,p)/(reach*reach),dot(chart,chart)*surfaceHorizon.w*surfaceHorizon.w);
     veil=airLayer<0.?0.:smoothstep(.12+.24*clarity,1.,r);
     // Without air the far ground stays clear, then hands over to the globe.
     if(offworld.y>0.)edge=1.-smoothstep(.5,.97,length(chart)*surfaceHorizon.w);
     // With the globe behind it the edge of the ground thins out instead.
     // A summit above the horizon has only sky behind it, so it stays.
     if(handoff.z>0.){
      float up=(back*point).z/length(point)+sqrt(handoff.x/3185500.);
      under*=1.-smoothstep(-.002,.006,up);
     }
     col=mix(col,surfaceHorizon.rgb,veil*(1.-under));
    }
    // During the overlap, the close mesh takes over first beneath
    // the eye, then progressively farther out. At either endpoint this
    // leaves a fully opaque canvas. Waves only render below the overlap.
    float visibility=edge;
    if(handoff.z>0.){
     float far=length(point);
     if(terrain==1)visibility=min(visibility,1.-under*mix(smoothstep(max(3000.,1.04*handoff.x),max(8000.,3.65*handoff.x),far),1.,veil));
     else if(far>30000.){
      // The sky. Below the horizon there is only the globe. The edge is drawn
      // here, a little inside the globe's own, which has fewer pixels.
      float up=(back*point).z/far+sqrt(handoff.x/3185500.),pixel=fwidth(up);
      visibility=min(visibility,(1.-handoff.w)*mix(1.,smoothstep(-6.*pixel,-2.5*pixel,up),handoff.z));
     }else visibility=min(visibility,1.-handoff.y*smoothstep(1.04,3.65,far/max(1.,handoff.x)));
    }
    if(depthLens.z>0.){
     vec2 uv=gl_FragCoord.xy/depthLens.xy;
     if(all(greaterThanEqual(uv,lensBox.xy))&&all(lessThan(uv,lensBox.zw))){
      float z=point.z/depthLens.z;
      vec3 tint=z<32.?vec3(255,178,92):z<256.?vec3(85,229,204):vec3(169,154,255);
      col=mix(col,tint/255.,.53);
     }
    }
    outColor=vec4(col,opacity)*visibility;
    // Drops, flakes and sparks, for upscale.js: see rain-chip.js.
    if(pass==0&&terrain==0&&abs(receiveSun*255.-63.)<.4&&outColor.a==1.)outColor.a=254./255.;
   }`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const loc=k=>gl.getUniformLocation(program,k)
  const depthLens=loc('depthLens'),lensBox=loc('lensBox')
  const cityView=typeof metro==='undefined'?null:metro.attach(gl,attach,mobile||earthBoot.state.level===2)
  const cityFrame=loc('cityFrame'),cityNight=loc('cityNight'),cityAge=loc('cityAge')
  const lerp=(a,b,t)=>a+(b-a)*t,skylight=[1,1,1]
  // Everything the city shader needs from this frame. It shares the sun,
  // haze, shadows and lamps with the surface around it.
  function cityScene(p,x,y,w,h){
   const z=config[123],clear=clearAir(p),wet=p.weather[1],air=p.godSurvey?0:1
   const sun=config.subarray(171,174)
   return {camera:[x,y,z],axes:config.subarray(7,16),back:outward,focal:[2*h/(p.fov*w),2/p.fov],east:chartScale(p),
    sun,ambient:skylight,night:1-smooth(.1,.55,config[174]+.42*config[245]),clock:typeof daylight==='function'&&typeof s!=='undefined'?daylight(s).hour*Math.PI/6:0,
    haze:[.7569,.851,.918].map((v,i)=>lerp(v,[.475,.545,.608][i],wet)),
    air:[air*(lerp(.000115,.000067,smooth(120,1650,z))*(1-.68*clear)+.00058*wet*(1-.75*clear)),air*.000041*(1-.75*clear)*(1-smooth(180,3100,z)),wet,air?clear:1e6],
    handoff:[p.h,standing(p)],shadows,strength:smooth(-.03,.1,sun[2])*(1-.68*wet)*(1-smooth(900,1650,p.h)),
    lights,fires:Math.min(4,lamps.length)}
  }
  let cityFrameNow=null,grownNow=null
  let grown=null
  try{grown=globalThis.treeline?.attach(gl,m,attach,mobile||earthBoot.state.level===2,blastShader)||null}
  catch(error){console.warn('Tree models',error)}
  // Crops, garden plants and coral (plants.js).
  let planted=null,crops=null
  try{planted=globalThis.plants?.attach(gl,m,attach,mobile||earthBoot.state.level===2,blastShader)||null}
  catch(error){console.warn('Plant models',error)}
  // The resolution follows the load in steps, and a turn towards thicker woods
  // can bring one. The size of a tree follows it slowly, so its detail never
  // jumps along.
  let rows=0
  const steady=h=>rows=rows?rows+(h-rows)*.05:h
  // Loose rocks share the trees' light, haze and sheet of surfaces.
  let stones=null,stonesNow=null
  try{stones=globalThis.rocks?.attach(gl,m,attach,grown,mobile||earthBoot.state.level===2)||null}
  catch(error){console.warn('Rock models',error)}
  // Tools in hands and the hands of the first-person view (tools.js).
  let held=null
  try{held=globalThis.tools?.attach(gl,m,attach)||null}
  catch(error){console.warn('Tool models',error)}
  function drawHeld(p,x,y,w,h){
   if(held?.draw(cityFrameNow||cityScene(p,x,y,w,h))){gl.useProgram(program);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,immediate)}
  }
  // The wind that every tree feels. Rain and storms bring more of it.
  function treeScene(p,x,y,w,h){
   const u=cityFrameNow||cityScene(p,x,y,w,h),storm=config[134]?.5+.25*(config[244]||1):0
   return {...u,shocks:0,shock,pixels:steady(overhead.active?overhead.height:h)/p.fov,level:earthBoot.state.level,reach:m.standReach(),
    wind:globalThis.breeze?.leaves(p.weather[1],storm,p.time)??[.83,.56,Math.min(1.8,.32+.75*p.weather[1]+storm),p.time%3600]}
  }
  // The outline of a standing tree comes from its own model.
  function outlineTree(x,y,w,h){
   if(stonesNow){
    const a=overhead.active?overhead.width:w,b=overhead.active?overhead.height:h
    const drawn=stones.outline(stonesNow,a,b,Math.min(2,Math.max(.8,b/innerHeight)))
    gl.useProgram(program);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,immediate)
    if(drawn)return true
   }
   const at=grownNow&&m.standTarget();if(!at)return false
   const [tx,ty,what]=new Float32Array(m.memory.buffer,at,3)
   const a=overhead.active?overhead.width:w,b=overhead.active?overhead.height:h
   const drawn=grown.outline(grownNow,tx,ty,a,b,Math.min(2,Math.max(.8,b/innerHeight)),what===2)
   if(drawn){gl.useProgram(program);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,immediate)}
   return drawn
  }
  const crownsAt=loc('crowns'),boleAt=loc('boles[0]'),boleCount=loc('boleCount')
  function drawPlants(waves=0){
   if(!crops)return
   crops.shocks=waves;planted.draw(crops,crops.dive);gl.useProgram(program)
  }
  function drawTrees(waves=0){
   drawPlants(waves)
   if(grown)gl.uniform1i(crownsAt,grownNow?grown.bark:9)
   if(!grownNow){gl.uniform1i(boleCount,-1);return}
   grownNow.shocks=waves
   if(stones)stones.draw(grownNow)
   grown.draw(grownNow);gl.useProgram(program)
   gl.uniform1i(boleCount,grown.lay(grownNow));gl.uniform4fv(boleAt,grown.boles)
  }
  // Rocks that are carried or thrown move, so no kept picture may hold them.
  function drawCarried(){
   if(stonesNow&&stones.drawHeld(stonesNow)){gl.useProgram(program);gl.bindVertexArray(vao)}
  }
  const ruinDust=cityView&&globalThis.collapse?.attach(gl,attach)
  function drawDust(p,x,y,w,h){
   if(globalThis.collapse?.puffs.length&&ruinDust?.(cityFrameNow||cityScene(p,x,y,w,h))){gl.useProgram(program);gl.bindVertexArray(vao)}
  }
  function drawCity(){
   if(!cityFrameNow)return
   cityView.draw(cityFrameNow)
   gl.useProgram(program)
  }
  const sea=globalThis.waterChip?.attach(gl,m,loc)
  const swell=globalThis.waves?.attach(gl,program,mobile||earthBoot.state.level===2)
  // The player's own mark on the water: swimming, or in a vehicle that floats.
  function swimmers(p,x,y){
   const v=p.rover,[u,w]=p.walk?local(p):[x,y]
   if(v?.wet>.05&&!v.sub){
    waves.stir('ride',{x:u,y:w,yaw:Math.PI/2-p.yaw,long:2.3,wide:1.05,go:[p.east||0,p.north||0]})
   }else if(p.walk&&p.swim&&!p.submarine&&eyeDepth(p)<=0)waves.stir('self',{x:u,y:w,yaw:Math.PI/2-p.yaw,long:.75,wide:.3,go:waded(u,w,config[3])})
  }
  let waders=null
  function waded(x,y,t){
   const dt=waders?t-waders[2]:0,go=dt>0&&dt<1?[(x-waders[0])/dt,(y-waders[1])/dt]:[0,0]
   waders=[x,y,t];return go
  }
  const bodies=globalThis.bodyChip?.attach(gl,m,loc)
  // Animals in the graphics card's version. They are solid, so they go before
  // water, smoke and all else that lets the light through.
  function drawBodies(){
   if(!bodies||!m.bodyChipCorners())return
   gl.uniform1i(pass,0);gl.uniform1i(terrain,0);bodies.draw()
  }
  // Water in the graphics card's version, on top of all that is solid.
  function drawSea(){
   if(!sea?.wet())return
   gl.uniform1i(pass,0);gl.uniform1i(terrain,0)
   gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
   sea.draw();gl.disable(gl.BLEND)
   gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,immediate)
  }
  const immersion=loc('immersion'),solarRay=loc('solarRay'),caveLight=loc('caveLight')
  const rimStep=loc('rimStep'),rimInk=loc('rimInk')
  const lamp=new Float32Array(m.memory.buffer,m.caveGlow(),3)
  const handoff=loc('handoff'),horizon=loc('surfaceHorizon')
  let pitsMoved=false
  const skyline=new Float32Array(m.memory.buffer,m.surfaceHorizon(),4)
  const giantLoc=loc('titan[0]'),titan=new Float32Array(48),bones=new Float32Array(m.memory.buffer,m.boneData(),64*m.boneCount()),boneRoom=gl.createBuffer(),mistLoc=loc('titanMist[0]'),mists=new Float32Array(12),sizeLoc=loc('titanSize[0]'),sizes=new Float32Array(12),turnLoc=loc('titanTurn[0]'),turns=new Float32Array(48),lies=new Float32Array(m.memory.buffer,m.giantLies(),72),shadeLoc=loc('titanShade[0]'),shadesLoc=loc('titanShades'),shades=new Float32Array(32),footing=new Float32Array(m.memory.buffer,m.footData(),48),actors=new Float32Array(m.memory.buffer,m.giantBuffer(),192)
  // Slot 3 belongs to rocks.js.
  gl.bindBuffer(gl.UNIFORM_BUFFER,boneRoom);gl.bufferData(gl.UNIFORM_BUFFER,bones.byteLength,gl.DYNAMIC_DRAW)
  gl.uniformBlockBinding(program,gl.getUniformBlockIndex(program,'TitanBones'),4);gl.bindBufferBase(gl.UNIFORM_BUFFER,4,boneRoom)
  const chartScaleLoc=loc('chartEast'),terrain=loc('terrain'),focal=loc('focal'),camera=loc('camera'),axes=loc('axes'),back=loc('back'),rain=loc('wet'),airLayer=loc('airLayer'),offworld=loc('offworld'),lunarChart=loc('lunarChart'),pitGrid=loc('pitGrid[0]'),pits=globalThis.groundId===1&&typeof regolith!=='undefined'?regolith.maps(gl,[1,4,16,64,256],5,mobile?512:1024):null,clarity=loc('clarity')
  const truckFrame=loc('truckFrame'),truckOffset=loc('truckOffset')
  const slope=loc('sunSlope'),ambient=loc('ambient'),lightVectors=loc('emitters[0]'),hearth=loc('hearth[0]'),nFire=loc('fireCount'),lights=new Float32Array(64)
  const vao=gl.createVertexArray();gl.bindVertexArray(vao)
  const immediate=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,immediate)
  gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1)
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,16,0)
  gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,true,16,12)
  // Independent static buffers. Upload only when a layer's visibility
  // bounds, lighting or world contents changed. The dynamic stream carries
  // wildlife, companions, interactions, hands, storms and other players.
  const shipCenter=loc('shipCenter'),eastRatio=loc('eastRatio')
  const pass=loc('pass'),prior=loc('prior'),translation=loc('translation'),craft=loc('craft[0]'),cutOrigin=loc('cutOrigin'),fieldPhase=loc('fieldPhase')
  const spans=new Int32Array(m.memory.buffer,m.batches(),12)
  // Gear is the final tagged range in the packed hull. Both paths draw
  // the independently sprung assembly in the dynamic pass instead.
  const packedHull=new Uint8Array(m.memory.buffer,m.hull(),16*nHull)
  let shellCount=nHull
  while(shellCount&&packedHull[16*(shellCount-1)+9])shellCount--
  const parked=new Float32Array(m.memory.buffer,m.parked(),16)
  const bytes=new Uint8Array(m.memory.buffer,m.geometry(),m.geometryBytes?.()||16000000)
  const indices=new Uint32Array(m.memory.buffer,m.framebuffer(),1000000)
  const makeBuffer=(hull=false)=>{
   const array=gl.createVertexArray(),buffer=gl.createBuffer()
   gl.bindVertexArray(array);gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
   gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1)
   gl.vertexAttribPointer(0,3,hull?gl.SHORT:gl.FLOAT,false,16,0)
   gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,true,16,12)
   if(hull){
    gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,3,gl.BYTE,true,16,6)
    gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,1,gl.UNSIGNED_BYTE,false,16,10)
    const count=m.weld(0,nHull,1)
    gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.STATIC_DRAW,0,count*16)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW,0,nHull)
   }
   const elements=hull?null:gl.createBuffer()
   if(elements)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements)
   return {array,buffer,basis:new Float32Array(9),size:0}
  }
  // Split the outer terrain from the metre-scale work area. Each
  // retained range keeps the pose in which its vertices were emitted.
  // Two distant terrain rings, then the forest parts after the first.
  const extra=m.terrainBands?2+(m.forestParts?.()??1)-1:0,farTimber=extra?m.timberParts?.()||0:0
  const farSpans=extra?new Int32Array(m.memory.buffer,m.terrainBands(),2*(extra+farTimber)):null
  const layers=Array.from({length:6+extra+farTimber},()=>makeBuffer()),dynamic=makeBuffer(),vehicle=makeBuffer(true)
  for(const part of layers.slice(6+extra))part.timber=true
  let podShell=null
  if(globalThis.dropPod&&m.dropPod){
   podShell=makeBuffer(true);podShell.size=dropPod.model().length/16
   gl.bindVertexArray(podShell.array);gl.bindBuffer(gl.ARRAY_BUFFER,podShell.buffer)
   gl.bufferData(gl.ARRAY_BUFFER,dropPod.model(),gl.STATIC_DRAW)
  }
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,immediate)
  function upload(layer,start,size){
   layer.size=size;layer.unique=0
   if(!size)return
   gl.bindBuffer(gl.ARRAY_BUFFER,layer.buffer)
   if(layer===dynamic){
    gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.STREAM_DRAW,start*16,size*16)
   }else{
    const vertices=m.weld(start,size,0)
    layer.unique=vertices
    gl.bindVertexArray(layer.array)
    gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.DYNAMIC_DRAW,start*16,vertices*16)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.DYNAMIC_DRAW,0,size)
   }
  }
  // 1 belongs to the exposed terrain. Any closer fragment (including
  // animated hands and transparent water) wins the same depth test and
  // clears it. Retain this bit alongside cached colour and depth.
  let markSoil=false
  function markLand(on){
   gl.stencilFunc(gl.ALWAYS,+on,255)
  }
  // Where the scene is drawn: the canvas, or upscale.js's smaller picture.
  const upscaler=globalThis.upscale?.attach(gl)
  let stage=null,sight=null
  // From the view back to the land, for whatever finds a place again from what
  // was projected: the paving, dust, shadows, and every kept mesh. Turning the
  // axes over would do while they stand square, but a tilted pair doesn't. That
  // put the ground 300 m away 20 cm off, to another side in every frame, and the
  // streets of the city came and went.
  const outward=new Float32Array(9)
  // Every frame looks past the last one by less than a pixel, and upscale.js
  // gathers them: that is what keeps thin stems and twigs whole. Tilting the
  // two flat axes a little toward the view moves the picture, and nothing else.
  // Pictures, maps, and the view from above, which is kept, stand for themselves.
  function lookAside(p,w,h){
   sight=null;outward.set(config.subarray(7,16))
   if(!stage)return
   const own=!!p.mirror||!!p.tune||!!p.mapPose||!!p.depthLens||p.h>=90&&config[15]<=-.975
   const by=upscaler.nudge(!own);if(!by)return
   // How far in front of the lens the one it follows may be, in metres.
   const far=p.shoulder&&!p.ownEye?2*Math.hypot(...p.shoulder)+1:0
   sight={near:far,axes:config.slice(7,16),lens:[p.fov*w/(2*h),p.fov/2],east:chartScale(p),place:globalThis.groundId||0}
   const [a,b]=by.map(v=>v*p.fov/h)
   for(let i=0;i<3;i++){
    outward[6+i]-=a*outward[i]+b*outward[3+i]
    config[7+i]+=a*config[13+i];config[10+i]+=b*config[13+i]
   }
  }
  // The last step of a frame. Later effects belong right before it.
  function conclude(){
   if(stage&&!overhead.active){upscaler.finish(canvas.width,canvas.height,sight&&{...sight,eye:[config[0],config[1],config[123]]});gl.useProgram(program);gl.bindVertexArray(vao)}
   return !gl.isContextLost()&&gl.drawingBufferWidth===canvas.width&&gl.drawingBufferHeight===canvas.height
  }
  function clearScene(){
   gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT|(markSoil?gl.STENCIL_BUFFER_BIT:0))
  }
  function paintSoil(canvas){
   if(!canvas)return
   gl.stencilFunc(gl.EQUAL,1,255)
   gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP)
   gl.disable(gl.DEPTH_TEST)
   drawMist({canvas,inverse:1})
   gl.enable(gl.DEPTH_TEST)
   gl.disable(gl.STENCIL_TEST)
  }
  // All submitted objects share a five-level overhead image. Keep opaque
  // colour and depth together. The live pass writes into a separate copy
  // so water, moving actors and effects never become part of a stale page.
  let page=null,resolve=null
  function discardPage(){
   if(!page)return
   for(const t of [page.base,page.live]){
    gl.deleteFramebuffer(t.fb);gl.deleteTexture(t.color);gl.deleteRenderbuffer(t.depth)
   }
   page=null
  }
  function pageTarget(w,h,levels){
   const fb=gl.createFramebuffer(),color=gl.createTexture(),depth=gl.createRenderbuffer()
   gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
   gl.activeTexture(gl.TEXTURE10)
   gl.bindTexture(gl.TEXTURE_2D,color)
   gl.texStorage2D(gl.TEXTURE_2D,levels,gl.RGBA8,w,h)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,levels-1)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE)
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0)
   gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
   gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH24_STENCIL8,w,h)
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.RENDERBUFFER,depth)
   return {fb,color,depth,ok:gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE}
  }
  function overheadPage(w,h,p){
   overhead.active=false
   if(p.h<90||config[15]>-.975||p.depthLens||Math.min(w,h)<16){
    if(page)page.valid=false
    return
   }
   // Stay inside a fixed pixel budget and preserve native resolution.
   const factor=Math.max(1,Math.min(2,Math.sqrt((mobile?900000:3000000)/(w*h))))
   const a=Math.round(w*factor),b=Math.round(h*factor)
   if(page&&(page.w!==a||page.h!==b))discardPage()
   if(!page){
    page={w:a,h:b,base:pageTarget(a,b,1),live:pageTarget(a,b,overhead.levels)}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
   }
   if(!page.base.ok||!page.live.ok)return
   if(!resolve){
    resolve=gl.createProgram()
    attach(gl.VERTEX_SHADER,`out vec2 uv;
     void main(){uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(uv*2.-1.,0.,1.);}`,resolve)
    attach(gl.FRAGMENT_SHADER,`in vec2 uv;uniform sampler2D photo;out vec4 pixel;
     void main(){pixel=texture(photo,uv);}`,resolve)
    gl.linkProgram(resolve)
    if(!gl.getProgramParameter(resolve,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(resolve))
    gl.useProgram(resolve);gl.uniform1i(gl.getUniformLocation(resolve,'photo'),10);gl.useProgram(program)
   }
   overhead.active=true;overhead.width=a;overhead.height=b
   gl.viewport(0,0,a,b)
  }
  function finishPage(){
   gl.bindFramebuffer(gl.FRAMEBUFFER,null)
   gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,page.live.color)
   gl.generateMipmap(gl.TEXTURE_2D)
   // The page is already finer than the canvas and shrinks straight onto it.
   gl.viewport(0,0,canvas.width,canvas.height)
   gl.disable(gl.DEPTH_TEST);gl.useProgram(resolve);gl.bindVertexArray(null)
   gl.drawArrays(gl.TRIANGLES,0,3)
   gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.bindVertexArray(vao)
  }
  // Draw every view in full, also one that has not changed. A browser may
  // clear the visible buffer once a frame has been shown, so pixels copied
  // into it from a retained framebuffer can vanish and leave a black screen.
  function background(dirty,paint){
   if(!overhead.active){gl.bindFramebuffer(gl.FRAMEBUFFER,stage);paint();return}
   const {base,live,w:a,h:b}=page
   if(dirty||!page.valid){
    gl.bindFramebuffer(gl.FRAMEBUFFER,base.fb);paint()
    page.valid=true;overhead.bakes++
   }else overhead.reuses++
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,base.fb)
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,live.fb)
   gl.blitFramebuffer(0,0,a,b,0,0,a,b,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT|(markSoil?gl.STENCIL_BUFFER_BIT:0),gl.NEAREST)
   gl.bindFramebuffer(gl.FRAMEBUFFER,live.fb)
  }
  const lamps=[]
  let casters=null
  // Call after the frame's scenery uploads and before anything samples it.
  function shade(x,y,p,scale,batch,fresh){
   const close=config[125]>-1e7,sunny=smooth(-.03,.1,config[173])
   shadows.update({x,y,z:config[123],ground:config[21],h:p.h,east:scale,slope:[config[209],config[210]],light:sunny,
    close,rock:!!m.interiorPass?.(),zoom:p.h<170?1:p.h<420?2:4,rockStamp:m.rockVersion(),city:cityFrameNow&&cityView,trees:grownNow&&grown},batch,fresh,lamps,program)
   lastShadow=shadows.version
   casters={x,y,z:config[123],ground:config[21],east:scale,close,city:cityFrameNow&&cityView,trees:grownNow&&grown}
   gl.uniform4fv(sunFrame,shadows.cameraRows);gl.uniform2fv(sunTilt,shadows.slopes)
   gl.uniform1f(sunStrength,sunny*(1-.68*p.weather[1])*(1-smooth(900,1650,p.h)))
   gl.uniform1iv(lampSlot,shadows.lampSlots)
  }
  let lastX,lastY,lastZ,lastVersion,lastHull
  const priorState=new Float32Array(20),priorLights=new Float32Array(20)
  // Keep the complete branch meshes resident. A walking frame uploads only
  // 48 bytes per visible site, independently of the terrain vertex budget.
  const walkArray=gl.createVertexArray(),instances=gl.createBuffer()
  const modelCount=m.enableWalkTrees(),groups=m.walkGroups()
  const lengths=new Int32Array(m.memory.buffer,m.walkLengths(),groups)
  const populations=new Int32Array(m.memory.buffer,m.walkCounts(),groups)
  const forestMist=loc('forestMist'),forestSun=loc('forestSun')
  const mistColor=new Float32Array(m.memory.buffer,m.walkHaze(),3)
  gl.bindVertexArray(walkArray)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(m.memory.buffer,m.walkModels(),modelCount*28),gl.STATIC_DRAW)
  for(const i of [0,1,2,4,5,6])gl.enableVertexAttribArray(i)
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0)
  gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,true,28,12)
  gl.vertexAttribPointer(2,3,gl.FLOAT,false,28,16)
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,immediate)
  let picked=-1,firstModel=0,modelSize=0
  function treeAttributes(index,copies){
   for(let j=0;j<3;j++){
    gl.vertexAttribPointer(4+j,4,gl.FLOAT,false,48,index*48+j*16)
    gl.vertexAttribDivisor(4+j,copies)
   }
  }
  function drawForest(scale){
   const n=m.walkVisible()
   picked=m.walkSelected()
   if(!n)return
   gl.uniform1i(pass,7);gl.uniform1i(terrain,0)
   gl.uniform1f(eastRatio,scale)
   gl.uniform3f(forestSun,config[176],config[177],config[178])
   gl.uniform3f(forestMist,mistColor[0]/255,mistColor[1]/255,mistColor[2]/255)
   gl.bindVertexArray(walkArray);gl.bindBuffer(gl.ARRAY_BUFFER,instances)
   gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(m.memory.buffer,m.walkSites(),n*48),gl.STREAM_DRAW)
   let first=0,index=0
   for(let i=0;i<lengths.length;i++){
    const amount=populations[i]
    if(amount){
     treeAttributes(index,1)
     gl.drawArraysInstanced(gl.TRIANGLES,first,lengths[i],amount)
     if(picked>=index&&picked<index+amount){firstModel=first;modelSize=lengths[i]}
     index+=amount
    }
    first+=lengths[i]
   }
  }
  // The blast waves that still bend trees near the camera, in its own frame.
  const shockLoc=loc('shock[0]'),shocksLoc=loc('shocks'),shock=new Float32Array(32)
  let shocked=0
  function shockwaves(x,y,scale){
   const list=globalThis.shockwave?.active?shockwave.bends(x,y):[]
   list.forEach((w,i)=>shock.set([(w.x-x)*scale,w.y-y,0,w.r,w.age,w.burst,0,0],8*i))
   const moving=!!list.length||!!shocked
   shocked=list.length
   gl.uniform1i(shocksLoc,shocked)
   if(shocked)gl.uniform4fv(shockLoc,shock)
   return moving
  }
  const drawOrder=[2,3,4,1,0],breeze=loc('breeze'),walker=loc('walker')
  // Replay only the selected triangles. The depth buffer clips foreground
  // occluders, and the stencil masks every interior edge of a complex model.
  // Everything rebuilt this frame. The hands and tools come last, in the nearest
  // tenth of the depth range, so no trunk, leaf or wall can cut through them.
  function moving(start,size,split){
   const own=start+Math.max(0,m.foreground()-split)
   const draw=(from,n)=>{
    const world=Math.min(n,Math.max(0,own-from))
    if(world)gl.drawArrays(gl.TRIANGLES,from,world)
    if(world===n)return
    gl.depthRange(.9,1)
    gl.drawArrays(gl.TRIANGLES,from+world,n-world)
    gl.depthRange(0,1)
   }
   if(typeof costScope!=='undefined'&&costScope.on)costScope.draw(gl,start,size,draw)
   else{
    // Drops, flakes and sparks are solid. Mixed in, they would lose their mark for upscale.js.
    let at=start
    for(let i=0,from;sight&&(from=m.fleeting(i))>=0;i+=2){
     const a=start+from-split,b=start+m.fleeting(i+1)-split
     if(a<at||b>start+size)continue
     sight.rain=true
     if(a>at)draw(at,a-at)
     gl.blendFuncSeparate(gl.ONE,gl.ZERO,gl.ONE,gl.ZERO);draw(a,b-a)
     gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
     at=b
    }
    if(at<start+size)draw(at,start+size-at)
   }
  }
  function silhouette(x,y,w,h,scale,split){
   if(!m.targetRanges)return
   const batch=split!=null
   const ranges=new Int32Array(m.memory.buffer,m.targetRanges(+batch),28)
   const focused=batch&&picked>=0
   if(!ranges[0]&&!focused)return
   const unit=Math.min(2,Math.max(.8,h/innerHeight))
   gl.enable(gl.STENCIL_TEST)
   gl.clear(gl.STENCIL_BUFFER_BIT)
   gl.depthMask(false)
   gl.enable(gl.BLEND)
   gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
   gl.uniform1i(terrain,0)
   for(let i=focused?-2:1;i<=ranges[0];i+=3){
    const tree=i<0
    const layer=tree?0:ranges[i],start=tree?firstModel:ranges[i+1]-(batch&&!layer?split:0),n=tree?modelSize:ranges[i+2]
    const obj=batch&&!tree?(layer?layers[layer]:dynamic):null
    if(start<0||obj&&start+n>obj.size)continue
    gl.bindVertexArray(tree?walkArray:batch?obj.array:vao)
    gl.uniform1i(pass,tree?7:layer===5?3:layer===4?6:layer?1:0)
    if(tree){
     gl.bindBuffer(gl.ARRAY_BUFFER,instances);treeAttributes(picked,8)
     gl.uniform1f(eastRatio,scale)
    }
    if(layer){
     gl.uniformMatrix3fv(prior,false,obj.basis)
     gl.uniform1f(eastRatio,scale/obj.east)
     gl.uniform3f(translation,(obj.x-x)*scale,obj.y-y,obj.z-config[123])
    }
    const draw=copies=>{
     if(layer)gl.drawElementsInstanced(gl.TRIANGLES,n,gl.UNSIGNED_INT,start*4,copies)
     else gl.drawArraysInstanced(gl.TRIANGLES,start,n,copies)
    }
    // Mark the visible silhouette once. Scenery takes a very light tint
    // here because it lives in immutable buffers shared across frames.
    gl.stencilFunc(gl.EQUAL,0,255)
    gl.stencilOp(gl.KEEP,gl.KEEP,gl.INCR)
    gl.uniform2f(rimStep,0,0)
    gl.uniform4f(rimInk,.42,.96,.85,layer ? .065 : .001)
    draw(1)
    gl.uniform4f(rimInk,.62,1.,.91,.88)
    gl.uniform2f(rimStep,2.8*unit/w,2.8*unit/h)
    draw(8)
    gl.uniform4f(rimInk,.01,.13,.16,.42)
    gl.uniform2f(rimStep,4.6*unit/w,4.6*unit/h)
    draw(8)
   }
   gl.uniform2f(rimStep,0,0)
   gl.uniform4f(rimInk,0,0,0,0)
   gl.uniform1i(pass,0)
   gl.bindVertexArray(vao)
   gl.disable(gl.BLEND);gl.disable(gl.STENCIL_TEST);gl.depthMask(true)
  }
  let received=false
  function receive(i,x,y,scale){
   if(!i)received=false
   const range=i<6?spans:farSpans,offset=(i<6?i:i-6)*2
   const obj=layers[i],start=range[offset]
   if(start<0)return
   if(i!==5)received=true
   obj.x=x;obj.y=y;obj.east=scale;obj.z=config[123];obj.basis.set(outward)
   upload(obj,start,range[offset+1])
  }
  function drawGround(x,y,count,w,h,air,scale,soil,p){
   const fresh=[2,3,4].some(i=>spans[2*i]>=0)||!!farSpans?.some((v,i)=>i>3&&!(i&1)&&v>=0)
   for(let i=0;i<layers.length;i++)receive(i,x,y,scale)
   shade(x,y,p,scale,layers,fresh)
   let dirty=received||pitsMoved||lastHull!==parked[0]||lastVersion!==lastShadow||lastX!==x||lastY!==y||lastZ!==config[123]
   if(overhead.active){
    if(page.shadow!==lastShadow||page.soil!==markSoil||config[192]||config[188]||config[255]||config[245]>.005)dirty=true
    page.shadow=lastShadow;page.soil=markSoil
    for(let i=6;i<20;i++)if(config[i]!==priorState[i])dirty=true
    for(let i=0;i<20;i++)if(emitters[i]!==priorLights[i])dirty=true
    priorLights.set(emitters)
    if(Math.abs(config[4]-priorState[4])>.015)dirty=true
    // Water moves by itself: about eleven pictures a second of a view that stands still.
    if(swell&&!p.mapPose&&earthBoot.state.level!==2&&Math.abs(p.time-(page.tide||0))>.09)dirty=true
    if(dirty)page.tide=p.time
    priorState.set(config.subarray(0,20));lastHull=parked[0];lastX=x;lastY=y;lastZ=config[123];lastVersion=lastShadow
   }
   if(shockwaves(x,y,scale))dirty=true
   const split=m.stillEnd()
   upload(dynamic,split,count-split)
   // The phone reads actual cached draw ranges. No second weld or GPU readback.
   if(globalThis.fieldPhone?.active)fieldPhone.geometry(layers,spans,farSpans,dynamic.size)
   function drawLayer(index){
    const obj=layers[index],i=index<6?index:index<8?1:index<6+extra?4:2
    if(!obj.size)return
    gl.uniform1i(pass,i===5?3:i===4?6:1)
    gl.bindVertexArray(obj.array)
    gl.uniform1i(terrain,i===1||i===2?i:0)
    gl.uniformMatrix3fv(prior,false,obj.basis)
    gl.uniform1f(eastRatio,i?scale/obj.east:1)
    gl.uniform3f(translation,i?(obj.x-x)*scale:0,i?obj.y-y:0,i?obj.z-config[123]:0)
    if(typeof costScope!=='undefined'&&costScope.on)costScope.staticDraw(gl,i,obj.size)
    else gl.drawElements(gl.TRIANGLES,obj.size,gl.UNSIGNED_INT,0)
   }
   const near=buried(p)
   // Rock all around, with no opening in view: only the cave itself shows.
   const walled=!!m.walled?.()
   background(dirty,()=>{
    const open=openSky(p)
    if(near)gl.clearColor(...dayLight().map((v,i)=>v*frontView[12+i]),1)
    if(open)gl.clearColor(0,0,0,0)
    clearScene()
    if(near||open)gl.clearColor(0,0,0,1)
    drawCity();drawTrees(shocked)
    gl.uniform2f(cutOrigin,x-Math.floor(Math.fround(layers[2].x)),y-Math.floor(Math.fround(layers[2].y)))
    // Draw opaque structures first for early depth rejection.
    for(const i of drawOrder){
     if((near||open)&&i===0||walled&&(i<2||i===4))continue
     if(markSoil&&i===1)markLand(true)
     drawLayer(i)
     if(i===2)for(let k=6+extra;k<layers.length;k++)drawLayer(k)
     if(i===4){for(let k=8;k<6+extra;k++)drawLayer(k);if(!grown)drawForest(scale)}
     if(i===1&&farSpans&&!near){drawLayer(6);drawLayer(7)}
     if(markSoil&&i===1)markLand(false)
    }
    gl.uniform1i(terrain,0)
    if(parked[15]||parked[0]>0){
     if(parked[15])gl.uniform3fv(shipCenter,config.subarray(100,103))
     gl.uniform1i(pass,parked[15]?4:2);gl.uniform4fv(craft,parked)
     const pod=podShell&&dropPod.out()
     gl.bindVertexArray((pod?podShell:vehicle).array)
     if(pod)gl.drawArrays(gl.TRIANGLES,0,podShell.size);else gl.drawElements(gl.TRIANGLES,shellCount,gl.UNSIGNED_INT,0)
    }
   })
   gl.uniform1f(breeze,(config[3]*2.1+x*.37+y*.64)%(2*Math.PI))
   drawCarried()
   gl.uniform3f(walker,...parting);drawLayer(5)
   part('grass',()=>drawMeadow(p,x,y,w,h,shocked))
   gl.uniform1i(pass,0)
   drawBodies()
   hangFirst(p,w,h)
   gl.bindVertexArray(dynamic.array)
   if(dynamic.size){
    if(m.waveVertices()||(config[134]===6&&!funnelView?.[0]||config[134]===5&&!frontView||config[134]===9&&!cycloneView)||config[252]){gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
    moving(0,dynamic.size,split)
    if(m.waveVertices()||(config[134]===6&&!funnelView?.[0]||config[134]===5&&!frontView||config[134]===9&&!cycloneView)||config[252])gl.disable(gl.BLEND)
   }
   drawHeld(p,x,y,w,h)
   part('sea',()=>drawSea())
   paintSoil(soil)
   if(!outlineTree(x,y,w,h))silhouette(x,y,w,h,scale,split)
   gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,immediate)
  }
  const anisotropy=gl.getExtension('EXT_texture_filter_anisotropic')
  function texture(id,key,size,ptr,mask=false){
   gl.activeTexture(gl.TEXTURE0+id)
   gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
   const data=new (id===2?Float32Array:Uint8Array)(m.memory.buffer,ptr,size*size*(mask?1:4))
   gl.texImage2D(gl.TEXTURE_2D,0,id===2?gl.R32F:mask?gl.R8:gl.RGBA,size,size,0,mask?gl.RED:gl.RGBA,id===2?gl.FLOAT:gl.UNSIGNED_BYTE,data)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mask?gl.NEAREST:gl.LINEAR_MIPMAP_LINEAR)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,mask?gl.NEAREST:gl.LINEAR)
   if(!mask){
    gl.generateMipmap(gl.TEXTURE_2D)
    if(anisotropy)gl.texParameterf(gl.TEXTURE_2D,anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
   }
   gl.uniform1i(loc(key),id)
   return data
  }
  gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texStorage2D(gl.TEXTURE_2D,10,gl.RGBA8,512,512)
  landforms().forEach((data,i)=>gl.texSubImage2D(gl.TEXTURE_2D,i,0,0,512>>i,512>>i,gl.RGBA,gl.UNSIGNED_BYTE,data))
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.uniform1i(loc('forms'),7)
  // Load the same small leaf masks used by the software rasterizer.
  gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D_ARRAY,gl.createTexture())
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY,6,gl.R8,32,32,32)
  gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,0,32,32,32,gl.RED,gl.UNSIGNED_BYTE,
   new Uint8Array(m.memory.buffer,m.crownImages(),32768))
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.uniform1i(loc('crowns'),9)
  if(typeof mountainside!=='undefined')mountainside.attach(gl,loc)
  for(const [id,key,at] of [[0,'grass',m.grass()],[1,'rock',m.rock()]]){
   texture(id,key,2048,at)
   globalThis.texturePack?.(gl)?.swap(gl.TEXTURE_2D,gl.getParameter(gl.TEXTURE_BINDING_2D),2048,2048,{unit:id,opaque:true})
  }
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,2048,1536,0,gl.RED,gl.UNSIGNED_BYTE,habitat.waterways())
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.uniform1i(loc('channels'),4)
  const closeGround=typeof groundDetail==='undefined'?null:groundDetail.attach(gl,m,loc,11,mobile)
  const tuning=loc('terrainTune'),bends=loc('riverDrift'),waterLoc=loc('riverCentre[0]'),chartHeight=loc('chartHeight'),regional=typeof earthChart!=='undefined'?earthChart.upload(gl,5):null
  gl.uniform1i(loc('district'),5)
  const prints=texture(6,'imprints',512,m.trackBuffer(),true),printLoc=loc('trackOrigin')
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  const boots=typeof footprints==='undefined'?null:footprints.attach(gl,loc,15)
  const shadows=shadowMaps(gl,m,mobile||earthBoot.state.level===2)
  gl.useProgram(program)
  gl.uniform1i(loc('cityBlocks'),12)
  gl.uniform1i(loc('sunMaps'),shadows.sunUnit);gl.uniform1i(loc('lampMaps'),shadows.lampUnit)
  const sunFrame=loc('sunFrame[0]'),sunTilt=loc('sunTilt[0]'),sunStrength=loc('sunStrength'),lampSlot=loc('lampSlot[0]')
  const extraLamps=new Float32Array(m.memory.buffer,m.lampBuffer(),48)
  const cut=texture(3,'cuts',512,m.maskData(),true)
  gl.clearColor(0,0,0,1)
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.GEQUAL);gl.clearDepth(0)
  let shadedBefore=0,allocated=0,lastShadow=-1
  // Event-only texture. Reuse the surface depth buffer without a GPU
  // readback or rebuilding the cached terrain when the trail moves.
  let mistTexture,mistPass,mistDepth,puffPass
  // A layer of smoke that was painted on a canvas, at one depth.
  function hangMist(){
   mistPass=gl.createProgram()
   attach(gl.VERTEX_SHADER,`uniform float mistDepth;out vec2 uv;
    void main(){vec2 q=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);uv=vec2(q.x,1.-q.y);gl_Position=vec4(2.*q-1.,.1*mistDepth-1.,1.);}`,mistPass)
   attach(gl.FRAGMENT_SHADER,`uniform sampler2D mist;in vec2 uv;out vec4 pixel;void main(){pixel=texture(mist,uv);}`,mistPass)
   gl.linkProgram(mistPass)
   if(!gl.getProgramParameter(mistPass,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(mistPass))
   mistDepth=gl.getUniformLocation(mistPass,'mistDepth')
   gl.useProgram(mistPass);gl.uniform1i(gl.getUniformLocation(mistPass,'mist'),8)
  }
  function drawMist(layer,p,w,h){
   if(!layer)return
   if(Array.isArray(layer)){for(const cloud of layer)drawMist(cloud,p,w,h);return}
   if(layer.puffs){
    puffPass??=softPuffs.pass(gl)
    puffPass.draw(layer.puffs,{w,h,wide:p.fov*w/(2*h),target:overhead.active?page.live.fb:stage})
    gl.useProgram(program);gl.bindVertexArray(vao)
    return
   }
   gl.activeTexture(gl.TEXTURE8)
   if(!mistTexture){
    mistTexture=gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D,mistTexture)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
   }
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,layer.canvas)
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
   if(!mistPass)hangMist()
   gl.useProgram(mistPass);gl.uniform1f(mistDepth,layer.inverse)
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
   gl.depthMask(false)
   gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3)
   gl.useProgram(program);gl.bindVertexArray(vao);gl.depthMask(true);gl.disable(gl.BLEND)
   gl.uniform1i(pass,0)
  }
  // A driver without room for the funnel's volume keeps the mesh funnel.
  let twister=null
  try{twister=globalThis.twisterPass?.(gl,mobile)||null}
  catch(error){console.warn('Tornado volume',error)}
  gl.useProgram(program)
  // The enhanced look (enhanced.js) is built the first time someone turns it on.
  let polish=null,tried=false
  function enrich(){
   if(!globalThis.enhanced?.look){m.openAir?.(0);return false}
   if(!tried){
    tried=true
    try{polish=enhanced.pass(gl,m)}catch(error){console.warn('Enhanced look',error)}
    gl.useProgram(program);gl.bindVertexArray(vao)
   }
   return true
  }
  // Fields and prairies belong to every look (sward.js).
  let meadow=null
  try{meadow=globalThis.sward?.attach(gl,m,attach,blastShader)||null}catch(error){console.warn('Dense grass',error)}
  if(!meadow)m.swardLive?.(0)
  gl.useProgram(program);gl.bindVertexArray(vao)
  // A fault here must never cost the player the graphics card.
  const guarded=(work,drop)=>(...a)=>{
   try{work(...a)}catch(error){
    console.warn('Enhanced look stopped',error);drop()
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.useProgram(program);gl.bindVertexArray(vao)
   }
  }
  const drawMeadow=guarded((p,x,y,w,h,shocks)=>{
   if(!meadow)return
   if(p.diveView||p.mapPose||globalThis.groundId||overhead.active)return
   meadow.draw(treeScene(p,x,y,w,h),{x,y,h:p.h,tall:h,time:p.time,walker:parting,feet:p.walk&&!p.jump&&!p.mirror&&parting[2]>-3?{yaw:p.yaw}:null,shocks,shock,level:earthBoot.state.level})
   gl.useProgram(program);gl.bindVertexArray(vao)
  },()=>{meadow=null;m.swardLive(0)})
  // The storms darken config[4] and config[5], not the view's own weather.
  function lookNow(p,w,h){
   const clouds=!openSky(p)&&!globalThis.groundId&&!p.godSurvey&&p.weather[0]>=-.95&&!overhead.active
   const high=smooth(900,3000,p.h),whole=weight(p),under=eyeDepth(p)>0||m.caveStrength()>0,wet=config[4]
   return {target:overhead.active?null:stage,lens:[p.fov*w/(2*h),p.fov/2],axes:config.subarray(7,16),back:outward,sun:config.subarray(171,174),strength:smooth(-.03,.1,config[173])*(1-.68*wet)*(1-high),
    wet,near:under||openSky(p)?0:(1-high)*whole,solid:overhead.active?0:(1-high)*whole,clock:p.time,whole,
    clouds,cover:config[5],ambient:[...skylight],height:p.h,home:[config[0]/.835711526-.31040612*TAU*R-16*config[23],config[1]+.0925278*TAU*R-5*config[23],1/Math.max(.12,Math.cos(config[1]/R+.5813692))]}
  }
  const plainLens=p=>p.diveView||p.mapPose||p.depthLens||p.tune
  const spoiled=()=>{polish=null;m.openAir?.(0)}
  // Behind all smoke, dust, rain and funnels, so it comes before them.
  // A Titan that fades into the haze shows what stands behind it, so the
  // clouds have to hang there before it is drawn.
  let hung=false
  const hangFirst=(p,w,h)=>{
   if(mists.subarray(0,config[252]).some(v=>v>.62&&v<1)){drawClouds(p,w,h);hung=true}
  }
  const drawClouds=guarded((p,w,h)=>{
   if(hung){hung=false;return}
   if(!enrich()||!polish||plainLens(p))return
   const look=lookNow(p,w,h)
   m.openAir?.(+look.clouds)
   polish.clouds(w,h,look)
   gl.useProgram(program);gl.bindVertexArray(vao)
  },spoiled)
  const finishLook=guarded((p,w,h)=>{
   if(!polish||!globalThis.enhanced?.look||plainLens(p))return
   // An overhead page is on the canvas already, at the canvas size.
   const flat=overhead.active
   polish.draw(flat?canvas.width:w,flat?canvas.height:h,lookNow(p,w,h))
   gl.useProgram(program);gl.bindVertexArray(vao)
  },spoiled)
  gl.useProgram(program)
  const funnelView=twister&&m.twisterView?new Float32Array(m.memory.buffer,m.twisterView(),22):null
  m.twisterVolume?.(+!!funnelView)
  // Rain, snow and hail placed by the card, as a trial (rain-trial.js).
  let rainChip=null
  try{rainChip=m.rainChip&&globalThis.rainTrial&&globalThis.rainChipPass?.(gl,m)||null}
  catch(error){console.warn('Rain on the graphics card',error)}
  globalThis.rainTrial?.attach(gl,!!rainChip)
  gl.useProgram(program)
  function drawRain(p,w,h){
   if(!rainChip?.draw({axes:config.subarray(7,16),focal:[2*h/(p.fov*w),2/p.fov],more:rainTrial.more}))return
   if(sight)sight.rain=true
   gl.useProgram(program);gl.bindVertexArray(vao)
  }
  // A browser that cannot copy the scene's depth keeps the plain dust sheets.
  let haboob=null
  try{haboob=globalThis.haboobPass?.(gl,mobile)||null}
  catch(error){console.warn('Dust storm volume',error)}
  gl.useProgram(program)
  const frontView=haboob&&m.dustView?new Float32Array(m.memory.buffer,m.dustView(),18):null
  m.dustVolume?.(+!!frontView)
  let hurricane=null
  try{hurricane=globalThis.hurricanePass?.(gl,mobile)||null}
  catch(error){console.warn('Hurricane volume',error)}
  gl.useProgram(program)
  const cycloneView=hurricane&&m.hurricaneView?new Float32Array(m.memory.buffer,m.hurricaneView(),14):null
  m.hurricaneVolume?.(+!!cycloneView)
  // The same copy carries nuclear bursts and impacts (blast.js).
  let blast=null
  try{blast=m.blastVolume&&globalThis.blastPass?.(gl,mobile)||null}
  catch(error){console.warn('Blast volume',error)}
  gl.useProgram(program);m.blastVolume?.(+!!blast)
  warmBlasts=sea=>{if(blast){blast.warm(earthBoot.state.level,sea);gl.useProgram(program);gl.bindVertexArray(vao)}}
  blastReady=()=>!!blast&&!blast.failed
  function drawBlasts(p,x,y,w,h){
   if(!blast||p.diveView||(p.body||0)!==(globalThis.groundId||0)||p.mapPose||(p.mirror||p.tune)&&!p.godSurvey&&!p.vantage)return
   const list=blastModel.all()
   if(!list.length)return
   const east=chartScale(p)
   const airless=!!p.body&&(kind(p.body)===1||kind(p.body)===3)
   for(const q of list){q.at=[(q.x-x)*east,q.y-y,q.z-config[123]];q.airless=airless}
   const {dust,haze,air}=blastEarth(list[0])
   const echoes=globalThis.shockwave?.echoes.length?shockwave.rings(m).map(w=>({...w,at:[(w.x-x)*east,w.y-y,w.z-config[123]]})):[]
   const drawn=blast.draw(list,{axes:config.subarray(7,16),back:outward,lens:[p.fov*w/(2*h),p.fov/2],sun:config.subarray(171,174),ambient:dayLight(),
    w,h,target:overhead.active?page.live.fb:stage,level:earthBoot.state.level,soft:worldEvents.soft,above:!!p.godSurvey,clock:p.time,
    dust,haze,air,east,echoes,casters:L=>casters&&!p.godSurvey&&L[2]>1?shadows.flash({...casters,slope:[L[0]/L[2],L[1]/L[2]]}):null})
   if(!drawn&&blast.failed)m.blastVolume(0)
   gl.useProgram(program);gl.bindVertexArray(vao)
  }
  // Deep inside a dense haboob nothing far away shows. Leave out the sky and
  // the distant land there, which cost more than the dust in front of them.
  function buried(p){
   const v=frontView
   if(!v||v[0]<.98||v[17]>0||p.h>30||overhead.active)return false
   const depth=-(v[1]*v[4]+v[2]*v[5]),dense=.007+.02*v[7]
   return depth>40&&dense*Math.min(depth*1.3+120,240-depth)>2.2
  }
  function dayLight(){
   const day=config[174]+.42*config[245],dusk=config[179]
   return [.15+.85*day+.23*dusk,.235+.765*day+.05*dusk,.405+.595*day-.06*dusk]
  }
  function drawStorm(p,w,h){
   const storm=[[hurricane,cycloneView],[twister,funnelView],[haboob,frontView]].filter(([,view])=>view?.[0])
   if(!storm.length)return
   const id=s.eventStorm?'strikes':'storm'
   cost(id,()=>{for(const [pass,view] of storm){const seen=pass.draw(view,{axes:config.subarray(7,16),back:outward,lens:[p.fov*w/(2*h),p.fov/2],sun:config.subarray(171,174),
    ambient:dayLight(),
    w,h,target:overhead.active?page.live.fb:stage,level:earthBoot.state.level});if(seen)globalThis.eventAtlas?.drew(id,seen)}})
   gl.useProgram(program);gl.bindVertexArray(vao)
  }
  // Prepare the ground ahead of the camera between frames, so that the next
  // terrain refresh finds it ready. This is the one place that spends a
  // frame's spare time on work for later ones.
  const travel={x:0,y:0,h:0,t:0,east:0,north:0,rise:0,pace:0}
  // The browser shows a picture only once the frame's work is over. So the
  // spare work waits until this picture has been handed on.
  let waiting=null,after=null
  function surveyLater(...work){
   if(!after){
    after=new MessageChannel()
    after.port1.onmessage=()=>{const w=waiting;waiting=null;if(w&&!gl.isContextLost())surveyAhead(...w)}
    after.port1.unref?.()
   }
   if(!waiting)after.port2.postMessage(0)
   waiting=work
  }
  function surveyAhead(x,y,h,drawn,cost){
   const now=performance.now(),dt=(drawn-travel.t)/1000
   const dx=x-travel.x,dy=y-travel.y,dh=h-travel.h
   Object.assign(travel,{x,y,h,t:drawn})
   // Skip the first frame, a pause, and any jump across the map.
   if(!m.warmTerrain||dt<=0||dt>.25||Math.hypot(dx,dy,dh)>4000*dt)return
   const k=Math.min(1,dt*6)
   travel.east+=(dx/dt-travel.east)*k;travel.north+=(dy/dt-travel.north)*k;travel.rise+=(dh/dt-travel.rise)*k
   // A slower computer needs this most. Judge a busy frame by its own pace.
   const busy=cost>Math.max(7,1.4*travel.pace)
   travel.pace+=(Math.min(cost,40)-travel.pace)*.1
   // It is 2 ms at 60 frames a second and an eighth of a longer frame, so that
   // a slow computer also finishes before the camera arrives. Moving water
   // surveys its own samples from the same allowance. A busy frame has none.
   const spare=busy?0:Math.min(10,Math.max(2,125*dt))-waterTime,ahead=[travel.east,travel.north,travel.rise]
   // The engine knows when it needs the work. If that is not enough, a fast
   // flight takes up to a third of the frame, or an eighth when the frame is
   // full. Rows that are late cost far more than that, all in one frame.
   const room=Math.min(12,350*dt,Math.max(125*dt,750*dt-cost))
   let calls=0
   const near=(until,rate,limit)=>{
    for(let t=performance.now();t<until||48*calls<rate()&&t<limit;t=performance.now()){calls++;if(!(m.warmTerrain(48,...ahead)>0))return true}
   }
   // Keep a share for the far rings. The near ground can always use more.
   const done=near(now+.55*spare,()=>m.warmRate?.()*1.25*dt,now+.6*room)
   let rate=0,rows=0
   const from=performance.now(),until=Math.max(now+room,from+.4*room)
   for(let t=from;t<now+spare||rows<1.25*rate*dt&&t<until;t=performance.now()){rows++;if(!(rate=m.warmBands?.(...ahead)))break}
   if(!done)near(now+spare,()=>0,0)
  }
  return (w,h,p,x,y,layer,soil)=>{
   const began=performance.now()
   overhead.active=false
   if(gl.isContextLost())return false
   stage=upscaler?.begin(w,h)||null
   lookAside(p,w,h)
   if(tuning)gl.uniform4fv(tuning,p.tune||[0,0,0,0])
   if(bends)gl.uniform1f(bends,m.riversAge?.(-1)??0)
   if(regional)regional(waterLoc,chartHeight,x,y,p.h)
   // At touchdown the dust mask still needs the CPU hull silhouette.
   // The terrain editor can retain the same world-space terrain and
   // scenery buffers as free flight, even when hovering by the bank.
   // The height of the lens decides, as in the engine: it may be far from whoever it follows.
   const air=p.godSurvey||p.film&&!p.diveView||(p.walk&&config[2]>=210&&!p.mirror)||(!p.walk&&(p.body||0)===(globalThis.groundId||0)&&!p.tune&&!p.mirror&&config[22]>=39)
   const ground=!p.diveView&&(air||(p.walk&&config[2]<210&&config[16]!==2))
   const hardware=air?4:ground?2:1
   // Mesh generation in hardware mode has no per-pixel cost. Do not
   // shrink the framebuffer to compensate for a hydraulic mesh rebuild.
   const meter=!air&&ground&&m.flowTiles?.()&&(m.riverFronts?.()||m.lakeSize?.())
   const mark=meter?performance.now():0
   if(sea)m.waterChip(+waterChip.on)
   if(bodies)m.bodyChip(+bodyChip.on)
   held?.ready()
   globalThis.rainTrial?.begin()
   if(rainChip){m.rainChip(+(rainTrial.chip&&!p.diveView&&eyeDepth(p)<=0))}
   globalThis.dropPod?.choose()
   if(typeof costScope!=='undefined'&&costScope.on)costScope.render(m,w,h,hardware,nHull,config)
   else m.render(w,h,hardware,nHull)
   if(meter)hydraulicCPU+=Math.max(0,performance.now()-mark-4)
   const count=m.triangles()*3,first=m.first(),end=m.last()
   gl.viewport(0,0,w,h)
   if(ground?spans[4]>=0:!m.reused()){
    gl.activeTexture(gl.TEXTURE3)
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,512,512,gl.RED,gl.UNSIGNED_BYTE,cut)
   }
   gl.uniform2f(fieldPhase,x%1024,y%1024)
   if(swell&&!globalThis.groundId){
    swimmers(p,x,y)
    swell.draw({x,y,h:p.h,time:config[3],wind:globalThis.breeze?.leaves(p.weather[1],0,config[3])||[.83,.56,.4],rain:p.weather[1]})
   }
   gl.uniformMatrix3fv(axes,false,config.subarray(7,16));gl.uniformMatrix3fv(back,false,outward)
   gl.uniform3f(camera,x,y,config[123])
   if(p.walk&&avatar[0]===2){
    gl.uniform4f(truckFrame,Math.sin(avatar[5]),Math.cos(avatar[5]),avatar[6],avatar[7])
    gl.uniform3f(truckOffset,avatar[1],avatar[2],avatar[3]+1.89)
   }else gl.uniform3f(truckOffset,0,0,100)
   let shaded=0
   if(config[252]){
    const east=chartScale(p)
    for(let i=0;i<config[252];i++){
     const j=i*16,b=i*4
     titan[b]=(actors[j]-x)*east;titan[b+1]=actors[j+1]-y;titan[b+2]=actors[j+2]-config[123]
     titan[b+3]=((actors[j+4]%(2*Math.PI)+2*Math.PI)%(2*Math.PI))+16*actors[j+5]
     mists[i]=Math.max(1-smooth(0,1,actors[j+12]),giants.haze(p.h,Math.hypot(titan[b],titan[b+1]),clearAir(p)));sizes[i]=actors[j+3]
     if(lies[6*i])turns.set(lies.subarray(6*i+1,6*i+5),b);else turns.set([0,0,0,1],b)
     // The two nearest giants throw a shadow over the whole valley.
     const own=actors[j+5]>3?giants.shadow(i):null
     if(shaded<2&&!lies[6*i]&&(actors[j+5]<4||own)&&actors[j+8]<0&&config[174]>.12&&config[173]>.03&&Math.hypot(titan[b],titan[b+1])<9000){
      const yaw=actors[j+4],k=actors[j+3],feet=n=>[footing[i*4+n],footing[i*4+n+1]]
      const put=(n,a,l,z,w)=>shades.set([titan[b]+k*(Math.cos(yaw)*a-Math.sin(yaw)*l),titan[b+1]+k*(Math.sin(yaw)*a+Math.cos(yaw)*l),titan[b+2]+k*z,w],shaded*16+n*4)
      const [ra,rl]=feet(0),[la,ll]=feet(2)
      put(0,0,0,900,k);put(1,ra,rl,60,k);put(2,la,ll,60,k);put(3,0,0,0,0)
      if(own)own.forEach(([u,v,h,r],n)=>shades.set([(u-x)*east,v-y,h-config[123],r],shaded*16+4*(n?n-1:3)))
      shaded++
     }
    }
    gl.uniform4fv(giantLoc,titan);gl.bindBuffer(gl.UNIFORM_BUFFER,boneRoom);gl.bufferSubData(gl.UNIFORM_BUFFER,0,bones);gl.uniform1fv(mistLoc,mists);gl.uniform1fv(sizeLoc,sizes);gl.uniform4fv(turnLoc,turns)
    if(shaded)gl.uniform4fv(shadeLoc,shades)
   }
   gl.uniform1i(shadesLoc,shaded)
   if((shaded||shadedBefore)&&page)page.valid=false
   shadedBefore=shaded
   const changed=m.updateTracks(x,y)
   if(changed){
    gl.uniform3f(printLoc,m.trackOriginX(),m.trackOriginY(),changed)
    if(changed>0){
     gl.activeTexture(gl.TEXTURE6)
     gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,512,512,gl.RED,gl.UNSIGNED_BYTE,prints)
    }
   }
   boots?.(p,h,config[173])
   m.surfaceHorizon()
   gl.uniform4fv(horizon,skyline)
   gl.uniform4f(handoff,p.h,standing(p),handover(p,0,1),skyShare(p))
   gl.uniform1f(chartScaleLoc,chartScale(p))
   gl.uniform1f(clarity,clearAir(p))
   gl.uniform1f(rain,p.weather[1]);gl.uniform1f(airLayer,p.godSurvey||openSky(p)?-1:+(p.aerial!==false))
   gl.uniform3f(offworld,globalThis.groundId===1&&typeof regolith!=='undefined'&&regolith.moon?2:globalThis.groundId?1:0,openSky(p)?1:0,groundTone(p))
   if(globalThis.groundId===1&&typeof regolith!=='undefined')gl.uniform4fv(lunarChart,regolith.chart(p))
   if(pits){pitsMoved=pits.update(p,p.h*p.fov/h);pits.bind();gl.uniform4fv(pitGrid,pits.grid)}
   gl.uniform4f(caveLight,lamp[0],lamp[1],lamp[2],m.caveStrength())
   gl.uniform2f(immersion,p.diveView?-1:eyeDepth(p),config[3])
   gl.uniform3f(solarRay,config[171],config[172],config[173])
   const day=config[174]+.42*config[245],dusk=config[179]
   gl.uniform2f(slope,config[209],config[210])
   if(openSky(p)){skylight[0]=.13+.87*day;skylight[1]=.135+.865*day;skylight[2]=.16+.84*day}
   else{
   skylight[0]=.15+.85*day+.23*dusk;skylight[1]=.235+.765*day+.05*dusk;skylight[2]=.405+.595*day-.06*dusk
   }
   globalThis.skyMood?.shade(skylight)
   gl.uniform3fv(ambient,skylight)
   gl.uniform4fv(lightVectors,emitters)
   lamps.length=0
   const more=config[192]?Math.min(12,m.lampCount()):0
   for(let i=0;i<config[192]+more;i++){
    const from=i<config[192]?config:extraLamps,k=i<config[192]?193+4*i:4*(i-config[192]),j=i*4
    const l={x:from[k],y:from[k+1],z:from[k+2]+.67}
    lamps.push(l)
    lights[j]=l.x-x;lights[j+1]=l.y-y;lights[j+2]=l.z-config[123];lights[j+3]=Math.abs(from[k+3])
   }
   gl.uniform1i(nFire,lamps.length)
   if(lamps.length)gl.uniform4fv(hearth,lights)
   gl.uniform3f(depthLens,w,h,p.depthLens)
   if(p.depthLens){
    const [x,y,u,v]=fieldPhone.lensBox
    gl.uniform4f(lensBox,x,1-y-v,x+u,1-y)
   }
   gl.uniform2f(focal,2*h/(p.fov*w),2/p.fov)
   if(cityView){
    // Loading the city's pictures leaves another program running.
    if(cityView.prepare(x,y,config[123],p)&&page)page.valid=false
    gl.useProgram(program)
    cityFrameNow=cityView.near(x,y)?cityScene(p,x,y,w,h):null
    cityView.map()
    gl.uniform4f(cityFrame,x-metro.west,y-metro.south,metro.grade,cityFrameNow?1:0)
    gl.uniform1f(cityNight,cityFrameNow?.night||0)
    if(cityFrameNow)gl.uniform4fv(cityAge,metro.wear().subarray(4))
   }
   grownNow=stonesNow=null
   if(stones&&!p.diveView&&!globalThis.groundId){stonesNow=treeScene(p,x,y,w,h);gl.useProgram(program);gl.bindVertexArray(vao);gl.viewport(0,0,w,h)}
   if(grown&&!p.diveView&&!globalThis.groundId&&(p.body||0)===(globalThis.groundId||0)&&!m.interiorPass?.()){
    if(grown.tend(x,y,m.standReach(),!grown.stats.squares,p.h)&&page)page.valid=false
    if(stones?.tend(x,y,m.standReach(),!stones.stats.squares)&&page)page.valid=false
    grownNow=treeScene(p,x,y,w,h);gl.useProgram(program);gl.bindVertexArray(vao);gl.viewport(0,0,w,h)
   }
   crops=null
   if(planted&&!globalThis.groundId&&!(p.body||0)&&!m.interiorPass?.()&&p.h<120&&!p.mapPose){
    if(planted.tend(x,y,p.time,!planted.tiles.size,p.diveView)){crops={...treeScene(p,x,y,w,h),dive:p.diveView,rows:h};if(page)page.valid=false}
    gl.useProgram(program);gl.bindVertexArray(vao);gl.viewport(0,0,w,h)
   }
   markSoil=!!soil
   if(markSoil){
    gl.enable(gl.STENCIL_TEST)
    gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE)
    markLand(false)
   }
   if(ground){
    if(spans[8]>=0||farSpans?.some((v,i)=>i>3&&i<2*extra&&!(i&1)&&v>=0))picked=-1
    if(closeGround?.(p,x,y,chartScale(p),w,h,earthBoot.state.level)&&page)page.valid=false
    overheadPage(w,h,p)
    drawGround(x,y,count,w,h,air,chartScale(p),soil,p)
    part('sky',()=>drawClouds(p,w,h))
    part('rain',()=>drawRain(p,w,h))
    part('puffs',()=>drawMist(layer,p,overhead.active?overhead.width:w,overhead.active?overhead.height:h))
    part('dust',()=>drawDust(p,x,y,w,h))
    part('storm',()=>drawStorm(p,overhead.active?overhead.width:w,overhead.active?overhead.height:h))
    part('blast',()=>drawBlasts(p,x,y,overhead.active?overhead.width:w,overhead.active?overhead.height:h))
    if(overhead.active)finishPage()
    finishLook(p,w,h)
    const shown=conclude()
    if(rainChip)m.rainChip(0)
    globalThis.rainTrial?.end()
    const drawn=performance.now()
    surveyLater(x,y,p.h,drawn,drawn-began)
    return shown
   }
   if(page)page.valid=false
   gl.uniform2f(cutOrigin,x-Math.floor(config[0]),y-Math.floor(config[1]))
   const saved=m.reused(),split=m.stillEnd(),blocks=m.blockEnd()
   shade(x,y,p,chartScale(p),null,false)
   gl.uniform1i(shocksLoc,0)
   gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,immediate)
   if(count*16>allocated){
    allocated=Math.ceil(count*16/1048576)*1048576
    gl.bufferData(gl.ARRAY_BUFFER,allocated,gl.DYNAMIC_DRAW)
    gl.bufferSubData(gl.ARRAY_BUFFER,0,new Uint8Array(m.memory.buffer,m.geometry(),count*16))
   }else gl.bufferSubData(gl.ARRAY_BUFFER,saved*16,new Uint8Array(m.memory.buffer,m.geometry()+saved*16,(count-saved)*16))
   const paint=()=>{
    gl.bindFramebuffer(gl.FRAMEBUFFER,stage)
    clearScene()
    drawCity();drawTrees()
    gl.bindVertexArray(vao)
    gl.uniform1i(terrain,0);gl.drawArrays(gl.TRIANGLES,0,first)
    if(markSoil)markLand(true)
    gl.uniform1i(terrain,1);gl.drawArrays(gl.TRIANGLES,first,end-first)
    if(markSoil)markLand(false)
    gl.uniform1i(terrain,2);gl.drawArrays(gl.TRIANGLES,end,blocks-end)
    gl.uniform1i(terrain,0);gl.drawArrays(gl.TRIANGLES,blocks,split-blocks)
   }
   paint()
   drawCarried()
   gl.uniform1i(terrain,0)
   drawBodies();hangFirst(p,w,h);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,immediate)
   if(m.waveVertices()||(config[134]===6&&!funnelView?.[0]||config[134]===5&&!frontView||config[134]===9&&!cycloneView)||config[252]){gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
   moving(split,count-split,split)
   if(m.waveVertices()||(config[134]===6&&!funnelView?.[0]||config[134]===5&&!frontView||config[134]===9&&!cycloneView)||config[252])gl.disable(gl.BLEND)
   drawHeld(p,x,y,w,h)
   part('sea',()=>drawSea())
   paintSoil(soil)
   if(!outlineTree(x,y,w,h))silhouette(x,y,w,h,1,null)
   part('sky',()=>drawClouds(p,w,h))
   part('rain',()=>drawRain(p,w,h))
   part('puffs',()=>drawMist(layer,p,w,h))
   part('dust',()=>drawDust(p,x,y,w,h))
   part('storm',()=>drawStorm(p,w,h))
   part('blast',()=>drawBlasts(p,x,y,w,h))
   finishLook(p,w,h)
   const shown=conclude()
   if(rainChip)m.rainChip(0)
   globalThis.rainTrial?.end()
   return shown
  }
 }
 // Colour of the soil a blast throws up, and of the air around it.
 function blastEarth(q){
  const [f,ar,ag,ab,dr,dg,db]=new Float32Array(m.memory.buffer,m.blastAir(q.x+1.6*q.r,q.y),7)
  // Grass and leaves burn off. What flies is the earth under them.
  // Nothing grows on another world, so the dust has the colour of the ground.
  const bare=globalThis.groundId?0:Math.min(1,Math.max(0,(dg-.9*dr)/(.1*dr+.001)))*.85,light=.35+.65*(dr+dg+db)/3
  return {dust:[.72,.58,.45].map((v,i)=>v*light*bare+[dr,dg,db][i]*(1-bare)),haze:[ar,ag,ab],air:-Math.log(1-Math.min(.6,f))/1000}
 }
 // The dust front as it is drawn. It rises when a storm begins and only ever
 // moves on. Late in its path, or when the forecast drops it early, it lifts
 // into clouds that fade while they drift away.
 let front=null
 function dustFront(p,x,y,grade){
  if(!m.dustFront)return
  if(p.noClouds&&!p.godSurvey||p.mapPose||(p.mirror||p.tune)&&!p.godSurvey){m.dustFront(0,0,0,0,0,0,0,0);return}
  const wall=config[135],u=config[136],v=config[137],dir=config[138]
  const moved=front&&(Math.abs(wall-front.wall)>70||Math.hypot(u-front.u,v-front.v)>150||Math.abs(Math.sin((dir-front.dir)/2))>.1)
  if(grade&&(!front||moved))front={rise:0,fade:0,time:p.time,shelter:indoors?1:0}
  if(!front){m.dustFront(0,0,0,0,0,0,0,0);return}
  const dt=Math.min(.25,Math.max(0,p.time-front.time))
  front.time=p.time
  if(grade)Object.assign(front,{wall,u,v,dir,power:(grade-1)*.25})
  else front.wall-=dt*(4+7*front.power)
  front.rise=Math.min(1,front.rise+dt/3.5)
  front.fade=grade?Math.max(0,front.fade-dt/3):front.fade+dt/20
  const spent=Math.max(front.fade,haboobPath.spent(front.wall))
  if(spent>=1){if(!grade)front=null;m.dustFront(0,0,0,0,0,0,0,0);return}
  // Under a roof the dust stays outside.
  const roof=indoors||!!p.walk&&p.h<4&&m.ceiling(x,y,config[21]+(p.jump||0)+.4)<config[21]+p.h+14
  front.shelter+=((roof?1:0)-front.shelter)*(1-Math.exp(-dt*2.5))
  // From God mode the ground stays readable through a thinner storm. Farther
  // out it thickens again, or it would be lost against the ground.
  m.dustFront(front.u,front.v,front.wall,front.dir,front.power,smooth(0,1,front.rise)*(p.godSurvey?.3+.65*smooth(500,3500,p.h):1),front.shelter,spent)
 }
 // The atmosphere is transparent. Composite after opaque objects while
 // their depth is still available, before the HUD and mobile blit.
 function softwareSoil(pen,layer,w,h,bits){
  const mask=new Path2D()
  for(let y=0,k=0;y<h;y++){
   let start=-1
   for(let x=0;x<w;x++,k++){
    if(bits[k>>>5]&(1<<(k&31))){
     if(start<0)start=x
    }else if(start>=0){
     mask.rect(start,y,x-start,1);start=-1
    }
   }
   if(start>=0)mask.rect(start,y,w-start,1)
  }
  pen.save();pen.clip(mask)
  pen.drawImage(layer,0,0,w,h);pen.restore()
 }
 // Far to near: painted sheets, and loose puffs that each know their own
 // distance. The hardware renderer lays all the puffs down in one go.
 function mistOrder(sheets,loose,once){
  const puffs=[].concat(...loose.filter(Boolean)),order=[]
  sheets.sort((a,b)=>a.inverse-b.inverse)
  let rest=puffs
  for(const sheet of sheets){
   if(!once&&rest.length){
    const near=[],behind=[]
    for(const v of rest)(v[0]*sheet.inverse>1?behind:near).push(v)
    if(behind.length)order.push({puffs:behind})
    rest=near
   }
   order.push(sheet)
  }
  if(rest.length)order.push({puffs:rest})
  return order
 }
 function softwareMist(m,pen,layer,w,h,wide){
  if(Array.isArray(layer)){for(const cloud of layer)softwareMist(m,pen,cloud,w,h,wide);return}
  const depth=new Float32Array(m.memory.buffer,m.eventDepth(),w*h)
  if(layer.puffs){
   const sheet=softPuffs.paint(depth,w,h,layer.puffs,wide)
   if(sheet)pen.drawImage(sheet,0,0,2*sheet.width,2*sheet.height)
   return
  }
  const mask=new Path2D()
  // Clip spans, not individual puffs. Nearby branches, roofs and tools
  // occlude the whole effect at the same depth used by the GPU.
  for(let y=0;y<h;y+=2){
   let first=-1
   for(let x=0;x<w;x+=2){
    if(depth[y*w+x]<=layer.inverse){
     if(first<0)first=x
    }else if(first>=0){
     mask.rect(first,y,x-first,2);first=-1
    }
   }
   if(first>=0)mask.rect(first,y,w-first,2)
  }
  pen.save();pen.clip(mask)
  pen.drawImage(layer.canvas,0,0,w,h);pen.restore()
 }
 function createScreen(){
  screen=document.createElement('canvas');screen.id='alpine';canvas.before(screen)
  screen.hidden=true
 }
 function fallback(){
  const old=screen
  old.remove();createScreen()
  old.width=old.height=1
  image=null
  pen=screen.getContext('2d',{alpha:false});renderer=null
  globalThis.upscale?.lost()
 }
 async function init(){
  const bundle=await earthBoot.setup()
  m=bundle.m;nHull=bundle.nHull
  globalThis.dropPod?.attach(m,nHull)
  m.enableWalkTrees()
  config=new Float32Array(m.memory.buffer,m.config(),256)
  companions.attach(m)
  globalThis.holidays?.attach(m)
  if(typeof spawnLife!=='undefined')spawnLife.attach(m)
  if(typeof trail!=='undefined')trail.attach(m,config)
  if(typeof fieldcraft!=='undefined')fieldcraft.attach(m,config)
  earthBoot.show(95,'Restoring your world','Terrain edits · Buildings · Water')
  await earthBoot.delay()
  if(globalThis.worldContent?.roads&&!globalThis.groundId){
   earthBoot.show(95,'Preparing highways','Grading roads and surveying crossings')
   highways.install(m,await earthBoot.download('interstates.bin'))
   await earthBoot.delay()
  }
  forge.attach(m)
  m.liveFlow?.(1)
  m.paintedEggs?.(+!!globalThis.paintedEggs)
  m.cragLand?.(+(globalThis.playerSettings?.get('cragLines')!=='off'))
  if(typeof liveWorld!=='undefined')liveWorld.attach(m)
  if(typeof giants!=='undefined')giants.attach(m,config)
  if(typeof fortress!=='undefined')fortress.attach(m)
  earthBoot.show(97,'Starting the renderer','Preparing the first view')
  await earthBoot.delay()
  createScreen()
  try{if(earthBoot.state.surface!=='cpu')renderer=setupGPU(screen)}catch(error){console.warn('Surface renderer',error)}
  if(!renderer)fallback()
  else screen.addEventListener('webglcontextlost',e=>{
   e.preventDefault()
   if(screen!==e.target)return
   fallback();earthBoot.state.switched=true
   if(typeof started!=='undefined'&&started&&paused)draw()
  })
  earthBoot.finish()
 }
 // Reuse the exact surface triangles in the globe pass. Above the
 // overlap, ask WASM for the rig alone without rebuilding ground tiles.
 let latestTitan
 function titanRange(){
  const n=m.titanLimit()-m.titanFirst()
  return n?new Uint8Array(m.memory.buffer,m.geometry()+16*m.titanFirst(),16*n):null
 }
 function flightGiants(p,w,h){
  if(!m||p.body||p.mirror||typeof giants==='undefined'||p.h>=giants.whole||p.h<=1280)return
  if(p.h<3600)return latestTitan
  const [x,y]=local(p)
  config.set([x,y,p.h,engineClock(p.time),p.weather[1],p.weather[0],p.fov,...p.basis.flat(),0])
  config[20]=1;config[21]=height(p);config[241]=x-config[0];config[242]=y-config[1]
  giants.frame(p,x,y)
  if(!config[252])return
  config.set([1,...p.sun,smooth(-.096,.122,p.sun[2]),0,...unit([p.sun[0],p.sun[1],Math.max(.11,p.sun[2])]),0],170)
  m.chartScale(Math.max(.175,Math.cos(p.lat))/Math.cos(HOME_LAT))
  m.prepareFrame(w,h,3,0)
  m.visualPass(3) // for the ship's guns. `distantGiants` draws what is seen.
 }
 // The Titans the ground can't show, because they are too far or it isn't drawn:
 // from any height, until they are too small. scene.js keeps their pictures.
 function distantGiants(p,ratio,keep,drop){
  if(!m?.titanApart||p.body||globalThis.groundId||p.mirror||p.tune||s.trip||typeof giants==='undefined'||p.h<3600&&(p.h<2000||!(beyond(p)>.5)))return []
  const [x,y]=local(p)
  if(p.h>=giants.whole&&p.h<giants.farthest(p.fov)){
   config.set([x,y,p.h,engineClock(p.time),p.weather[1],p.weather[0],p.fov,...p.basis.flat(),0])
   config[20]=1;config[21]=height(p);config[241]=x-config[0];config[242]=y-config[1]
   if(p.h<giants.ceiling)giants.frame(p,x,y)
   config.set([1,...p.sun,smooth(-.096,.122,p.sun[2]),0,...unit([p.sun[0],p.sun[1],Math.max(.11,p.sun[2])]),0],170)
   m.prepareFrame(64,64,3,0)
  }
  return giants.afar(p,x,y,ratio,keep,drop)
 }
 // Borrow the actual scenery contacts, including the smaller stones of a
 // cluster. The WASM buffer is scratch space also used by timber and tools.
 let steps
 function steppingStones(x,y){
  const terrain=stoneContacts(x,y),props=globalThis.fieldItems?.solids
  if(!props?.length)return terrain
  const all=terrain.concat(props);all.rocks=terrain.rocks
  return all
 }
 function stoneContacts(x,y){
  const stamp=m.contactStamp()
  if(steps&&steps.stamp===stamp&&Math.hypot(steps.x-x,steps.y-y)<4)return steps.items
  const items=[],v=new Float32Array(m.memory.buffer,m.contactSites(x,y))
  for(let i=1;i<=8*v[0];i+=8)if(v[i]>0)
   items.push({stump:v[i]===1,rock:v[i]===2||v[i]===3,x:v[i+3],y:v[i+4],z:v[i+5],h:v[i+6],r:v[i+7]})
  // Only stones a person can get on top of. Taller ones stay walls.
  items.rocks=items.filter(o=>o.rock&&o.h<=2.05)
  steps={x,y,stamp,items}
  return items
 }
 // Probe the same floor used by walking, including rooms below roofs.
 function treadHeight(x,y,base){
  const reach=base+1.025
  let z
  if(typeof forge!=='undefined'&&forge.cavity?.(x,y)){
   // A wall beside the boot has no tread. Keep the sole on this floor.
   z=m.rockStep(x,y,base,1.025)
   if(z>reach)z=base
  }else if(m.modified(Math.floor(x),Math.floor(y))||m.frameAt(x,y))z=m.footing(x,y,reach)
  else{
   z=walkingGround(x,y)
   // An uncut cave has a floor of its own far below the land. Never lift
   // a boot toward the hillside overhead, or into the wall of the cave.
   if(z>reach&&underground({feet:base},...local(s))){
    z=m.footing(x,y,reach)
    if(z>reach)z=base
   }
  }
  return typeof fieldcraft!=='undefined'&&fieldcraft.timberFloor?fieldcraft.timberFloor(x,y,z,base+.46,true):z
 }
 // Find a discrete lip with room for a sole beyond it. Sample the next
 // level relative to its own floor so a second rung is actually reachable.
 function treadEdge(x,y,dx,dy,base,reach){
  const floor=d=>treadHeight(x+d*dx,y+d*dy,base)
  let lo=0,hi=.24,z=floor(hi)
  if(Math.abs(z-base)<=.075){lo=hi;hi=.46;z=floor(hi)}
  if(reach&&Math.abs(z-base)<=.075){lo=hi;hi=.54;z=floor(hi)}
  if(Math.abs(z-base)<=.075)return
  for(let i=0;i<5;i++){
   const mid=(lo+hi)*.5
   if(Math.abs(floor(mid)-base)>.065)hi=mid
   else lo=mid
  }
  const top=floor(hi)
  if(top>=base-.65&&top<=base+1.03&&Math.abs(top-floor(lo))>.055&&Math.abs(floor(hi+.12)-top)<.04)
   return {x:x+dx*hi,y:y+dy*hi,z:top,dx,dy}
 }
 // Whether the land rose or fell this much without an edge over the last
 // stretch. On a steep hillside a runner gains as much in one tick as a riser
 // is high, but bit by bit.
 function evenSlope(x,y,dx,dy,far,rise){
  const land=d=>m.elevation(x-d*dx,y-d*dy)
  let lo=0,hi=far,a=land(0),b=land(far)
  if(Math.abs(a-b-rise)>.03)return false
  for(let i=0;i<4&&Math.abs(b-a)>.055;i++){
   const mid=(lo+hi)/2,z=land(mid)
   if(Math.abs(z-a)>Math.abs(b-z)){hi=mid;b=z}else{lo=mid;a=z}
  }
  return Math.abs(b-a)<=.055
 }
 // Plan one swing at a time on the fixed walk tick. A runner can pass
 // one intermediate support, but collision still visits every riser.
 function walkTread(q,state,base,rise){
  if(!m||q.body!==(globalThis.groundId||0)||!Number.isFinite(base))return
  const [x,y]=local(q),speed=Math.hypot(q.east,q.north)
  if(speed<.08)return state?.plant&&Math.abs(base-state.plant.z)<.03?state:null
  const dx=q.east/speed,dy=q.north/speed
  if(state&&state.dx*dx+state.dy*dy<.8)state=null
  let {plant,back,next,via}=state||{}
  const distance=t=>(x-t.x)*dx+(y-t.y)*dy
  const matches=t=>t&&Math.abs(t.z-base)<.025
  const side=()=>plant?-plant.k:Math.cos(q.stride)>=0?1:-1
  const passing=matches(via)
  if(passing&&speed>=3.5&&Math.abs(treadHeight(next.x+.1*dx,next.y+.1*dy,base)-next.z)<.03)return state
  if(passing||Math.abs(rise)>.075&&rise>=-.65&&rise<=1.03&&(speed<4||!evenSlope(x,y,dx,dy,hillStride(speed*DT,rise),rise))){
   const k=side()
   back=plant
   plant=passing?via:matches(next)&&Math.abs(distance(next))<speed*DT+.02?
    next:{x:x-dx*speed*DT*.5,y:y-dy*speed*DT*.5,z:base,k,dx,dy}
   back??={x:plant.x-.32*dx,y:plant.y-.32*dy,z:base-rise,k:-k,dx,dy}
   next=via=null
  }else if(plant&&(!matches(plant)||distance(plant)>.57))plant=back=next=via=null
  const check=via||next
  if(check&&distance(check)<.02&&(!via||speed>=3.5)&&Math.abs(treadHeight(check.x+.1*dx,check.y+.1*dy,base)-check.z)<.03)return state
  next=treadEdge(x,y,dx,dy,base,!!plant)
  via=null
  if(next){
   next.k=side()
   if(!plant)next.runIn=Math.min(.42,-distance(next))
   // Only bound across a regular flight. Commit at takeoff, with a
   // lower speed to cancel the skip when braking on the middle tread.
   if(plant&&speed>=3.9){
    const second=treadEdge(next.x,next.y,dx,dy,next.z,true)
    if(second&&Math.abs(distance(plant)+distance(second)-2*distance(next))<.085&&
       Math.abs((second.z-next.z)-(next.z-base))<.055&&
       Math.abs(second.z-base)<=1.01&&distance(plant)-distance(second)<=1.05){
     via=next;next=second;next.k=via.k;next.bound=true
    }
   }
  }
  if(plant||next)return {plant,back,next,via,dx,dy}
 }
 // Store the centre of the sole on the tread, not the ankle. In stance
 // its world position stays fixed. The swing clears the lip before landing.
 function stairPose(p,pose,x,y,base,eye,rx,ry,fx,fy,third){
  const {plant,back,next,via,dx,dy}=p.tread
  const along=t=>(x-t.x)*dx+(y-t.y)*dy
  const place=t=>{
   // Project the stance across the step. Keep a narrower stance when
   // strafing so a boot stays on its rung through a sideways turn.
   const width=t.k*(third?.125:.169)*(t.dy*rx-t.dx*ry)
   const depth=.135+t.k*.065*(t.dx*rx+t.dy*ry)
   const e=t.x-x+depth*t.dx+width*t.dy,n=t.y-y+depth*t.dy-width*t.dx
   return [rx*e+ry*n,fx*e+fy*n-.066,t.z-eye+.108]
  }
  function apply(k,point,w){
   const j=k<0?4:7
   for(let i=0;i<3;i++)pose[j+i]=mix(pose[j+i],point[i],w)
  }
  const w=plant?next?1:smooth(.57,.26,along(plant)):smooth(-.44,-.22,along(next))
  const k=plant?-plant.k:next.k
  const span=plant&&next?along(plant)-along(next):next?.runIn
  const t=sat(next?1+along(next)/span:along(plant)/.34)
  // During a running bound the rear foot leaves the lower step early.
  // Use the same release position as the next swing's starting point.
  function trailing(foot,landing,phase){
   const point=place(foot)
   if(!landing.bound)return point
   const release=smooth(.22,.97,phase)
   const target=place({...landing,k:foot.k,x:landing.x-.34*dx,y:landing.y-.34*dy})
   target[2]+=Math.max(.1,(foot.z-landing.z)*.54+.05)
   return point.map((v,i)=>mix(v,target[i],release))
  }
  if(plant)apply(plant.k,via?trailing(plant,next,t):place(plant),w)
  else apply(-k,place({...next,x:next.x-.32*dx,y:next.y-.32*dy,z:base,k:-k}),w)
  const from=back?trailing(back,plant,1):[k*(third?.125:.169),-.12,base-eye+.108]
  const to=next?place(next):[k*(third?.125:.169),-.055,plant.z-eye+.108]
  // Step out past a descending lip before lowering the heel. On ascent
  // clear the riser first. Both curves follow travel, even when reversing.
  const down=to[2]<from[2]-.04
  const swing=down?smooth(0,.73,t):smooth(.17,.96,t)
  const lift=down?smooth(.16,1,t):smooth(0,.83,t)
  apply(k,[mix(from[0],to[0],swing),mix(from[1],to[1],swing),
   mix(from[2],to[2],lift)+(via?.17:down?.085:.12)*Math.sin(Math.PI*t)],w)
  if(plant){
   const rest=smooth(1,.04,Math.hypot(s.east,s.north))
   if(rest)apply(k,place({...plant,k}),w*rest)
  }
  // The damped lens trails the steps. Bring the hips with the lower
  // ankle so neither leg stretches to reach a descending tread.
  const hips=Math.min(pose[6],pose[9])+1.72-p.crouch-.108
  pose[3]=mix(pose[3],hips,w)
 }
 // ---- Footholds ----
 // Where the ground has an edge, a boot is no longer carried along by the
 // stride alone. As it leaves the ground it looks for a place where the whole
 // sole can stand, short of the edge or on top of it, lifts before the toe
 // reaches the edge, and comes down once the heel has cleared the last one.
 // While it carries weight it stays exactly there. On even ground there is no
 // plan at all and footwork() places the boots.
 const soleAt=[[-.14,-.055],[-.14,.055],[.03,-.065],[.03,.065],[.20,-.05],[.20,.05]]
 // What a boot can stand on: ground, builds, logs, stumps, loose things, and
 // rocks in the shape they are drawn in.
 function standable(x,y,base,stones){
  let z=treadHeight(x,y,base)
  for(const o of stones){
   if(o.rock){z=stoneTop([o],x,y,z);continue}
   const d=Math.hypot(x-o.x,y-o.y)
   if(d>=o.r||o.z>base+.55||o.z+o.h<base-.45)continue
   z=Math.max(z,o.z+o.h*(o.stump?1:Math.sqrt(1-d*d/(o.r*o.r))))
  }
  return z
 }
 function footfalls(q,plan,base,dt){
  if(!m||(q.body||0)!==(globalThis.groundId||0)||!Number.isFinite(base))return null
  const [x,y]=local(q),speed=Math.hypot(q.east,q.north),third=!!q.third
  const face=q.yaw-(third&&q.walkOrbit||0)+(q.hips||0),fx=Math.sin(face),fy=Math.cos(face),rx=fy,ry=-fx
  // Nobody picks each foothold at a run. The stride flows over the ground, and
  // settleBoots() takes the boots from one to the other.
  if(speed>(plan?.active?5.4:4.8))return null
  const idle=speed<.15,dx=idle?plan?.dx??fx:q.east/speed,dy=idle?plan?.dy??fy:q.north/speed
  const phase=q.stride||0,span=bootReach(q,speed,third),beat=footCadence({...q,v:speed}),pace=speed/Math.max(.1,beat)
  const duck=(q.crouch||0)/crouchDrop,width=bootWidth(q,speed,third)+.05*duck
  let stones
  const floor=(a,b)=>standable(a,b,base,stones??=steppingStones(x,y).filter(o=>Math.hypot(o.x-x,o.y-y)<o.r*1.5+3))
  // The ground under a whole sole: its highest point and how badly it lies.
  const sole=(a,b)=>{
   const z=soleAt.map(([f,r])=>floor(a+f*fx+r*rx,b+f*fy+r*ry))
   const heel=(z[0]+z[1])/2,mid=(z[2]+z[3])/2,toe=(z[4]+z[5])/2
   const pitch=Math.abs(toe-heel)*.8,bend=Math.abs(mid-mix(heel,toe,.5)),roll=Math.max(Math.abs(z[0]-z[1]),Math.abs(z[2]-z[3]),Math.abs(z[4]-z[5]))
   return {z:Math.max(...z),bad:Math.max(0,pitch-.11)+Math.max(0,bend-.03)*2+Math.max(0,roll-.05)}
  }
  // On an even slope the sole tilts with it and lies on the ground.
  const hold=(a,b)=>{const z=floor(a,b);return {x:a,y:b,z:soleTilt(floor,a,b,fx,fy,rx,ry,z)?z:sole(a,b).z}}
  // The spot nearest to a,b that carries the whole sole, along the way.
  function foothold(a,b,side){
   const best=spotNear(a,b,side)
   return {...hold(best.x,best.y),moved:best.moved}
  }
  function spotNear(a,b,side){
   let best
   for(const w of side?[0,.07,-.07,.14,-.14]:[0])for(let i=0;i<13;i++){
    const o=(i&1?1:-1)*.05*Math.ceil(i/2),u=a+o*dx+w*rx,v=b+o*dy+w*ry,s=sole(u,v)
    let cost=Math.abs(o)*(o>0?1.6:1)+1.2*Math.abs(w)+7*s.bad
    // Leave the shin some room in front of a face.
    if(cost<(best?.cost??1e9)&&floor(u+(o>=0?.27:.3)*dx,v+.28*dy)>s.z+.14)cost+=.09
    if(cost<(best?.cost??1e9))best={x:u,y:v,z:s.z,cost,moved:Math.abs(o)+Math.abs(w)}
    if(!i&&!w&&cost<.01)return best
   }
   return best
  }
  const natural=(k,b)=>{
   const side=k*width,go=b.fore*span,[u,v]=footWay(q,speed,dx,dy)
   return [x+rx*side-.01*fx+go*u,y+ry*side-.01*fy+go*v]
  }
  // The lie of the land from one spot to another, a height every few
  // centimetres, without its edges: a hillside counts, a dug step does not.
  // One long stride on the Moon climbs four metres of a hill, and the body
  // climbs them with it. Only what sticks out of this is stepped over.
  function lie(a,b,c,d){
   const far=Math.hypot(c-a,d-b),n=Math.max(1,Math.ceil(far/.08)),z=[],to=[0]
   for(let i=0;i<=n;i++)z.push(m.elevation(a+(c-a)*i/n,b+(d-b)*i/n))
   const grade=i=>z[i+1]-z[i]
   let edges=0,steep=0
   for(let i=0;i<n;i++){
    // Steeper than the land on both sides of it. One that only bends is a hill.
    const step=grade(i),before=grade(i?i-1:Math.min(1,n-1)),after=grade(i<n-1?i+1:Math.max(0,n-2))
    const edge=n>1&&Math.min((step-before)*Math.sign(step),(step-after)*Math.sign(step))>.045
    if(edge)edges++
    else steep=Math.max(steep,Math.abs(step)*n/Math.max(.08,far))
    to.push(to[i]+(edge?(before+after)/2:step))
   }
   return {far,edges,steep,z:z[0],at(t){const u=sat(t)*n,i=Math.min(n-1,Math.floor(u));return z[0]+mix(to[i],to[i+1],u-i)}}
  }
  // Read the ground between two holds once and shape the swing after it. All
  // its heights are above the lie of the land.
  function route(f){
   const {from,to}=f,gx=to.x-from.x,gy=to.y-from.y,far=Math.hypot(gx,gy)
   const land=f.land=lie(from.x,from.y,to.x,to.y)
   const z0=f.z0=from.z-land.at(0),z1=f.z1=to.z-land.at(1),g0=(from.g??from.z)-land.at(0)
   let high=Math.max(z0,z1),first=1,last=0,rough=0,things=land.edges
   if(far>.03){
    const ux=gx/far,uy=gy/far,ahead=fx*ux+fy*uy,front=ahead>-.3?.20:.14,rear=ahead>-.3?.14:.20
    for(let d=-rear;d<=far+front;d+=.06)for(const w of [-.06,.06]){
     const a=from.x+d*ux-w*uy,b=from.y+d*uy+w*ux,top=floor(a,b),own=m.elevation(a,b)
     // Beside the line the ground may lie higher or lower. That is no edge.
     const z=things?top-land.at(d/far)-(d<0?own-land.z:0)*!land.edges:top-own
     if(top-own>.04)things++
     if(z>z0+.045)first=Math.min(first,(d-front)/far)
     if(z>z1+.045)last=Math.max(last,(d+rear)/far)
     high=Math.max(high,z)
     rough=Math.max(rough,Math.abs(z-mix(g0,z1,d/far)))
    }
   }
   // On a hillside too steep to walk upright there is nothing to plan.
   f.bare=!things||land.steep>1.2
   first=sat(first-.04);last=sat(last+.03)
   const climb=high-z0,drop=high-z1
   f.high=high;f.flat=rough<.055
   // Up before the toe gets there, down once the heel is past.
   const up=climb>.045?.2+.34*sat(climb/.35):.5,down=drop>.045?1-(.2+.2*sat(drop/.35)):.5
   const r=stepShare(first),s=stepShare(last)
   f.start=climb>.045?Math.max(0,Math.min(up,(up-r)/Math.max(.05,1-r))):0
   f.end=drop>.045?Math.max(f.start+.25,Math.min(1,f.start+(down-f.start)/Math.max(.05,s))):1
   f.lift=climb>.045?Math.max(up,f.start+(f.end-f.start)*r):.5
   f.fall=drop>.045?Math.min(.86,Math.max(down*.8,f.start+(f.end-f.start)*s)):Math.max(.5,f.lift)
   if(f.fall<f.lift)f.fall=f.lift=(f.fall+f.lift)/2
   f.clear=f.flat?0:.05
  }
  function swing(f,w,free){
   const {from,to}=f,g=share((w-f.start)/(f.end-f.start)),top=f.high+f.clear
   const z=w<f.lift?mix(f.z0,top,smooth(0,f.lift,w)):mix(top,f.z1,smooth(f.fall,1,w))
   const bump=(f.flat?.17:.04)*Math.sin(Math.PI*w)
   const at=[mix(from.x,to.x,g)+f.off[0],mix(from.y,to.y,g)+f.off[1],z+bump+f.off[2]]
   // No farther from the hip than a leg reaches.
   if(!free){
    const e=at[0]-x,n=at[1]-y,go=e*dx+n*dy,over=go-Math.max(-.56,Math.min(.58,go))
    at[0]-=over*dx;at[1]-=over*dy
   }
   const gx=to.x-from.x,gy=to.y-from.y,l=gx*gx+gy*gy
   at[2]+=f.land.at(l>1e-4?((at[0]-from.x)*gx+(at[1]-from.y)*gy)/l:1)
   return at
  }
 // A kerb, a stair or a cut block with nothing lying on it is a tread, and
  // walkTread() has its own plan for those.
  function onTread(f){
   const far=Math.hypot(f.to.x-f.from.x,f.to.y-f.from.y)
   if(far<.05)return false
   for(let d=0;d<=far+.25;d+=.12){const a=f.from.x+d*dx,c=f.from.y+d*dy;if(Math.abs(floor(a,c)-treadHeight(a,c,base))>.02)return false}
   for(let d=0;d<far+.35;d+=.2)if(treadEdge(f.from.x+d*dx,f.from.y+d*dy,dx,dy,treadHeight(f.from.x+d*dx,f.from.y+d*dy,base),true))return true
   return false
  }
  function begin(f,from,to,u){
   const now={from,to,u,at:from,off:[0,0,0],aim:[to.x,to.y]}
   route(now);return now
  }
  const old=plan
  plan??={feet:[null,null],down:[true,true],pos:[null,null],checked:[0,0],prev:null,cur:null}
  plan.was=plan.pos;plan.pos=[null,null];plan.dx=dx;plan.dy=dy
  // A slope carries the hips and the boots along, up or down. Only what is
  // left of a movement after that is held back.
  const slope=(a,b,c,d)=>{const z=m.elevation(c,d)-m.elevation(a,b);return Math.abs(z)<2.2*Math.hypot(c-a,d-b)+.002?z:0}
  if(plan.x!=null&&plan.line!=null)plan.line+=slope(plan.x,plan.y,x,y)
  plan.x=x;plan.y=y
  let next=null,active=false
  for(const i of [0,1]){
   const k=i?1:-1,b=bootStep(phase+(k>0?0:Math.PI),span,pace),spot=natural(k,b);(plan.spot??=[])[i]=spot
   let f=plan.feet[i]
   if(idle){
    // Come to rest on something that holds the whole sole, and try only once
    // from one place: the best spot may be a good way off.
    const tried=plan.tried??=[null,null],again=!tried[i]||Math.hypot(tried[i][0]-x,tried[i][1]-y)>.05
    const rest=[x+rx*k*width-.01*fx,y+ry*k*width-.01*fy],at=f?.down?f:null
    if(f?.loose||f&&!f.down&&f.timed==null){f=begin(f,{x:f.at.x,y:f.at.y,z:f.at.z},foothold(...rest,true),0);f.timed=0;tried[i]=[x,y]}
    if(!f){
     const s=plan.rested===undefined||Math.hypot(plan.rested[0]-x,plan.rested[1]-y)>.02?sole(...rest):null
     if(s&&(s.bad>.02||Math.abs(s.z-base)>.05)){f=begin(null,hold(...spot),foothold(...rest,true),0);f.timed=0;tried[i]=[x,y]}
    }else if(at&&again&&(Math.hypot(at.x-rest[0],at.y-rest[1])>.24||sole(at.x,at.y).z-at.z<.001&&sole(at.x,at.y).bad>.08)&&!(plan.feet[1-i]?.timed>=0)){
     f=begin(f,{x:at.x,y:at.y,z:at.z},foothold(...rest,true),0);f.timed=0;tried[i]=[x,y]
    }
   }else if((plan.tried=null,b.down)){
    // A walker who slows down keeps each boot on the ground for longer. One
    // that had only just left goes back, one in full swing carries on.
    if(f?.loose)f=null
    else if(f&&!f.down&&f.timed==null&&!(f.w>=.7))f=f.w<.12?{...f.at,down:true,at:f.at,off:[0,0,0]}:f
    else if(f&&!f.down&&f.timed==null){
     // Landed. From here it stays where it is.
     const gap=f.at?[f.at.x-f.to.x,f.at.y-f.to.y,f.at.z-f.to.z]:[0,0,0]
     f=f.plain&&f.flat?null:{...f.to,down:true,at:f.at,off:gap}
    }
   }else{
    const reach=landsAhead(b.turn,span,pace)
    const a=x+rx*k*width-.01*fx+reach*dx,c=y+ry*k*width-.01*fy+reach*dy
    if(!f){
     // Look as the boot leaves the ground, and once more on the way. A long
     // stride, in low gravity or at a run, only plans its last few metres.
     const look=reach>1.7?1:2
     if(reach<2.6&&reach>.8&&plan.checked[i]<look){
      plan.checked[i]=look
      const from=hold(...spot),to=foothold(a,c)
      from.g=from.z;if(b.turn>.12)from.z+=.18*b.lift*smooth(.1,2.2,speed)
      const t=begin(null,from,to,b.turn)
      if(!t.bare&&(!t.flat||to.moved)&&!onTread(t))f=t
     }
    }else if((f.down||f.timed!=null||f.loose)&&reach>=2.6){
     // Too far yet to choose a spot. Go along with the stride.
     if(!f.loose)f={loose:true,down:false,at:f.at,off:null,w:0}
     plan.checked[i]=0
    }else if(f.down||f.timed!=null||f.loose){
     const from={x:f.at.x,y:f.at.y,z:f.at.z}
     f=begin(f,from,foothold(a,c),b.turn)
     // Back on open ground the stride has its own spot.
     if(f.bare)f=begin(f,from,hold(a,c),b.turn)
     plan.checked[i]=1
     if(!f.flat&&onTread(f))return null
    }else if(b.turn<.88&&!f.loose&&Math.hypot(a-f.aim[0],c-f.aim[1])>.05){
     // Speed or direction changed: land somewhere else, without a jerk.
     const w=Math.max(f.w||0,sat((b.turn-f.u)/(1-f.u))),before=[f.at.x,f.at.y,f.at.z]
     f.aim=[a,c];f.to=foothold(a,c);route(f)
     if(f.bare){f.to=hold(a,c);route(f)}
     f.off=[0,0,0]
     const after=swing(f,w,true)
     for(const j of [0,1,2])f.off[j]=before[j]-after[j]
    }
    if(f&&!f.loose&&(f.plain===undefined||!f.down))f.plain=Math.hypot(f.to.x-a,f.to.y-c)<.03
   }
   plan.down[i]=b.down;if(b.down)plan.checked[i]=0
   if(f?.loose){
    // The gap to the stride closes on the way.
    const own=[...spot,sole(...spot).z+.18*b.lift*smooth(.1,2.2,speed)],last=[f.at.x,f.at.y,f.at.z]
    f.off??=last.map((v,j)=>v-own[j])
    for(const j of [0,1,2]){f.off[j]*=Math.exp(-dt*9);own[j]+=f.off[j]}
    f.at={x:own[0],y:own[1],z:own[2]};plan.pos[i]=own;active=true
    if(Math.hypot(...f.off)<.012)f=null
   }else if(f){
    active=true
    const fade=Math.exp(-dt*(f.down?22:12))
    for(const j of [0,1,2])f.off[j]*=fade
    let at
    if(f.down)at=[f.x+f.off[0],f.y+f.off[1],f.z+f.off[2]]
    else{
     let w
     if(f.timed!=null){f.timed+=dt/(.34+.3*Math.min(.5,f.high-Math.min(f.z0,f.z1)));w=Math.min(1,f.timed)}
     else w=b.down?f.w:Math.max(f.w||0,sat((b.turn-f.u)/(1-f.u)))
     at=swing(f,w);f.w=w
     if(w>=1&&f.timed!=null)f={...f.to,down:true,off:[0,0,0]}
    }
    // Whatever happens, a sole never enters what it passes over. A boot that
    // is still too low waits in front of it and goes up first.
    const last=f.at
    if(last&&!f.down){
     // The leg takes the boot along as the hips rise.
     if(plan.line!=null)at[2]=Math.max(at[2],plan.line+.79-Math.sqrt(Math.max(.04,.7-(last.x-x)**2-(last.y-y)**2)))
     const e=at[0]-last.x,n=at[1]-last.y,far=Math.hypot(e,n),most=(2.6*speed+4)*dt
     if(far>most){at[0]=last.x+e*most/far;at[1]=last.y+n*most/far}
     let need=sole(at[0],at[1]).z,low=last.z+slope(last.x,last.y,at[0],at[1])
     if(need>low+.03&&Math.hypot(last.x-x,last.y-y)<.72){at[0]=last.x;at[1]=last.y;at[2]=Math.max(at[2],need+.02);need=sole(at[0],at[1]).z;low=last.z}
     at[2]=Math.max(need,Math.min(low+7*dt,Math.max(low-6*dt,at[2])))
    }else at[2]=Math.max(at[2],f.z??f.to.z)
    // Over a falling hillside it comes down with the land.
    if(!f.down&&f.land&&!f.land.edges&&f.land.steep>.2)at[2]=Math.max(sole(at[0],at[1]).z,Math.min(at[2],m.elevation(at[0],at[1])+Math.max(f.high,f.z0)+.2))
    f.at={x:at[0],y:at[1],z:at[2]};plan.pos[i]=at
    if(f.down){
     if(plan.cur?.id!==f.id||!f.id){f.id??=plan.count=(plan.count||0)+1;plan.prev=plan.cur;plan.cur={x:f.x,y:f.y,z:f.z,id:f.id}}
     // Too far behind to stand on: let it go with the next stride.
     if(Math.hypot(f.x-x,f.y-y)>.95||(f.x-x)*dx+(f.y-y)*dy<0&&Math.hypot(f.x-x,f.y-y,f.z-base-.87)>1.35)f=null
    }else if(!next||f.w>next.turn)next={...f.to,turn:f.w}
   }
   if(!idle&&(!f||f.loose)){
    const left=b.down?0:landsAhead(b.turn,span,pace)
    if(b.down){if(!plan.free?.[i]){(plan.free??=[])[i]=true;plan.prev=plan.cur;plan.cur=hold(...spot)}}
    else{(plan.free??=[])[i]=false;if(!next||b.turn>next.turn)next={x:x+left*dx,y:y+left*dy,turn:b.turn}}
   }
   plan.feet[i]=f
  }
  if(idle)plan.rested=[x,y];else plan.rested=undefined
  // The line the hips follow. It waits for the leading boot, rises over it as
  // the leg straightens, and sinks early toward a lower hold.
  let line=base
  // Not over before the hips are level again.
  const planned=active
  active||=plan.line!=null&&Math.abs(plan.line-base)>.008
  if(planned){
   const along=t=>(t.x-x)*dx+(t.y-y)*dy
   if(idle){
    const z=plan.pos.map((t,i)=>t?t[2]:base)
    line=Math.min(base,Math.min(...z)+.04)
   }else{
    let a=plan.cur,b=next
    if(b&&b.z===undefined)b.z=floor(b.x,b.y)
    if(a&&along(a)>0){b=a;a=plan.prev}
    // Nothing known behind yet: the body stands on what is under it.
    if(b&&along(b)>.05)a??={x:x-.3*dx,y:y-.3*dy,z:floor(x-.3*dx,y-.3*dy)}
    if(a&&b&&along(b)>along(a)+.05){
     const t=-along(a)/(along(b)-along(a))
     // Over the lie of the land, like the boots.
     const land=lie(a.x,a.y,b.x,b.y),p=a.z-land.at(0),q=b.z-land.at(1)
     line=land.at(t)+mix(p,q,q>p?smooth(.3,1,t):smooth(0,.85,t))
    }else line=(b||a||{z:base}).z
   }
   // A leg bends but does not stretch. Bend the rear knee in time for a boot
   // that is on its way down to a lower hold.
   for(const f of plan.feet.map((f,i)=>f?.loose?null:f||!idle&&plan.free?.[i]&&{x:plan.spot[i][0],y:plan.spot[i][1],z:floor(...plan.spot[i]),down:true}))if(f){
    const t=f.down?f:f.to,ahead=(t.x-x)*dx+(t.y-y)*dy
    const far=f.down?Math.hypot(t.x-x,t.y-y):Math.min(.4,Math.hypot(t.x-x,t.y-y))
    const most=t.z+.108+Math.sqrt(Math.max(.09,.73-far*far))-.87+.10*smooth(.1,.4,-ahead)
    if(most<line)line=f.down?most:mix(line,most,smooth(.2,.95,f.w||0))
   }
   // The seat stays above what the body is still coming off.
   if(line<base-.3)line=Math.max(line,Math.max(floor(x-.08*dx,y-.08*dy),floor(x-.26*dx,y-.26*dy))-.47)
   line=Math.max(base-1.1,Math.min(base+.7,line))
  }
  // Hips have weight: they follow that line without a jerk.
  plan.line??=base;plan.speed??=0
  const rate=20,gap=plan.line-line,pull=plan.speed+rate*gap,decay=Math.exp(-rate*dt)
  plan.speed=(plan.speed-rate*pull*dt)*decay
  line+=(gap+pull*dt)*decay
  plan.line=line;plan.active=active
  if(!active&&!old)return null
  plan.idleFor=active?0:(plan.idleFor||0)+dt
  return plan.idleFor>.4?null:plan
 }
 // Where both boots are right now, on the chart, for a move that takes them
 // over from the stride.
 function bootsNow(q,plan){
  const [x,y]=local(q),speed=Math.hypot(q.east,q.north),third=!!q.third,base=height(q)
  const face=q.yaw-(third&&q.walkOrbit||0)+(q.hips||0),fx=Math.sin(face),fy=Math.cos(face)
  const dx=speed>.01?q.east/speed:fx,dy=speed>.01?q.north/speed:fy,span=bootReach(q,speed,third),pace=speed/Math.max(.1,footCadence({...q,v:speed}))
  return [0,1].map(i=>{
   const t=plan?.active&&plan.pos[i]
   if(t)return [...t]
   const k=i?1:-1,b=bootStep((q.stride||0)+(k>0?0:Math.PI),span,pace),side=k*bootWidth(q,speed,third),go=b.fore*span,[u,v]=footWay(q,speed,dx,dy)
   return [x+fy*side-.01*fx+go*u,y-fx*side-.01*fy+go*v,base+(q.jump||0)+.18*b.lift*smooth(.1,2.2,speed)]
  })
 }
 // A climb has just set both boots down. They stay there until they step.
 function landedAt(q,spots){
  const base=height(q)
  return {feet:spots.map(([x,y,z],i)=>({x,y,z:Math.max(base-.1,Math.min(z,base+.1)),down:true,off:[0,0,0],at:{x,y,z},id:i+1})),
   down:[true,true],pos:spots,checked:[0,0],prev:null,cur:null,count:2,line:base,speed:0,active:true}
 }
 // How much of its way a boot has covered after this much of the swing. The
 // body keeps moving, so the boot never stops at either end.
 const share=t=>{t=sat(t);return mix(t,t*t*(3-2*t),.5)}
 // The other way round.
 function stepShare(part){
  let lo=0,hi=1
  for(let i=0;i<12;i++){const t=(lo+hi)/2;if(share(t)<part)lo=t;else hi=t}
  return hi
 }
 // Render-only targets. Travel speed, collision response and aim are still
 // governed by the walk tick. Use the interpolated eye before the chase offset.
 // Somebody who walks on a Titan, in its hand or anywhere up there that isn't a
 // wall. Its skin is their ground then, and each boot finds its own spot on it.
 const onTitan=()=>typeof giants!=='undefined'&&s.climb&&!s.climb.mount&&!(s.climb.up>0)&&!(s.climb.road&&!(Math.hypot(s.climb.plane?.[3],s.climb.plane?.[4])<.8))
 // The way the feet swing, as long as they reach: it grows with the first step.
 function footWay(q,speed,dx,dy){
  const go=smooth(.1,.9,speed)
  return !q.climb&&q.going||[dx*go,dy*go]
 }
 function footwork(p,third,speed,facing){
  const [x,y]=local(p),aloft=onTitan(),base=aloft?s.feet:height(p),eye=base+p.h
  const [rx,ry]=facing==null?p.basis[0]:[Math.cos(facing),-Math.sin(facing)],fx=-ry,fy=rx
  const dx=speed>.01?s.east/speed:fx,dy=speed>.01?s.north/speed:fy
  const across=dx*rx+dy*ry,along=dx*fx+dy*fy
  // The hips turn toward the way they go, and boots and knees with them.
  const hips=s.climb?0:s.hips||0,ch=Math.cos(hips),sh=Math.sin(hips),lx=fx*ch+rx*sh,ly=fy*ch+ry*sh,kx=rx*ch-fx*sh,ky=ry*ch-fy*sh
  const sideways=sidestep(s),ahead=Math.abs(across*sh+along*ch)
  const phase=s.stride||0,[goE,goN]=footWay(s,speed,dx,dy),goR=goE*rx+goN*ry,goF=goE*fx+goN*fy,raise=smooth(.1,2.2,speed),sprint=third?smooth(6,11,speed):0
  // A floating stride lifts both boots off the ground and opens the legs.
  const lope=footLope(s,speed,phase),span=bootReach(s,speed,third)
  const pivot=third&&facing!=null&&s.orbitReturn?Math.min(1,Math.abs(s.walkOrbit)*2):0
  const stones=aloft||(p.body||0)!==(globalThis.groundId||0)?[]:steppingStones(x,y)
  function floor(e,n){
   if(aloft){const z=giants.palm(x+e,y+n);return z>base-1.2?Math.max(base-.5,Math.min(base+.5,z+.03)):base-.05}
   if((p.body||0)!==(globalThis.groundId||0))return height(p,e,n)
   return stoneTop(stones.rocks,x+e,y+n,treadHeight(x+e,y+n,base))
  }
  // Read the grade along travel, including strafing and backing downhill.
  // A second long beat makes successive weight transfers a little uneven.
  const grade=speed>5?(floor(-dx,-dy)-floor(dx,dy))*.5:0
  const run=smooth(5,12,speed)*smooth(.055,.36,grade)
  const lean=run*(.048*Math.cos(phase)+.017*Math.sin(.57*phase))
  const pose=[1,along*lean,-across*lean,0]
  // Metres of ground under the boots for each radian of the stride.
  const pace=speed/Math.max(.1,footCadence({...s,v:speed}))
  let support=Infinity,sag=0
  const soles=[]
  // A crouch sets the boots wider, and one ahead of the other at rest.
  const duck=(p.crouch||0)/crouchDrop,still=duck*smooth(1.6,.1,speed),width=bootWidth(s,speed,third)+.05*duck+.03*still
  for(const k of [-1,1]){
   // Unweight each boot in turn while pivoting into the first stride.
   const step=pivot?Math.max(0,k*Math.sign(s.walkOrbit)*Math.sin(s.orbitReturn*2*Math.PI))*pivot:0
   const boot=bootStep(phase+(k>0?0:Math.PI),span,pace),swing=boot.fore*span,lift=Math.max(step*.72,boot.lift*raise)
   const side=k*width*ch+swing*goR,fore=(third?-.01:-.027)-k*width*sh+swing*goF-k*.09*still
   const e=rx*side+fx*fore,n=ry*side+fy*fore
   // Plant heel and toe on their own tread. Lift the swinging leg early
   // enough to clear a narrow step at speed, without snapping up the hips.
   const under=floor(e,n),toe=floor(e+.17*lx,n+.17*ly),sole=soleTilt(floor,e,n,lx,ly,kx,ky,under)
   // On an even slope the whole sole lies on the ground.
   let z=sole?mix(under,Math.max(under,toe),lift):Math.max(under,toe)
   if(lift>0){
    const lead=Math.min(.65,speed*.065)
    z=Math.max(z,mix(z,floor(e+lead*dx,n+lead*dy),lift))
   }
   for(const o of stones){
    if(o.rock)continue // already part of the floor
    const u=o.x-x-e,v=o.y-y-n
    const lead=Math.min(.66,speed*.07)*lift
    const t=Math.max(0,Math.min(lead,u*dx+v*dy))
    const d=Math.hypot(u-t*dx,v-t*dy)
    const r=o.r+.085
    if(d>=r||o.z>base+.55||o.z+o.h<base-.45)continue
    const cap=o.stump?1-smooth(o.r,r,d):Math.sqrt(1-d*d/(r*r))
    z=Math.max(z,o.z+o.h*cap)
   }
   const rise=Math.max(-.24,Math.min(.8,z-base))
   support=Math.min(support,rise)
   // Knees give so that the lower boot reaches the ground too.
   sag=Math.min(sag,Math.min(0,rise+.05)*(1-lift))
   // At a run the heel folds up behind and the stride opens out.
   const fold=sprint*boot.lift*sat(.5-boot.fore),kick=1.6*fold*fold*(1-.6*sat(rise/.6))
   const flat=1-lift
   soles.push(...sole?[sole[0]*flat,sole[1]*flat]:[0,0])
   // A sidestep skims the ground.
   const back=.09*kick*sprint*ahead
   pose.push(side-back*across,fore-back*along,base-eye+.111+rise+(.18-.13*sat(rise/.6))*(1-.6*sideways)*lift+.24*kick+(boot.down?0:lope*Math.min(1,lift*3)))
  }
  const offset=1.72-p.crouch-p.h
  pose[3]=Math.min(.39,Math.max(0,support)*.72+sag+offset*(offset<0?1:.6)+lope)
  if(p.tread){stairPose(p,pose,x,y,base,eye,rx,ry,fx,fy,third);soles.fill(0)}
  if(p.steps){
   // Planned boots. The others keep to the stride.
   for(const i of [0,1]){
    const t=p.steps.feet[i]
    if(!t)continue
    const e=t[0]-x,n=t[1]-y
    // A floating stride lifts them like any other.
    const b=bootStep(phase+(i?0:Math.PI),span,pace)
    pose[4+3*i]=rx*e+ry*n;pose[5+3*i]=fx*e+fy*n;pose[6+3*i]=t[2]-eye+.111+lope*Math.min(1,b.lift*3)
    const under=floor(e,n),lie=1-smooth(.01,.16,t[2]-under),tilt=lie>0&&soleTilt(floor,e,n,lx,ly,kx,ky,under)
    soles[2*i]=tilt?tilt[0]*lie:0;soles[2*i+1]=tilt?tilt[1]*lie:0
   }
   pose.hips=hips
   pose[3]=Math.min(.39,p.steps.line+1.72-p.crouch-eye+lope)
   hangBoots(pose)
  }
  pose.soles=soles;pose.hips=hips
  // The lowest a boot can be at a spot beside the body.
  pose.floor=(side,fore)=>floor(rx*side+fx*fore,ry*side+fy*fore)-eye+.111
  return pose
 }
 // How the ground lies under one boot: rise per metre toward the toe and
 // toward the right. An edge, a log or a kerb is no slope, and gives null.
 function soleTilt(floor,e,n,fx,fy,rx,ry,z){
  const at=(a,b)=>floor(e+a*fx+b*rx,n+a*fy+b*ry)
  const toe=at(.15,0),heel=at(-.11,0),left=at(0,-.09),right=at(0,.09)
  const pitch=(toe-heel)/.26,roll=(right-left)/.18
  if(Math.abs(pitch)>1.1||Math.abs(roll)>1.1||Math.abs((toe-z)/.15-(z-heel)/.11)>.45||Math.abs(left+right-2*z)>.05)return null
  return [Math.max(-.7,Math.min(.7,pitch)),Math.max(-.5,Math.min(.5,roll))]
 }
 const poseSize=80
 // The lens behind somebody on a Titan. Its skin is all ridges and pads, so
 // nothing here follows it directly: the length of the arm, how high the lens
 // passes over what lies below it, and the eye itself all move softly.
 let palmLens=null
 function overPalm(p,palm,f,u,boom){
  const [x,y]=local(p),feet=s.feet??0,step=giants.footing()
  const arm=share=>add(mul(f,-2.4*boom*share),u,.55*boom*share)
  // How far the lens has to rise there: over the highest skin around it.
  const over=share=>{
   const at=arm(share);let top=-Infinity
   for(const [a,b] of [[0,0],[1.5,0],[-1.5,0],[0,1.5],[0,-1.5]])top=Math.max(top,palm(x+at[0]+a,y+at[1]+b))
   return top+1.3-feet-1.7-at[2]
  }
  // With a wall close behind, the lens comes nearer instead of going over it.
  let free=.16;for(let v=.28;v<=1.001;v+=.12){if(over(v)>2.6)break;free=v}
  const a=palmLens,dt=a?p.time-a.t:-1,road=step==null
  if(!(dt>=0&&dt<.3)||a.road!==road)palmLens={t:p.time,road,share:free,lift:Math.max(0,Math.min(4,over(free))),step,sink:0,go:[0,0,0]}
  else if(dt>0){
   a.t=p.time
   const soft=(i,from,to,rate)=>{const gap=from-to,pull=a.go[i]+rate*gap,fade=Math.exp(-rate*dt);a.go[i]=(a.go[i]-rate*pull*dt)*fade;return to+(gap+pull*dt)*fade}
   a.share=soft(0,a.share,free,free<a.share?6:2.5)
   a.lift=soft(1,a.lift,Math.max(0,Math.min(4,over(a.share))),5)
   if(!road){a.step=soft(2,a.step,step,9);a.sink=1.5*Math.tanh((a.step-step)/1.5)}
  }
  const {share,lift,sink}=palmLens,off=arm(share);off[2]+=lift+sink
  // Never into the skin, however fast somebody runs up a pad.
  off[2]=Math.max(off[2],Math.min(palm(x+off[0],y+off[1])+.45-feet-1.7,off[2]+4))
  return mul(off,Math.max(.15,giants.clear(off)))
 }
 // One camera and pose for both the Earth scene and the other worlds.
 // The engine keeps time in single precision. Hours of play, a fast
 // flight or a friend's clock can carry the game clock past the point
 // where one frame is too small to count, and then every animal stops.
 // Hand it a clock that starts again every 64 territory rounds (240 s
 // each). Everyone in a crew gets the same start from the same clock.
 let clockStart=0
 function engineClock(time){
  time=globalThis.livingClock?.at(time)??time
  m.outOfTime?.(+!!globalThis.livingClock?.away)
  const span=64*240
  const start=Number.isFinite(time)?Math.floor(time/span)*span:0
  if(start!==clockStart&&m.clockBase){clockStart=start;m.clockBase(start)}
  return time-clockStart
 }
 // The body friends see is always the whole one, also in first person.
 function pilotPose(p){
  avatar??=new Float32Array(m.memory.buffer,m.playerPose(),poseSize)
  avatar.fill(0)
  if(!p.walk||p.mirror)return
  const hop=s.exitHop
  const blend=hop?1:s.exitTime!=null?1-smooth(0,.37,s.time-s.exitTime):0
  const chase=p.crewBody||(p.buildThird??s.third)
  const third=(chase||blend>.01)&&(p.crewBody||!s.scoped)
  const [r,u,f]=p.basis
  const speed=Math.hypot(s.east,s.north)
  const boom=chase?chaseDistance(s,true):3.75
  if(s.skydive){
   const d=s.skydive,k=smooth(0,1,d.inflation)
   const [x,y]=local(p),[a,b]=local(d)
   const load=d.load*(typeof motionFx!=='undefined'&&motionFx.steady?.12:1)
   const air=smooth(0,.52,d.time)*(1-k)
   const off=third?add(mul(f,-boom-1.15-5.6*k),u,-.37+1.74*k):null
   return {off,speed,fly:0,drop:{k,load,air,bank:d.bank,dx:a-x,dy:b-y,z:d.floor}}
  }
  const release=s.gliding?smooth(0,.72,s.glideAge||0):0
  // Between worlds nothing below shows the speed. The body alone has to
  // say it, stretched out along the line of sight toward the destination.
  const cruise=s.trip?.suit?smooth(0,.09,s.trip.time/s.trip.duration)*smooth(1,.95,s.trip.time/s.trip.duration):0
  // A slow rise stays upright. A fast climb stretches out like a dive.
  const fly=third&&!s.riding&&s.wings&&!s.swim?Math.max(cruise,smooth(9,23,Math.max(speed,-s.jv,s.jv-25))*smooth(.45,3,s.jump)*(1-release)):0
  // A game that looks on from above keeps the player in the middle.
  const beside=chase&&!p.crewBody&&globalThis.games?.centred?0:1
  let off=third?mul(add(add(mul(f,-boom-fly*.52),r,.64*beside+fly*.11),u,(.36-fly*.12)*beside),chase?1:blend):null
  // On the hand of a Titan the ground is a landscape of its own. From farther
  // back you see which part of it you are on. The lens stays above it.
  const palm=off&&chase&&!p.crewBody&&s.climb&&!s.climb.mount&&typeof giants!=='undefined'?giants.palm:null
  if(palm){
   off=overPalm(p,palm,f,u,boom)
  }else palmLens=null
  if(s.rover?.sub){
   if(off){
    off=add(mul(f,-boom-3.8),u,.78)
    off[2]=Math.min(off[2],s.rover.depth-.15)
   }
   return {off,rover:true}
  }
  if(s.rover){
   const lens=!p.crewBody&&globalThis.mounts?.lens(p,config[21]+p.h)
   if(lens)return {off:lens,rover:true,lens:true}
   if(off){
    off=add(mul(f,-(boom+5.2+Math.min(1.6,s.v*.022))),u,.6)
    // A sinking vehicle takes the lens under with it.
    const sink=s.rover.sink||0
    if(sink>1.7)off[2]=mix(off[2],Math.min(off[2],sink-2.24),smooth(1.7,2.5,sink))
   }else{
    // Rotate the driver's eye with the sprung body. Keep the same
    // chassis origin as the chase camera, even on a steep cross-slope.
    const {heading,pitch,roll}=s.rover
    const z=1.89/Math.hypot(pitch,roll,1),a=Math.sin(heading),b=Math.cos(heading)
    off=[-z*(a*pitch+b*roll),-z*(b*pitch-a*roll),z-1.89]
   }
   return {off,rover:true}
  }
  if(off&&s.riding){
   const pull=Math.max(boom,Math.min(s.riding.animal.home?26:8.6,3.9+s.riding.scale*(s.riding.animal.home?2.2:1.16))+boom-3.75)
   off=add(add(mul(f,-pull),r,.59),u,s.riding.animal.home?.35*s.riding.scale:.22)
  }else if(hop&&off){
   // Frame the rim beneath the helmet during the step over. Keep the
   // lens still as the astronaut sits and the pressure seal closes.
   const close=Math.max(hop.door||0,hop.seat||0,hop.brace||0)
   off=add(mul(f,-3.75+.56*close),u,.45-.99*close+.83*(hop.seat||0))
  }else if(off&&chase&&p.buildBack>boom)off=add(off,f,boom-p.buildBack)
  if(off&&p.sitting){
   // Center the seated silhouette above the controls. Pan with the
   // camera while the pilot remains attached to the slat.
   const k=p.sitting.camera
   off=add(mul(f,-boom),add(mul(r,.64-.53*k),u,.36-.91*k))
   if(!s.third)off=mul(off,k)
  }
  const driven=!p.crewBody&&globalThis.mounts?.driving
  if(driven)off=mounts.lens(p,config[21]+p.h)
  const grounded=!hop&&!s.riding&&!s.wings&&!s.swim&&!s.gliding&&!s.falling&&(!s.climb||onTitan())&&s.jump<=0&&!p.sitting
  const facing=grounded&&third&&s.walkOrbit?s.yaw-s.walkOrbit:null
  const hold=(s.scramble||s.lower)&&!hop?grips(p,third):null
  const boots=hold?hold.boots:grounded?footwork(p,third,speed,facing):null
  const turn=hold?hold.turn:facing==null?0:facing-p.yaw
  const rise=chase&&third&&!p.crewBody&&!driven?steady(p,hold||s.climb?null:boots,speed):0
  settleBoots(p,boots,(p.crewBody?'crew':'own')+third,hold?'climb':s.climb?'titan':p.tread?'tread':p.steps?'steps':'stride',p.tread?.via?11:p.tread?4.8:4)
  return {driven,rise,hop,speed,fly,cruise,pitch:p.pitch,off,sitting:p.sitting,useReach:p.useReach,useHand:p.useHand,boots,hold,turn,crouch:(p.crouch||0)/crouchDrop}
 }
 // The stride, planned footholds, stairs and climbs each say where the boots
 // and the hips are. When another of them takes over, or one changes its mind,
 // a boot goes on the way it was moving and the gap closes within a tenth of a
 // second or two. So no boot ever jumps.
 const bootTracks=new Map()
 function settleBoots(p,pose,who,source,knees){
  if(!pose){bootTracks.delete(who);return}
  const a=bootTracks.get(who),dt=a?p.time-a.time:-1
  if(!(dt>=0&&dt<.12)||p.body!==a.body){
   bootTracks.set(who,{time:p.time,body:p.body,source,at:pose.slice(3,10),hips:pose[3],go:Array(7).fill(0),gap:Array(7).fill(0),over:[0,0]});return
  }
  if(dt>1e-5){
   for(const [from,to] of [[0,1],[1,4],[4,7]]){
    let usual=0,off=0
    for(let i=from;i<to;i++){usual+=a.go[i]**2;off+=(pose[3+i]-a.at[i]-a.go[i]*dt)**2}
    // Treads move the boots quickly on purpose. Only a leap is a new plan.
    const slack=source==='tread'?.32:from?.06:.02
    const jumped=Math.sqrt(off)>(source===a.source?slack+.7*Math.sqrt(usual)*dt:.015)
    for(let i=from;i<to;i++){
     const step=pose[3+i]-a.at[i]
     if(jumped)a.gap[i]+=a.go[i]*dt-step;else a.go[i]=step/dt
     // One that is too low rises faster than the others sink or slide.
     const left=a.gap[i]*Math.exp(-dt*(a.gap[i]<0&&(i===3||i===6)?26:15))
     a.gap[i]=Math.sign(left)*Math.max(0,Math.abs(left)-.9*dt)
     a.at[i]=pose[3+i]
    }
   }
   // Hips sink and rise no faster than the knees bend: metres per second.
   const most=knees*dt,hips=pose[3]+a.gap[0]
   if(source!=='climb')a.gap[0]=Math.max(a.hips-most,Math.min(a.hips+most,hips))-pose[3]
   a.time=p.time;a.source=source;a.hips=pose[3]+a.gap[0]
  }
  for(let i=0;i<7;i++)pose[3+i]+=a.gap[i]
  // On its way from one spot to another a boot goes over a rock.
  if(pose.floor)for(const [i,j] of [[0,4],[1,7]]){
   const busy=a.gap[j-3]||a.gap[j-2]||a.gap[j-1]
   const need=busy?Math.max(0,Math.min(.5,pose.floor(pose[j],pose[j+1])-pose[j+2])):0
   if(dt>1e-5)a.over[i]=Math.max(a.over[i]-5*dt,Math.min(need,a.over[i]+16*dt))
   pose[j+2]+=a.over[i]
  }
  if(source==='stride'||source==='steps')partBoots(pose)
  if(source!=='climb')hangBoots(pose,source==='tread'?1.2:1.03)
 }
 // Boots that pass side by side keep a hand's width between the legs, also while
 // the hips turn round in mid stride. One far ahead of the other needs no room.
 function partBoots(pose){
  const c=Math.cos(pose.hips||0),n=Math.sin(pose.hips||0),x=pose[7]-pose[4],y=pose[8]-pose[5]
  const push=.5*Math.max(0,.2-(x*c-y*n)-.9*Math.max(0,Math.abs(x*n+y*c)-.12))
  if(push){pose[4]-=push*c;pose[5]+=push*n;pose[7]+=push*c;pose[8]-=push*n}
 }
 // A leg bends, it never stretches. A boot out of reach hangs from the hips,
 // and one lifted up to the chest brings them along.
 function hangBoots(pose,reach=1.03){
  pose[3]=Math.max(pose[3],Math.max(pose[6],pose[9])+.38)
  for(const j of [4,7]){
   const k=j>4?.125:-.125,hip=k*Math.cos(pose.hips||0),fore=-.08-k*Math.sin(pose.hips||0)
   const wide=Math.hypot(pose[j]-hip,pose[j+1]-fore),flat=Math.min(.85,wide)
   if(wide>flat){pose[j]=hip+(pose[j]-hip)*flat/wide;pose[j+1]=fore+(pose[j+1]-fore)*flat/wide}
   pose[j+2]=Math.max(pose[j+2],pose[3]-.82-Math.sqrt(reach-flat*flat))
  }
 }
 // Hold the lens and the hips to the even line over a flight of steps.
 // Changing from one pair of steps to the next moves that line a little, so
 // the difference is measured on the spot and fades out.
 let lensGap,hipGap,arm,lift,onSteps=null,onFloor=0,steadied=-9,lensRise=0,hipDrop=0,stance=0,steadyAt=[0,0]
 function steady(p,pose,speed){
  lensGap??=gapFader(9);hipGap??=gapFader(16)
  const now=p.time,dt=now-steadied,[x,y]=local(p),floor=height(p),eye=floor+p.h
  const stand=1.72-(p.crouch||0),raw=pose?.[3]||0
  const line=(t,floor)=>{
   if(!t)return [eye,eye+raw]
   const l=stairLine(t,x,y,speed,floor)
   return [l.eye+stand,l.hips+stand]
  }
  const fresh=!(dt>=0&&dt<.3)||Math.hypot(x-steadyAt[0],y-steadyAt[1])>4
  if(fresh){lensGap.clear();hipGap.clear();onSteps=p.tread}
  const to=line(p.tread,floor)
  if(p.tread!==onSteps){
   const from=line(onSteps,onFloor)
   lensGap.shift(from[0]-to[0]);hipGap.shift(from[1]-to[1])
   onSteps=p.tread
  }
  onFloor=floor
  if(fresh||dt>.0005){
   lensRise=to[0]+lensGap.step(Math.max(0,Math.min(.3,dt||0)))-eye
   hipDrop=to[1]+hipGap.step(Math.max(0,Math.min(.3,dt||0)))-eye
   // A boot that finds a higher spot lifts the hips over a few frames.
   stance=fresh?hipDrop-lensRise:mix(stance,hipDrop-lensRise,1-Math.exp(-dt*22))
   steadied=now;steadyAt=[x,y]
  }
  // A leg can bend as far as it likes but never stretch.
  if(pose)pose[3]=Math.min(stance+lensRise,raw+.05)
  return lensRise
 }
 // Planted hands and boots, turned from the direction of the climb into the
 // axes the rig uses. They stay put in the world as the lens moves past.
 function grips(p,third){
  const a=globalThis.parkour?.limbs(s)
  if(!a)return null
  const [x,y]=local(p),[u,v]=local(s),dx=Math.sin(a.turn),dy=Math.cos(a.turn)
  const go=(x-u)*dx+(y-v)*dy,rise=height(p)+p.h-height(s)-(s.jump||0)-1.72
  const face=third?a.turn:p.yaw,c=Math.cos(a.turn-face),n=Math.sin(a.turn-face)
  const turn=([along,side,up])=>[side*c+(along-go)*n,(along-go)*c-side*n,up-rise]
  return {turn:third?Math.atan2(Math.sin(a.turn-p.yaw),Math.cos(a.turn-p.yaw)):0,t:a.t,lean:a.lean,sink:a.sink,
   boots:[1,0,0,0,...a.boots.flatMap(turn)],hands:a.hands.flatMap(h=>[...turn([h[0],h[1],h[2]]),h[3]])}
 }
 function bootGrains(p){
  const dust=globalThis.bootDust
  if(!dust?.grains.length||p.mirror&&!p.vantage||p.mapPose||p.h>200||(p.body||0)!==(globalThis.groundId||0))return
  const [x,y]=local(p)
  dust.draw(p,ctx,{x,y,z:height(p)+p.h,gravity:localGravity(p.body),kind:kind(p.body),light:smooth(-.05,.12,p.sun[2]),project:pointInView})
 }
 // The lens keeps this far from walls. The near plane is 5 cm ahead, and
 // its corners are about twice that away on a wide screen.
 const lensRoom=.13
 let lensHeld=null
 // Move a camera that stands `off` from the player's eye out of a wall. A dig
 // changes the rock before it is drawn again, so for that one picture the last
 // answer still counts.
 function clearLens(p,x,y,off){
  if(!m.lensRoom||p.body!==(globalThis.groundId||0))return off
  const a=x+off[0],b=y+off[1],c=config[21]+p.h+off[2],now=performance.now()
  const known=m.lensRoom(a,b,c,lensRoom),move=[...new Float32Array(m.memory.buffer,m.lensShift(),3)]
  if(known||move.some(Boolean))lensHeld=move.some(Boolean)?{move,a,b,c,now}:null
  else if(lensHeld&&(now-lensHeld.now>250||Math.hypot(a-lensHeld.a,b-lensHeld.b,c-lensHeld.c)>.5))lensHeld=null
  return lensHeld?add(off,lensHeld.move):off
 }
 // Work the player's body out once more as a friend would see it, now that the
 // tool of this picture is known, and put everything back.
 let crewSeen=null
 function crewBody(p){
  if(!crewMotion.due())return null
  const kept=avatar.slice(),options=config.slice(180,183),held=config.slice(248,251)
  const view={...p,crewBody:true},pose=pilotPose(view)
  let body=null
  if(pose&&!pose.rover){
   suitPose(pose,pose.off||[0,0,0])
   const orbit=s.riding?s.third||s.riding.gaze?s.riding.orbit:0:s.third?s.walkOrbit||0:0
   const eye=p.sitting?1.72:p.h-(p.jump??s.jump??0)
   body=crewMotion.own(avatar,config,m,eye,(avatar[11]||0)+p.yaw-(s.yaw-orbit),s.yaw-orbit,config[21])
  }
  avatar.set(kept);config.set(options,180);config.set(held,248)
  return body
 }
 // The outfit of this player, or the one a game put on them.
 const pilotLooks=()=>(typeof characters!=='undefined'&&characters.costume?11:globalThis.pilotStyle||0)+(globalThis.pilotSkin||0)/16
 function suitPose(pose,off){
  posture(pose,off)
  // How fast the hands move what they hold, once the tool is decided.
  const load=globalThis.fieldItems?.heldWeight||things.gear[config[182]?100:Math.trunc(config[248])]
  avatar[68]=load?things.heave(load):0
  globalThis.breeze?.pose(avatar,s.yaw+avatar[11])
 }
 function posture({lens,hop,fly,cruise,pitch,speed,sitting,useReach,useHand,boots,hold,turn,drop,crouch},off){
  avatar[40]=pilotLooks()
  if(globalThis.bootDust)m.bootDust?.(bootDust.coat,...bootDust.tint)
  avatar.set([1,...(off||[0,0,0]),+!!off,s.stride||0,s.v||0,hop?0:smooth(0,.34,s.jump),+!!fieldcraft.goods?.axe,+!!fieldcraft.goods?.sword])
  if(drop){
   avatar[0]=3;avatar[6]=avatar[7]=0
   avatar[10]=drop.air
   avatar[12]=1.37*drop.air+drop.load*.035*Math.sin(22*s.time)
   avatar.set([drop.k,drop.load,drop.bank,drop.dx,drop.dy,drop.z],24)
   config[248]=config[180]=config[182]=0
   return
  }
  if(s.rover){
   avatar[4]=+!!(s.third||lens)
   buggy.pose(avatar,s)
   config[248]=config[180]=config[182]=0
   return
  }
  if(sitting){
   avatar[5]=sitting.phase;avatar[6]=3.1*sitting.gait;avatar[7]=0
   avatar[11]=sitting.angle;avatar[12]=sitting.lean
   avatar[17]=sitting.fold;avatar[20]=sitting.drop;avatar[21]=sitting.glance
   config[248]=config[180]=config[182]=0
  }else if(globalThis.mounts?.rig?.settle>.5){
   avatar[6]=avatar[7]=0;avatar[19]=mounts.rig.width
   config[248]=config[180]=config[182]=0
  }else if(s.riding||s.rideExit){
   const exit=s.rideExit,rig=s.riding||exit.rig
   avatar[6]=avatar[7]=0
   avatar[11]=exit?exit.angle-s.yaw:s.third||rig.gaze?-rig.orbit:0
   avatar[19]=rig.width
   // The footwork slots are free while seated. Supply unseated
   // fraction and the difference between saddle and standing eye.
   if(off){
    avatar[27]=exit?smooth(0,.68,s.time-exit.start):smooth(.68,0,s.time-rig.start)
    avatar[28]=(rig.eye-1.72)*(exit?1:0)
    avatar[29]=rig.eye-1.72
    avatar[30]=exit?1:0
   }
   config[248]=config[180]=config[182]=0
  }else if(hop&&off){
   avatar[11]=hop.facing-s.yaw
   avatar.set([hop.tuck,hop.sweep,hop.bend,hop.door||0,hop.seat||0],13)
   config[248]=config[180]=config[182]=0
  }else if(useReach){
   avatar[22]=useReach
   if(useHand)avatar.set([...useHand,1],43)
   // Keep walking while the free hand works.
   if(boots){
    if(off&&turn)avatar[11]=turn
    avatar.set(boots,23)
    if(boots.soles)avatar.set(boots.soles,64)
    avatar[76]=boots.hips||0
   }
   config[248]=config[182]=0
  }else if(cruise>0&&!off){
   // Boots trail behind, out of the helmet's sight.
   if(cruise>.4)avatar[0]=0
  }else if(off&&cruise>0){
   // Head first, with the back a little above the line of sight. A slow
   // drift keeps the suit from looking pinned to the glass.
   const t=s.trip.time
   avatar.set([fly,cruise*.13*Math.sin(t*.83),cruise*(Math.PI/2+pitch-.36+.045*Math.sin(t*1.21))],10)
  }else if(off&&fly>0){
   const turn=speed>.1?Math.atan2(s.east,s.north)-s.yaw:0
   avatar.set([fly,fly*Math.atan2(Math.sin(turn),Math.cos(turn)),fly*Math.atan2(Math.max(.001,speed),(s.gliding?Math.max(0,s.jv):s.jv)+speed*.23)],10)
  }else if(boots){
   if(off&&turn)avatar[11]=turn
   avatar.set(boots,23)
   if(boots.soles)avatar.set(boots.soles,64)
   avatar[76]=boots.hips||0
   if(off)avatar[61]=smooth(6.5,11,speed)*(1-crouch)
   // A glove reaches before the leading boot takes the weight. Keep the
   // real tool equipped and resume its normal pose after the transfer.
   if(off){
    const age=s.time-s.ledgeTime
    if(speed>.2&&s.body===(globalThis.groundId||0)){
     const [x,y]=local(s),a=x+s.east*.42/speed,b=y+s.north*.42/speed
     if(forge.cavity(a,b)){
      const floor=m.rockStep(a,b,s.feet,1.45)
      if(floor>s.feet+.53&&floor<=s.feet+1.451&&m.rockTop()>=floor+1.96)
       avatar[42]=smooth(.32,1.1,floor-s.feet)*smooth(.2,2,speed)*.73
     }
    }
    if(age>=0&&age<.4)avatar[42]=smooth(.4,.04,age)*smooth(.32,1.1,s.ledgeRise)
   }
  }
  if(hold){
   // Both hands are busy. The tool comes back as soon as they are free.
   config[248]=config[180]=config[182]=0
   avatar[5]=avatar[6]=avatar[7]=avatar[42]=0
   avatar.set([1,hold.lean,hold.sink,...hold.hands],48);avatar[62]=hold.t
   return
  }
  if(boots)avatar[47]=crouch
  if(!hop&&!sitting&&!s.riding&&!s.rideExit&&!useReach){
   // Everything that plays on its own clock slows down in low gravity.
   const tempo=footTempo(s),age=(s.time-(s.plantTime??-10))*tempo,force=s.plantForce||0,sink=-s.jv/tempo
   avatar[63]=1-tempo
   const load=boots&&age>=0?force*smooth(0,.115,age)*smooth(.32+.39*force,.13+.07*force,age):0
   const air=!s.swim&&!s.climb&&(s.jump>0||s.wings||s.falling)
   avatar[41]=+(!!s.wings&&!s.swim&&!s.gliding&&!s.climb)
   // Wings occupy a tool slot but leave both gloves free.
   if(avatar[41]&&config[248]===11)config[248]=0
   const landing=air&&s.gliding&&s.wings
   const reach=landing?Math.max(2.4,-s.jv*.38):Math.max(.58,sink*.19)
   const brace=air&&s.jv<0?smooth(reach,0,s.jump)*smooth(0,2,sink):
    boots&&age>=0?smooth(.15,.025,age)*Math.min(1,force*2.4):0
   avatar.set([load,brace,air?Math.max(-1,Math.min(1,s.jv/5)):0,
    +!!s.swim,s.swim?s.time*2.4+s.stride*1.42:0,
    0,landing?smooth(0,.62,s.glideAge||0):0],33)
   if(air&&!s.wings)avatar[59]=smooth(5.8,11,sink)*smooth(.3,1.2,s.jump)
  }
 }
 function spaceCamera(p){
  if((p.body||0)===(globalThis.groundId||0)||!solid(p.body)||!m?.surfaceCrew||s.trip||p.mirror||p.tune||p.h>=8200)return
  p.surfaceCrew=true
  p.crust=smooth(8200,4750,p.h)
  p.datum=p.walk?(s.exitHop?s.feet:height(p)):height(s)
  if(!p.walk)return
  const pose=pilotPose(p)
  if(pose.off){
   const [e,n,z]=pose.off
   const limit=height(p,e,n)+.25-p.datum-p.h
   pose.off[2]=Math.max(z,limit)
   p.lon+=e/(R*Math.max(.00001,Math.cos(p.lat)))
   p.lat+=n/R;p.h+=pose.off[2]
  }
  p.suit=pose
 }
 let layer,ink,pixels
 function surfaceCrew(p){
  const [x,y,d]=p.ship?surfaceDelta(p,p.ship.lat,p.ship.lon):[0,0,0]
  const mode=p.mountPose?2:p.ship&&d<1600?1:0
  const scale=Math.min(1,1000/W,680/H,Math.sqrt((p.speed>2?310000:520000)/(W*H)))
  const w=Math.max(1,Math.round(W*scale)),h=Math.max(1,Math.round(H*scale))
  if(!layer)layer=document.createElement('canvas')
  if(!pixels||layer.width!==w||layer.height!==h){
   layer.width=w;layer.height=h;ink=layer.getContext('2d')
   pixels=new ImageData(new Uint8ClampedArray(m.memory.buffer,m.framebuffer(),w*h*4),w,h)
  }
  const old=config.slice()
  const [east,north,a,b,c]=chart(p)
  const [e,n]=p.mountPose?fromBasis(p.basis,p.mountPose.center):[x,y]
  config.set([a,b,p.h,engineClock(p.time),0,-1,p.fov,...p.basis.flat(),mode,e,n,p.ship?.yaw??s.yaw,1,p.datum,p.clearance||0])
  config.set([a+e/c,b+n,+!!mode,...worldRGB(p.body).map(t=>t*255),c,mode===1?height({...p.ship,body:p.body}):0],112)
  if(p.mountPose)config.set([...p.mountPose.center,...p.mountPose.body.flat()],100)
  config[170]=config[180]=config[182]=config[248]=0
  config.set(p.sun,171)
  avatar??=new Float32Array(m.memory.buffer,m.playerPose(),poseSize)
  avatar.fill(0)
  if(p.suit)suitPose(p.suit,p.suit.off)
  m.renderRange?.(earthBoot.state.range||1)
  m.detailRange?.(earthBoot.state.detailRange||1)
  m.treeRange?.(earthBoot.state.treeRange||1)
  sceneLights(p,true)
  m.vectorDrive(p.nozzle||0,p.burn||0)
  globalThis.dropPod?.choose()
  m.surfaceCrew(w,h,nHull,p.body,kind(p.body),east,north)
  config.set(old)
  ink.putImageData(pixels,0,0)
  // Lunar terrain supplies its own per-pixel coverage over the globe.
  // This keeps the foreground vehicle opaque throughout the handover.
  ctx.save();ctx.globalAlpha=p.body===1?1:p.crust;ctx.drawImage(layer,0,0,W,H)
  if(kind(p.body)===11){
   const life=habitat.draw(p,W,H)
   if(life)ctx.drawImage(life,0,0,W,H)
  }
  ctx.restore()
 }
 // The ground view fades into the globe with height and takes the suit with
 // it. Keep the explorer and the tool opaque over whichever view is below.
 let suitCanvas,suitInk,suitPixels
 // Draw the posed player alone, on a canvas that is reused between calls.
 function suitRaster(w,h){
  const box=new Float32Array(m.memory.buffer,m.suitLayer(w,h,earthBoot.state.mobile||earthBoot.state.level===2?420000:900000),6)
  const [x,y,wide,high,cols,rows]=box
  if(!cols||!rows)return
  if(!suitCanvas){suitCanvas=document.createElement('canvas');suitCanvas.width=suitCanvas.height=1;suitInk=suitCanvas.getContext('2d')}
  // Grow in steps. Reallocating for every pose would stall the frame.
  if(suitCanvas.width<cols||suitCanvas.height<rows){
   suitCanvas.width=Math.max(suitCanvas.width,Math.ceil(cols/128)*128)
   suitCanvas.height=Math.max(suitCanvas.height,Math.ceil(rows/128)*128)
  }
  if(suitPixels?.width!==cols||suitPixels.height!==rows)
   suitPixels=new ImageData(new Uint8ClampedArray(m.memory.buffer,m.framebuffer(),cols*rows*4),cols,rows)
  suitInk.putImageData(suitPixels,0,0)
  return {canvas:suitCanvas,cols,rows,x,y,w:wide,h:high}
 }
 // The player inside the ship, in the cabin's own axes. eye is the camera
 // relative to the head, step carries the boots, turn faces the body.
 function cabinCrew({eye,basis,fov,time,turn,step,speed,boots},w,h){
  if(!m?.suitLayer)return
  avatar??=new Float32Array(m.memory.buffer,m.playerPose(),poseSize)
  avatar.fill(0)
  const old=config.slice()
  config.set([0,0,1.72+eye[2],engineClock(time),0,-1,fov,...basis.flat(),0,0,0,0,1,0])
  config[118]=config[180]=config[181]=config[182]=config[192]=config[248]=0
  config[128]=1;config[129]=speed;config[144]=earthBoot.state.level
  // Even light from the lamps overhead, whatever the hour outside.
  config.set([1,.25,.35,.9,.94,0,...unit([.25,.35,.9]),0],170)
  avatar[40]=pilotLooks()
  avatar.set([1,...eye,1,step,speed,0,+!!fieldcraft.goods?.axe,+!!fieldcraft.goods?.sword])
  avatar[11]=turn;avatar.set(boots,23)
  const art=suitRaster(w,h)
  config.set(old);avatar.fill(0)
  return art
 }
 function suitLayer(p,alpha,pen,w,h){
  const ground=(p.body||0)===(globalThis.groundId||0)
  const covered=ground?alpha:p.surfaceCrew?p.crust:0
  if(covered>=1||!m?.suitLayer||!s.walk||!p.walk||p.mirror||p.tune||p.mapPose||p.godSurvey||p.observer||s.scoped||s.skydive||s.exitHop||s.riding||s.rover)return
  const pose=p.suit||pilotPose(p)
  if(!pose)return
  const old=config.slice(),space=smooth(8000,60000,p.h),sun=p.sun
  // The horizon drops away with height, so the Sun sets later up here.
  const light=sun[2]+Math.sqrt(p.h*(2*R+p.h))/(R+p.h)
  avatar.fill(0)
  config.set([0,0,1.72+(pose.off?.[2]||0),engineClock(p.time),0,-1,p.fov,...p.basis.flat(),0,0,0,0,1,0])
  config[118]=config[180]=config[181]=config[182]=config[192]=config[248]=0
  config[128]=1;config[129]=p.speed;config[144]=earthBoot.state.level
  config.set([1,...sun,smooth(-.096,.122,light),space,...unit([sun[0],sun[1],Math.max(mix(.11,-1,space),sun[2])]),(1-smooth(0,.157,Math.abs(sun[2])))*(1-space)],170)
  if(!fieldcraft.placing){
   if(typeof trail!=='undefined')trail.wield(true)
   if(fieldcraft.snake)config[248]=6
   if(fieldcraft.lit&&config[248]!==5)config[180]=1.24+.045*Math.sin(17*s.time)+.073*Math.sin(s.time*10)
   globalThis.garden?.hands?.(config);globalThis.games?.wield?.(config,m);globalThis.games?.plantOut?.(m)
  }
  suitPose(pose,pose.off)
  const art=suitRaster(w,h)
  config.set(old)
  if(!art)return
  pen.save();pen.globalAlpha=1-smooth(.85,1,covered)
  pen.drawImage(art.canvas,0,0,art.cols,art.rows,art.x,art.y,art.w,art.h)
  pen.restore()
 }
 function intersection(p,x,y){
  if(!m.streetSign||typeof junctions==='undefined')return
  let best=110**2,cross
  if(p.h<86&&Math.max(Math.abs(x),Math.abs(y))<11200)for(const row of junctions){
   const d=(row[0]+5-x)**2+(row[1]+5-y)**2
   if(d<best){best=d;cross=row}
  }
  if(!cross){m.streetSign(0,0);return}
  const [a,b,street,avenue]=cross
  const z=m.streetSign(a+5,b+5)
  if(z>-1e7&&best<24**2)p.street=[a+5-x,b+5-y,z+2.68-p.h-height(p),street,avenue]
 }
 let groundShare=0 // How much of the picture is ground instead of globe.
 function present(p,alpha){
  groundShare=alpha
  latestTitan=null
  p.depthLens=alpha?globalThis.fieldPhone?.lens?.(p)||0:0
  if(!alpha){
   if(typeof fieldcraft!=='undefined')fieldcraft.hide()
   if(typeof trail!=='undefined')trail.hide(p.walk&&!p.mirror&&!p.mapPose&&!p.godSurvey)
   if(typeof giants!=='undefined')giants.hide()
   sampleAt=0;screen.hidden=true;return
  }
  // Ascending from the surface, fill the same pages before the first
  // globe pixel is visible. Walking stays completely off the survey path.
  if(alpha===1&&!p.walk&&p.h>360){survey(p);regional(p)}
  const mobile=earthBoot.state.mobile
  if(!mobile){screen.hidden=false;screen.style.opacity=alpha}
  const [x,y]=local(p),origin=p.ship?local(p.ship):p.hullOrigin
  intersection(p,x,y)
  const shift=p.ship?[origin[0]-x,origin[1]-y]:[0,0]
  const now=performance.now()
  if(renderer&&slowSurface(now,!document.hidden&&!!p.walk&&!p.mirror&&typeof started!=='undefined'&&started&&!paused&&!panel,earthBoot.state.surface==='auto'||!!globalThis.enhanced?.on||!!globalThis.upscale?.alone)){
   // The enhanced look goes first. Only a card that is slow without it is given up.
   if(globalThis.enhanced?.on){
    globalThis.rainTrial?.cancel();enhanced.drop(now);sampleAt=0
    notify('Enhanced look turned off · This computer is too slow for it')
   }else if(globalThis.upscale?.alone){
    upscale.drop(now);sampleAt=0
   }else if(globalThis.sward?.stats?.blades&&sward.mode!=='simple'){
    sward.set('simple');sampleAt=0
    notify('Simple grass chosen · This computer is too slow for full fields')
   }else{
   fallback()
   if(!mobile){screen.hidden=false;screen.style.opacity=alpha}
   earthBoot.state.switched=true
   notify('Slow graphics detected · Switched Earth to software 3D · F8 settings')
   }
  }
  const level=earthBoot.state.level
  document.body.classList.toggle('lite',mobile||!renderer||level===2||(p.walk&&level===0))
  // Camera movement must not apply a second resolution reduction.
  // At the lowest balanced rung the CPU scene still fits the native
  // retained-geometry path (at most 500k pixels).
  const budget=p.cabin&&level!==2?(renderer?(mobile?1500000:4600000):(mobile?560000:1450000)):
   mobile?(renderer?[700000,1000000,430000]:[380000,560000,220000])[level]:
   renderer?[2160000,3600000,720000][level]:[912000,1450000,490000][level]
  const paced=adjust(now,level,!!renderer,p.walk&&!document.hidden&&typeof started!=='undefined'&&started&&!paused&&!globalThis.rainTrial?.testing)
  hydraulicCPU=0
  const fine=renderer?globalThis.upscale:null,adapt=Math.max(fine?.floor||0,paced)
  const scale=Math.min(1,Math.sqrt(budget/(W*H)),renderer?1:1540/W,renderer?1:990/H)*Math.sqrt(fine?.share||1)*adapt
  const w=Math.max(1,Math.round(W*scale)),h=Math.max(1,Math.round(H*scale))
  // With upscaling the canvas keeps its size, whatever the scene is drawn at.
  const a=fine?.active?W:w,b=fine?.active?H:h
  if(screen.width!==a||screen.height!==b||(!renderer&&!image)){
   if(screen.width!==a)screen.width=a
   if(screen.height!==b)screen.height=b
   if(!renderer)image=new ImageData(new Uint8ClampedArray(m.memory.buffer,m.framebuffer(),w*h*4),w,h)
  }
  earthBoot.state.surfaceSize=w+' × '+h
  earthBoot.state.adaptive=adapt
  config[144]=earthBoot.state.level
  // High keeps every setting exactly as chosen.
  const graphics=earthBoot.state.graphics
  const look=globalThis.enhanced,finer=globalThis.upscale
  const judge=p.walk&&!p.mirror&&!document.hidden&&typeof started!=='undefined'&&started&&!paused&&!globalThis.rainTrial?.testing
  const whole=paced===1&&!graphics?.tier,able=!!renderer&&!mobile&&level!==2,card=able&&!!globalThis.chipWork?.real
  // One at a time, or neither would know which of them was too much. The
  // smoother picture costs less, so it is tried before the enhanced look.
  const first=!!finer?.doubtful||card&&!!finer?.waiting&&look?.chosen==='off'&&!look.doubtful
  const changed=look?.frame(now,judge&&!first,whole,able)
  finer?.frame(now,judge&&(first||!look?.doubtful),whole,card)
  if(changed)notify(changed==='on'?'Enhanced look on · Your computer can handle it · Settings, Picture':'Enhanced look off · Your computer runs smoother without it')
  graphics?.frame(now,!look?.judging&&!finer?.judging&&level!==1&&p.walk&&!document.hidden&&typeof started!=='undefined'&&started&&!paused&&!globalThis.rainTrial?.testing,paced,paced<=.735)
  const reach=(name,normal)=>{
   const value=earthBoot.state[name]||normal
   return graphics&&level!==1?graphics.scale(name,value):value
  }
  m.fullDetail?.(reach('fullDetail',2000))
  m.renderRange?.(reach('range',1))
  m.detailRange?.(reach('detailRange',1))
  m.treeRange?.(reach('treeRange',1))
  globalThis.garden?.draw(m,p,x,y)
  // The walker's boots, measured from the eye. No one walks in a photo or on the map.
  if(p.walk&&!p.mirror&&!p.mapPose&&!p.godSurvey&&!p.wings){const [a,b,h]=p.shoulder||[0,0,0];parting=[-a,-b,-p.h-h]}
  else parting=[0,0,1e5]
  m.distanceHaze?.(p.godSurvey?2:p.shipView?(p.aerial===false?4:3):+(p.aerial!==false),+!!p.mapPose)
  config.set([x,y,p.h,engineClock(p.time),p.weather[1],p.weather[0],p.fov,...p.basis.flat(),+!!p.ship,shift[0],shift[1],p.ship?.yaw||0])
  const dx=x-config[0],dy=y-config[1]
  config[243]=+(config[241]!==Math.fround(dx)||config[242]!==Math.fround(dy))
  config[241]=dx;config[242]=dy
  config[23]=p.cloudTime??p.time
  config[20]=+!!(p.walk||Number.isFinite(p.anchor));config[21]=height(p);config[22]=p.clearance??p.h
  if(!p.walk&&!firstPerson&&!p.tune){
   m.vectorDrive(p.nozzle||0,p.burn||0)
   const pose=hullPose(p,w/h)
   config[16]=2
   config.set([...pose.center,...pose.body.flat()],100)
  }
  // Keep the original hull coordinates out of the view-space round trip.
  if(config[16]===1)config[100]=p.ship?.altitude||0
  config[114]=+(!!origin&&!!config[16])
  if(config[114])config.set(origin,112)
  let count=0
  p.crewTime=now
  const companionsNearby=[]
  if(joined)for(const [id,peer] of peers){
   const {a}=peer
   const t=crewBlend(p,peer)
   if(a[0]!==0||a[11]>=0||count>=11)continue
   const way=crewMotion.pose(peer,now),[e,n,d]=crewVector(p,peer)
   if(d>1600)continue
   if(typeof liveWorld!=='undefined')liveWorld.guest(peer,count,callsign(id))
   if(way.mode===2)companionsNearby.push([peer,count,t])
   config.set([e,n,way.h+way.lift,way.yaw,way.v,+(way.mode===2)],26+count++*6)
  }
  // The ships friends have left parked, in the rows that no friend needs.
  // Many arrive on the same pad, so two never stand in each other.
  if(joined&&!p.mapPose){
   const seen=s.ship&&(s.walk||s.landed)?[surfaceDelta(s,s.ship.lat,s.ship.lon)]:[]
   for(const {a} of peers.values()){
    if(count>=11)break
    if(a[0]!==0||a[11]>=0||a[5]!==2||Math.abs(a[13])>7)continue
    const at=surfaceDelta(s,a[15],a[16])
    if(at[2]>1600||seen.some(b=>Math.hypot(at[0]-b[0],at[1]-b[1])<14))continue
    seen.push(at)
    const [u,v]=alpine.local({lat:a[15],lon:a[16]})
    config.set([u-x,v-y,0,a[13],0,0],26+count++*6)
   }
  }
  indoors=!!m.covered(x,y,config[21]+p.h)
  // Record the origin and direction once. Turning or walking cannot drag
  // an active funnel or dust front around the horizon.
  if(typeof motionFx!=='undefined')m.quake(motionFx.ground,motionFx.age)
  const climate=stormKind(s),grade=stormLevel(s,climate),force=(grade-1)*.25
  config[244]=grade;config[245]=p.weather[3]
  const wt=weatherTime(s)
  config[246]=Math.floor((wt+3.03)/flashPeriod(s))
  config[251]=sharedWeather?wt:0
  severe=climate===5||climate===6||climate===9
  let cell=p.mapPose?{...s.storm}:s.storm
  if(!cell||cell.kind!==climate){
   const dir=sharedWeather?.dir??p.yaw
   // Stepping out of the dunes and back finds the same storm, further on.
   const held=cell?.kind===5?cell:cell?.held,pass=s.climate||s.eventStorm?-1:Math.floor(wt/440)
   cell=climate===5&&held&&pass>=0&&held.pass===pass?held:
    {kind:climate,start:wt,dir,x:sharedWeather?.x??x,y:sharedWeather?.y??y,wall:haboobPath.from,last:wt,pass,held}
   if(cell.held)delete cell.held.held
  }
  if(!p.mapPose)s.storm=cell
  const age=sharedWeather?(s.climate?wt:Math.max(0,wt%440-(climate===6?322:160))):wt-cell.start
  const range=climate===6?97+26*Math.sin(age*.078):0
  const shiftSide=climate===6?36*Math.sin(age*.14):0
  // A fast clock can cross the edge of the dust within one step.
  const passed=Math.max(0,wt-cell.last);cell.last=wt
  cell.wall-=s.climate===5?haboobPath.swept(grade,cell.wall,passed):passed*haboobPath.speed(grade)
  const wall=climate===5&&sharedWeather?haboobPath.from-(s.climate?age*haboobPath.speed(grade):haboobPath.travelled(age)):cell.wall
  config.set([p.noClouds&&!p.godSurvey?0:climate,wall,cell.x+Math.sin(cell.dir)*range+Math.cos(cell.dir)*shiftSide,cell.y+Math.cos(cell.dir)*range-Math.sin(cell.dir)*shiftSide,cell.dir],134)
  m.stormBreadth?.(1)
  if(s.eventStorm&&(!p.noClouds||p.godSurvey)){
   const a=s.eventStorm
   config[136]=a.u;config[137]=a.v;m.stormBreadth?.(a.wide||1)
   if(a.kind===5){config[135]=a.wall;config[138]=a.dir}
   if(a.kind===9){config[135]=a.strength;config[138]=a.dir}
  }
  dustFront(p,x,y,climate===5&&grade)
  globalThis.collapse?.frame()
  if(climate===5&&s.climate===5&&!s.eventStorm&&!p.mapPose&&wall<=haboobPath.end)stormPassed(5)
  if(climate===6&&s.climate===6&&!s.eventStorm&&!p.mapPose&&age>=twisterPath.life)stormPassed(6)
  if(!p.noClouds&&climate===6)config[4]=Math.max((.2+.45*force)*(s.eventStorm?smooth(.25,1.1,s.eventStorm.wide??1):1),config[4])
  if(climate===5)config[4]=0
  config[131]=+!festive;config[132]=+(climate===1);config[128]=+(!!p.walk&&!(p.crouch>.9));config[129]=p.speed;config[127]=joined?(roomSky.now()/1000)%86400:0;config[25]=count;config[122]=p.mapPose?0:forge.fragments(p)
  config[147]=s.tracking?s.tracking.i+1:0
  // Keep the shadow projection finite through sunset without reversing it.
  const sun=p.sun,sign=1
  const lamp=unit([sun[0]*sign,sun[1]*sign,Math.max(.11,sun[2])])
  config.set([1,...sun,smooth(-.096,.122,sun[2]),(p.solar.days%1)*TAU,...lamp,1-smooth(0,.157,Math.abs(sun[2]))],170)
  // Soot in the air takes the daylight away (sky-mood.js).
  const mood=globalThis.skyMood?.tell(m);if(mood)config[174]*=Math.min(1,mood.light)
  m.spawnPressure?.(!joined&&!p.tune&&!p.mirror&&!panel&&typeof ambientLoad!=='undefined'?ambientLoad.level:0)
  m.editView?.(+(!!p.walk&&!p.mirror&&!p.tune&&!panel&&typeof trail!=='undefined'&&!!trail.editView))
  if(typeof lunarSky!=='undefined')lunarSky.surface(m,p)
  if(p.mirror||p.tune){
   config[180]=config[182]=config[188]=config[192]=config[247]=config[248]=config[252]=config[253]=config[255]=config[130]=0
   if(p.zooCam)park.lights(x,y,config)
   if((p.film||p.company&&p.h<260)&&typeof trail!=='undefined')trail.stand(x,y)
   if(p.zooCam||p.godSurvey||p.mapPose)companions.prepare(p,config,[])
   if(p.vantage){globalThis.pieces?.draw(m,x,y);if(typeof fieldcraft!=='undefined')fieldcraft.lampsFor?.(x,y)}
   if(p.godSurvey&&!p.body&&typeof giants!=='undefined')giants.frame(p,x,y)
  }else{
  if(typeof fieldcraft!=='undefined')fieldcraft.frame(p,x,y)
  if(typeof park!=='undefined')park.lights(x,y,config)
  globalThis.farmland?.tick?.()
  globalThis.holidays?.tick()
  globalThis.townland?.tick?.()
  globalThis.villageDoors?.tick();globalThis.villageDoors?.lights(x,y,config)
  globalThis.fieldStation?.light?.(config)
  companions.prepare(p,config,companionsNearby)
  if(typeof buggy!=='undefined')buggy.displayFleet?.(m,x,y)
  globalThis.routines?.frame(m,p,x,y)
  if(typeof trail!=='undefined')trail.frame(p,x,y)
  globalThis.things?.place(m,x,y)
  globalThis.marketGoods?.frame(p)
  globalThis.plumbing?.draw?.(p)
  if(typeof fieldcraft!=='undefined'&&fieldcraft.placing)config[182]=config[248]=0
  if(typeof fieldcraft!=='undefined')fieldcraft.haulHands?.()
  if(p.walk&&!p.swim&&p.body===(globalThis.groundId||0)&&!s.scoped&&!s.climb&&typeof fieldcraft!=='undefined'&&fieldcraft.snake&&config[248]!==13)config[248]=6
  globalThis.garden?.hands?.(config);globalThis.games?.wield?.(config,m);globalThis.games?.plantOut?.(m)
  if(globalThis.breeze)m.rainWind?.(...breeze.rainWind(s))
  if(typeof liveWorld!=='undefined')liveWorld.animals()
  if(typeof giants!=='undefined'){
   const sample=typeof costScope!=='undefined'&&costScope.on,at=sample?performance.now():0
   giants.frame(p,x,y);globalThis.marksman?.frame()
   if(sample&&config[252])costScope.measure('Giant motion',performance.now()-at)
  }
  }
  // The surface mesh is indexed in chart metres, unlike the globe.
  // Render it at its real east-west scale in flight. Preserve local units
  // at walking height for the block grid, contact and the avatar.
  m.chartScale?.(chartScale(p))
  let renderX=x,renderY=y
  if(m.playerPose){
   const pose=pilotPose(p)
   if(pose){
    const off=p.workLean||pose.off,rise=p.workLean?0:pose.rise||0
    let t=0
    if(off){
     const samples=pose.driven||pose.rover&&!s.third?1:Math.max(24,Math.ceil(Math.hypot(...off)*5))
     // Room between the lens and the ground at one point of the arm. None
     // where something is in the way.
     const room=(k,raise)=>{
      const a=x+k*off[0],b=y+k*off[1],z=config[21]+p.h+rise+k*(off[2]+raise)
      // The outdoor water mesh uses the waterline as terrain height.
      // Sweep the chase camera against its submerged bed instead.
      if(s.rover?.sub)return z<m.oceanFloor(a,b)+.18||m.oceanStructure?.(a,b,z,.16)?0:9
      const depth=(p.swim||s.rover?.wet)&&!underground(p,a,b)&&!m.modified(Math.floor(a),Math.floor(b))?m.waterDepth(a,b):0
      if(depth>0)return z<m.terrainLevel(a,b)-depth+.18?0:9
      if(m.solidAt(Math.floor(a),Math.floor(b),Math.floor(z))||m.ceiling(a,b,z-.17)<z+.18)return 0
      const over=z-m.footing(a,b,z)
      return over<.18?0:over
     }
     const sweep=raise=>{
      let t=1,free=0
      for(let j=1;j<=samples&&free<t;j++){
       const k=j/samples,gap=room(k,raise)
       if(!gap){
        let far=k
        for(let i=0;i<3;i++){const mid=(free+far)/2;if(room(mid,raise))free=mid;else far=mid}
        return Math.min(t,free)
       }
       // Shorten the arm bit by bit as the ground comes up to it, so that the
       // edge of a step does not cut the picture when it reaches the lens.
       if(gap<.3)t=Math.min(t,mix(k,1,smooth(.18,.3,gap)))
       free=k
      }
      return t
     }
     const now=performance.now()/1000,mode=pose.rover?'drive':pose.hop?'hop':s.riding?'ride':'foot',eased=s.third&&!p.workLean
     arm??=cameraArm();lift??=cameraArm(3,8)
     t=sweep(0)
     // Going down a stair or a bank, look over the ground behind the walker
     // rather than close in on the helmet.
     if(eased&&mode==='foot'){
      let best=t,want=0
      for(const raise of [.45,.9]){
       if(best>.9)break
       const far=sweep(raise)
       if(far>best+.08){best=far;want=raise}
      }
      const raise=lift(want,now,mode)
      if(raise>.005){off[2]+=raise;t=sweep(0)}
     }
     if(pose.rover&&s.third&&!s.rover.sub&&typeof buggy!=='undefined')t=buggy.sight(x,y,config[21]+p.h,off,t)
     else if(s.third&&!pose.driven&&!pose.rover&&!s.rover&&typeof things!=='undefined')t=things.outlook([x,y,config[21]+p.h],off,t)
     if(eased&&!pose.driven)t=arm(t,now,mode)
     if(t>.24){
      // Close behind the helmet, go down with the bent knees as well.
      const crouched=rise?Math.min(0,stance)*(1-t):0
      const [dx,dy,dz]=p.shoulder=clearLens(p,x,y,add(mul(off,t),[0,0,rise+crouched]))
      renderX=x+dx;renderY=y+dy
      config[0]=renderX;config[1]=renderY;config[2]+=dz
      config[241]=renderX-config[0];config[242]=renderY-config[1]
      config[17]-=dx;config[18]-=dy
     }
    }
    if(p.workLean&&p.shoulder)globalThis.fieldItems?.lean?.(p.shoulder)
    suitPose(pose,p.workLean?null:p.shoulder)
    if(p.walk&&!p.mapPose&&!p.godSurvey&&!p.zooCam&&!p.trip&&!p.observer)crewSeen={body:crewBody(p),ground:config[21]-m.elevation(x,y)}
   }
  }
  // Through the player's own eye. The body can stand closer to a wall than a
  // lens may, so only the picture steps back, never the player.
  if(p.walk&&!p.shoulder&&!p.mirror&&!p.mapPose&&!p.godSurvey&&!p.zooCam&&!p.trip){
   const [dx,dy,dz]=clearLens(p,x,y,[0,0,0])
   if(dx||dy||dz){
    p.shoulder=[dx,dy,dz];p.ownEye=true
    renderX=x+dx;renderY=y+dy
    config[0]=renderX;config[1]=renderY;config[2]+=dz
    config[241]=renderX-config[0];config[242]=renderY-config[1]
    config[17]-=dx;config[18]-=dy
   }
  }
  // God mode can open right at the player's eye. Nobody sees their own head
  // from the inside, so the suit waits until the camera has left it.
  if(p.observer&&m.playerPose&&Math.hypot(x-p.observer.x,y-p.observer.y,config[21]+p.h-p.observer.z)>2.6){
   const a=p.observer
   // Reuse the equipped third-person rig, leaving config[128] (walking)
   // off so a map camera cannot start interactions or alert animals.
   avatar.set([4,x-a.x,y-a.y,config[21]+p.h-a.z,1])
   avatar[11]=a.yaw-p.yaw
   avatar[40]=pilotLooks()
  }
  if(p.submarine&&m.playerPose){
   // Light a wreck from the same vessel the player takes there.
   const a=p.submarine
   avatar.set([5,a.x,a.y,a.z,1,a.yaw,0,0,0,config[3]*4,1,1,0])
  }
  // Peer coordinates originate at the player. The renderer adds the
  // final camera origin, including chase distance and collision shortening.
  // Heights are relative to the peer's own terrain, so only correct XY.
  for(let i=0;i<count;i++){
   config[26+6*i]+=x-config[0]
   config[27+6*i]+=y-config[1]
  }
  let bits
  // Clear the lookout sightline without changing the equipped tool.
  if(p.walk&&(!p.shoulder||p.ownEye)&&!p.mirror&&(globalThis.worldEvents?.trackingMeteor||globalThis.worldEvents?.watchingBlast)){
   config[180]=config[182]=config[248]=0
  }
  sceneLights(p)
  const site=p.walk&&!p.mirror&&typeof fieldcraft!=='undefined'&&fieldcraft.hoverSite
  m.targetSite?.(site?site.brush?2:1:0,site?.x||0,site?.y||0)
  p.diveView=!!p.submarine||!!(p.walk&&!p.mirror&&(s.rover?.sub||p.swim&&config[21]+config[2]<-.04&&m.oceanDepth?.(renderX,renderY)>0))
  const shot=!p.diveView&&cost('strikes',()=>globalThis.worldEvents?.atmosphere(p)),burning=cost('wildfire',()=>globalThis.wildfire?.layer(p)),powder=!p.diveView&&cost('slides',()=>globalThis.slides?.layer(p))
  const banks=!p.diveView&&cost('clouds',()=>globalThis.atmosphere?.layer?.(p,w,h,true))
  const airs=!p.diveView&&typeof giants!=='undefined'&&cost('titans',()=>giants.airs?.(p,w,h,!renderer))
  const bombs=!p.diveView&&globalThis.gameBlasts?.busy?gameBlasts.layer(p,w,h,{x:renderX-(p.shoulder?.[0]||0),y:renderY-(p.shoulder?.[1]||0),z:config[21]+p.h},!renderer):null
  const layer=p.diveView?[]:mistOrder(shot?.sheets||[],[shot?.puffs,burning,powder,banks,airs,bombs],!!renderer)
  const soil=!p.diveView&&globalThis.garden?.soilLayer?.(p,w,h)
  m.diveView?.(+p.diveView)
  if(typeof metro!=='undefined')metro.tend(p,renderX,renderY)
  m.waterEye(p.diveView?0:eyeDepth(p))
  // Under the deck of a ship it stays dry (decks.js).
  m.rainRoof?.(+!!(p.walk&&globalThis.decks?.covered&&!s.climb))
  // The comparison rains only in the picture. The world stays as it is.
  if(globalThis.rainTrial?.testing==='rain'){config[4]=1;config[134]=3;config[244]=5}
  if(renderer){
   let rendered=false
   try{rendered=renderer(w,h,p,renderX,renderY,layer,soil)}catch(error){console.warn('Switching surface renderer',error)}
   if(!rendered){
    fallback();earthBoot.state.switched=true
    return present(p,alpha)
   }
   surveyWater()
   bits=m.survey()
  }else{
   const mask=m.soilView(+!!soil)
   globalThis.dropPod?.choose()
   bits=typeof costScope!=='undefined'&&costScope.on?costScope.render(m,w,h,0,nHull,config):m.render(w,h,0,nHull)
   pen.putImageData(image,0,0)
   if(p.depthLens)fieldPhone.tint(pen,m,image,w,h,p.depthLens)
   if(soil)softwareSoil(pen,soil,w,h,new Uint32Array(m.memory.buffer,mask,Math.ceil(w*h/32)))
  }
  if(!renderer)softwareMist(m,pen,layer,w,h,p.fov*w/(2*h))
  const contact=p.walk&&!p.mirror&&m.wildContact?.()
  if(contact&&!paused&&!panel&&!s.riding&&!s.exitHop&&!s.wings&&!s.swim&&!s.climb){
   s.wildBump={a:m.wildBearing(),until:s.time+.32}
   notify(species[contact-1]+' charged · Give it some room')
  }
  if(p.h>1280&&config[252])latestTitan=titanRange()
  const extra=new Uint32Array(m.memory.buffer,m.discoveries(),5)
  for(let i=0;i<species.length;i++)if((i<27?bits:extra[i>>5])&(1<<(i%32)))sight(i)
  if(mobile)return screen
  screen.style.filter=!p.diveView&&p.weather[1]>.02?'brightness('+(1-.42*p.weather[1])+') saturate('+(1-.54*p.weather[1])+')':'none'
 }
 // Sample a boot-width neighbourhood on sculpted terrain. Buildings and
 // stairs have their own floor/ceiling collision rules in forge.move.
 function gradient(q){
  if(!m)return null
  const [x,y]=local(q)
  if(m.modified(Math.floor(x),Math.floor(y))||m.shaftAt?.(x,y)||q.feet!=null&&q.feet<m.terrainLevel(x,y)-1)return null
  const span=.58
  const skin=m.walkHeight&&Math.max(Math.abs(x),Math.abs(y))>=524288?m.walkHeight:m.terrainLevel
  // A hole in a bank has its own floor. The bank above it is a roof, and
  // must not push the boots away like the face of a cliff.
  const level=q.feet??skin(x,y)
  const sample=(a,b)=>{
   if(m.shaftAt?.(a,b)){
    const floor=m.footing(a,b,level+.53)
    if(Math.abs(floor-level)<=.53&&m.ceiling(a,b,floor)>=floor+1.81-(q.crouch||0))return floor
   }
   return skin(a,b)
  }
  return [(sample(x+span,y)-sample(x-span,y))/(span*2),
          (sample(x,y+span)-sample(x,y-span))/(span*2)]
 }
 function deflect(q,dx,dy){
  const [x,y]=local(q)
  if(typeof fieldcraft!=="undefined"&&fieldcraft.timberBlock)[dx,dy]=fieldcraft.timberBlock(q,x,y,dx,dy)
  // A vehicle has already met everything solid with its own outline. A horse
  // steps over what a person climbs.
  if(!q.rover&&(dx||dy)){
   m.solidSlide(x,y,(q.feet??height(q))+(q.jump||0),Math.max(1.8,q.riding?(q.riding.eye||0)+.2:0)-(q.crouch||0),q.riding?2.05:.62,dx,dy)
   dx=config[120];dy=config[121]
   // Uphill the ground lifts the head toward whatever hangs there. Stop in
   // front of it, or go along it.
   if((dx||dy)&&globalThis.things){
    const z=height(q),tall=1.8-(q.crouch||0)
    const free=(a,b)=>{
     const roof=things.roof(x+a,y+b,z+(q.jump||0))
     if(roof===Infinity)return true
     const rise=height(q,a,b)-z
     return rise<=0||z+rise+(q.jump||0)+tall<=roof
    }
    if(!free(dx,dy))[dx,dy]=free(dx,0)?[dx,0]:free(0,dy)?[0,dy]:[0,0]
   }
  }
  return typeof fortress==='undefined'?[dx,dy]:fortress.block(q,x,y,dx,dy)
 }
 function exitBlocked(q,e,n,z){
  if(!m)return false
  const [x,y]=local(q),a=x+e,b=y+n
  if(m.ceiling(a,b,z)<z+1.92||m.solidHit(a,b,z,.42,0)||m.waterDepth(a,b)>.28)return true
  for(const [u,v] of [[.4,0],[-.4,0],[0,.4],[0,-.4]])if(Math.abs(m.elevation(a+u,b+v)-z)>.42)return true
  return false
 }
 return {scout(i,time){if(!m)return;m.scout(i,time);return config.slice(150,162)},strokeSway:()=>m?.strokeSway&&new Float32Array(m.memory.buffer,m.strokeSway(),3),
  hydro:()=>m,flightGiants,distantGiants,
  // True while the hardware renderer draws blasts as volumes.
  blastEarth,get blastVolumes(){return !!renderer&&!!blastReady?.()},warmBlasts:(sea=false)=>renderer&&warmBlasts?.(sea),
  // The visible funnel and gameplay sample the same world-space field.
  get stormTarget(){
   const id=config?.[134]
   if((id!==5&&id!==6&&id!==9)||(s.body||0)!==(globalThis.groundId||0)||s.trip||stormKind(s)!==id)return null
   const x=config[136],y=config[137],offset=id===5?config[135]:0
   return [x+Math.sin(config[138])*offset,y+Math.cos(config[138])*offset,
    m.terrainLevel(x,y)+28,id===5?'Haboob':id===9?'Eye of the hurricane':'Tornado']
  },
  // Metres to the dust front, negative once it has passed, and its grade.
  get dustWall(){
   if(config?.[134]!==5||s.body!==(globalThis.groundId||0)||s.trip||stormKind(s)!==5)return null
   const [x,y]=local(s)
   return [config[135]-(x-config[136])*Math.sin(config[138])-(y-config[137])*Math.cos(config[138]),config[244]]
  },
  // Where the weather's own tornado or haboob is, and which way it goes. A
  // front is as wide as the valley, so take its nearest part.
  stormPlace(){
   const id=config?.[134]
   if(this.funnel)return {x:config[136],y:config[137]}
   const front=this.dustWall
   if(!front)return null
   const [x,y]=local(s),dir=[-Math.sin(config[138]),-Math.cos(config[138])],grade=stormLevel(s,5)
   return {x:x-dir[0]*front[0],y:y-dir[1]*front[0],dir,speed:s.climate===5?haboobPath.swept(grade,config[135],1):haboobPath.speed(grade)}
  },
  get funnel(){return config?.[134]===6&&s.body===(globalThis.groundId||0)&&!s.trip&&stormKind(s)===6?[config[136],config[137],config[244],s.eventStorm?.wide||1]:null},
  // Middle, grade and growth of a hurricane, wherever the listener is.
  get hurricane(){return config?.[134]===9&&s.body===(globalThis.groundId||0)&&!s.trip&&stormKind(s)===9?[config[136],config[137],config[244],config[135]]:null},
  // Whether a storm or a blast is moving the air anywhere near here.
  get airMoving(){return !!this.funnel||!!this.dustWall||!!this.hurricane||!!globalThis.shockwave?.active},
  // What moves at a place, whatever it is: a tornado, a haboob, a blast, a
  // river or a flood. z is where the feet are. source/flows.h works out how
  // it carries somebody of this weight, in `go`: with a grip on the ground the
  // speed at which it moves them, without one the change of speed u,v in dt.
  // The third number is the upward pull. Nothing when all is still.
  flow(x,y,z,{tall=1.7,mass=75,grip=0,u=0,v=0,dt=0,dry=false}={}){
   if(!m?.flowAt||(s.body||0)!==(globalThis.groundId||0)||s.trip)return
   const wind=this.airMoving,wet=!dry&&m.waterDepth(x,y)>.05
   if(!wind&&!wet&&!globalThis.slides?.active)return
   const f=new Float32Array(m.memory.buffer,m.flowAt(x,y,z,tall,mass,grip,u,v,dt),14)
   if(!f[0]&&!f[1]&&!f[2]&&!f[3]&&!f[4]&&!f[12])return
   return {air:[f[0],f[1],f[2]],water:[f[3],f[4]],top:f[5],wet:f[6],go:[f[7],f[8],f[9]],mass:[f[10],f[11]],deep:f[12]}
  },
  belowRock(q){
   if(!q.walk||(q.body||0)!==(globalThis.groundId||0)||!m||!Number.isFinite(q.feet))return false
   const [x,y]=local(q),z=q.feet+(q.jump||0)
   return m.buriedDepth(x,y,z+1.65)>.05&&m.ceiling(x,y,z)<9999
  },
  // Retain elapsed play time independently of camera, planet and the
  // movement clamp. Bound work per frame after a long tab suspension.
  get waterTime(){return waterSeconds},
  get waterCPU(){return waterCost},
  get localWaterBacklog(){return waterDebt},
  get settlingWater(){return settling},
  waterSources,waterEvents,
  get overhead(){return {...overhead}},
  // Date edits are already in simulation seconds, including while paused.
  // Integrate reservoirs once. Replay only awake local exchanges in slices.
  jumpWater(seconds){
   if(!(seconds>0)||!m?.flowCalendar)return
   const revision=m.worldRevision()
   if(revision!==waterRevision){waterDebt=0;waterRevision=revision}
   waterSeconds+=seconds
   waterDebt+=seconds
   m.flowCalendar(seconds)
   globalThis.fieldStation?.tick?.(seconds)
   if(settling)return
   const status=globalThis.document?.getElementById('waterAdvance')
   let refresh=0,finished=false,stepCost=1
   const advance=budget=>{
    const start=performance.now()
    if(m.worldRevision()!==waterRevision)waterDebt=0
    let now=start
    const paced=this.paceFlood(budget-1)
    let held=!!m.flowHeld?.()
    while(held||waterDebt>1e-9){
     const step=held?0:Math.min(stepSlice,waterDebt)
     if(!m.flowLocal(step)){m.ageFloodSoil?.(waterDebt-step);waterDebt=0;break}
     waterDebt-=step
     const end=performance.now()
     stepCost=Math.max(.1,end-now,stepCost*.8)
     if(step)this.fitSlice(step,end-now,budget)
     held=!!m.flowHeld?.()
     now=end
     if(held||end+stepCost>start+budget)break
    }
    if(paced)this.learnFlood(performance.now()-start)
    hydraulicCPU+=performance.now()-start
    if(held||waterDebt>1e-9){
     settling=true
     if(status&&start>=refresh){
      refresh=start+250
      status.hidden=false
      const source=waterSources(typeof s==='undefined'?null:s)
      status.textContent='Settling water'+(source?' · '+source:'')+' · '+(waterDebt>=86400?(waterDebt/86400).toFixed(2)+' days':Math.ceil(waterDebt)+' s')+' of game time queued'
     }
    }else{
     finished=true
     if(!settling)return
     settling=false
     if(status)status.hidden=true
     globalThis.worlds?.auto?.()
    }
   }
   // Use otherwise idle browser time for a date jump. Keep just one
   // outstanding idle callback and guarantee progress on busy displays.
   // Both paths debit the same clock. A late callback is inert after
   // completion, even if another date change has started by then.
   let idlePending=false
   const idle=deadline=>{
    idlePending=false
    if(finished)return
    const spare=Math.min(10,deadline.timeRemaining()-2)
    if(spare>stepCost)advance(spare)
   }
   const frame=()=>{
    if(finished)return
    advance(typeof paused!=='undefined'&&!paused?5:10)
    if(finished)return
    requestAnimationFrame(frame)
    if(!idlePending&&globalThis.requestIdleCallback){
     idlePending=true
     globalThis.requestIdleCallback(idle)
    }
   }
   frame()
  },
  // A big flood takes more than a frame to work out. Grant it a fixed share
  // of each frame, so a late frame never asks the next one for extra steps.
  // The share is counted in cells, at the cost measured on this computer.
  paceFlood(ms){
   if(!m.floodPace)return false
   // A timed experiment measures its own water, so it runs unabridged.
   if(globalThis.fieldSession){m.floodPace(-2);return false}
   m.floodPace(Math.round(Math.min(65536,Math.max(2048,ms/cellCost))))
   return true
  },
  // A dam or a cut can send a whole river another way. Working that out takes
  // a few milliseconds of each frame until it is done (source/reroute.h). The
  // share grows while it waits, so building without a pause can't hold it up.
  stepRoute(dt){
   if(!m.routeStep)return
   if(!m.routePace(globalThis.fieldSession?0:1)){routeSince=0;return}
   const start=performance.now()
   routeSince||=start
   const share=4*Math.max(1,Math.min(4,60*dt))*(1+Math.min(3,Math.max(0,start-routeSince-400)/400))
   while(m.routeStep()&&performance.now()-start<share);
  },
  // Far water is looked at less often than near water. The time in between
  // is owed and worked off, so it still arrives when it should. Everyone in
  // a room may stand somewhere else, so there it follows every frame.
  refreshFlood(view){
   if(!m.floodRefresh)return
   const now=performance.now()
   if(now-floodGapAt>250){
    floodGapAt=now
    const away=!view||view.body?Infinity:Math.hypot(m.floodAway(...local(view)),view.h||0)
    floodGap=this.floodRest(away)
   }
   m.floodRefresh(floodGap)
  },
  // Seconds between two looks at a flood that far away.
  floodRest(away){return typeof room!=='undefined'&&room||globalThis.fieldSession?0:this.notice(2.6,away,600,4)},
  // How finely the ground and the water of a place are drawn: metres between
  // two corners, and seconds between two looks at the water. Zero metres where
  // the ground is not drawn. Nothing when the engine cannot say.
  grain(x,y){
   if(!m?.groundGrain)return null
   if(!groundShare)return {ground:0,water:0,wait:0}
   const [ground,water,wait]=new Float32Array(m.memory.buffer,m.groundGrain(x,y),3)
   return {ground,water,wait}
  },
  // Seconds until something that moves at `speed` metres a second, `away`
  // metres off, has moved far enough to see through the current lens. One rule
  // for everything that can wait: source/notice.h, docs/notice.md.
  notice:(speed,away,near=8,most=.1)=>m?.noticeWait?m.noticeWait(speed,Math.min(1e7,away),near,most):0,
  // How often the flood is brought up to date, and how far behind it is.
  get floodPulse(){return {every:floodGap,behind:m?.floodOwed?.()||0,at:away=>this.floodRest(away)}},
  fitSlice(step,cost,budget){
   stepSlice=Math.max(1/30,Math.min(.25,step*Math.max(.25,Math.min(2,.5*budget/Math.max(.05,cost)))))
  },
  learnFlood(cost){
   m.floodPace(-1) // Experiments and tests that step the engine get all of it.
   const done=m.floodSpent(),cells=done-floodWork
   floodWork=done
   // Small batches time the clock and other water rather than the cells.
   if(cells>=256)cellCost+=.1*(Math.max(2e-5,Math.min(.004,cost/cells))-cellCost)
  },
  flowStep(dt,view){
   if(!m?.flowStep)return
   const mark=performance.now()
   // The tracking camera may be kilometres ahead of the player during
   // map travel. Wake its water before drawing the first frame there.
   if(view&&m.riverView){
    if(view.body)m.riverView(0,0,-1)
    else m.riverView(...local(view),Math.max(2100,6*(view.h||0)))
   }
   this.stepRoute(dt)
   // All cameras feed unscaled play seconds. Scale exactly once here,
   // before subdividing for the native solver and the station meters.
   const speed=typeof skyTime==='undefined'?1:skyTime.speed
   if(!(speed>0&&dt>0)){waterCost=0;return}
   const elapsed=dt*speed
   // A long-running source may stay awake. Keep input and the camera live
   // while its queued local work continues on the same clock.
   if(settling){this.jumpWater(elapsed);return}
   // Time owed to a previous channel layout cannot flow through a
   // newly opened gate. Holds leave both clocks untouched.
   const revision=m.worldRevision()
   if(revision!==waterRevision){waterDebt=0;waterRevision=revision}
   waterDebt+=elapsed
   waterSeconds+=elapsed
   let result
   if(speed>4||waterDebt>4||waterDebt>elapsed+1e-8){
    // Only local exchanges need CFL-safe substeps. Carry that work
    // forward until it settles, even after leaving fast forward.
    // One quarter second is up to eight ticks. Ask for less at a time while
    // the ticks are dear, or a single step could overrun the whole budget.
    const budget=speed>4?8:4,paced=this.paceFlood(budget-1),start=performance.now()
    let held=!!m.flowHeld?.()
    for(let i=0;i<256&&(held||waterDebt>1e-9);i++){
     const step=held?0:Math.min(stepSlice,waterDebt),began=performance.now()
     if(!m.flowLocal(step)){m.ageFloodSoil?.(waterDebt-step);waterDebt=0;break}
     waterDebt-=step
     const at=performance.now()
     if(step)this.fitSlice(step,at-began,budget)
     held=!!m.flowHeld?.()
     if(held||at-mark>=budget)break
    }
    if(paced)this.learnFlood(performance.now()-start)
    // Regional storage, dated river arrivals and pressure tanks
    // integrate the full interval without replaying thousands of frames.
    result=m.flowCalendar(elapsed)
    globalThis.fieldStation?.tick?.(elapsed)
   }else{
    this.refreshFlood(view)
    const near=view&&!view.body&&m.floodClose?.(...local(view),400)
    // A slow computer draws fewer frames, so each one has to do more.
    const paced=this.paceFlood((near?4:1.5)*Math.max(1,Math.min(near?2:4,60*dt))),began=performance.now()
    while(waterDebt>1e-9){
     const step=Math.min(.25,waterDebt)
     result=m.flowStep(step);waterDebt-=step
     globalThis.fieldStation?.tick?.(step)
     if(waterDebt>0&&!globalThis.fieldSession&&m.waterWork&&!(m.waterWork()&15)){
      m.ageFloodSoil?.(waterDebt)
      waterDebt=0;break
     }
    }
    if(paced)this.learnFlood(performance.now()-began)
   }
   const cost=performance.now()-mark
   hydraulicCPU+=cost
   waterCost+=.12*(cost-waterCost)
   return result
  },
  survey,surfaceEdit,get keyframes(){return {...cacheStats,pages:bands.reduce((n,b)=>n+b.frames.size,0)}},regional,surveyReady:p=>bands.every(b=>p.h>b.start||b.ready&&b.fade>=1&&!b.job),landforms,reliefPyramid,get refinement(){return bands.filter(b=>b.ready).map(b=>b.step)},islands:()=>new Uint8Array(m.memory.buffer,m.islands(),768*1024),coast:()=>new Uint8Array(m.memory.buffer,m.coast(),3584*1024),gradient,wildlifeStats:()=>config?.slice(220,235),
  ground:(x,y)=>m.elevation(x,y),sighting:()=>[config[148],config[149],config[156],config[157],config[158]],
  // Leave prints where the player and nearby friends have just stepped.
  footprints(q,dt){
   if(m&&q.walk&&!q.body&&!globalThis.groundId)globalThis.tracks?.step(m,...local(q),dt,'0/'+(room||globalThis.worldVault?.current?.id||''),s.rain||0)
   globalThis.bootDust?.wear((globalThis.groundId||0)+'/'+(q.body||0),dt,!!q.swim||!q.body&&s.rain>.3,!!q.body,kind(q.body||0))
   if(!m||typeof footprints==='undefined'||!q.walk||q.body!==(globalThis.groundId||0)||q.jump>4)return
   const [x,y]=local(q),list=[]
   if(joined)for(const [id,peer] of peers){
    const {a}=peer
    if(a[0]!==q.body||a[11]>=0)continue
    const [e,n,d]=crewVector(q,peer)
    if(d<footprints.reach){const way=crewMotion.pose(peer);list.push({id,x:x+e,y:y+n,yaw:way.yaw,v:way.v,lift:way.lift,foot:way.mode===2&&!way.car&&a[22]?.[0]!==2})}
   }
   footprints.step(m,q,x,y,height(q),dt,(globalThis.groundId||0)+'/'+(room||globalThis.worldVault?.current?.id||''),s.rain||0,list)
  },
  takeBody(){const seen=crewSeen;crewSeen=null;return seen},
  walkTread,footfalls,bootsNow,landedAt,exitBlocked,get indoors(){return indoors},get severe(){return severe},height,ride,local,water,line,inGallery:q=>!!(m?.tubeZone&&m.tubeZone(...local(q)))||underground(q,...local(q)),
  swimSpace,swimClear(q,dx,dy){
   const [x,y]=local(q),a=x+dx,b=y+dy
   const site=swimSite(q,a,b)
   if(site){
    const feet=q.feet??line(q)-Math.min(water(q),1.26)
    return site.floor<=feet+.53&&site.roof>=Math.max(feet,site.floor)+1.96
   }
   if(caveLine(q,x,y)> -1e6){
    const z=m.footing(a,b,q.feet+.9)
    return z<=q.feet+.91&&m.ceiling(a,b,z)>Math.max(z,q.feet)+1.8
   }
   return !m.modified(Math.floor(a),Math.floor(b))&&m.terrainLevel(a,b)-m.terrainLevel(x,y)<.9
  },shore:q=>m?.shoreDistance(...local(q))??9999,region:q=>m?.region(...local(q))||0,weight,chartScale,openSky,beyond,solidReach,bootGrains,boom,clearance,init,present,spaceCamera,surfaceCrew,suitLayer,cabinCrew,deflect,stoneCap:(x,y,z)=>m?.contactSites&&m.contactStamp?stoneTop(stoneContacts(x,y).rocks,x,y,z):z,stones:(x,y)=>m?.contactSites?steppingStones(x,y):[],get accelerated(){return !!renderer}}
})()
