// Supply and head are independent of the renderer. SI dimensions except
// for the public fluid ports (litres). A stationary closed valve does no work.
function hydraulicLine(){
 const length=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])
 const anchor=w=>w.intake?[w.x,w.y,w.z]:[w.x+.9*Math.cos(w.yaw),w.y+.9*Math.sin(w.yaw),w.z+.82]
 const outlet=w=>w.pipe.at(-1)||anchor(w)
 function discharge(w,tip,drive=0){
  const start=w.intake?[w.x,w.y,w.z]:anchor(w)
  let run=0,prev=start,crest=start[2]
  for(const a of w.pipe){run+=length(a,prev);prev=a;crest=Math.max(crest,a[2])}
  const hose=length(prev,tip)
  // A suction line needs priming. A non-return valve holds a primed
  // column. Combined local losses and Darcy friction for hose + pipe.
  const boost=drive*36+(w.charge>0?Math.max(0,w.depth)+5:0)
  const inlet=w.intake?w.level:w.z-w.depth,head=inlet+boost-tip[2]
  const loss=2.8+.025*run/.09*(.027/.09)**4+.032*Math.max(2,hose)/.027
  const flow=crest>inlet+boost+.2||hose>18.1?0:Math.PI*.027**2/4*1000*Math.sqrt(2*9.81*Math.max(0,head)/loss)
  return {head,flow,run,hose}
 }
 function transfer(w,m,tip,dt,drive){
  const {flow}=discharge(w,tip,drive)
  const lit=Math.min(12,flow*dt,drive>0||w.intake&&discharge({...w,charge:0},tip).flow>0?Infinity:w.charge)
  if(lit>0&&w.pending<6){
   const take=w.intake?m.drawLitres(w.x,w.y,w.z,lit):Math.min(w.reserve,lit)
   if(!w.intake)w.reserve-=take
   w.pending+=take
   if(!drive)w.charge=Math.max(0,w.charge-take)
  }
  if(w.pending<.001)return 0
  const sent=m.pourLitres(...w.target,w.pending)
  w.pending=Math.max(0,w.pending-sent)
  return sent
 }
 return {length,anchor,outlet,discharge,transfer}
}
globalThis.plumbing=(()=>{
 const line=hydraulicLine(),key='perigee.plumbing.v1',sites=[],range=18
 const finite=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<3e7)
 const valid=a=>a?.v===1&&Array.isArray(a.sites)&&a.sites.length<=48&&a.sites.every(w=>
  w&&typeof w.id==='string'&&w.id.length<=90&&typeof w.intake==='boolean'&&finite([w.x,w.y,w.z])&&Number.isFinite(w.yaw)&&
  typeof w.open==='boolean'&&typeof w.pump==='boolean'&&[w.reserve,w.pending,w.charge,w.time].every(n=>Number.isFinite(n)&&n>=0)&&
  Number.isFinite(w.capacity)&&w.capacity>=0&&w.capacity<=2500&&Number.isFinite(w.depth)&&w.depth>=-1&&w.depth<=30000&&w.reserve<=w.capacity&&w.pending<=20&&w.charge<=120&&(!w.tip||finite(w.tip))&&Array.isArray(w.pipe)&&w.pipe.length<=24&&w.pipe.every(finite))
 const water=()=>alpine.hydro(),time=()=>Math.max(0,skyTime.utc/1000)
 let held,extending,loaded=false,dirty=false,elapsed=0,last=0,nearest,hud
 const allowed=()=>typeof room!=='undefined'&&!room&&!globalThis.groundId
 function load(){
  if(loaded||!allowed())return
  loaded=true
  try{
   const a=JSON.parse(worldVault.getItem(key))
   if(valid(a))for(const w of a.sites)sites.push({...w,held:false,flow:0})
  }catch{}
 }
 function save(){
  if(!dirty||!allowed())return
  const rows=sites.map(({id,x,y,z,yaw,intake,pipe,tip,reserve,capacity,depth,charge,open,pump,pending,time})=>
   ({id,x,y,z,yaw,intake,pipe,tip,reserve,capacity,depth,charge,open,pump,pending,time}))
  worldVault.setItem(key,JSON.stringify({v:1,sites:rows}));dirty=false
 }
 function place(){
  const [x,y]=alpine.local(s)
  return [x,y,(s.feet??water().terrainLevel(x,y))+(s.jump||0)]
 }
 function floorPoint(d=1.45){
  const [a,b]=place(),angle=s.yaw-(s.third?s.walkOrbit||0:0),x=a+Math.sin(angle)*d,y=b+Math.cos(angle)*d
  return [x,y,water().terrainLevel(x,y)]
 }
 function site(id,x,y,z,yaw,intake){
  let w=sites.find(q=>q.id===id)
  if(w)return w
  if(sites.length>=48){notify('Water network full · Remove a line first');return}
  w={id,x,y,z,yaw,intake,pipe:[],tip:null,capacity:intake?0:water().wellCapacity(x,y),depth:intake?0:water().wellDepth(x,y),
   reserve:intake?0:water().wellCapacity(x,y),charge:0,
   pending:0,time:time(),open:false,pump:false,flow:0}
  sites.push(w);dirty=true
  return w
 }
 function survey(w){
  const m=water()
  if(w.intake){
   const d=m.waterDepth(w.x,w.y)
   w.level=m.terrainLevel(w.x,w.y);w.depth=d;w.wet=d>.008
  }else{
   const cap=w.capacity,now=time()
   // Recharge lazily, never by re-running the elapsed frames.
   if(w.time!==now){
    const add=Math.max(0,now-w.time)*cap/43200
    if(w.reserve<cap&&add)dirty=true
    w.reserve=Math.min(cap,w.reserve+add);w.time=now
   }
   w.wet=w.depth>0&&w.reserve>0
  }
  return w
 }
 function loose(w){
  const [x,y,z]=line.outlet(w)
  return [x+.24,y,z+.05]
 }
 function drop(){
  if(held){held.held=false;held.tip=floorPoint(.8);held.tip[2]+=.09;held=null;dirty=true}
  extending=null
 }
 function pressure(w){return w.pump?Math.max(0,Math.min(1,fieldcraft.wheelPower?.(w.x,w.y)||0)):0}
 function fill(w){
  if(trail.tinFull)return notify('Water tin already full')
  if(!w.intake&&w.reserve>=12){
   w.reserve-=12;dirty=true;trail.fillTin();notify('Tin filled · 12 L')
  }else notify('Not enough water · Wait for recharge')
 }
 function bore(t){
  load()
  const pose=fieldcraft.wellPose(t)
  if(!pose)return
  const {id,x,y,z,yaw}=pose
  const w=site(id,x,y,z,yaw,false)
  if(w)show(survey(w))
 }
 function start(){
  if(!allowed())return notify('Use plumbing on Earth in solo play')
  load()
  if(held||extending||nearest)return show(held||extending||nearest)
  for(let i=0;i<6;i++){
   const [x,y,z]=floorPoint(.6*i)
   if(water().waterDepth(x,y)<=.08)continue
   const id='inlet:'+Math.floor(x)+':'+Math.floor(y)
   const w=site(id,x,y,z,0,true)
   if(w)show(survey(w))
   return
  }
  notify('Stand by water for an intake, or craft a Village well')
 }
 function show(w){
  if(!allowed())return
  const head=line.discharge(w,w.tip||loose(w),pressure(w)),dry=!w.wet
  const drive=pressure(w),end=line.outlet(w)
  const onSite=line.length(place(),end)<4.5
  const detail=(w.intake?'Intake · '+w.depth.toFixed(1)+' m depth':dry?'Dry · Try lower, greener ground':w.depth.toFixed(1)+' m bore · '+Math.floor(w.reserve)+' L')+
    ' · '+(Math.max(0,head.head)*9.81).toFixed(0)+' kPa'
  const action=(name,glyph,note,fn,disabled=false)=>({name,note,disabled,choose:()=>{menu(false);fn();dirty=true;save()},
   art:()=>'<svg viewBox="0 0 64 64"><text x="32" y="46" text-anchor="middle" font-size="41">'+glyph+'</text></svg>'})
  const items=[
   action(w.open?'Close tap':'Open tap','🚰',head.flow.toFixed(1)+' L/s',()=>{
    globalThis.instruments?.buzz('pump')
    w.open=!w.open
    if(w.open&&!head.flow)notify('No pressure · Prime or connect a turning wheel')
   },dry&&!w.open),
   action('Prime','🔄','Hand pump · 120 L charge',()=>{
    w.charge=120;fieldcraft.windWell?.(w.id);notify('Pump primed · Open the tap')
   },dry),
   action(held===w?'Set down':'Take hose','🌀',onSite?'18 m reach':'Walk to the outlet',()=>{
    if(held===w)drop()
    else{drop();held=w;w.held=true}
   },dry||held!==w&&!onSite&&(!w.tip||line.length(place(),w.tip)>3)),
   action('Reel in','🧵','Coil at the outlet',()=>{drop();w.tip=null;w.open=false}),
   action(w.pump?'Remove pump':'Wheel pump','⚙️',drive?'Driven · '+Math.round(drive*100)+'%':'Set a wheel in moving water nearby',()=>{w.pump=!w.pump}),
   action('Lay pipe','🛠️','Walk up to 30 m per section',()=>{drop();extending=w;w.open=false;w.tip=null},w.pipe.length>=24||!onSite),
   action('Undo pipe','↶','Remove last section',()=>{drop();w.pipe.pop();w.tip=null;w.open=false},!w.pipe.length),
   w.intake?action('Remove line','✕','Return intake',()=>{drop();sites.splice(sites.indexOf(w),1)},w.pending>0):
    action('Fill tin','🪣','12 L · Draw from well',()=>fill(w),dry||trail.tinFull||!onSite||w.pipe.length>0)
  ]
  // The visible setting and the operation use the same site object.
  // Opening the valve returns to play so the fluid solver can advance.
  items[0].readState=()=>w.open
  items[4].readState=()=>w.pump
  items[1].readState=()=>w.charge>0?'Primed':null
  menu(true);document.getElementById('menu').close()
  itemDial.show({title:w.intake?'Water line':'Village well',detail,items,exit:()=>menu(false)})
 }
 function use(){
  if(!allowed()||!s.walk||s.rover||s.riding)return false
  if(extending){
   const p=floorPoint(.65);p[2]+=.15
   const d=line.length(p,line.outlet(extending))
   if(d>30){notify('Move closer · 30 m per pipe');return true}
   if(d>.5)extending.pipe.push(p)
   extending=null;dirty=true;save();return true
  }
  if(held||nearest){show(held||nearest);return true}
  return false
 }
 function step(dt){
  if(!allowed()||!water()?.wellDepth)return
  load()
  if(!sites.length){if(hud)hud.hidden=true;return}
  const p=place(),m=water()
  if((held||extending)&&(!s.walk||s.rover||s.riding||s.wings||s.trip))drop()
  elapsed+=dt
  const tick=elapsed>=.22,sim=time(),delta=last?Math.max(0,sim-last):elapsed
  if(tick){last=sim;elapsed=0}
  nearest=null
  for(let i=sites.length-1;i>=0;i--){
   const w=sites[i]
   if(!w.intake&&(tick||w.wet==null)){
    const a=fieldcraft.wellPose(w.id)
    if(!a){if(held===w||extending===w)drop();sites.splice(i,1);dirty=true;continue}
    if(Math.hypot(w.x-a.x,w.y-a.y,w.z-a.z)>.3||Math.abs(w.yaw-a.yaw)>.02){
     if(held===w||extending===w)drop()
     const cap=m.wellCapacity(a.x,a.y)
     Object.assign(w,a,{open:false,charge:0,pipe:[],tip:null,reserve:Math.min(cap,w.reserve),capacity:cap,depth:m.wellDepth(a.x,a.y),time:sim,wet:false});dirty=true
    }
   }
   const end=line.outlet(w),d=line.length(p,end)
   if(w.wet==null||tick&&(w.open||d<7))survey(w)
   if(held===w){
    if(d>range-1){drop();w.tip=loose(w);notify('Hose limit · Extend the pipe')}
    else{
     const yaw=s.yaw-(s.third?s.walkOrbit||0:0),pitch=s.tilt||0
     const f=s.third?.55:.64*Math.cos(pitch)-.14*Math.sin(pitch)
     const h=(s.third?1.09:1.72-.64*Math.sin(pitch)-.14*Math.cos(pitch))-(s.crouch||0)
     w.tip=[p[0]+Math.sin(yaw)*f+.2*Math.cos(yaw),p[1]+Math.cos(yaw)*f-.2*Math.sin(yaw),p[2]+h]
    }
   }
   if(!s.rover&&s.walk&&!s.riding&&(d<2.35||w.tip&&line.length(p,w.tip)<1.9))nearest=w
   if(!w.open||!w.wet&&!w.pending){w.flow=0;continue}
   w.target=held===w?floorPoint(2.4):[w.tip?.[0]??end[0]+.4,w.tip?.[1]??end[1],0]
   w.target[2]=m.terrainLevel(w.target[0],w.target[1])
   if(!tick)continue
   const drive=pressure(w),seconds=Math.min(60,delta)
   // Bounded batches for a time jump. Never discard an unaccepted dose.
   const sent=seconds&&line.transfer(w,m,w.tip||loose(w),seconds,drive)
   w.flow=seconds?sent/seconds:0
   if(sent||w.pending)dirty=true
   if(!w.intake&&!w.reserve&&!w.pending)w.open=false
  }
  const w=extending||held||nearest
  if(!hud&&!w)return
  if(!hud){
   hud=document.createElement('button');hud.id='hoseAction'
   hud.onclick=()=>use();document.body.append(hud)
  }
  hud.hidden=!w||paused||!!panel||globalThis.godMode?.active
  if(!hud.hidden){
   const key=typeof pad!=='undefined'&&pad.using?pad.legend('Y'):'F'
   const readout=key+' · '+(extending?'Place pipe · '+line.length(p,line.outlet(w)).toFixed(1)+' / 30 m':(held?'Hose':'Spigot')+' · '+(w.open?w.flow.toFixed(1)+' L/s':'Closed'))
   if(hud.textContent!==readout)hud.textContent=readout
  }
 }
 function draw(p){
  if(!sites.length||!allowed())return globalThis.plumbingArt?.frame(p,[])
  const w=extending||held||nearest
  if(w&&!hud?.hidden)globalThis.instruments?.plumbing(p,w,line,w.tip||loose(w),pressure(w))
  globalThis.plumbingArt?.frame(p,sites.map(w=>({...w,tip:w.wet?w.tip||loose(w):null})))
 }
 return {bore,start,use,step,save,valid,draw,get holding(){return !!held},get active(){return sites.length>0}}
})()
