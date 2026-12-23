'use strict'
// Choosing where to go, and the card that shows a trip under way. The trip
// itself, and everything that can take one, is in journeys.js.
globalThis.tripGuide=(()=>{
 const reach=30000,art=panelDial.art,spot=()=>alpine.local(s)
 const gap=(x,y)=>{const [a,b]=spot();return Math.hypot(x-a,y-b)}
 const far=d=>d<950?Math.max(10,Math.round(d/10)*10)+' m':(d/1000).toFixed(1)+' km'
 const mount=()=>s.rover?'vehicle':s.riding?s.riding.animal.name||species[s.riding.animal.type]:''
 const pads=()=>typeof pad!=='undefined'&&pad.using
 let next=null
 function go(name,x,y){
  if(gap(x,y)>reach)return notify('Too far to ride · '+far(gap(x,y)))
  if(journeys.go(s,{name,stops:[{x,y}]})){openPanel('');notify('Off to '+name+' · Steer to take over')}
 }
 function place(name,x,y,option={}){
  const d=gap(x,y),why=journeys.refusal()||(d>reach?'Too far to ride · '+far(d):d<8?'You are here':'')
  return {name,disabled:!!why,note:why||far(d)+' away',choose:()=>go(name,x,y),...option}
 }

 // --- The zoo tour --------------------------------------------------------
 const elephant=()=>({id:0x7a000d,type:13,name:'Elephant',scale:1.6,color:0,visitor:true})
 function tour(from){
  if(journeys.go(s,{name:'Zoo tour',stops:civic.tour(),pace:4,tour:true})){
   openPanel('');notify('Zoo tour · Sit back and look around')
  }else if(from)notify(journeys.refusal()||'The tour could not start here')
 }
 // Start at the gate with a fresh ride, wherever the player is now.
 function atGate(kind){
  if(s.rover)buggy.toggle()
  if(s.riding)companions.dismount(true)
  openPanel('')
  const before=s
  civic.visit('wildpark')
  if(s===before)return
  next={q:s,at:performance.now()+350,run(){
   if(kind==='elephant')companions.ride(elephant())
   else if(kind)buggy.toggle(kind)
   if(kind&&!s.rover&&!s.riding)return
   tour(true)
  }}
 }
 function tourRing(){
  const why=s.body||s.homing||s.trip?'Finish the current flight first':'',gate=civic.tour()[0],d=gap(gate.x,gate.y)
  const from=(name,kind,option)=>({name,disabled:!!why,note:why||'Starts at the zoo gate',choose:()=>atGate(kind),...option})
  const list=[
   from('On an elephant','elephant',{art:()=>art.portrait(13)}),
   from('In a truck','buggy',{art:art.wheel('buggy')}),
   from('On foot','',{art:art.wheel('groupSpeed')})
  ]
  if(mount()&&!s.rover?.sub&&!s.rover?.ski){
   const no=journeys.refusal()||(d>reach?'Too far to ride · '+far(d):'')
   list.unshift({name:s.rover?'In this vehicle':'On this animal',icon:'pin',disabled:!!no,note:no||(d<60?'Starts right here':'Rides to the gate first · '+far(d)),choose:()=>tour()})
  }
  return list
 }

 // --- Take me to ------------------------------------------------------------
 function ring(){
  const list=[],last=journeys.last,pin=globalThis.mapPin?.()
  if(last?.stops.length)list.push({name:'Carry on',icon:'pin',note:last.name,choose(){
   if(journeys.go(s,{...last,begun:true})){openPanel('');notify('On the way · '+last.name)}
  }})
  if(civic.mapped)list.push({name:'Zoo tour',art:()=>art.portrait(13),note:'Past every animal · About 12 minutes',children:tourRing()})
  if(pin)list.push(place('Map pin',pin.x,pin.y,{icon:'pin'}))
  for(const [id,name,photo] of [['wildpark','Wildhaven Zoo','park'],['city','Juniper City','city'],['farms','Terrace Farms','farms']]){
   const p=civic.places.find(p=>p.id===id)
   if(p)list.push(place(name,p.x,p.y,{art:art.photo(photo)}))
  }
  list.push(place('Pinecrest',0,-34,{art:art.photo('zoo')}))
  const [e,n,d]=surfaceDelta(s,s.ship.lat,s.ship.lon)
  if(d<reach){const [x,y]=spot();list.push(place('My ship',x+e*(1-9/Math.max(9,d)),y+n*(1-9/Math.max(9,d)),{art:art.wheel('groupPilot')}))}
  if(civic.mapped)list.push({name:'Zoo animals',art:()=>art.portrait(14),note:'Stop beside any animal',
   children:panelDial.pens(p=>place(species[p.type],p.x,p.y-12.65))})
  list.push({name:'Pick on the map',art:art.wheel('map'),note:'Move the map to a spot, then ride there',choose:()=>$('openChart').click()})
  return list
 }
 function open(){
  const why=journeys.refusal()
  if(why)return notify(why)
  itemDial.show({title:'Take me to',detail:s.rover?'Your vehicle drives itself':s.riding?mount()+' knows the way':'You walk there by yourself',items:ring(),exit(){}})
 }
 // One button: stop a trip that is under way, otherwise choose a new one.
 function press(){
  if(journeys.active())return journeys.stop(s)
  if(!s.rover&&!s.riding)return false
  open();return true
 }
 function key(code){
  return code==='KeyG'&&!s.rover?.leveler&&!(typeof fieldcraft!=='undefined'&&fieldcraft.canMove&&!s.rover)&&press()
 }

 // --- The card --------------------------------------------------------------
 const card=document.getElementById('tripCard')
 const write=(e,text)=>{if(e.textContent!==text)e.textContent=text}
 if(card)card.querySelector('button').onclick=()=>journeys.stop(s)
 function update(){
  if(next&&performance.now()>next.at){
   const {q,run}=next
   if(q!==s)next=null
   else if(!paused&&(alpine.hydro?.())){next=null;run()}
  }
  const t=journeys.active(),off=!t||paused||!!panel
  if(!card)return
  if(card.hidden!==off)card.hidden=off
  if(off)return
  const show=name=>card.querySelector('[data-show="'+name+'"]'),left=journeys.left()
  write(show('name'),t.name)
  write(show('left'),t.steering?'You are steering':far(left)+' to go')
  let text=t.steering?'Let go to carry on by itself':t.aim?.state==='waiting'?'Waiting for someone to pass':t.aim?.state==='planning'?'Finding the way':''
  if(!text&&t.tour){
   const [x,y]=spot(),see=civic.sights(x,y,s.rover?s.rover.heading:s.yaw)
   text=[see.left&&'Left: '+see.left,see.right&&'Right: '+see.right].filter(Boolean).join('  ·  ')||'More animals ahead'
  }
  write(show('see'),text||'Look around · Steer to take over')
  const touch=typeof mobileDisplay!=='undefined'&&mobileDisplay&&!pads()
  write(show('keys'),pads()?pad.legend('→')+'  Stop':'G  Stop')
  card.querySelector('small').hidden=touch;card.querySelector('button').hidden=!touch
 }
 return {open,press,key,update,go,tour,atGate,get waiting(){return !!next}}
})()
