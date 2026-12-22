// Solo observations, bounded by recently active territories. Biology on
// ordinary frames is still owned by the behaviour/foraging simulation.
// A time skip is a local resource estimate, not a replay of every step.
globalThis.wildlifeClock=(()=>{
 const records=new Map(),traces=[],history=[]
 let lastDay=0,lastPoll=0,accelerated=0,dirty=true
 const sat=x=>Math.max(0,Math.min(1,x))
 const frac=(id,salt)=>((Math.imul(id,1664525)+salt)>>>0)/4294967296
 function signs(m){
  if(!dirty||!m?.animalSigns)return
  const list=new Float32Array(m.memory.buffer,m.animalSigns(),801)
  list[0]=traces.length
  traces.forEach(([x,y,k,a,expires,wet],i)=>list.set([x,y,k,a,wet?expires-lastDay>.00198?2:1:0],1+i*5))
  dirty=false
 }
 function resources(m,o,profile,local){
  // Count a meal only where a plausible supply is present. Keep the
  // real hunting and real grazing decisions in the regular simulation.
  const {x,y}=o
  let wet=m.waterDepth(x,y)>.04,soil=m.soilAt(x,y)>.65
  for(let j=0;j<8&&(!wet||!soil);j++){
   const a=j*.7854,u=x+5*Math.cos(a),v=y+5*Math.sin(a)
   wet||=m.waterDepth(u,v)>.04;soil||=m.soilAt(u,v)>.65
  }
  const food=profile.food
  const sky=globalThis.worldClimate?.at(x,y,o.z,wet?1:.52)
  // A plant-based meal needs active vegetation or stored browse.
  // A frozen or dark site no longer provides an unlimited food source.
  if(sky){
   if(!['hunt','scavenge','filter','fish'].includes(food))
    soil&&=!sky.ice&&!sky.barren&&(food==='browse'?sky.temperature> -6:sky.growth>(food==='nectar'?.55:.075))
   if(sky.ice&&food!=='filter'&&food!=='fish')wet=false
  }
  let supply=food==='filter'||food==='fish'?wet:soil
  if(food==='hunt'||food==='scavenge'){
   supply=local.some(p=>!p.ref&&p.type!==o.type&&Math.abs(p.x-x)<32&&Math.abs(p.y-y)<32&&
    (m.dietMatch?.(o.type,p.type)||['browse','graze','forage'].includes(lifeProfiles[p.type]?.food)&&
       p.k<=o.k*1.25))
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
  trail.calendar?.(days)
  if((s.body||0)!==(globalThis.groundId||0)||!s.walk||s.trip||globalThis.fieldSession)return
  const m=alpine.hydro(),local=trail.nearby()
  if(!m?.needs)return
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
   if(r.dead){if(!p)m.defeat(id,s.time+120);continue}
   const meal=p?s.time-p.lastMeal:v[3],sip=p?s.time-p.lastDrink:v[4]
   if(meal>=0&&meal<=1.2){
    if(!r.meals||days-r.fed>4/86400)r.meals++
    r.fed=days
   }
   if(sip>=0&&sip<=1.2){r.drank=days;r.sipped=true}
   if(skip){
    const {supply,wet,heat,cold}=resources(m,o,profile,local)
    const satisfied=supply&&days-r.fed>=.2,water=wet&&days-r.drank>=.12
    if(satisfied){r.meals+=Math.max(1,Math.floor(elapsed));r.fed=days}
    if(water){r.drank=days;r.sipped=true}
    hungry=satisfied?.23:sat(hungry+elapsed*(.77+.34*cold))
    dry=water?.16:sat(dry+elapsed*(1.65+.92*heat))
    ill=sat(Math.max(0,days-r.fed-1.5)*.35+Math.max(0,days-r.drank-.8)*.55)
    if(p){p.hunger=hungry;p.thirst=dry}
    else m.seasonNeeds(id,hungry,dry,ill)
   }
   r.hungry=hungry;r.dry=dry;r.ill=ill;r.last=days
   // Companion ownership is never lost to a resource estimate. Require
   // several game days without a single observed or available source.
   if(!p&&ill>.95&&(days-r.fed>6||days-r.drank>4)){
    r.dead=true;m.defeat(id,s.time+120)
   }
   const k=Math.min(1.6,Math.max(.28,o.k))
   function trace(wet){
    if(m.waterDepth(o.x,o.y)>.05||Math.abs(o.z-m.terrainLevel(o.x,o.y))>k*1.9)return
    if(traces.length>=160)traces.shift()
    traces.push([o.x-.57*k*Math.cos(o.a),o.y-.57*k*Math.sin(o.a),k,o.a,days+(wet?.002:3),+wet])
    dirty=true
   }
   if(!r.dead&&days>=r.stool&&r.meals){trace(false);r.stool=days+2.4+frac(id,739);r.meals=0}
   if(!r.dead&&days>=r.pee&&r.sipped){trace(true);r.pee=days+.21+.13*frac(id,48);r.sipped=false}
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
   row[1]++;row[2]+=!r.dead&&r.hungry>.78;row[3]+=!r.dead&&r.dry>.78;row[4]+=!!r.dead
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
   for(const [type,...values] of rows){
    const row=body.insertRow()
    for(const v of [species[type],lifeProfiles[type].food,...values])row.insertCell().textContent=v
   }
  }
  select.onchange();d.onclose=()=>menu(false);d.showModal()
 }
 function snapshot(){return {records:[...records],traces,history,accelerated}}
 function restore(data,day=0){
  records.clear();history.length=traces.length=0;lastDay=day;lastPoll=day;dirty=true
  accelerated=Number.isFinite(data?.accelerated)&&data.accelerated>=0&&data.accelerated<1/48?data.accelerated:0
  if(!data)return
  if(Array.isArray(data.records))for(const pair of data.records.slice(-4096)){
   if(!Array.isArray(pair))continue
   const [k,r]=pair
   if(typeof k==='string'&&/^[wp]\d{1,10}$/.test(k)&&Number.isInteger(r?.type)&&lifeProfiles[r.type]&&
    [r.hungry,r.dry,r.ill,r.fed,r.drank,r.pee,r.stool,r.last,r.meals].every(Number.isFinite))records.set(k,r)
  }
  if(Array.isArray(data.traces))for(const r of data.traces.slice(-160))if(Array.isArray(r)&&r.length===6&&r.every(Number.isFinite)&&r[2]>0&&r[2]<=1.6&&r[4]>day)traces.push(r)
  if(Array.isArray(data.history))for(const h of data.history.slice(-14))if(Number.isInteger(h?.day)&&Array.isArray(h.rows)&&h.rows.length<=species.length&&h.rows.every(r=>Array.isArray(r)&&r.length===5&&lifeProfiles[r[0]]&&r.every(Number.isInteger)))history.push(h)
 }
 return {observe,snapshot,restore,report,table,signs}
})()
