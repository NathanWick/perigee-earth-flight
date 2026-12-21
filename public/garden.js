// Monotonic world time. A year need not allocate 31 million simulation
// ticks. Plants integrate across calendar days and remember their water.
function gardenModel(m,initial){
 const epoch=Date.UTC(2020,0,1),day=86400000
 const crops=[['Radish',30],['Tomato',60],['Sunflower',75]]
 const status=['Healthy','Thirsty','Beetles','Blight','Sunburn','Dead']
 const stages=['Seed','Sprout','Young','Growing','Flowering','Harvest','Stubble']
 const plots=initial?.plots?.map(p=>({...p}))||[],basket=initial?.basket?.slice()||[0,0,0]
 let days=initial?.days??0
 const sat=x=>Math.min(1,Math.max(0,x))
 const sunlight=(p,d=days)=>Math.cos(.582+p.y/6371000-.409*Math.sin((Math.floor(d)-80)*Math.PI*2/365.2425))
 const date=d=>new Date(epoch+day*d).toISOString().slice(0,10)
 function find(x,y){return plots.find(p=>Math.hypot(p.x-x,p.y-y)<1.1)}
 function stage(p){return p.picked?6:p.g>=1?5:p.g>=.72?4:p.g>=.38?3:p.g>=.17?2:p.g>=.04?1:0}
 function plant(x,y,type){
  const prev=find(x,y)
  if(prev&&!prev.picked&&prev.issue!==5)return false
  if(m.waterDepth(x,y)>.02||m.soilAt(x,y)<.93||m.modified(x,y)||m.shaftAt(x,y))return false
  const z=m.terrainLevel(x,y)
  if(!prev&&plots.length>=256)return false
  const p={type,x,y,z,born:days,g:0,wet:m.rootWetness(x,y,z),damage:0,issue:0,ripe:-1,picked:false}
  if(prev)plots.splice(plots.indexOf(prev),1)
  plots.push(p)
  return p
 }
 function harvest(p){
  if(!p||p.picked||p.issue===5||p.g<1)return 0
  const amount=p.damage<.22?3:p.damage<.55?2:1
  p.picked=true;basket[p.type]+=amount
  return amount
 }
 function advance(delta){
  if(!(delta>0))return
  const end=Math.min(29585,days+delta)
  for(const p of plots){
   if(p.picked||p.issue===5)continue
   const z=m.terrainLevel(p.x,p.y),depth=m.waterDepth(p.x,p.y)
   if(Math.abs(z-depth-p.z)>.65){p.issue=5;continue}
   const target=m.rootWetness(p.x,p.y,p.z)
   const tilled=m.tilled?.(p.x,p.y)
   const length=crops[p.type][1]
   // One exposure per day, deterministic across save and replay. Use
   // latitude and the seasonal noon angle for heat stress.
   for(let d=days;d<end&&p.issue!==5;){
    const next=Math.min(end,Math.floor(d)+1),step=next-d
    const k=target>p.wet?(tilled?.34:.55):2.6
    const avg=target+(p.wet-target)*(-Math.expm1(-step/k))*k/step
    p.wet=target+(p.wet-target)*Math.exp(-step/k)
    const sun=sunlight(p,d)
    const bugs=Math.abs(31*p.x+13*p.y+Math.floor(d)+p.type*5)%37<3
    p.issue=depth>.03?3:avg<.23?(sun>.91?4:1):bugs?2:0
    const stress=[0,.065,.018,.19,.095][p.issue]
    p.damage=sat(p.damage+step*(stress||-.016))
    const gain=step*sat((avg-.18)/(tilled?.42:.49))*(p.issue===3?0:1)/length
    if(p.ripe<0&&p.g+gain>=1-1e-8){p.ripe=next;p.g=1}
    else p.g=sat(p.g+gain)
    if(p.damage>=1||p.ripe>=0&&next-p.ripe>=14||next-p.born>length*3)p.issue=5
    d=next
   }
  }
  days=end
 }
 function snapshot(){return {days,plots:plots.map(p=>({...p})),basket:basket.slice()}}
 return {advance,sunlight,find,plant,harvest,snapshot,crops,plots,basket,stages,status,stage,date,get days(){return days}}
}
function checkGarden(data){
 if(data==null)return
 const within=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b
 if(!within(data.days,0,29585)||!Array.isArray(data.basket)||data.basket.length!==3||
  data.basket.some(n=>!Number.isSafeInteger(n)||n<0)||!Array.isArray(data.plots)||data.plots.length>256||
  data.plots.some(p=>!p||![p.x,p.y,p.type,p.issue].every(Number.isInteger)||!within(p.x,-30000000,30000000)||
   !within(p.y,-16000000,16000000)||!within(p.z,-30000,30000)||!within(p.type,0,2)||!within(p.issue,0,5)||
   !within(p.born,0,data.days)||!within(p.ripe,-1,data.days)||typeof p.picked!=='boolean'||(p.grazed!=null&&typeof p.grazed!=='boolean')||
   ![p.damage,p.wet,p.g].every(n=>within(n,0,1))))throw Error('Invalid garden record')
}
globalThis.garden=(()=>{
 const ids=['farmPlant','farmSeed','farmRate','farmOne','farmWeek','farmMonth','farmTwo','farmEat']
 let model,seconds=0,selected=0,focus=0,rate=1,point=null,showing=false
 const rates=[0,.5,1,1440,86400]
 const tick=()=>model??=gardenModel(alpine.hydro())
 // Consume the previous frame's grazing marks before snapshots, time
 // changes or republishing. A slot belongs to that exact plot, even if
 // a bed got cleared or the player moved during the frame.
 const published=[]
 let bufferMesh
 function collectBites(){
  if(!published.length)return
  const a=new Float32Array(bufferMesh.memory.buffer,bufferMesh.cropData(),2049)
  for(let i=0;i<published.length;i++)if(a[5+8*i]===-2){
   const bed=published[i]
   bed.grazed=bed.picked=true
   a[5+8*i]=-1
  }
 }
 function restore(data){checkGarden(data);published.length=0;model=gardenModel(alpine.hydro(),data);globalThis.wildlifeClock?.restore(data?.wildlife,model.days);seconds=0;rate=1;point=null}
 function advance(d){
  if(room||!(d>0))return
  collectBites();const before=tick().days;model.advance(d)
  globalThis.wildlifeClock?.observe(model.days,model.days-before)
 }
 function pass(dt){
  if(room||!(dt>0))return
  seconds+=dt
  if(seconds>=1){advance(seconds/86400);seconds=0}
 }
 function snapshot(){collectBites();if(seconds){advance(seconds/86400);seconds=0}return {...tick().snapshot(),wildlife:globalThis.wildlifeClock?.snapshot()}}
 function skip(days){
  if((!showing&&days!==1/24)||room||globalThis.worldEvents?.active)return
  const amount=Math.min(days,29585-tick().days,(Date.UTC(2101,0)-1-skyTime.utc)/86400000)
  if(amount<=0)return
  advance(amount)
  skyTime.set(skyTime.utc+amount*86400000,skyTime.speed,false)
  if(days>=1){rate=1;globalThis.worlds?.auto?.()}
  return amount
 }
 function hour(){
  if(!skip(1/24))return notify('Skip time in solo play between events')
  globalThis.worlds?.auto?.()
  notify('One hour later · '+new Date(skyTime.utc).toISOString().slice(11,16)+' UTC')
 }
 function draw(m,p,x,y){
  if(!m.cropData)return
  globalThis.wildlifeClock?.signs(m)
  collectBites();published.length=0;bufferMesh=m
  const a=new Float32Array(m.memory.buffer,m.cropData(),2049)
  a[0]=0
  if(room||p.body||p.h>180||!model)return
  for(const plot of model.plots){
   if(Math.abs(plot.x-x)>175||Math.abs(plot.y-y)>175)continue
   published.push(plot)
   const {type,g,picked,z,issue,wet}=plot
   a.set([plot.x,plot.y,z,wet,picked?-1:g,type,issue,Math.sin(plot.x*2.56+plot.y)*3],1+8*a[0]++)
  }
 }
 // The map and the ground tool use one panel, clock and plot list.
 let walking=null
 function leave(){
  if(!walking)return
  const old=walking;walking=null
  old.parent.insertBefore($('farmPanel'),old.next)
  $('seedKit').hidden=true
  if(old.actor===s)s.third=old.third
  setup(false)
 }
 function onFoot(){
  if(walking)return leave()
  if(room||!s.walk||s.body||s.swim||s.wings||s.riding||s.rover||s.climb||s.skydive||s.trip||
     fieldcraft.placing||fieldcraft.seated||fieldcraft.joining||globalThis.fieldItems?.busy)
   return notify('Garden on foot in solo play · Finish placing first')
  const bar=$('farmPanel')
  walking={actor:s,third:s.third,parent:bar.parentNode,next:bar.nextSibling}
  fieldcraft.releaseAxe();trail.stopBeam();giants.releaseAim?.()
  s.third=false;s.walkOrbit=0;s.tilt=Math.max(.58,s.tilt)
  $('seedKit').append(bar);$('seedKit').hidden=false
  setup(true);update(0)
 }
 function update(dt){
  collectBites()
  if(!walking)return pass(dt)
  if(s!==walking.actor||!s.walk||s.body||s.swim||s.wings||s.riding||s.rover||s.climb||s.trip||panel||s.third||fieldcraft.placing){
   leave();return pass(dt)
  }
  const hit=fieldcraft.inspect(6)
  const valid=hit&&Math.abs(hit.z-alpine.hydro().terrainLevel(hit.i,hit.j))<.35
  inspect(Math.round(hit?.i),Math.round(hit?.j),valid?0:Infinity,true,dt,notify)
  $('seedGuide').textContent=typeof pad!=='undefined'&&pad.using?pad.legend('R3 check · RT plant · D-pad choose · A use · B done'):
    'Click plant / check · X harvest · Q seed · [ ] days · Esc done'
 }
 function groundKey(k){
  if(!walking)return false
  if(k==='Escape'||k==='KeyJ')leave()
  else if(k==='KeyX'||k==='Enter')work()
  else if(k==='KeyQ')change(1)
  else if(k==='BracketLeft'||k==='BracketRight')skip(k==='BracketLeft'?1:7)
  else{
   if(/^Digit|^Key[ZVE]/.test(k)||k==='Tab')leave()
   return false
  }
  return true
 }
 function groundPad(edge){
  if(edge[11])trail.assess()
  else if(edge[1])leave()
  else if(edge[7])work(true)
  else if(edge[6])change(1)
  else pad(edge)
 }
 function aim(p){
  if(!walking||!point||!p.walk||p.mirror)return
  const [x,y]=alpine.local(p),m=alpine.hydro(),g=tick(),at=g.find(point.x,point.y)||point
  ctx.save();ctx.beginPath()
  for(let i=0;i<=24;i++){
   const a=i*Math.PI/12,u=at.x+.38*Math.sin(a),v=at.y+.38*Math.cos(a)
   const q=pointInView(p,u-x,v-y,m.terrainLevel(u,v)+.025-alpine.height(p)-p.h)
   if(!q){ctx.restore();return}
   ctx.lineTo(q[0],q[1])
  }
  ctx.fillStyle='#92ffcc33';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#bcffba';ctx.stroke();ctx.restore()
 }
 function setup(enabled){
  showing=enabled;point=null;rate=1;focus=0
  $('farmPanel').hidden=!enabled
  if(enabled)highlight()
 }
 function highlight(){ids.forEach((id,i)=>$(id).classList.toggle('chosen',i===focus))}
 function inspect(x,y,h,ready,dt,say){
  if(!showing)return
  const g=tick(),m=alpine.hydro()
  if(ready){if(rate>1)skip(rate*dt/86400);else pass(rate*dt)}
  point=ready&&h<=110?{x,y,say}:null
  const p=point&&g.find(x,y),wet=point?m.rootWetness(p?.x??x,p?.y??y,p?.z??m.terrainLevel(x,y)):0
  const text=(id,v)=>{if($(id).textContent!==v)$(id).textContent=v}
  text('farmSeed',g.crops[selected][0]+' · '+g.crops[selected][1]+'d')
  text('farmRate',rate===0?'Paused':rate===1440?'1 day/min':rate===86400?'1 day/sec':rate+'×')
  text('farmDate',g.date(g.days)+'  ·  Day '+Math.floor(g.days))
  text('farmPlant',p&&!p.picked?p.issue===5?'Clear':p.g===1?'Harvest':'Inspect':'Plant')
  text('farmEat','Eat · '+g.basket.reduce((a,b)=>a+b,0))
  text('farmStatus',!point?(walking?'Aim at soil within 6 m':'Zoom below 110 m to garden'):
   Math.round(wet*100)+'% soil  ·  '+(p?.grazed?'Grazed · Replant':p?g.crops[p.type][0]+' · '+g.stages[g.stage(p)]+(p.picked?'':' · '+g.status[p.issue]+' · '+Math.floor(g.days-p.born)+'d'):
    m.waterDepth(x,y)>.02?'Under water':wet>.44?'Good soil':'Bring a channel closer'))
  $('farmPlant').disabled=!point
  $('farmMoist').style.setProperty('--water',Math.round(wet*100)+'%')
 }
 function track(){
  if(!model?.plots.length||room)return false
  const hit=fieldcraft.inspect(9),plot=hit&&model.find(hit.i,hit.j)
  if(plot&&Math.abs(plot.z-hit.z)<1)return check(plot,model)
  return false
 }
 function check(p,g){
  return fieldCheck.open('crop/'+p.x+'/'+p.y,()=>g===model&&g.plots.includes(p)?{x:p.x,y:p.y,z:p.z+.12+p.g*.32}:null,()=>{

  const soil=alpine.hydro().rootWetness(p.x,p.y,p.z)
  const pct=n=>Math.round(n*100)+'%'
  const state=p.grazed?'Grazed':p.picked?'Harvested':p.issue===5?'Dead':p.wet<.23&&p.issue===0?'Thirsty':g.status[p.issue]
  const tip=p.picked||p.issue===5?'Replant':p.issue===3?'Drain standing water':soil<.23?'Bring water closer':p.wet<.23?'Let roots soak':p.g>=1?'Ready to harvest':'Keep growing'
  const picture=document.createElement('canvas')
  picture.width=208;picture.height=164
  const c=picture.getContext('2d')
  c.translate(104,132)
  function oval(x,y,w,h,a,color){
   c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,a,0,Math.PI*2);c.fill()
  }
  oval(0,3,86,16,0,'#563d30');oval(0,0,82,11,0,'#b27b4c')
  const limp=p.issue===5||p.wet<.23||p.issue===4,dead=p.issue===5
  const green=dead?'#895336':limp?'#dba757':p.issue===3?'#8c9751':'#72df93'
  const h=p.picked?12:limp?35:50+51*p.g
  c.fillStyle=green;c.fillRect(-4,-h,8,h)
  if(!p.picked){
   for(const side of [-1,1]){
    oval(30*side,-h*.7+(limp?12:-12),35,15,side*(limp?.48:-.45),green)
    if(p.issue===2)oval(34*side,-h*.7-12,6,5,0,'#6b3726')
   }
   if(p.g>.38&&!dead){
    if(p.type===2)for(let i=0;i<9;i++)oval(24*Math.sin(i*.698),-h+24*Math.cos(i*.698),10,18,-i*.698,'#ffca52')
    oval(0,p.type===0?-4:-h,19,19,0,['#ff5967','#ef5935','#8a451c'][p.type])
   }
  }
  const soilRate=alpine.hydro().tilled?.(p.x,p.y)?.42:.49
  const pace=Math.min(1,(p.wet-.18)/soilRate)
  const ready=p.picked||p.issue===5?'':p.g>=1?'Ripe since '+g.date(p.ripe):pace>0&&p.issue!==3?'Est. harvest '+g.date(g.days+(1-p.g)*g.crops[p.type][1]/pace):'Growth stalled'
  const sun=g.sunlight(p)
  return {kind:'Plant',title:g.crops[p.type][0],state:state+' · '+tip,picture,meters:[
   ['growth','Growth',p.g,g.stages[g.stage(p)],'neutral'],
   ['water','Root moisture',p.wet,'Soil now · '+pct(soil),p.issue===3?0:p.wet],
   ['sun','Noon sun',sun,'Seasonal exposure',p.issue===4?0:'neutral'],
   ['health','Health',p.issue===5?0:1-p.damage]],
   details:['Planted '+g.date(p.born),Math.floor(g.days-p.born)+'d old',ready]}
  })
 }
 function work(inspectOnly=false){
  collectBites()
  if(!point||!showing||room)return
  const {x,y,say}=point,g=tick(),p=g.find(x,y)
  if(walking&&p&&(inspectOnly||!p.picked&&p.issue!==5&&p.g<1))return check(p,g)
  if(p&&p.issue===5&&!p.picked){g.plots.splice(g.plots.indexOf(p),1);say('Bed cleared')}
  else if(p&&!p.picked){
   const n=g.harvest(p)
   if(!n)return say('Planted '+g.date(p.born)+' · '+Math.round(p.g*100)+'% grown')
   say('Harvested '+n+' · '+g.crops[p.type][0])
  }else if(!g.plant(x,y,selected))return say(g.plots.length>=256?'Reuse a harvested bed':'Aim at exposed soil')
  else say(g.crops[selected][0]+' planted')
  trailSound('latch',1.35);globalThis.worlds?.auto?.()
 }
 function change(i,dir=1){
  if(!showing||room)return
  if(i===0)return work()
  if(i===1)selected=(selected+3+dir)%3
  if(i===2)rate=rates[(rates.indexOf(rate)+rates.length+dir)%rates.length]
  if(i>=3&&i<=6)skip([1,7,30,60][i-3])
  if(i===7&&point){
   const g=tick(),j=g.basket.findIndex(n=>n>0)
   if(j<0)return point.say('Harvest a ripe plant first')
   g.basket[j]--;trail.eat();point.say('Ate '+g.crops[j][0]);globalThis.worlds?.auto?.()
  }
 }
 ids.forEach((id,i)=>$(id).onclick=()=>change(i))
 function pad(edge){
  if(edge[0]){change(focus);return true}
  if(edge[12]||edge[13]||edge[14]||edge[15]){
   focus=(focus+(edge[12]||edge[14]?-1:1)+ids.length)%ids.length
   highlight();return true
  }
  return false
 }
 $('seedDone').onclick=leave
 function seeds(){
  return tick().crops.map(([name],i)=>({name,section:'Garden · Seeds',tags:'plant crop farm',choose:()=>{
   if(!walking)onFoot()
   if(walking){selected=i;update(0)}
  }}))
 }
 return {seeds,track,get days(){return tick().days},hour,onFoot,leave,update,groundKey,groundPad,aim,get walking(){return !!walking},setup,pass,inspect,work,draw,pad,snapshot,restore,validate:checkGarden}
})()
