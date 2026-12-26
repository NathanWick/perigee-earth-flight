// These are setups, not simulations. Only edits, impulses and observation
// points belong here. The live engine supplies all motion and water levels.
// All positions are metre addresses in the same survey as digging and timber.
// The hydraulic solver counts actual transfers, including its 30 Hz substeps.
function millExperiment(m,point){
 let data,volume=0,energy=0,seconds=0,flow=0,watts=0,speed=0,open=false
 function gate(){
  open=!open
  for(const x of [407,405])m.edit(x,138,open?490:790,43)
 }
 return {id:'mill',place:'Zoo grounds',name:'Mill & lantern',hint:'Open the sluice. Try closing it while the wheel turns.',action:'Open sluice',
  get again(){return open?'Close sluice':'Open sluice'},
  view:point(415,128,null,3,-.31,.48),
  setup(){
   data=new Float32Array(m.memory.buffer,m.stationData(),128)
   data.fill(0)
   m.edit(400,138,500,31)
   for(let x=428;x>=412;x-=2)m.edit(x,138,510,30)
   for(let x=428;x>=412;x-=2)m.edit(x,138,310-6*(x-412),43)
   m.edit(409,138,490,43)
   for(let y=132;y<=144;y+=2)m.edit(407,y,790,43)
   m.pourWater(400,138,160)
   for(let i=0;i<480;i++)m.flowStep(.25)
   m.watchOutlet(410,138,1)
   const z=5.43
   data.set([1,411.9,138,z,0,0,m.elevation(412,135)-z,m.elevation(412,141)-z,m.elevation(414,135)-z])
  },
  run:gate,repeat:gate,
  resetMeter(){volume=energy=seconds=0;m.watchOutlet(410,138,1)},
  light(c){
   if(data[5]&&c[192]<4)c.set([data[1]+2.6,data[2]-2.8,data[3]+data[8]+2.75,-2.8*data[5]],193+4*c[192]++)
  },
  tick(dt){
   seconds+=dt
   if(seconds>=.12){
    const v=m.outletVolume(),e=m.outletEnergy()
    flow=Math.max(0,(v-volume)/seconds)
    watts=flow>.005?Math.max(0,(e-energy)*.35/seconds):0
    volume=v;energy=e;seconds=0
    data[5]=watts>=12?Math.min(1,Math.sqrt(watts/750)):0
   }
   // Inertia and bearing friction allow a short coast after the flow stops.
   speed+=(Math.min(2.4,Math.sqrt(watts/1700))-speed)*(1-Math.exp(-dt*1.7))
   if(speed<.002)speed=0
   data[4]=(data[4]+speed*dt)%(2*Math.PI)
  },
  read:()=>flow.toFixed(2)+' m³/s · '+(watts>999?(watts/1000).toFixed(1)+' kW':Math.round(watts)+' W')+' · '+(data[5]?'Lamp on':'Lamp off')
 }
}
function gardenExperiment(m,point){
 let data,open=false,elapsed=0,time=0,mean=0
 function inlet(){
  open=!open
  for(let x=-3574;x>=-3582;x-=2)m.edit(x,0,open?1480:1890,43)
 }
 return {id:'garden',place:'Ember Canyon',name:'Canal garden',hint:'Irrigate two beds. Compare the near and far rows as the soil dries.',action:'Irrigate',
  get again(){return open?'Close inlet':'Irrigate'},
  view:point(-3564,-12,null,6,-.14,.85),
  setup(){
   data=new Float32Array(m.memory.buffer,m.stationData(),128)
   data.fill(0);data.set([2,-3565,0,0])
   for(const x of [-3562,-3568])m.edit(x,0,1740,31)
   for(let x=-3556;x>=-3574;x-=2)m.edit(x,0,1480,43)
   for(let i=0;i<20;i++)m.flowStep(.25)
   for(let i=0;i<16;i++)data.set([i%8*2-7,i<8?-2.6:4,17.4,0,0,i],4+i*6)
   this.tick(.25)
  },
  run:inlet,repeat:inlet,
  tick(dt){
   elapsed+=dt
   if(elapsed<.2)return
   time+=elapsed;mean=0
   for(let i=0;i<16;i++){
    const k=4+i*6,x=data[k]-3565,y=data[k+1],z=data[k+2]=m.elevation(x,y)
    // Root moisture is a wetness index, not a second reservoir. Sample
    // nearby wet soil so a hand-dug ditch or a pour works as well.
    const target=m.rootWetness(x,y,z)
    const w=data[k+3]+=(target-data[k+3])*(1-Math.exp(-elapsed/(target>data[k+3]?3:11)))
    mean+=w/16
    data[k+4]=Math.min(1,data[k+4]+elapsed*Math.max(0,w-.22)*.105)
    data[k+5]=time*1.65+i
   }
   elapsed=0
  },
  read:()=> 'Canal '+m.waterDepth(-3565,0).toFixed(2)+' m · Soil '+Math.round(mean*100)+'% wet'
 }
}
function channelExperiment(m,wood,point){
 let posts=0,strokes=0,tool=0
 const actions=['Cut channel','Set post','Fill bank']
 function use(hit){
  if(!hit)return 'Aim at open ground'
  const [x,y]=hit
  if(Math.abs(x-412)>32||Math.abs(y-138)>28)return 'Aim near the workshop pond'
  if(tool===1){
   const z=m.elevation(x,y)
   if(wood([4,0,330,19,0x995431,x*1000,y*1000,Math.round((z+1.35)*1000),0,90,0])===false)return 'Post blocked'
   posts++
  }else{
   if(!m.edit(x,y,tool===0?415:745,43))return 'Choose another spot'
   strokes++
   if(typeof fieldcraft!=='undefined')fieldcraft.wakeGround?.(x,y,3)
  }
 }
 return {id:'channel',place:'Zoo grounds',name:'Channel workshop',hint:'Cut a flat channel through the bank. Sink posts 30 cm into the bed.',view:point(408,124,null,10,0,.72),
  setup(){
   m.edit(400,138,500,31)
   for(let x=425;x>=411;x-=2)m.edit(x,138,415,43)
   m.pourWater(400,138,140)
   for(let i=0;i<480;i++)m.flowStep(.25)
  },
  get action(){return actions[tool]},get again(){return actions[tool]},
  cycle(){tool=(tool+1)%3},
  run:use,repeat:use,
  read:()=>strokes+' cuts/fills · '+posts+' posts · '+m.waterDepth(418,138).toFixed(2)+' m'
 }
}

// Continuous gate crossings, with time-weighted contact in plan view. A
// clean jump counts, but leaving the road or skipping a gate does not.
function circuitExperiment(point){
 const gates=[[-170,-111],[-170,110],[-272,252],[-374,120],[-340,0],[-374,-120],[-272,-252]]
 let target=0,prev,start=null,on=0,best=Infinity,laps=0,finish
 const resetLap=()=>{start=prev=finish=null;target=on=0}
 function tick(){
  if(!s.rover||s.body||s.trip){if(prev)resetLap();return}
  const [x,y]=alpine.local(s),time=s.time,m=alpine.hydro()
  if(!m.racewayEnabled(-1)||Math.abs(x+272)>250||Math.abs(y)>400){resetLap();return}
  const old=prev
  prev={x,y,time}
  if(!old)return
  const dt=time-old.time,dist=Math.hypot(x-old.x,y-old.y)
  if(dt<0||dist>Math.max(15,dt*160)){resetLap();return}
  if(!dt)return
  const [a,b]=gates[target]
  const cross=old.y<b&&y>=b?(b-old.y)/(y-old.y):-1
  const line=target===0&&cross>=0&&Math.abs(old.x+cross*(x-old.x)-a)<15
  function credit(lo,hi){
   if(start===null||hi<=lo)return
   const n=Math.min(32,Math.max(1,Math.ceil(dist/2)))
   for(let i=0;i<n;i++){
    const k=lo+(hi-lo)*(i+.5)/n
    if(m.raceLane(old.x+(x-old.x)*k,old.y+(y-old.y)*k))on+=dt*(hi-lo)/n
   }
  }
  if(!line){
   credit(0,1)
   if(target&&Math.hypot(a-x,b-y)<35)target=(target+1)%gates.length
   return
  }
  const at=old.time+cross*dt
  if(start!==null){
   credit(0,cross)
   const seconds=at-start,pct=Math.min(100,100*on/seconds)
   best=Math.min(best,seconds)
   finish={seconds,pct,points:Math.round(1000*(pct/100)**2*Math.min(1,30/seconds)),at}
   laps++
  }
  start=at;target=1;on=0;credit(cross,1)
 }
 function read(){
  if(!s.rover)return 'Return to the grid to drive'
  if(start==null)return 'Drive across the checkers to start'
  const dt=s.time-start
  return 'Lap '+(laps+1)+' · '+dt.toFixed(1)+' s · '+Math.min(100,dt?100*on/dt:100).toFixed(0)+'% on track · '+(target?'Gate '+target+'/6':'Finish')
 }
 return {id:'race',place:'Pinecrest West',name:'Redtail Raceway',ground:true,truck:true,
  hint:'Cross the checkers, take six gates and stay on the dirt. Your lap starts automatically.',
  view:point(-170,-135,null,0,0,.2),action:'Back to grid',again:'Back to grid',
  tick,resetLap,read,get running(){return start!==null},get result(){return finish},
  score(){return finish&&s.time-finish.at<8?'Lap '+laps+'   '+finish.seconds.toFixed(2)+' s · '+finish.pct.toFixed(0)+'% · '+finish.points+' pts · Best '+best.toFixed(2)+' s':''}}
}
function pressureExperiment(m,point){
 const x=400,y=75,depths=[.5,2,4,2,2],diameters=[22,22,22,11,32]
 let data,last=-1
 const offset=()=>8+8*data[5]
 function refill(i){
  data.set([depths[i],0,0,diameters[i]/100,0,depths[i],0,0],8+8*i)
 }
 return {id:'pressure',place:'Pinecrest Zoo',name:'Pressure yard',
  hint:'Compare five bottom outlets. Walk to a pedestal or select a tank, then open its valve. Reset refills just that tank.',
  ground:true,view:point(x,y-20,null,0,0,-.07),
  setup(){
   data=new Float32Array(m.memory.buffer,m.stationData(),128)
   data.fill(0)
   m.edit(x,y,36,46)
   data.set([3,x,y,m.elevation(x,y),depths.length,2])
   depths.forEach((_,i)=>refill(i))
  },
  cycle(){data[5]=(data[5]+1)%depths.length},
  resetOne(){refill(data[5])},
  // Use the same sightline as the terrain tools. The lever and reset
  // cap are 52 cm apart at the top of each pedestal.
  control(){
   if(last<0)return
   const {ox,oy,oz,u,v,w}=forge.shovelRay()
   if(w>=-.01)return
   const d=(data[3]+1.17-oz)/w
   const dx=ox+u*d-x-(last-2)*5.5-1.9
   if(d<0||d>3||Math.abs(dx)>.56||Math.abs(oy+v*d-y+5)>.4)return
   return {index:last,reset:dx>0}
  },
  select(i){data[5]=i},
  get action(){return data?.[offset()+4]?'Close valve':'Open valve'},
  run(){
   const k=offset()
   if(!data[k])return 'Tank empty · Reset to refill'
   data[k+4]=1-data[k+4];data[k+6]=0
   m.stepYard(0)
  },
  tick(dt){
   m.stepYard(dt)
   // Select on approach. Manual selection still works at the podium.
   if(typeof alpine==='undefined')return
   const [a,b]=alpine.local(s)
   const near=depths.findIndex((_,i)=>Math.hypot(a-x-(i-2)*5.5-1.9,b-y+5)<2.3)
   if(near!==last&&near>=0)data[5]=near
   last=near
  },
  read(){
   const i=data[5],k=offset(),d=data[k]
   return 'Tank '+(i+1)+' · Ø '+diameters[i]+' cm · '+d.toFixed(2)+' m\n'+
    (9.81*d).toFixed(1)+' kPa · '+data[k+2].toFixed(2)+' m/s · '+(1000*data[k+7]).toFixed(1)+' L/s'
  }
 }
}
function fieldExperiments(m,wood){
 const step=seconds=>{for(let i=0;i<seconds*4;i++)m.flowStep(.25)}
 function cuts(end,from=end+6){
  for(const [a,b] of [[1,0],[0,1],[-1,0],[0,-1]])
   for(let d=from;d>=end;d-=2)m.edit(400+a*d,138+b*d,480-10*(d-6),29)
 }
 function box(start,end,left,right,bottom){
  for(let x=start+1;x<=end;x+=2)for(let y=left+1;y<=right;y+=2)
   for(let z=34;z>=bottom;z-=2)m.edit(-131072+x,157+y,z*100,34)
 }
 function quarry(from,to){
  for(let i=from;i>=to;i-=2)for(let z=19;z>=9;z-=2)
   for(let j=-2;j<=4;j+=2)m.edit(3600+i,-3600+j,z*100,34)
 }
 const depth=(x,y)=>m.waterDepth(x,y).toFixed(2)+' m'
 const rise=v=>(v>0?'+':'')+(100*v).toFixed(1)+' cm'
 const pin=(x,y)=>m.caveWater(x+.5,y+.5,99)
 const channel=(from,to)=>{for(let u=from;u>=to;u-=2)m.edit(-3600+u,0,1450,29)}
 const point=(x,y,z,alt,yaw,tilt)=>({x,y,z,alt,yaw,tilt})
 const spring=(u,z)=>m.caveWater(-131072+u+.5,157.5,z)
 let full,extra=0
 return [
  millExperiment(m,point),pressureExperiment(m,point),gardenExperiment(m,point),channelExperiment(m,wood,point),
  {id:'basin',place:'Colorado River',name:'River impact',hint:'Cut a 12 km radius basin. Follow the advancing shore from orbit to the water.',action:'Launch impact',again:'Inspect basin',
   view:point(-239700,355000,null,52,0,.9),
   survey:{x:-239700,y:355000,h:64000,r:12000},
   run(edit=(...args)=>m.edit(...args)){const {x,y,r}=this.survey;return edit(x,y,r,44)},
   read(){const {x,y}=this.survey;return 'Basin centre · '+depth(x,y)}},

  {id:'valley',place:'Colorado River',name:'Great valley',hint:'Open a 150 km valley at a narrow river inlet. Compare the water depth and surface height as you zoom.',action:'Open valley',again:'Inspect valley',
   view:point(-239700,355000,null,52,0,.9),
   survey:{x:-239700,y:355000,h:225000,r:75000},
   run(edit=(...args)=>m.edit(...args)){const {x,y,r}=this.survey;return edit(x,y,r,44)},
   read(){
    const {x,y}=this.survey,d=m.waterDepth(x,y)
    return d>.01?'Centre · '+Math.round(d)+' m deep · Surface '+Math.round(m.terrainLevel(x,y))+' m':'Centre · Dry'
   }},

  {id:'breach',place:'Colorado River',name:'Chain reaction',hint:'Breach the river and follow the surge through three connected cuts.',action:'Open breach',again:'Inspect flow',
   view:point(-239700,355000,null,52,0,.9),
   survey:{x:-239700,y:355000,h:64000,r:12000},
   prepare(edit=(...args)=>m.edit(...args)){
    const {x,y}=this.survey
    for(const offset of [23000,17700,12500])if(!m.regionCover(x+offset,y))edit(x+offset,y,5000,44)
   },
   run(edit=(...args)=>m.edit(...args)){const {x,y,r}=this.survey;this.prepare(edit);return edit(x,y,r,44)},
   read(){const {x,y}=this.survey;return 'Basin '+depth(x,y)+' · 23 km east '+depth(x+23000,y)}},

  {id:'overflow',place:'Lake Mead',name:'Break the bank',hint:'Open a narrow inlet to a dry basin. Follow the leading edge east, then watch the water rise.',action:'Open inlet',again:'Inspect water',
   view:point(-206078,319087,null,42,1.31,.78),
   survey:{x:-206078,y:319087,h:17500,r:800},
   prepare(edit=(...args)=>m.edit(...args)){
    if(!m.regionCover(-201179,320400))edit(-201179,320400,5000,44)
   },
   run(edit=(...args)=>m.edit(...args)){this.prepare(edit);const {x,y,r}=this.survey;return edit(x,y,r,44)},
   read(){return 'Centre '+depth(-201179,320400)+' · Far side '+depth(-199006,320983)}},

  {id:'pond',place:'Zoo grounds',name:'Four rivers',hint:'Open four downhill cuts from a 140 m³ pond.',action:'Open banks',
   view:point(400,112,null,32,0,.97),
   setup(){
    m.edit(400,138,500,31);m.pourWater(400,138,140);step(120)
    cuts(14,26);step(3);full=m.terrainLevel(400,138)
   },
   run(){cuts(6)},
   read:()=> 'Lake '+rise(m.terrainLevel(400,138)-full)+'  ·  East '+depth(421,138)},
  {id:'logs',place:'Zoo grounds',name:'Timber run',hint:'Send three logs down the hill toward the zoo.',action:'Roll logs',
   view:point(404,-32,null,6,0,.53),
   run(){
    for(let i=0;i<3;i++){
     const x=408+2*i,y=-20,z=m.elevation(x,y)+.9
     wood([4,0,300,22,[0x995431,0xb26e44,0x814225][i],x*1000,y*1000,Math.round(z*1000),90,0,0])
    }
   },read:()=> '3 logs  ·  3 m each  ·  West slope'},
  {id:'dam',place:'Ember Canyon',name:'Dam break',hint:'Breach an earth dam and watch the dry bed refill.',action:'Breach dam',
   view:point(-3593,-34,null,22,-.22,.62),
   setup(){for(let u=-24;u<=24;u+=8)for(let i=0;i<16;i++)m.edit(-3600+u,0,0,22);step(26)},
   run(){for(let u=-8;u<=8;u+=2)m.edit(-3600+u,0,1350,31)},
   read:()=> 'Above '+depth(-3600,16)+'  ·  Below '+depth(-3610,-15)},
  {id:'branch',place:'Ember Canyon',name:'Irrigation',hint:'Connect a dry farm channel to a flowing river.',action:'Cut inlet',
   view:point(-3576,-21,null,16,0,.69),
   setup(){channel(38,26);step(5)},run(){channel(24,18)},
   read:()=> 'River '+depth(-3600,0)+'  ·  Trench '+depth(-3564,0)},
  {id:'oasis',place:'Mirage Springs',name:'Lake & quarry',hint:'Drain a lake into a pit, then add 600 m³ at a time.',action:'Cut bank',again:'Pour 600 m³',
   view:point(3664,-3613,null,11,.38,.79),
   setup(){full=m.terrainLevel(3600,-3600);quarry(75,69)},
   run(){quarry(67,61)},repeat(){if(m.pourWater(3667,-3600,600))extra+=600},
   read:()=> 'Lake '+rise(m.terrainLevel(3600,-3600)-full)+'  ·  Pit '+depth(3672,-3600)+(extra?'  ·  +'+extra+' m³':'')},
  {id:'spring',place:'Underground',name:'Spring falls',hint:'Open a cave spring above a deep, empty pit.',action:'Open sluice',
   view:point(-131037,158.5,20,7,-1.69,.59),
   setup(){full=spring(0,34);box(26,39,-5,6,20);step(1)},
   run(){box(14,25,-2,1,28)},
   read:()=> 'Spring '+rise(spring(0,34)-full)+'  ·  Pit '+Math.max(0,spring(33,20)-20).toFixed(2)+' m'},
  {id:'cave',place:'Underground',name:'Still pool',hint:'Watch a finite cave pool empty under a skylight.',action:'Dig outlet',
   view:point(-131072,1958,97,5,1.57,.25),
   setup(){full=pin(-131080,1958)},
   run(){for(let i=24;i>=14;i-=2)for(let z=97;z<=101;z+=2)m.edit(-131080+i,1959,z*100,34)},
   read:()=> 'Lake '+rise(pin(-131080,1958)-full)+'  ·  Outlet '+Math.max(0,pin(-131056,1958)-97).toFixed(2)+' m'},
  {id:'flight',place:'Zoo grounds',name:'Touchdown',hint:'Follow the pilot from a hover into a crouched landing.',action:'Land',again:'Fly again',
   view:point(375,91,null,12,-2.14,.18),third:true,
   read:()=> 'Personal flight  ·  Third person'},
  {id:'table',place:'Zoo grounds',name:'Field kitchen',hint:'Lift a duck, set it on a table and prepare a meal or a trophy.',action:'Bring duck & stick',
   view:point(400,135.9,6,0,0,.94),ground:true,
   setup(){
    m.edit(400,138,600,31)
    const recipe=createJoinery().recipes.findIndex(r=>r[0]==='trestle')+1
    wood([4,recipe,300,24,0x70432a,400000,138000,6000,0,0,0])
   },
   run(){fieldItems.seed(400,137.05,m.elevation(400,137.05))},
   read:()=>fieldItems.label==='Set down'?'Look up at the tabletop':fieldItems.label==='Table actions'?'Pick up or prepare the item':'Aim at an item  ·  '+(pad.using?pad.legend('A'):'Enter')+' to use'},
  circuitExperiment(point)
 ]
}
if(typeof document!=='undefined')globalThis.fieldStation=(()=>{
 const isolated=!!globalThis.fieldSession
 let session=globalThis.fieldSession,prior
 const track=circuitExperiment(()=>null)
 const lap=$('lapHud')
 const list=$('stationList'),hud=$('station'),note=$('stationNote')
 const href=id=>location.pathname+(id?'?sandbox='+id:'')
 let experiment,released=false,next=0
 function visit(id){
  if(isolated)return location.replace(href(id))
  if(!s.walk||s.body||s.trip||s.riding||s.climb||fieldcraft.joining||fieldcraft.seated)return notify('Stand on Earth to visit')
  if(room&&id!=='race')return notify('Leave co-op to set up a temporary experiment')
  const roadster=!!s.rover?.roadster
  menu(false)
  if(session){
   bed.length=0
   experiment=null;hud.hidden=true;setSession('')
   const m=alpine.hydro()
   new Float32Array(m.memory.buffer,m.stationData(),128).fill(0)
   m.watchOutlet(0,0,0)
   forge.resetExperiment()
   worlds.resumeSolo()
   if(prior.rover)s.rover=prior.rover
   Object.assign(fieldcraft.goods,prior.goods)
   trials.materials=prior.materials
   trail.select(prior.tool)
   skyRules.set(s,'calm',prior.calm,true)
   prior=null
  }
  if(!id)return
  if(id==='race'&&alpine.hydro().racewayEnabled(-1)){
   delete s.rover
   track.resetLap()
   frame(circuitExperiment((x,y,z,alt,yaw,tilt)=>({x,y,z,alt,yaw,tilt})).view)
   buggy.toggle(roadster?'roadster':'truck')
   notify('Redtail · Cross the checkers to start')
   return
  }
  if(room)return notify('This older room has no track. Try a new world.')
  prior={rover:s.rover,materials:trials.materials,goods:{...fieldcraft.goods},tool:trail.selected??0,calm:skyRules.calm}
  worlds.pauseSolo()
  delete s.rover
  setSession(id)
  if(id==='race')alpine.hydro().racewayEnabled(1)
  released=false;next=0
  start()
 }
 const icons=[
  'M16 2v28M2 16h28M6 6l20 20M26 6L6 26M28 16a12 12 0 1 1-24 0 12 12 0 1 1 24 0M19 16a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  'M5 4v14h22V4M5 10h22M16 18v6q0 5 7 5M9 29h2m-6 0h1',
  'M16 25V14Q16 4 29 4Q29 16 16 16M16 20Q3 20 3 9Q14 9 16 20M2 26q7-4 14 0t14 0',
  'M2 9h7v15h14V9h7M12 18h8M12 14h8M16 2v8m-3-3 3 3 3-3',
  'M3 25q6-4 13 0t13 0M7 4l12 12m-5-12 9 9M2 9l10 10m13-3a6 6 0 1 1-12 0 6 6 0 1 1 12 0',
  'M2 6l8 19h12l8-19M7 16q4-3 9 0t9 0M10 21h12M16 3v8m-4-4 4 4 4-4',
  'M2 8c7-7 12 7 19 0s9 0 9 0M2 16c7-7 12 7 19 0s9 0 9 0M3 25h25m-5-5 5 5-5 5',
  'M2 8h9l3 9 4-6h12M3 21q4-4 9 0t9 0t9 0M4 27q4-4 9 0t9 0t8 0',
  'M16 3v26M3 16h26M12 7l4-4 4 4M12 25l4 4 4-4M7 12l-4 4 4 4M25 12l4 4-4 4',
  'M4 25l24-10M7 14a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 14h.1M22 21l6 2-3 5',
  'M4 26h24M7 25l2-19h14l2 19M9 11h14M8 17h16M12 25l1-7 4 3 2-8 2 12',
  'M6 4v24M12 4v6q0 3 3 3h12M12 28v-6q0-3 3-3h12',
  'M4 13q7 3 12 0t12 0M4 19q7 3 12 0t12 0M4 25q7 3 12 0t12 0M16 3v5',
  'M3 6h10q5 0 5 6v10M3 11h7q3 0 3 5v6M3 26q5-5 12 0t13 0M23 13v5',
  'M3 24l5-13 9-6 9 8 3 11M7 24q5-4 10 0t10 0M13 18l3-7 3 7',
  'M16 3l11 19-11-5-11 5zM7 28h18M16 17v7',
  'M3 12h26v4H3zM6 16v11h3V16M23 16v11h3V16M10 11Q11 2 16 4T22 11',
  'M5 30V3m0 2q6-4 12 0t11 0v15q-5 4-11 0T5 20M5 12q6-4 12 0t11 0M12 4v14M21 6v16'
 ]
 const places=fieldExperiments().map(({id,place,name,view},i)=>
  Object.freeze({id,place,name,x:view.x,y:view.y,icon:icons[i]}))
 for(const [i,item] of fieldExperiments().entries()){
  const b=document.createElement('button')
  b.dataset.site=item.id
  b.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+icons[i]+'"/></svg><span><small>'+item.place+'</small><strong>'+item.name+'</strong>'+item.hint+'</span>'
  b.onclick=()=>visit(item.id)
  if(item.id===session)b.setAttribute('aria-current','true')
  list.append(b)
 }
 function setSession(id){
  session=globalThis.fieldSession=id
  $('worldButton').hidden=$('padCrew').hidden=!!id
  $('fieldActions').hidden=!id
  note.textContent=id?'Temporary experiment · Exit restores your world.':'Drive Redtail in your world. Other stops are temporary experiments.'
 }
 if(session)setSession(session)
 const reset=()=>visit(experiment.id),exit=()=>visit('')
 $('stationClose').onclick=$('fieldHome').onclick=exit
 const resetOne=()=>{experiment.resetOne();next=0;update(0)}
 $('stationReset').onclick=()=>experiment?.resetOne?resetOne():reset()
 $('fieldReset').onclick=reset
 $('stationChoose').onclick=()=>{menu(true);playMenu.page('fieldPage')}
 $('fieldRelease').onclick=()=>{menu(false);release()}
 $('stationRun').onclick=release
 $('basinReset').onclick=reset
 function frame(view=experiment.view){
  const {x,y,z,alt,yaw,tilt}=view
  setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0)
  Object.assign(s,{feet:z??alpine.hydro().elevation(x,y),v:0,jv:0,east:0,north:0,jump:alt,yaw,tilt,third:!!experiment?.third,
   wings:experiment?!experiment.ground:false,gliding:false,falling:false,swim:false,landLatch:false})
 }
 // Fixture edits live outside the save journal. Rebuild the bed on undo
 // without pouring any water a second time or resetting the instruments.
 const bed=[]
 function start(){
  if(!session)return
  const live=alpine.hydro()
  const m=Object.create(live,{edit:{value:(...stroke)=>{
   const n=live.edit(...stroke)
   if(n)bed.push(stroke)
   return n
  }}})
  const sites=fieldExperiments(m,op=>forge.campEdit(0,0,op,234))
  experiment=sites.find(e=>e.id===session)||sites[0]
  trials.materials=true
  skyTime.set(Date.UTC(2026,8,26,18),1,false)
  skyRules.set(s,'calm',true)
  experiment.setup?.()
  frame()
  if(experiment.resetOne)trail.select(-1)
  else if(experiment.third)trail.select(0)
  else if(experiment.ground)trail.select(1)
  else trail.select(9)
  if(experiment.truck)buggy.toggle(typeof location!=='undefined'&&new URLSearchParams(location.search).get('vehicle')==='roadster'?'roadster':'truck')
  $('stationTitle').textContent=experiment.name
  update(0)
 }
 function release(){
  if(!experiment||paused||panel||s.trip||s.body||!s.walk||s.riding||s.climb||s.exitHop||fieldcraft.placing)return
  if(experiment.truck){
   const vehicle=s.rover?.roadster?'roadster':'truck'
   delete s.rover
   experiment.resetLap();frame();buggy.toggle(vehicle)
  }else if(experiment.survey){
   if(waitForMaps(release))return
   godMode.enter(experiment)
   released=godMode.active
  }else if(experiment.third){
   if(released){frame();released=false}
   else{s.third=true;s.gliding=true;s.landLatch=true;released=true}
  }else if(experiment.cycle){
   const error=experiment.run(forge.airPoint()?.hit)
   if(error)notify(error)
  }else if(!released){
   experiment.run();released=true
  }else if(experiment.repeat)experiment.repeat()
  else return
  next=0;update(0)
 }
 const cycle=()=>{experiment?.cycle?.();next=0;update(0)}
 function press(){
  if(!experiment?.control||!s.walk||paused||panel||s.trip||fieldcraft.placing)return false
  const target=experiment.control()
  if(!target)return false
  experiment.select(target.index)
  if(target.reset)resetOne()
  else release()
  return true
 }
 $('stationTool').onclick=cycle
 window.addEventListener('keydown',e=>{
  if(globalThis.godMode?.active)return
  if(!e.shiftKey&&!e.repeat&&e.code==='Enter'&&press()){
   e.preventDefault();e.stopImmediatePropagation();return
  }
  if(experiment?.resetOne&&e.shiftKey&&e.code==='KeyR'&&!paused&&!panel&&started){
   e.preventDefault();e.stopImmediatePropagation()
   if(!e.repeat)resetOne()
   return
  }
  if(experiment?.cycle&&e.shiftKey&&e.code==='KeyY'&&!paused&&!panel&&started){
   e.preventDefault();e.stopImmediatePropagation()
   if(!e.repeat)cycle()
   return
  }
  if(!e.shiftKey||e.code!=='Enter'||paused||panel||!started)return
  e.preventDefault();e.stopImmediatePropagation()
  if(!e.repeat)release()
 },true)
 function update(t){
  if(t<next)return
  next=t+90
  const circuit=experiment?.truck?experiment:track
  const racing=circuit.running&&!paused&&!panel&&!!s.rover
  lap.hidden=!racing||!!experiment&&!circuit.score()
  if(!lap.hidden){
   $('lapTime').textContent=experiment?'':circuit.read()
   $('lapScore').textContent=circuit.score()
  }
  if(!experiment)return
  const text=released?experiment.again||(experiment.ground?'Ready':'Released'):experiment.action
  const done=released&&!experiment.again
  const hint=pad.using?pad.legend('X + →'):'Shift + Enter'
  hud.hidden=paused||!!panel||!!s.trip||!!s.body||!s.walk||!$('padWheel').hidden
  $('stationTool').hidden=!experiment.cycle
  if(experiment.cycle)$('stationTool').textContent=(experiment.resetOne?'Next tank · ':'Change tool · ')+(pad.using?pad.legend('X + ←'):'Shift E')
  $('stationReset').textContent=experiment.resetOne?'Reset · '+(pad.using?pad.legend('X + ↓'):'Shift R'):'Reset'
  $('stationRun').disabled=$('fieldRelease').disabled=done
  $('stationRun').textContent=text+(done||mobileDisplay&&!pad.using?'':'  ·  '+hint)
  $('fieldRelease').textContent=text
  const target=experiment.control?.()
  const aim=target?'\n'+(pad.using?pad.legend('A'):'Enter')+' · '+(target.reset?'Refill':'Toggle')+' tank '+(target.index+1):''
  $('stationMeter').textContent=experiment.third?'Height '+s.jump.toFixed(1)+' m  ·  '+(s.wings?s.gliding?'Landing':'Hover':'Grounded'):experiment.read()+aim
 }
 return {places:Object.freeze(places),visit,start,release,update,cycle,press,restoreBed:m=>bed.forEach(a=>m.edit(...a)),resetMeter:()=>experiment?.resetMeter?.(),get tool(){return !experiment?.resetOne&&experiment?.cycle&&experiment.action},get yard(){return !!experiment?.resetOne},resetOne,
  tick:dt=>{if(experiment)experiment.tick?.(dt);else if(s.rover||track.running)track.tick()},light:c=>experiment?.light?.(c)}

})()
