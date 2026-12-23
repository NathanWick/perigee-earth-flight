// Plan real shots against the surveyed engine, then run the whole film with
// a stand-in page. The film may move the camera and the clock, nothing else.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const source=read('public/quest-film.js','utf8')
const {filmShots,filmPoint,filmPlan}=Function(source.split('globalThis.questFilm=')[0]+'\nreturn {filmShots,filmPoint,filmPlan}')()
for(const [kind,size,radius] of [['animal',.3],['animal',1.2],['animal',4],['water'],['place',1,6],['place',1,42],['wreck']]){
 const shot=filmShots[kind](size||1,radius||8)
 for(const part of [0,1]){
  let last
  for(let i=0;i<=300;i++){
   const p=filmPoint(shot,part,i/300,1,1)
   assert(Object.values(p).every(Number.isFinite))
   assert(Math.hypot(p.x,p.y)>1.5,kind+' camera is on top of its target')
   if(last)assert(Math.hypot(p.x-last.x,p.y-last.y,p.z-last.z)<shot.far[0]*.02,kind+' jumped')
   last=p
  }
 }
 const a=filmPoint(shot,0,1,1,1),b=filmPoint(shot,1,0,1,1)
 assert(Math.abs(b.a-a.a)>.5,'The cut needs a new angle')
}
// A wall to the east and a sheltered west side. The plan must stay west.
const open={floor:()=>0,blocked:x=>x>4,hidden:x=>x>0}
const west=filmPlan(filmShots.animal(1),{x:0,y:0,z:1},open)
for(const part of [0,1])for(let u=0;u<=1;u+=.1)
 assert(filmPoint(filmShots.animal(1),part,u,west.angle,west.side,west.reach).x<4)
// Backdrops go behind the target, whichever way they face.
for(const behind of [[0,1],[1,0],[-.6,-.8]]){
 const shot=filmShots.place(1,20),plan=filmPlan(shot,{x:0,y:0,z:0},{floor:()=>0,blocked:()=>false,hidden:()=>false,behind})
 const p=filmPoint(shot,1,.5,plan.angle,plan.side)
 assert(p.x*behind[0]+p.y*behind[1]<0)
}
// A cliff behind the target turns the camera toward the open side.
{
 const wall=(x,y)=>y<0?1:0,plan=filmPlan(filmShots.place(1,12),{x:0,y:0,z:0},{floor:()=>0,blocked:()=>false,hidden:()=>false,wall})
 for(let u=0;u<=1;u+=.1)assert(filmPoint(plan.shot,1,u,plan.angle,plan.side,plan.reach).y>-1)
 // A ledge that hides the target from low angles gets the high move.
 const ledge=filmPlan(filmShots.place(1,12),{x:0,y:0,z:0},{floor:()=>0,blocked:()=>false,hidden:(x,y,z)=>z<.6*Math.hypot(x,y),wall:()=>0})
 assert(ledge.shot.lift>filmShots.place(1,12).lift)
}

const names='R HOME_LAT HOME_LON alpine earthStudio earthChart trail pad view unit toBasis notify $ innerWidth innerHeight performance document localStorage matchMedia'.split(' ')
let now=0,reduced=false,herd=[]
const classes=new Set(),node=()=>({dataset:{},style:{},children:[{},{},{}],lastChild:{},hidden:false,setAttribute(){},focus(){},blur(){},append(){},
 querySelector(){return this.parts??=node()}})
const store=new Map(),R=6371000,stage={R,HOME_LAT:.58,HOME_LON:-1.95,innerWidth:1200,innerHeight:700,
 alpine:{hydro:()=>m,local:q=>[(q.lon+1.95)*R*Math.cos(.58),(q.lat-.58)*R]},
 earthStudio:{surveyCamera:(lat,lon,h,yaw,pitch)=>({lat,lon,h,yaw,pitch,sun:[0,.5,.8],basis:[[1,0,0],[0,0,1],[0,1,0]],surveyWeather:[0,0,0,0]})},
 earthChart:{travelling:false},trail:{nearby:()=>herd},pad:{using:false,legend:x=>x},view:()=>({sun:[.3,.5,.8]}),unit:v=>v,toBasis:(b,v)=>v,notify(){},
 $:()=>null,performance:{now:()=>now},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
 matchMedia:()=>({matches:reduced}),
 document:{body:{append(){},classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)}},createElement:node}}
const game=Function(...names,`
 let s={lat:HOME_LAT,lon:HOME_LON,walk:true,body:0,feet:12,yaw:.4,time:100},keys={KeyW:true},drag=null,joyX=1,joyY=0,panel='',paused=false,started=true
 const mobileDisplay=false
 globalThis.matchMedia=matchMedia
 ${source}
 return {film:globalThis.questFilm,get s(){return s},set s(v){s=v},get keys(){return keys},set panel(v){panel=v},set paused(v){paused=v}}
`)(...names.map(n=>stage[n]))
const {film}=game
const deer=()=>[{id:7,type:0,x:-7,y:16,z:1,k:1.1},{id:8,type:0,x:-9,y:17,z:1,k:.5},{id:9,type:3,x:-7,y:15,z:1,k:2}]
const quest={id:'ranger.1',name:'A hunter’s trail',goal:'Hunt',target:{kind:'animal',type:0,x:-7,y:16,name:'Red deer'}}
function run(limit,each=()=>{}){
 let t=0
 while(film.step(1/30)&&t<limit){t+=1/30;now+=33;each(t)}
 return t
}
herd=deer()
const actor=game.s,before={...actor}
assert(!film.step(.03)&&film.play(quest))
game.paused=true;assert(!film.step(.03)&&!film.active,'Wait for the dialog to close')
game.paused=false;game.panel='party';assert(!film.step(.03));game.panel=''
let shown=0,previous
const length=run(30,()=>{
 herd[0].x+=.02
 if(film.phase!=='show')return
 shown++
 const {pose}=film,[x,y]=stage.alpine.local(pose)
 assert(pose.film&&pose.mirror&&pose.pinFlight&&pose.h>.5&&pose.observer)
 assert(Math.hypot(x-herd[0].x,y-herd[0].y)<60)
 if(previous)assert(Math.hypot(x-previous[0],y-previous[1])<1.5||shown>100,'Smooth glide')
 previous=[x,y]
})
assert(shown>250&&length>10&&length<13,'Length '+length)
assert(Math.abs(film.pose===undefined)&&!film.active&&!classes.size)
assert.equal(game.s,actor);assert(actor.time>before.time+9)
assert.deepEqual({...actor,time:0},{...before,time:0})
assert.deepEqual(game.keys,{},'Held movement is released')
// Skipping, leaving the world and losing the target all end it cleanly.
herd=deer();film.play(quest);run(3);assert(film.active);film.pad([true]);assert(run(5)<.5)
film.play(quest);run(3);game.s={...actor};assert(!film.step(.03)&&!film.active)
film.play(quest);run(3);herd=[];assert(run(30)>5)
film.play(quest);assert(run(30)>8,'An empty range still shows the habitat')
film.play(quest);film.cancel('ranger.1');assert(!film.step(.03))
for(const change of [{trip:{}},{body:4},{homing:true}]){
 Object.assign(game.s,change);film.play(quest);film.step(.03);assert(!film.active)
 for(const k in change)game.s[k]=k==='body'?0:null
}
assert(!film.play(null))
reduced=true;herd=deer();film.play(quest)
let still
assert(run(30,()=>{if(film.phase==='show'){const p=film.pose;if(still)assert(Math.hypot(p.lat-still.lat,p.lon-still.lon)*R<.6);still=p}})<8)
console.log('Quest films · smooth shots, clear angles, live target, skip, pause, reduced motion and an untouched player passed')
