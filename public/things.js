// The one base object. Anything in the world, from a pebble to a truck or a
// lion, is a kind here and answers the same calls. A kind only fills in what
// it needs:
//  read(o)   facts: what and where it is, its age, weight, material, condition
//  near(in)  outlines: one upright column each, {kind,x,y,z,h,r,mass,push}.
//            in(x,y) says whether a place counts. push(nx,ny,metres,speed)
//            moves it and returns how far it went. No mind is needed for that.
//  parts(o)  what it is made of, as objects of their own
//  mind(o)   what it wants, strongest first, and nothing for most kinds
//  hosts()   ones to climb on, for a kind that is too big or too few for near:
//            {x,y,z,h,r,reach,name}, a column and how far away one can start
//  seats(o,rider)  its places to sit, {name,at:[x,y,z],yaw}, where they are
//            right now, or none once it is gone. The rider is only passed when seated
// The facts belong to whoever owns the object and are read when asked, so
// nothing is stored twice and saves do not change. A crowd of animals or trees
// stays in the engine and answers through here.
globalThis.things=(()=>{
 // kg per cubic metre, whether it burns, and what it is called.
 const materials={
  flesh:{density:1000,name:'Flesh and bone'},
  wood:{density:560,burns:true,name:'Wood'},
  stone:{density:2600,name:'Stone'},
  steel:{density:7800,name:'Steel'},
  cloth:{density:300,burns:true,name:'Cloth and leather'},
  food:{density:900,name:'Food'}
 }
 const kinds=new Map(),calls=['read','near','parts','mind','hosts','seats'],unit=n=>Math.max(0,Math.min(1,n))
 // read(o) gives name, kg, material, and where known at [x,y,z], years or
 // born (a world day), condition 0 to 1, id and a note.
 function define(kind,entry){
  if(kinds.has(kind))throw new Error('There is already a kind called '+kind)
  for(const k of Object.keys(entry))if(!calls.includes(k))throw new Error('Unknown '+k+' in '+kind)
  kinds.set(kind,entry)
 }
 // Everything nearby that can be touched, whatever it is. `skip` leaves out
 // kinds the caller meets in its own way.
 function around(near,skip=[]){
  const list=[]
  for(const [kind,k] of kinds)if(k.near&&!skip.includes(kind))for(const o of k.near(near)){o.kind??=kind;list.push(o)}
  return list
 }
 const parts=(kind,o)=>kinds.get(kind)?.parts?.(o)||[]
 // What a person could climb on. Anything with an outline will do, without a
 // word from its kind. `any` adds those that already answer the same button.
 function hosts(any){
  const list=[],[x,y]=alpine.local(s)
  for(const [kind,k] of kinds){
   if(k.hosts)for(const o of k.hosts())list.push(Object.assign(o,{kind}))
   else if(any&&k.near)for(const o of k.near((a,b)=>Math.hypot(a-x,b-y)<9))list.push(Object.assign(o,{kind,reach:6,name:o.name||names[kind]||kind}))
  }
  return list
 }
 const names={animal:'Animal',person:'Shoulders',vehicle:'Vehicle'}
 function seats(kind,o,rider=null){
  const k=kinds.get(kind)
  if(k?.seats)return k.seats(o,rider)
  // Follow the outline. Its owner makes a new one every time it is asked.
  let best=null,gap=2.5
  for(const q of k?.near?.((a,b)=>Math.hypot(a-o.x,b-o.y)<3)||[]){
   const d=o.id!=null&&q.id===o.id?0:o.id!=null&&q.id!=null?9:Math.hypot(q.x-o.x,q.y-o.y)
   if(d<gap){best=q;gap=d}
  }
  if(!best)return []
  Object.assign(o,{x:best.x,y:best.y,z:best.z,h:best.h})
  return [{name:'On top',at:[o.x,o.y,o.z+o.h*(kind==='person'?.84:1)]}]
 }
 // Whatever else is solid: a roof, a statue, a crane, a boulder or a treetop.
 function solid(){
  const m=alpine.hydro(),tree=typeof fieldcraft==='undefined'?null:fieldcraft.target
  if(tree&&!tree.wood&&!tree.stump&&!tree.brush&&tree.h>2){
   const z=m.terrainLevel(tree.x,tree.y)
   return {kind:'tree',name:'Treetop',x:tree.x,y:tree.y,z,h:tree.h,r:.5}
  }
  const hit=typeof fieldcraft==='undefined'?null:fieldcraft.inspect?.(30)
  if(!hit)return null
  // Half a step past the face, so a wall leads to its roof.
  for(const d of [.5,.15,1]){
   const x=hit.i+d*Math.sin(s.yaw),y=hit.j+d*Math.cos(s.yaw),top=m.elevation(x,y),[a,b]=alpine.local(s),base=m.terrainLevel(x,y)
   if(top>alpine.height(s)+1.1&&top>hit.z+.2&&Math.hypot(x-a,y-b)<31)return {kind:'solid',name:'On top',x,y,z:base,h:top-base,r:.5}
  }
  return null
 }
 // The same shape for a hare with ten wishes and a person with a thousand.
 function mind(kind,o){
  const list=(kinds.get(kind)?.mind?.(o)||[]).filter(q=>q.weight>0)
  return list.sort((a,b)=>b.weight-a.weight)
 }
 function card(kind,o){
  const k=kinds.get(kind),r=o&&k?.read(o)
  if(!r)return null
  const material=materials[r.material]||materials.stone
  const years=r.years??(Number.isFinite(r.born)&&globalThis.garden?Math.max(0,(garden.days-r.born)/365.2425):null)
  return {kind,thinks:!!k.mind&&r.alive!==false,id:r.id??o.id??null,name:r.name,at:r.at||[o.x,o.y,o.z],
   years,kg:r.kg,material:r.material,made:material.name,burns:!!material.burns,condition:unit(r.condition??1),note:r.note||''}
 }
 // Weight alone, for physics that asks many times a second.
 const mass=(kind,o)=>{
  if(kind==='person')return 75*(o.tall||1)**2
  if(kind==='animal'){
   const p=lifeProfiles[o.type]
   return p.sexes.kg*((o.scale??o.k)/p.scale)**3
  }
  return card(kind,o)?.kg
 }
 function weight(kg){
  if(!(kg>0))return ''
  if(kg>=1000)return (kg/1000).toFixed(kg<10000?1:0)+' t'
  return kg>=10?Math.round(kg)+' kg':kg>=1?kg.toFixed(1)+' kg':Math.max(1,Math.round(kg*1000))+' g'
 }
 function age(years){
  if(years==null)return ''
  const days=years*365.2425,n=years>=1.5?Math.round(years):days>=60?Math.round(days/30.4):Math.round(days)
  return n<1?'New':n+' '+(years>=1.5?'year':days>=60?'month':'day')+(n===1?'':'s')+' old'
 }
 // The lines every inspector shows.
 const lines=c=>c?[weight(c.kg),age(c.years),c.made,c.note].filter(Boolean):[]

 define('animal',{near:near=>typeof companions==='undefined'?[]:companions.timberBodies?.(near)||[],
  mind:o=>globalThis.wildMotives?.of(o.ref?o.ref.id:o.id)?.missions.map(q=>({name:q.text,weight:q.weight,now:q.now}))||[],
  read(o){
  const t=globalThis.wildTraits?.of(o),dead=o.died!=null||!!o.cause||!!o.fatalInjury
  return {name:t?.label||species[o.type],kg:mass('animal',o),material:'flesh',years:t?.age,alive:!dead,
   condition:dead&&o.whole>0?(o.scale/o.whole)**3:1}
 }})
 define('person',{near:near=>(typeof trail==='undefined'?[]:trail.people?.()||[]).filter(o=>near(o.x,o.y)).map(o=>(
   {id:o.id,name:characters.name(o.id,o.kind),x:o.x,y:o.y,z:o.z??0,h:1.8*(o.tall||1),r:.4,mass:mass('person',o),push:(nx,ny,d,speed)=>trail.nudge?.(o.id,nx,ny,d,speed)||0})),
  mind:o=>o.mode?[{name:o.mode,weight:1,now:true}]:[],
  read(o){
  const who=characters.find(o.id)
  return {name:characters.name(o.id,o.kind),kg:mass('person',o),material:'flesh',note:who?.traits?.job?'Has work for you':''}
 }})
 define('tree',{seats:o=>alpine.hydro().petTrunk?.(o.x,o.y,.6)?[{name:'Treetop',at:[o.x,o.y,o.z+o.h*.97]}]:[],read(o){
  // A trunk tapers, and its crown weighs about half as much again.
  const r=o.r||.2,h=o.h||6,cut=(o.hits||0)/Math.max(1,o.need||1)
  return {name:o.stump?'Stump':'Tree',kg:materials.wood.density*Math.PI*r*r*h*(o.stump?1:.75),material:'wood',years:o.years,condition:1-cut,
   note:h.toFixed(1)+' m tall'}
 }})
 // How big the ground's rocks are once they lie loose. 1 is a stone for the hand.
 const rockScale=size=>size<.74?1:size*5.5
 define('rock',{read:o=>({name:o.name||'Rock',kg:1.7*(o.scale??rockScale(o.size))**3,material:'stone'})})
 // A blow breaks a rock into three smaller ones and some chips. Each is a rock
 // again, until the parts are stones for the hand. Nothing gains weight.
 const shares=[.4,.3,.2]
 function split(o){
  const parts=shares.map(n=>o.scale*Math.cbrt(n))
  return parts[2]<1.2?[]:parts
 }
 // A wheel is a thing. While it is bolted on, it is part of the car's weight.
 const partMass=name=>globalThis.pieces?.shapes[/^wheel/.test(name)?'wheel':name]?.mass||0
 define('vehicle',{near:near=>typeof buggy==='undefined'?[]:buggy.bodies?.(near).map(o=>Object.assign(o,{kind:'vehicle',name:buggy.label(o.rig)}))||[],
  seats:o=>typeof buggy==='undefined'?[]:buggy.seats(o),
  parts:q=>typeof crumple==='undefined'?[]:Object.keys(crumple.parts).filter(name=>partMass(name)).map(name=>({name,kg:partMass(name),on:!crumple.has(q.rover,name)})),
  read(q){
  const b=q.rover,spec=b&&buggy.specs[b.kind];if(!spec)return null
  const wreck=b.wreck,lost=wreck?Math.max(...wreck.crush):0,flat=typeof crumple==='undefined'?0:4-crumple.wheels(b)
  const [x,y]=alpine.local(q)
  return {id:q.id,name:buggy.label(q)||'Vehicle',at:[x,y,b.z+1],kg:spec.mass-parts('vehicle',q).reduce((n,p)=>n+(p.on?0:p.kg),0),material:'steel',condition:wreck?.dead?0:1-Math.max(lost,flat/4),
   note:wreck?.dead?'Wrecked':flat?flat+(flat>1?' wheels':' wheel')+' missing':b.drowned?'Flooded':''}
 }})
 // One place, for as long as something still holds it up.
 define('solid',{seats:o=>Math.abs(alpine.hydro().elevation(o.x,o.y)-o.z-o.h)<.6?[{name:'On top',at:[o.x,o.y,o.z+o.h]}]:[]})
 define('titan',{hosts:()=>typeof giants==='undefined'?[]:giants.hosts?.()||[],seats:o=>giants.seats(o),
  read:o=>({name:o.name,kg:materials.stone.density*2.4e6*(o.k||1)**3,material:'stone'})})
 define('dragon',{hosts:()=>globalThis.civic?.dragonHosts?.()||[],seats:(o,rider)=>globalThis.civic.dragonSeats(rider),
  read:()=>({name:'City dragon',kg:38000,material:'flesh',alive:true})})
 define('item',{read:o=>globalThis.fieldItems?.facts?.(o)})
 return {materials,define,card,around,hosts,seats,solid,parts,mind,split,rockScale,mass,weight,age,lines,kinds:()=>[...kinds.keys()]}
})()
