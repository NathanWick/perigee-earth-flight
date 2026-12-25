// Solo observations, bounded by recently active territories. Biology on
// ordinary frames is still owned by the behaviour/foraging simulation.
// A time skip is a local resource estimate, not a replay of every step.
globalThis.wildlifeClock=(()=>{
 const causes=['Dehydration','Starvation','Predation','Old age','Drowning','Hunted','Injury']
 // Creatures live by their own clock (living-clock.js), the player by s.time.
 const alive=()=>globalThis.livingClock?.now()??s.time
 const records=new Map(),traces=[],history=[],losses=new Map(),resume=new Set(),births=new Map()
 let nextBirth=-Infinity
 let seed=(Math.random()*4294967296)>>>0
 function trait(id,salt){
  let n=(id^seed^salt)>>>0
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  return ((n^(n>>>16))>>>0)/4294967296
 }
 function remove(id,m){
  if(typeof companions!=='undefined'&&companions.eraseAnimal)companions.eraseAnimal(id)
  else m?.eraseAnimal?.(id)
 }
 function reapply(m){
  for(const id of losses.keys())remove(id,m)
  for(const [id,day] of births)m?.reborn?.(id,Math.floor(day))
 }
 // Every place in a herd is filled again. Once the body is back in the soil,
 // a young one is born there. Where nobody is left, a young adult moves in.
 // Animals that were lost before this rule have no date and stay gone.
 function lose(id,r){
  r.back=r.day+lasting(r.type,r.scale||lifeProfiles[r.type]?.scale||1)+2+10*frac(id,5107)
  losses.set(id,r);nextBirth=Math.min(nextBirth,r.back)
  records.delete('w'+id)
 }
 // An animal the player or a vehicle killed, reported by its body.
 function died(o,cause){
  if(!Number.isFinite(lastDay)||losses.has(o.id)||typeof room!=='undefined'&&room||globalThis.fieldSession)return
  lose(o.id,{type:o.type,day:lastDay,x:o.x,y:o.y,z:o.z,cause,scale:o.scale||o.k})
  remove(o.id,typeof alpine!=='undefined'?alpine.hydro():null)
 }
 function renew(m,days){
  if(days<nextBirth)return
  nextBirth=Infinity
  const back=new Set()
  for(const [id,r] of losses){
   if(!Number.isFinite(r.back))continue
   // A body someone keeps is not replaced yet.
   if(r.back<=days&&globalThis.fieldItems?.holds?.(id))r.back=days+1
   if(r.back>days){nextBirth=Math.min(nextBirth,r.back);continue}
   losses.delete(id);births.delete(id);births.set(id,r.back)
   // The newcomer does not take over the hunger of the one before it.
   records.delete('w'+id);resume.delete('w'+id);trail.reborn?.(id)
   back.add(id)
  }
  if(births.size>4096)for(const id of [...births.keys()].slice(0,births.size-4096))births.delete(id)
  if(back.size){
   if(typeof companions!=='undefined'&&companions.restoreAnimals)companions.restoreAnimals(id=>back.has(id))
   reapply(m)
  }
 }
 function carcass(m){
  const ptr=m?.wildCatch?.()
  if(!ptr)return
  const [id,type,hunter,x,y,z,scale,a]=new Float64Array(m.memory.buffer,ptr,8)
  return {id,type,hunter,x,y,z,scale,a,cause:'Predation · '+species[hunter]}
 }
 function recordCatch(m,days){
  const o=carcass(m)
  if(!o||losses.has(o.id))return
  const {id,type,hunter,x,y,z}=o,key='w'+id
  const r=vitals(id)||{type,hungry:0,dry:0,ill:0,fed:days,drank:days,pee:days,stool:days,meals:0}
  const cause='Predation'
  lose(id,{type,hunter,x,y,z,day:days,cause,scale:o.scale,hungry:r.hungry,dry:r.dry})
  records.set(key,Object.assign(r,{last:days,health:0,dead:true,cause}))
  remove(id,m)
 }
 // A body goes back to the soil. A mouse takes days and an elephant a month.
 // Its size on any date follows from the day it died, with nothing in between.
 // `whole` is its size then, less what others have eaten since.
 function lasting(type,whole){
  return Math.max(3,Math.min(30,4*things.mass('animal',{type,scale:whole})**.25))
 }
 // Returns false once nothing is left of it.
 function wither(o,day){
  if(!Number.isFinite(day))return true
  o.whole??=o.scale
  // Saved bodies from before this had no date, and a clock can be set back.
  if(!(o.died<=day))o.died=day
  const t=(day-o.died)/lasting(o.type,o.whole)
  if(t>=1||!(o.whole>.02))return false
  o.scale=o.whole*(t<.15?1:Math.sqrt((1-t)/.85))
  return true
 }
 // What scavengers and hunters took, as a share of the body's weight.
 function devour(o,share){
  o.whole=Math.cbrt(Math.max(0,1-share))*(o.whole??o.scale)
 }
 function vitals(id){return records.get('w'+id)}
 // Stress accumulates only while reserves are exhausted. Recovery needs
 // a meal or a drink. Count time in view, never time spent on a trip.
 function metabolism(r,dt,food,water){
  const f=r.starved||0,w=r.parched||0
  r.starved=food>=.98?f+dt:Math.max(0,f-2*dt)
  r.parched=water>=.98?w+dt:Math.max(0,w-3*dt)
  const tolerance=r.vigor
  r.health=sat(tolerance-Math.max(r.starved/150,r.parched/90))
  if(r.health>0)return
  return r.parched/90>=tolerance&&(r.starved/150<tolerance||90*tolerance-w<=150*tolerance-f)?'Dehydration':'Starvation'
 }
 // What goes in comes out. Of a stomach of food or a full drink the body keeps
 // some, as warmth, growth and breath, and the rest is on its way through.
 // Every dropping takes its part of that along, so how many there are and how
 // big they are follows from the meals. Not saved: a loaded world starts empty.
 const guts=new WeakMap(),through={food:.6,water:.55},pile=.13,puddle=.12
 const gut=r=>{let g=guts.get(r);if(!g)guts.set(r,g={food:0,water:0});return g}
 function digest(r,food,water){
  const g=gut(r)
  // More than a few droppings' worth never waits, also after a skipped week.
  for(const [k,v,room] of [['food',food,4*pile],['water',water,3*puddle]])g[k]+=matter.pass(v,v,Math.max(0,room-g[k]),through[k]).got
  return g
 }
 let lastDay=0,lastPoll=0,accelerated=0,dirty=true
 const sat=x=>Math.max(0,Math.min(1,x))
 const frac=(id,salt)=>((Math.imul(id,1664525)+salt)>>>0)/4294967296
 // Shape and number of each dropping, beside the saved rows so that saves
 // keep their form. A dropping from an older visit has the plain shape.
 const kinds=new WeakMap(),shapes=['','pellets','balls','pat','twist','splash','tubes']
 let trodden=-1
 function signs(m){
  const other=globalThis.tracks
  if(!dirty&&(other?.version??-1)===trodden||!m?.animalSigns)return
  trodden=other?.version??-1
  const rows=traces.map(r=>{
   const [x,y,k,a,expires,wet]=r,[shape,id]=kinds.get(r)||[0,0]
   return [x,y,k,a,wet?expires-lastDay>.00198?2:1:0,shape,wet?0:sat(1-(expires-lastDay)/3),id]
  }).concat((other?.droppings||[]).map(q=>[q.x,q.y,Math.max(.28,Math.min(1.6,q.k)),q.a,0,q.scat,q.old,q.n])).slice(0,240)
  const list=new Float32Array(m.memory.buffer,m.animalSigns(),1+8*240)
  list[0]=rows.length
  rows.forEach((r,i)=>list.set(r,1+i*8))
  dirty=false
 }
 function resources(m,o,profile,local){
  // Count a meal only where a plausible supply is present. Keep the
  // real hunting and real grazing decisions in the regular simulation.
  const {x,y}=o
  const plant=['graze','browse','forage','nectar'].includes(profile.food)&&m.wildForage
  const edible=(u,v)=>plant?!!m.wildForage(u,v,o.type,1):m.soilAt(u,v)>.65
  let wet=m.waterDepth(x,y)>.04,soil=edible(x,y)
  const addr=!o.ref&&m.wildPlan?.(o.id)
  if(addr){
   // The engine remembers sources within a day's walk.
   const [diet,fx,fy,water,wx,wy]=new Float32Array(m.memory.buffer,addr,6)
   wet||=water&&m.waterDepth(wx,wy)>.035
   soil||=plant&&diet>0&&diet<4&&edible(fx,fy)
  }
  for(let j=0;j<8&&(!wet||!soil);j++){
   const a=j*.7854,u=x+5*Math.cos(a),v=y+5*Math.sin(a)
   wet||=m.waterDepth(u,v)>.04;soil||=edible(u,v)
  }
  const food=profile.food
  const sky=globalThis.worldClimate?.at(x,y,o.z,wet?1:.52)
  // A plant-based meal needs active vegetation or stored browse.
  // A frozen or dark site no longer provides an unlimited food source.
  if(sky){
   if(!plant&&!['hunt','scavenge','filter','fish'].includes(food))
    soil&&=!sky.ice&&!sky.barren&&(food==='browse'?sky.temperature> -6:sky.growth>(food==='nectar'?.55:.075))
   if(sky.ice&&food!=='filter'&&food!=='fish')wet=false
  }
  let supply=food==='filter'||food==='fish'||plant&&profile.habitatType==='aquatic'?wet:soil
  if(food==='scavenge')supply=profile.habitatType==='aquatic'?wet:
   (trail.saveRemains?.()||[]).some(([,u,v])=>Math.hypot(u-x,v-y)<12)
  if(food==='hunt'){
   supply=local.some(p=>!p.ref&&p.type!==o.type&&Math.abs(p.x-x)<32&&Math.abs(p.y-y)<32&&
    m.dietMatch?.(o.type,p.type))||
    // Wild prey lives apart. A hunter ranges farther than the player sees.
    !o.ref&&!!m.preyNear?.(o.type,x,y)
  }
  return {wet,supply,heat:sky?sat((sky.temperature-18)/16):0,cold:sky?.frost||0}
 }
 function observe(days,elapsed){
  if(!Number.isFinite(days)||elapsed<=0)return
  lastDay=days
  for(let i=traces.length-1;i>=0;i--){
   const r=traces[i]
   if(r[4]<=days){traces.splice(i,1);dirty=true}
   else if(r[5])dirty=true
  }
  if(typeof trail==='undefined'||typeof lifeProfiles==='undefined')return
  trail.calendar?.(days,elapsed)
  if((s.body||0)!==(globalThis.groundId||0)||s.trip||globalThis.fieldSession)return
  const m=alpine.hydro()
  if(!m?.needs)return
  globalThis.wildRules?.tick(m)
  recordCatch(m,days)
  renew(m,days)
  if(!s.walk)return
  const local=trail.nearby()
  // At high frame rates no individual tick spans a whole meal.
  // Accumulate accelerated intervals so nutrition is frame independent.
  if(elapsed>=1/48||typeof skyTime!=='undefined'&&skyTime.speed>1)accelerated+=elapsed
  const skip=accelerated>=1/48
  if(!skip&&days-lastPoll<.99/86400)return
  if(skip){elapsed=accelerated;accelerated=0}
  lastPoll=days
  for(const o of local){
   const p=o.ref,id=p?p.id:o.id,profile=lifeProfiles[o.type]
   if(!id||!profile||p?.down||p?.group||p?.resident)continue
   if(!p&&losses.has(id)){remove(id,m);continue}
   const ptr=!p&&m.needs(id)
   if(!ptr&&!p)continue
   const v=ptr&&new Float32Array(m.memory.buffer,ptr,6)
   let hungry=p?p.hunger:v[0],dry=p?p.thirst:v[1],ill=p?0:v[2]
   if(!Number.isFinite(hungry+dry))continue
   const key=(p?'p':'w')+id
   let r=records.get(key)
   if(!r){
    r={type:o.type,since:days-elapsed,fed:days-elapsed,drank:days-elapsed,meals:0,
     stool:days-elapsed+2+frac(id,351),pee:days-elapsed+.15+.24*frac(id,9237)}
   }
   if(r.dead){if(!p)m.defeat(id,alive()+120);continue}
   if(!p){
    if(!Number.isFinite(r.vigor)){
     // Use the same life phase that sizes the rendered body. Age then
     // advances monotonically, even across a calendar phase wrap.
     const assessment=m.animalAssessment?.(id)
     r.age=assessment?new Float32Array(m.memory.buffer,assessment,7)[6]:trait(id,711)
     r.vigor=.8+.2*trait(id,837)-.1*r.age**4
     r.health=r.vigor
     if(!Number.isFinite(r.last)){
      ill=1-r.health
      m.seasonNeeds(id,hungry,dry,ill)
     }
    }
    if(resume.delete(key)&&[r.hungry,r.dry,r.ill].every(Number.isFinite)){
     if(Array.isArray(r.home)&&r.home.length===2&&r.home.every(Number.isFinite))m.restoreWildHome?.(id,...r.home)
     hungry=r.hungry;dry=r.dry;ill=r.ill
     m.seasonNeeds(id,hungry,dry,ill)
    }
   }
   const plan=!p&&m.wildPlan?.(id)
   if(plan){
    const [settled,x,y]=new Float32Array(m.memory.buffer,plan+24,3)
    if(settled)r.home=[x,y]
    else delete r.home
   }
   const meal=p?alive()-p.lastMeal:v[3],sip=p?alive()-p.lastDrink:v[4]
   if(meal>=0&&meal<=1.2){
    if(!r.meals)r.stool=days+(75+105*trait(id,351))/86400
    if(!r.meals||days-r.fed>4/86400)r.meals++
    r.fed=days
   }
   function drank(){
    if(!r.sipped)r.pee=days+(32+48*trait(id,9237))/86400
    r.drank=days;r.sipped=true
   }
   if(sip>=0&&sip<=1.2)drank()
   if(skip){
    const {supply,wet,heat,cold}=resources(m,o,profile,local)
    // Reserves start to run down at the first meal and the first drink.
    // Until then a new arrival stays full, wherever it was placed.
    const needs=plan?new Float32Array(m.memory.buffer,plan+48,2):[1,1]
    if(!needs[0]&&!supply)r.fed=days
    if(!needs[1]&&!wet)r.drank=days
    const satisfied=supply&&days-r.fed>=.2,water=wet&&days-r.drank>=.12
    if(satisfied){r.meals+=Math.max(1,Math.floor(elapsed));r.fed=days}
    if(water)drank()
    hungry=satisfied?.12:needs[0]||supply?sat(hungry+elapsed*(.45+.2*cold)):hungry
    // A drink lasts about a day, less in the heat.
    dry=water?.08:needs[1]||wet?sat(dry+elapsed*(.4+.25*heat)):dry
    ill=sat(Math.max(0,days-r.fed-1.5)*.35+Math.max(0,days-r.drank-.8)*.55)
    if(p){p.hunger=hungry;p.thirst=dry}
    else m.seasonNeeds(id,hungry,dry,ill)
   }
   const seconds=Math.min(2,Math.max(0,(days-(r.last??days-elapsed))*86400))
   // Over a skipped time it ate and drank as much as it used up.
   const spent=skip?elapsed:0,held=digest(r,Math.max(0,(r.hungry??hungry)-hungry+.45*spent),Math.max(0,(r.dry??dry)-dry+.4*spent))
   r.hungry=hungry;r.dry=dry;r.ill=ill;r.last=days
   if(!p){
    // Nobody wastes away before finding a first meal and a first drink.
    const begun=plan?new Float32Array(m.memory.buffer,plan+48,2):[1,1]
    let cause=metabolism(r,skip?0:seconds,begun[0]?hungry:0,begun[1]?dry:0)
    // Time skips use the existing local food/water survey. Attribute
    // simultaneous shortages to the first reserve that ran out.
    if(skip&&ill>.95){
     const food=r.fed+6*r.vigor,water=r.drank+4*r.vigor
     if(days>Math.min(food,water))cause=water<=food?'Dehydration':'Starvation'
    }
    if(profile.lifeYears){
     const dt=Math.max(0,days-(r.ageDay??days))
     r.ageDay=days;r.age+=dt/(365.2425*profile.lifeYears)
     if(r.age>=1-.002*trait(id,708))cause='Old age'
    }
    // Only continuous, observed submersion counts. A calendar jump
    // cannot prove that an animal spent the interval underwater.
    if(profile.breath==='air'&&profile.habitatType!=='aquatic'){
     // terrainLevel is the free surface. A swimmer's head can clear
     // that surface in any depth of water.
     const under=!skip&&m.waterDepth(o.x,o.y)>0&&m.terrainLevel(o.x,o.y)>o.z+.25*o.k
     r.submerged=under?(r.submerged||0)+seconds:0
     if(r.submerged>=12)cause='Drowning'
    }
    if(cause){
     r.dead=true;r.health=0;r.cause=cause
     lose(id,{type:o.type,scale:o.k,day:days,x:o.x,y:o.y,z:o.z,cause,age:r.age,vigor:r.vigor,hungry,dry})
     trail.collapse?.(o,cause)
     remove(id,m)
    }else if(!skip&&r.health<.72){
     r.ill=Math.max(ill,1-r.health);m.seasonNeeds(id,hungry,dry,r.ill)
    }
   }
   const k=Math.min(1.6,Math.max(.28,o.k))
   function trace(wet,amount){
    if(m.waterDepth(o.x,o.y)>.05||Math.abs(o.z-m.terrainLevel(o.x,o.y))>k*1.9)return
    if(traces.length>=160)traces.shift()
    const x=o.x-.57*k*Math.cos(o.a),y=o.y-.57*k*Math.sin(o.a),size=Math.min(1.6,Math.max(.2,k*Math.cbrt(amount/(wet?puddle:pile))))
    traces.push([x,y,size,o.a,days+(wet?.002:3),+wet])
    if(!wet)kinds.set(traces.at(-1),[Math.max(0,shapes.indexOf(profile.scat)),id%65536])
    // It feeds the grass that it lands on.
    m.grassFed?.(x,y,amount)
    dirty=true
   }
   // It goes when enough has come together, and again soon if there is more.
   if(!r.dead&&days>=r.stool&&r.meals&&held.food>=.5*pile){
    const out=Math.min(held.food,held.food<1.5*pile?1:pile);trace(false,out);held.food-=out
    r.stool=days+(100+160*frac(id,739))/86400;if(held.food<.5*pile)r.meals=0
   }
   if(!r.dead&&days>=r.pee&&r.sipped&&held.water>=.5*puddle){
    const out=Math.min(held.water,held.water<1.5*puddle?1:puddle);trace(true,out);held.water-=out
    r.pee=days+(240+400*frac(id,48))/86400;if(held.water<.5*puddle)r.sipped=false
   }
   records.delete(key);records.set(key,r)
   if(records.size>4096)records.delete(records.keys().next().value)
  }
  const day=Math.floor(days)
  if(day!==history.at(-1)?.day){
   history.push({day,rows:table()})
   if(history.length>14)history.shift()
  }
  signs(m)
 }
 function table(){
  const counts=new Map()
  for(const [key,r] of records){
   if(key[0]!=='w')continue
   const row=counts.get(r.type)||[r.type,0,0,0,0]
   row[1]++;row[2]+=!r.dead&&r.hungry>.5;row[3]+=!r.dead&&r.dry>.4;row[4]+=!!r.dead
   counts.set(r.type,row)
  }
  return [...counts.values()].sort((a,b)=>b[1]-a[1])
 }
 function report(){
  const d=$('census'),body=$('censusRows'),select=$('censusDay')
  menu(true);$('menu').close()
  select.replaceChildren(new Option('Now',''),...history.map(({day},i)=>new Option('Day '+day,i)))
  select.onchange=()=>{
   const rows=select.value===''?table():history[+select.value].rows
   body.replaceChildren()
   const day=select.value===''?Infinity:history[+select.value].day
   const list=[...losses.values()].filter(r=>Math.floor(r.day)<=day)
   $('lossTotals').textContent=causes.map(c=>c+' '+list.filter(r=>r.cause===c).length).concat('Born '+[...births.values()].filter(d=>Math.floor(d)<=day).length).join('  ·  ')
   $('lossPanel').open=list.length>0
   const log=$('lossRows')
   log.replaceChildren()
   for(const r of list.slice(-24).reverse()){
    const row=log.insertRow()
    const seconds=Math.floor(r.day*86400+1e-6)
    const time=[3600,60,1].map(d=>String(Math.floor(seconds/d)%(d===3600?24:60)).padStart(2,'0')).join(':')
    for(const v of [species[r.type],r.cause+(species[r.hunter]?' · '+species[r.hunter]:''),Math.floor(seconds/86400)+' · '+time,Math.round(r.x)+', '+Math.round(r.y)])row.insertCell().textContent=v
   }
   for(const [type,...values] of rows){
    const row=body.insertRow()
    for(const v of [species[type],lifeProfiles[type].food,...values])row.insertCell().textContent=v
   }
  }
  select.onchange();d.onclose=()=>menu(false);d.showModal();d.scrollTop=0
 }
 function snapshot(){return {records:[...records],traces,history,accelerated,seed,losses:[...losses],births:[...births],remains:typeof trail!=='undefined'?trail.saveRemains?.():[]}}
 function restore(data,day=0){
  seed=Number.isInteger(data?.seed)?data.seed>>>0:(Math.random()*4294967296)>>>0
  if(typeof alpine!=='undefined')alpine.hydro()?.populationSeed?.(seed)
  losses.clear();resume.clear();births.clear();nextBirth=-Infinity
  if(Array.isArray(data?.births))for(const pair of data.births.slice(-4096))
   if(Array.isArray(pair)&&pair[0]>0&&pair[0]===(pair[0]>>>0)&&Number.isFinite(pair[1]))births.set(pair[0],pair[1])
  if(Array.isArray(data?.losses))for(const pair of data.losses){
   if(!Array.isArray(pair))continue
   const [id,r]=pair
   if(id>0&&id===(id>>>0)&&Number.isInteger(r?.type)&&lifeProfiles[r.type]&&
    causes.includes(r.cause)&&[r.day,r.x,r.y,r.z].every(Number.isFinite))losses.set(id,r)
  }
  if(typeof alpine!=='undefined'){alpine.hydro()?.clearReborn?.();reapply(alpine.hydro())}
  const poses=Array.isArray(data?.remains)?data.remains.slice(-128):[]
  if(typeof trail!=='undefined')trail.restoreRemains?.(poses.filter(row=>
   Array.isArray(row)&&row.length===8&&row.every(Number.isFinite)&&losses.has(row[0])&&
   Math.abs(row[1])<3e7&&Math.abs(row[2])<1.6e7&&Math.abs(row[3])<3e4&&
   row[5]>0&&row[5]<100&&Math.abs(row[6])===1&&row[7]>=0&&row[7]<=1.54))
  records.clear();history.length=traces.length=0;lastDay=day;lastPoll=day;dirty=true
  accelerated=Number.isFinite(data?.accelerated)&&data.accelerated>=0&&data.accelerated<1/48?data.accelerated:0
  if(!data)return
  if(Array.isArray(data.records))for(const pair of data.records.slice(-4096)){
   if(!Array.isArray(pair))continue
   const [k,r]=pair
   if(typeof k==='string'&&/^[wp]\d{1,10}$/.test(k)&&Number.isInteger(r?.type)&&lifeProfiles[r.type]&&
    [r.hungry,r.dry,r.ill,r.fed,r.drank,r.pee,r.stool,r.last,r.meals].every(Number.isFinite))records.set(k,r)
  }
  for(const key of records.keys())if(key[0]==='w')resume.add(key)
  if(Array.isArray(data.traces))for(const r of data.traces.slice(-160))if(Array.isArray(r)&&r.length===6&&r.every(Number.isFinite)&&r[2]>0&&r[2]<=1.6&&r[4]>day)traces.push(r)
  if(Array.isArray(data.history))for(const h of data.history.slice(-14))if(Number.isInteger(h?.day)&&Array.isArray(h.rows)&&h.rows.length<=species.length&&h.rows.every(r=>Array.isArray(r)&&r.length===5&&lifeProfiles[r[0]]&&r.every(Number.isInteger)))history.push(h)
 }
 return {observe,carcass,snapshot,restore,report,table,signs,vitals,gut,reapply,died,wither,devour,loss:id=>losses.get(id)}
})()
