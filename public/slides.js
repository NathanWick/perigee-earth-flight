// Avalanches and mudslides. The engine moves the material (source/slides.h):
// snow, mud or rock on a grid that gravity pulls down the land like water. This
// file starts a slide, turns what it digs out and piles up into ordinary,
// undoable terrain edits, and gives it its cloud, its sound and its card.
//
// The rows here say only what a player sees and hears. How a material moves
// is a row of `table` in the engine, under the same names.
globalThis.slides=(()=>{
 const materials=['snow','mud','rock']
 const rows={
  snow:{name:'Avalanche',what:'Snow broke loose and is running downhill.',lies:'The snow has come to rest and is melting away.',hue:'#e9f3ff',harm:16},
  mud:{name:'Mudslide',what:'Soaked soil broke loose and is flowing downhill.',lies:'The mud has come to rest. What does not stay as new ground drains away.',hue:'#a5815c',harm:20},
  rock:{name:'Rockslide',what:'Rock broke loose and is running downhill.',lies:'The rock has come to rest.',hue:'#c2b8a8',harm:26}
 }
 const sat=v=>Math.min(1,Math.max(0,v))
 const ramp=(a,b,v)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t)}
 const engine=()=>typeof alpine!=='undefined'?alpine.hydro():null
 const solo=()=>!(typeof room!=='undefined'&&room)&&!globalThis.fieldSession
 // What the page adds to each slide in the engine, by its serial number.
 const stories=new Map()
 let list=[],held=false,clock=0,puffs=[],turn=0,owed=0,hurt=0,spent=0
 const read=(m,at,n)=>new Float32Array(m.memory.buffer,at,n)

 function start(material,x,y,{power=3,speed=1,harm=false,cast,cause}={}){
  const m=engine(),kind=materials.indexOf(material)
  if(!m?.slideStart||kind<0||!solo())return null
  const number=m.slideStart(kind,x,y,power)
  if(!number)return null
  look(m)
  const q=list.find(q=>q.number===number)
  if(!q)return null
  const story={id:q.serial,number,material,power,speed,harm,cast,cause,x,y,edits:[],stroke:forge.strokeId?.(),began:clock,tried:0}
  stories.set(q.serial,story);q.story=story
  shape(m)
  return story
 }
 // One row for each slide, the way the engine lists them.
 function look(m){
  list=[]
  if(!m?.slideNews)return
  const v=read(m,m.slideNews(),80)
  for(let i=0;i<80&&v[i];i+=20){
   const [number,serial,kind,power,x,y,cx,cy,moving,age,volume,peak,pace,top,depth,reach,rest,cell,tiles,settles]=v.subarray(i,i+20)
   list.push({number,serial,material:materials[kind],power,x,y,cx,cy,moving:!!moving,age,volume,peak,pace,top,depth,reach,rest,cell,tiles,settles,story:stories.get(serial)})
  }
  for(const id of stories.keys())if(!list.some(q=>q.serial===id))stories.delete(id)
 }
 // Nothing that somebody built is dug away or buried for good. The material
 // itself still runs against it and around it.
 function clear(m,x,y,r){
  if(typeof fieldcraft!=='undefined'&&fieldcraft.timberNear?.(x,y,r+3))return false
  if(m.roadDistance?.(x,y)<r+4)return false
  for(let v=-r;v<=r;v+=3)for(let u=-r;u<=r;u+=3){
   if(u*u+v*v>r*r)continue
   if(m.modified(Math.floor(x+u),Math.floor(y+v))||m.frameAt(x+u,y+v))return false
  }
  return true
 }
 // The land loses what breaks loose and gains what comes to rest. A few
 // strokes in a frame at most, since each one lays that ground anew.
 function shape(m,most=3){
  for(let i=0;i<most;i++){
   const [number,n,x,y,r,kind,east,north,serial]=read(m,m.slideWant(),9)
   if(!number)return
   const story=stories.get(serial),fits=story&&clear(m,x,y,r)
   const id=fits&&forge.earthSlip?.(Math.round(x),Math.round(y),r,kind,[east,north],story.stroke,story.edits.length)
   if(id){story.edits.push(id);if(story.cast)globalThis.godMode?.record?.(id,story.cast)}
   m.slideGive(number,n,id?1:0)
  }
 }
 function step(q,seconds,jump=false){
  const m=engine()
  if(!m?.slideStep||!m.slidesOn()){if(list.length){list=[];stories.clear()}puffs.length=0;return}
  if(!solo()||(q.body||0)!==(globalThis.groundId||0)&&!q.trip)return stop()
  if(held)return
  // A skipped night leaves the outcome: the slide has long come to rest.
  const began=performance.now()
  let left=jump?Math.min(600,seconds):Math.min(.25,seconds)*pace()
  clock+=left;owed+=left
  if(jump){while(owed>0&&performance.now()-began<250){m.slideStep(.05);shape(m,9);owed-=.05}owed=0;puffs.length=0}
  else if(owed>=.022){m.slideStep(owed);shape(m);owed=0}
  look(m)
  spent=performance.now()-began
  smoke(m,left)
  strike(m,q)
 }
 const pace=()=>list.reduce((v,q)=>Math.max(v,q.story?.speed||1),1)
 // Only somebody in fast material that stands above the knee is hurt.
 function strike(m,q){
  if(!list.some(q=>q.story?.harm&&q.moving)||!q.walk||q.wings||clock<hurt)return
  const [x,y]=alpine.local(q),[h,u,v]=read(m,m.slideAt(x,y),4),fast=Math.hypot(u,v)
  if(h<.5||fast<5||(q.jump||0)>h||alpine.belowRock(q))return
  const near=list.filter(o=>o.story?.harm).sort((a,b)=>Math.hypot(a.cx-x,a.cy-y)-Math.hypot(b.cx-x,b.cy-y))[0]
  hurt=clock+1.1
  globalThis.trail?.eventHit?.(Math.ceil(rows[near.material].harm*Math.min(1.6,fast/11)),1,rows[near.material].name)
 }

 // The cloud of loose snow or dust that runs with the front. Each puff keeps
 // some of the speed it was torn off with, slows down in the air and thins out.
 const most=210
 function smoke(m,dt){
  for(const p of puffs){
   p.age+=dt
   const drag=Math.exp(-.55*dt)
   p.u*=drag;p.v*=drag;p.x+=p.u*dt;p.y+=p.v*dt;p.z+=p.rise*dt;p.rise*=Math.exp(-.35*dt)
  }
  puffs=puffs.filter(p=>p.age<p.life)
  if(!dt||puffs.length>=most)return
  const v=read(m,m.slideCloud(++turn),1+6*64)
  for(let i=0;i<v[0]&&puffs.length<most;i++){
   const [x,y,z,u,w,force]=v.subarray(1+6*i,7+6*i)
   if(Math.random()>dt*3.4*(.35+force))continue
   const k=.55+.3*Math.random(),q=list.reduce((a,b)=>Math.hypot(b.cx-x,b.cy-y)<Math.hypot(a.cx-x,a.cy-y)?b:a,list[0])
   puffs.push({x:x+(Math.random()-.5)*8,y:y+(Math.random()-.5)*8,z:z+1,u:u*k,v:w*k,rise:1.6+4*force*Math.random(),
    r:3+7*force+1.6*q.power,age:0,life:4+5*Math.random()+q.power*.6,force,material:q.material,spin:Math.random()*7})
  }
 }
 let art
 function sprites(){
  const out={}
  for(const [name,top,low] of [['snow','#ffffff','#b9cbe0'],['mud','#b39a7d','#6d5844'],['rock','#c9c0b3','#8a8177']])out[name]=[0,1].map(kind=>{
   const c=document.createElement('canvas');c.width=c.height=96
   const g=c.getContext('2d');let seed=91+kind*37
   const random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
   for(let i=0;i<70;i++){
    const a=random()*6.283,d=29*Math.sqrt(random()),r=7+random()*13,x=48+d*Math.cos(a),y=48+d*Math.sin(a)
    const f=g.createRadialGradient(x,y-r*.3,0,x,y,r),tone=y+8*random()<48?top:low
    f.addColorStop(0,tone+'66');f.addColorStop(1,tone+'00')
    g.fillStyle=f;g.fillRect(x-r,y-r,2*r,2*r)
   }
   return c
  })
  return out
 }
 function layer(p){
  if(!puffs.length||typeof document==='undefined'||p.mirror&&!p.godSurvey||!p.basis||(p.body||0)!==(globalThis.groundId||0)||p.h>9000)return
  art??=sprites()
  const [x,y]=alpine.local(p),z=(p.anchor??alpine.height(p))+p.h,out=[]
  const {gas}=matter
  for(const q of puffs){
   const at=pointInView(p,q.x-x,q.y-y,q.z-z)
   if(!at)continue
   const f=q.age/q.life,wide=q.r*gas.wider(f),d=Math.hypot(q.x-x,q.y-y,q.z-z)
   const r=wide*at[2]
   if(r<.5||at[0]+r<0||at[0]-r>W||at[1]+r<0||at[1]-r>H)continue
   // Air that is full of it hides the view, but never all of it at once.
   const alpha=(.2+.55*q.force)*Math.min(1,q.age*3)*gas.veil(gas.depth(1,f))*ramp(1,16,d)
   if(alpha<.01)continue
   out.push([H/(p.fov*at[2]),at[0]/W,at[1]/H,r/W,r/H,alpha,art[q.material][q.spin>3.5?1:0],false])
  }
  globalThis.eventAtlas?.drew('slides',{puffs:out.length})
  return out.length?out:undefined
 }
 // The nearest one that still moves: how loud, how deep, and on which side.
 function rumble(x,y){
  let best=null
  for(const q of list){
   if(!q.moving||held)continue
   const d=Math.max(0,Math.hypot(q.cx-x,q.cy-y)-.35*q.reach)
   const loud=Math.min(1,q.pace/9)*Math.sqrt(q.volume/4e4)*(1+q.power*.12)/(1+(d/170)**1.35)
   if(loud>(best?.loud||.004))best={loud:Math.min(1,loud),near:ramp(400,20,d),x:q.cx,y:q.cy,material:q.material}
  }
  return best
 }
 function drop(q){
  engine()?.slideStop?.(q.number)
 }
 // Without a cast, all of them. The edits they made stay until undone.
 function stop(cast){
  for(const q of list)if(cast==null||q.story?.cast===cast)drop(q)
  look(engine())
  if(!list.length)puffs.length=0
 }
 function report(){
  return list.map(q=>{
   const row=rows[q.material],s=q.story
   return {id:q.serial,name:row.name,what:q.moving?row.what:row.lies,cast:s?.cast,cause:s?.cause,x:q.cx,y:q.cy,r:Math.max(12,.5*Math.sqrt(q.tiles)*8*q.cell),
    color:row.hue,volume:q.volume,peak:q.peak,moving:q.moving,speed:q.pace,top:q.top,depth:q.depth,cell:q.cell,age:q.age/(s?.speed||1),
    left:q.moving?null:Math.max(0,q.settles)/(s?.speed||1),dir:q.moving?[q.cx-q.x,q.cy-q.y]:null}
  })
 }
 function timing(){
  if(!list.length)return null
  const r=report()
  return {gone:Math.max(...r.map(e=>e.age)),left:Math.max(...r.map(e=>e.left??30)),least:r.some(e=>e.moving)}
 }
 ;(globalThis.eventSources??=[]).push({id:'slides',name:'Avalanche or mudslide',active:()=>list.length>0,
  detail:()=>report().map(e=>e.name+(e.moving?' · '+e.speed.toFixed(0)+' m/s':' · at rest')).join(', '),timing,hold(on){held=!!on}})
 // How far it is from a place to the nearest deep snow or mud that still runs.
 const rings=[0,4,8,12,17,23,30,39,50,64,82,105,135,170]
 function near(x,y){
  const m=engine();if(!list.some(q=>q.moving)||!m?.slideAt)return 999
  for(const d of rings)for(let i=0;i<(d?18:1);i++){
   const a=i*Math.PI/9,[h,u,v]=read(m,m.slideAt(x+d*Math.sin(a),y+d*Math.cos(a)),3)
   if(h>.3&&Math.hypot(u,v)>1.5)return d
  }
  return 200
 }
 return {start,step,stop,layer,report,rumble,rows,near,over:(x,y)=>{const m=engine();return list.length&&m?.slideAt?[...read(m,m.slideAt(x,y),4)]:null},
  get active(){return list.length>0},get moving(){return list.some(q=>q.moving)},get list(){return list},get timing(){return timing()},get held(){return held},get cost(){return spent},get cloud(){return puffs.length}}
})()
