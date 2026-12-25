// Markers: point at anything and mark it. A marker shows in the world, on the
// compass, on every map and for friends in the same room. This file knows no
// kinds. What lies under the crosshair is asked of things.js, aiming.js and the
// engine, and whatever moves is followed by its kind and who it is. Markers last
// until they are taken away or the page is left. Nothing here is saved.
globalThis.waymarks=(()=>{
 const limit=5,guests=20,gold='#ffcf80'
 const palette=['#96ffe3','#ff9ec4','#9cc8ff','#d6b0ff','#b9f58a','#ffab8a']
 const pinPath='M16 30Q5 18 5 12a11 11 0 0 1 22 0q0 6-11 18ZM12 12a4 4 0 1 0 8 0 4 4 0 0 0-8 0'
 let own=[],count=0,world=null,view=null,viewer=null,looked=-1e9,showGuests=true
 const greeted=new Map()
 const engine=()=>typeof alpine==='undefined'?null:alpine.hydro?.()
 const ground=()=>globalThis.groundId||0
 const here=()=>(s.body||0)===ground()&&!s.trip&&!!engine()
 const far=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(d<9950?1:0)+' km'
 const colorOf=id=>palette[parseInt(id.slice(0,2),16)%palette.length]
 // What a friend's game calls it. Only the kind travels, never any words.
 function label(kind,type){
  if(kind==='animal')return species[type]||'Animal'
  const known={ground:'Marker',water:'Water spot',person:'Person',vehicle:'Vehicle',titan:'Titan',item:'Loose thing',city:'Building',brush:'Bush or rock',timber:'Piece of wood',friend:'Player'}
  return Object.hasOwn(known,kind)?known[kind]:Object.hasOwn(globalThis.kinds?.list||{},kind)?kinds.list[kind].name:'Marker'
 }
 function titled(o){
  const text=o.ref?.name||(o.kind==='animal'&&species[o.type])||o.name||globalThis.things.card(o.kind,o)?.name||label(o.kind,o.type)
  return text.length>28?text.slice(0,27)+'…':text
 }

 // --- What is under the crosshair --------------------------------------------
 // Everything near that has a place of its own. Fish are no obstacle to anyone,
 // so they come from the trail, and friends from the room.
 function around(x,y,r){
  const list=things.around(x,y,r),known=new Set(list.filter(o=>o.kind==='animal').map(things.who))
  if(typeof trail!=='undefined')for(const o of trail.nearby?.()||[])
   if(!known.has(o.id)&&Math.hypot(o.x-x,o.y-y)<r){const k=Math.max(.2,o.k||1);list.push({kind:'animal',id:o.id,ref:o.ref,type:o.type,x:o.x,y:o.y,z:o.z-.69*k,h:1.22*k,r:.4*k})}
  return list.concat(friends(x,y,r))
 }
 function friends(x,y,r){
  if(typeof peers==='undefined'||!joined)return []
  const list=[],m=engine()
  for(const [id,{a}] of peers)if(a[0]===ground()&&a[5]===2&&!(a[11]>=0)){
   const [e,n]=surfaceDelta(s,a[1],a[2]),[u,v]=alpine.local(s)
   if(Math.hypot(u+e-x,v+n-y)<r)list.push({kind:'friend',id,name:callsign(id),x:u+e,y:v+n,z:m.terrainLevel(u+e,v+n)+(a[14]||0),h:1.8,r:.4})
  }
  return list
 }
 // The first bit of ground, water, wall or trunk on a line, in metres.
 function wall(m,from,dir,reach){
  const at=t=>from.map((n,i)=>n+dir[i]*t)
  // Out to 140 m the survey and any dug or built ground count. Beyond it the
  // drawn ground does, so a marker lands on the ridge the player sees.
  const land=(x,y,t)=>t>140&&m.drawHeight?m.drawHeight(x,y):m.terrainLevel(x,y)
  const under=from[2]<m.terrainLevel(from[0],from[1])-.05
  const surface=(x,y,z,t)=>{
   const g=land(x,y,t)
   if(z<g)return 'ground'
   // Water stands above its bed. Below the surface one looks through it.
   return !under&&z<g+400&&from[2]>g+m.waterDepth(x,y)&&z<g+m.waterDepth(x,y)?'water':''
  }
  const inside=(x,y,z)=>m.torchSolid?.(x,y,z)?'ground':''
  const what=t=>{
   const [x,y,z]=at(t)
   return under?inside(x,y,z):surface(x,y,z,t)||(t<200&&m.solidAt?.(Math.floor(x),Math.floor(y),Math.floor(z))?'ground':'')
  }
  if(under)reach=Math.min(reach,300)
  const solid=m.solidRay?m.solidRay(...from,...dir,Math.min(reach,1600)):-1
  if(solid>=0)reach=solid
  let last=.3
  for(let t=.5;t<reach;t+=under?.25:Math.max(.44,t*.004)){
   let kind=what(t)
   if(kind){
    let lo=last,hi=t
    for(let i=0;i<9;i++){const mid=(lo+hi)/2,k=what(mid);if(k){hi=mid;kind=k}else lo=mid}
    return {d:hi,kind,at:at(hi)}
   }
   last=t
  }
  return solid>=0?{d:solid,kind:'solid',at:at(solid)}:null
 }
 // Whatever the player is in or on, and holds, is never meant.
 const mine=o=>o.ref&&o.ref===s.riding?.animal||o.rig===s||o.ref?.id!=null&&o.ref.id===s.riding?.animal?.id
 function aim(p=view){
  const m=engine()
  if(!m||!p?.basis||!here())return null
  const [x,y]=alpine.local(s),arm=p.shoulder||[0,0,0],from=[x+arm[0],y+arm[1],alpine.height(p)+p.h+arm[2]],dir=p.basis[2]
  const hit=wall(m,from,dir,Math.min(40000,Math.max(12000,4*p.h)))
  const reach=hit?hit.d:4000
  const list=around(x,y,Math.min(reach+8,4000)).filter(o=>!mine(o)).map(o=>Object.assign(o,{key:o.kind+'/'+things.who(o),limit:reach+.5,open:true}))
  const o=list.length?aiming.pick('marker',aiming.sight(from,dir),list):null
  if(o)return {...place(o),d:o.aim.d}
  if(!hit)return null
  const [u,v,w]=hit.at
  if(hit.kind==='water')return {kind:'water',name:'Water',x:u,y:v,z:w,d:hit.d}
  // Name whatever stands there: a tree, a rock, a wall.
  const back=Math.min(1,hit.d),thing=things.reach(hit.at.map((n,i)=>n-dir[i]*back),dir,back+.7,['animal','person','vehicle','actor'])
  const name=thing?titled(thing):globalThis.marketPlace?.name(u,v)||'Marker'
  return {kind:thing?thing.kind:'ground',name,x:u,y:v,z:w,d:hit.d}
 }
 // A marker stands over the middle of what it follows.
 function place(o){
  const b=o.bone,x=b?(b[0]+b[3])/2:o.hull?o.hull.x:o.x,y=b?(b[1]+b[4])/2:o.hull?o.hull.y:o.y
  return {kind:o.kind,who:things.who(o),type:o.type,name:titled(o),x,y,z:b?Math.max(b[2],b[5]):o.hull?o.hull.top(0,0):o.z+Math.min(o.h,60)}
 }

 // --- Placing and removing ---------------------------------------------------
 const key=()=>globalThis.worldVault?.current?.id??''
 function keep(){
  const now=key()
  if(world!==null&&world!==now)own=[]
  world=now
 }
 function remove(m){own=own.filter(o=>o!==m)}
 // Pointing at a marker, or at what it stands on, takes it away again.
 function pointedAt(p){
  const [x,y]=alpine.local(s),eye=alpine.height(p)+p.h
  return own.find(m=>{
   if(m.body!==ground())return false
   const q=pointInView(p,m.x-x,m.y-y,m.z+.4-eye)
   return q&&Math.hypot(q[0]-W/2,q[1]-12*dpr-H/2)<17*dpr
  })
 }
 function mark(){
  keep()
  if(!here())return void notify(s.trip?'Finish the trip first':'Land on this world first to mark things')
  if(!view||viewer!==s)return
  const old=pointedAt(view),hit=old?null:aim()
  const same=old||hit&&own.find(m=>m.body===ground()&&(hit.who!=null?m.kind===hit.kind&&m.who===hit.who:m.who==null&&Math.hypot(m.x-hit.x,m.y-hit.y,m.z-hit.z)<Math.max(1,.01*hit.d)))
  if(same){remove(same);notify('Marker removed · '+same.name);return same}
  if(!hit)return void notify('Nothing to mark there · Point at something')
  const m={n:count=count%60000+1,body:ground(),kind:hit.kind,who:hit.who??null,type:hit.type??-1,name:hit.name,x:hit.x,y:hit.y,z:hit.z}
  own.push(m)
  const dropped=own.length>limit?own.shift():null
  notify('Marked · '+(m.name==='Marker'?'':m.name+' · ')+far(hit.d)+(dropped?' · The oldest marker is gone':''))
  return m
 }

 // --- Following ----------------------------------------------------------------
 function follow(now){
  if(now-looked<150)return
  const gap=Math.min(5,(now-looked)/1000);looked=now
  for(const m of own){
   if(m.who==null||m.body!==ground())continue
   let o
   if(m.kind==='vehicle'&&s.rover&&things.number(s.rover)===m.who){const [x,y]=alpine.local(s);o={x,y,z:s.rover.z,h:2}}
   else if(m.kind==='friend')o=friends(m.x,m.y,400).find(q=>q.id===m.who)
   else o=things.again(m.kind,m.who,m.x,m.y,20+80*gap)||(m.kind==='animal'?around(m.x,m.y,20+80*gap).find(q=>q.kind==='animal'&&things.who(q)===m.who):null)
   // Out of sight it keeps the last place where it was seen.
   if(o)({x:m.x,y:m.y,z:m.z}=place({...o,kind:m.kind}))
  }
 }

 // --- Friends ------------------------------------------------------------------
 const round=(n,k)=>Math.round(n*k)/k
 // For the room: a number, the world, the place, the kind and which animal.
 function packet(){
  keep()
  return own.length?own.map(m=>[m.n,m.body,round(m.x,10),round(m.y,10),round(m.z,10),m.kind,m.kind==='animal'?m.type:-1]):undefined
 }
 function shared(){
  if(!showGuests||typeof peers==='undefined'||!room||!joined)return []
  const [x,y]=alpine.local(s),list=[]
  for(const [id,{a}] of peers)for(const [n,body,u,v,w,kind,type] of a[27]||[])if(body===ground())
   list.push({n,by:id,body,x:u,y:v,z:w,kind,type,name:label(kind,type),color:colorOf(id),d:Math.hypot(u-x,v-y)})
  return list.sort((p,q)=>p.d-q.d).slice(0,guests)
 }
 // One line when a friend marks something nearby, and none for what stood
 // there before they or the player joined.
 function greet(list){
  if(typeof peers==='undefined')return
  for(const id of greeted.keys())if(!peers.has(id))greeted.delete(id)
  for(const [id,{a}] of peers){
   const rows=a[27]||[],known=greeted.get(id)
   if(known){
    const fresh=rows.find(r=>!known.has(r[0])),m=fresh&&list.find(o=>o.by===id&&o.n===fresh[0])
    if(m&&m.d<5000)notify(callsign(id)+' marked '+(m.name==='Marker'?'a place':(/^[AEIOU]/.test(m.name)?'an ':'a ')+m.name.toLowerCase())+' · '+far(m.d))
   }
   greeted.set(id,new Set(rows.map(r=>r[0])))
  }
 }
 // All that belong on this ground, the player's own first.
 function list(){
  if(typeof s==='undefined'||!here())return []
  return own.filter(m=>m.body===ground()).map(m=>({...m,color:gold,mine:m})).concat(shared())
 }

 // --- Drawing --------------------------------------------------------------------
 function flag(g,x,y,size,color){
  g.save();g.translate(x,y);g.scale(size/18,size/18)
  g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-3,-6,-8,-9,-8,-15);g.arc(0,-15,8,Math.PI,0);g.bezierCurveTo(8,-9,3,-6,0,0);g.closePath()
  g.lineJoin='round';g.lineWidth=3.2;g.strokeStyle='rgba(8,22,34,.85)';g.stroke();g.fillStyle=color;g.fill()
  g.beginPath();g.arc(0,-15,3.1,0,7);g.fillStyle='rgba(8,22,34,.9)';g.fill();g.restore()
 }
 function draw(p){
  if(p.mirror||p.pinFlight||p.mapPose||p.godSurvey)return
  view=p;viewer=s
  const now=performance.now()
  keep()
  if(!own.length&&typeof peers!=='undefined'&&!peers.size)return
  follow(now)
  const all=list();greet(all)
  if(hidden||!all.length)return
  const [x,y]=alpine.local(s),eye=alpine.height(p)+p.h,taken=[]
  ctx.save();ctx.textAlign='center';ctx.font='600 '+12*dpr+'px system-ui'
  for(const m of all){
   const d=Math.hypot(m.x-x,m.y-y,m.z-eye)
   if(d<2.2||d>90000)continue
   const q=pointInView(p,m.x-x,m.y-y,m.z+.4-eye)
   if(!q||q[0]<0||q[0]>W||q[1]<0||q[1]>H+20*dpr)continue
   const [u,v]=q,text=(m.by?callsign(m.by)+' · ':'')+(m.name==='Marker'?'':m.name+' · ')+far(d),half=ctx.measureText(text).width/2+7*dpr
   flag(ctx,u,v,20*dpr,m.color)
   // Labels that would cover each other move up.
   let top=v-40*dpr
   for(let i=0;i<6&&taken.some(t=>Math.abs(t[1]-top)<21*dpr&&Math.abs(t[0]-u)<t[2]+half);i++)top-=22*dpr
   taken.push([u,top,half]);wayArrow.pill(text,u,top,m.color)
  }
  ctx.restore()
 }
 // Pins on a map. `at` turns metres into its pixels, `box` is the picture. With
 // `from`, the pixel of the player, those off the map show on its rim.
 function pins(g,at,size,box,from){
  for(const m of list().reverse()){
   const q=at(m.x,m.y)
   if(!q)continue
   const inside=q[0]>=box[0]&&q[0]<=box[2]&&q[1]>=box[1]&&q[1]<=box[3]
   if(inside)flag(g,q[0],q[1],size,m.color)
   else if(from){
    // Farther than this map reaches: a dot on its rim shows the way.
    const [a,b]=from,u=q[0]-a,v=q[1]-b,k=Math.min((u>0?box[2]-8-a:a-box[0]-8)/Math.max(1e-9,Math.abs(u)),(v>0?box[3]-8-b:b-box[1]-8)/Math.max(1e-9,Math.abs(v)))
    g.beginPath();g.arc(a+u*k,b+v*k,5.5,0,7);g.fillStyle=m.color;g.strokeStyle='#071925';g.lineWidth=2.5;g.stroke();g.fill()
   }
  }
 }
 // Changes whenever a map has to be drawn again.
 const stamp=()=>list().map(m=>[m.by||'',m.n,Math.round(m.x),Math.round(m.y)].join()).join(';')
 // Which way each one is from where the player stands, for a compass.
 function ticks(){
  const all=list()
  if(!all.length)return all
  const [x,y]=alpine.local(s)
  return all.map(m=>({id:(m.by||'')+'/'+m.n,color:m.color,turn:Math.atan2(m.x-x,m.y-y),far:far(Math.hypot(m.x-x,m.y-y))}))
 }
 const places=()=>list().map(m=>({id:'marker/'+(m.by||'')+'/'+m.n,name:(m.by?callsign(m.by)+' · ':'')+m.name,place:'Markers',marker:true,color:m.color,icon:pinPath,x:m.x,y:m.y}))

 // --- The dial -----------------------------------------------------------------
 const art=color=>'<svg viewBox="0 0 32 32"><path fill="'+color+'" stroke="#10293d" stroke-width="1.5" fill-rule="evenodd" d="'+pinPath+'"/></svg>'
 function open(){
  const all=list()
  if(!all.length||typeof itemDial==='undefined')return mark()
  const [x,y]=alpine.local(s)
  const items=[{name:'Mark this',art:art('#fff5db'),note:'Whatever is in the middle of the view',choose:mark}]
  for(const m of all){
   const go=globalThis.tripGuide?.offer(m.x,m.y),name=(m.by?callsign(m.by)+' · ':'')+m.name
   items.push({name,art:art(m.color),note:far(Math.hypot(m.x-x,m.y-y))+' away',examples:[],children:[
    {name:go||'Take me there',icon:'pin',disabled:!go,note:go?'Steer to take over':'Too far or not possible right now',choose:()=>tripGuide.go(m.name==='Marker'?'Your marker':m.name,m.x,m.y)},
    ...m.mine?[{name:'Remove',note:'Only this marker',art:art('#ff8f7a'),choose:()=>{remove(m.mine);notify('Marker removed · '+m.name)}}]:[]]})
  }
  if(own.length)items.push({name:'Remove all',note:'Every marker of yours',art:art('#ff8f7a'),choose(){own=[];notify('Your markers are gone')}})
  if(typeof room!=='undefined'&&room)items.push({name:'Friends’ markers',icon:'eye',note:'Show what friends mark',readState:()=>showGuests,cycleValue(){showGuests=!showGuests}})
  itemDial.show({title:'Markers',items,exit(){}})
 }
 return {limit,mark,open,aim,remove,draw,pins,ticks,stamp,places,packet,list,
  // A flight to another planet hands these to the next page.
  get stage(){return own.length?{own:own.map(m=>({...m})),count,showGuests}:null},
  set stage(v){own=v.own;count=v.count;showGuests=v.showGuests;world=null}}
})()
