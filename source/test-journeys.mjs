// Send real vehicles, a ridden animal and a walker to places through the
// game's own physics, and check that they get there without hitting anything.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const stub=()=>({children:[],style:{},dataset:{},classList:{add(){},remove(){}},append(b){this.children.push(b)},firstChild:{},setAttribute(){},addEventListener(){},close(){},replaceChildren(){}})
const el={},$=id=>el[id]??=stub()
$('toolTabs').children=[stub(),stub(),stub()]
const names=['physics','universe','alpine','aiming','forge','bodies','buggy','wild','lives','weighing','natures','decide','habitat','rafts','kinds','makings','things','joinery','timber-physics','builder','village-doors','metro','collapse','market-place','farmland','commons','camp','journeys']
const code=names.map(n=>read('public/'+n+'.js','utf8').replace(/^'use strict'/,'')).join('\n')
const data=new Map()
const game=Function('wasm','$','document','window','canvas','localStorage','handlers',
 code.replace('let m,config,nHull','let m=wasm,config=new Float32Array(wasm.memory.buffer,wasm.config(),256),nHull')+`
 let s=home(),panel='',paused=false,audio=false,festive=false,joined=false,trail,crowd=[]
 const itemDial={show(){}},pad={using:false,legend:k=>k},companions={timberBodies:(x,y,r)=>crowd.filter(o=>Math.hypot(o.x-x,o.y-y)<r)}
 function menu(){}
 function notify(text){s.notice=text}
 fieldcraft.attach(wasm,new Float32Array(wasm.memory.buffer,wasm.config(),256));forge.attach(wasm);civic.install(wasm,[])
 function at(x,y,yaw=0){
  s=home();setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),yaw,0);s.yaw=yaw
  s.ship={lat:0,lon:0};forge.settle(s);return s
 }
 return {at,civic,buggy,journeys,wasm,alpine,get s(){return s},set crowd(v){crowd=v},step:input=>advance(s,DT,input),local:()=>alpine.local(s)}
`)(m,$,{...stub(),body:stub(),createElement:stub},{addEventListener(){}},stub(),{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)},{})
const none={forward:0,side:0,look:0,vertical:0,lift:0},only=process.argv[2]
// The planner's share of a frame is measured on the wall clock. Here the clock
// follows the game, so that every run of a trip is the same.
let ticks=0
const wall=performance.now.bind(performance)
performance.now=()=>ticks
function run(limit,watch){
 const {journeys}=game,q=game.s
 let t=0,top=0,busy=0
 while(journeys.active(q)&&t<limit){
  const plan=journeys.active(q).plan,mark=wall()
  if(plan.busy)plan.work(50)
  busy+=wall()-mark
  game.step({...none,...watch?.(t,q)});t+=1/120;ticks+=1000/120
  top=Math.max(top,q.v)
 }
 const [x,y]=game.local()
 return {t:+t.toFixed(1),x:+x.toFixed(1),y:+y.toFixed(1),top:+top.toFixed(1),busy:Math.round(busy),notice:q.notice,going:!!journeys.active(q)}
}
export {game,run,none,m}
const mount=(q,type,scale,o)=>{q.third=true;q.riding={animal:{id:1,type,scale},scale,pace:1,back:1,width:.4,eye:2.4,jump:4,orbit:0,...o};if(o?.air){q.wings=true;q.jump=3}}
const trip=(x,y,o={})=>assert(game.journeys.go(game.s,{name:'there',stops:[{x,y}],...o}),game.s.notice)
const reached=(r,x,y,near=6)=>assert(!r.going&&Math.hypot(r.x-x,r.y-y)<near&&/Arrived/.test(r.notice),JSON.stringify(r))
const cases={
 vehicles(){
  for(const kind of ['buggy','roadster']){
   game.at(-60,-300,2);game.buggy.toggle(kind);assert(game.s.rover,kind)
   trip(576,-681)
   const r=run(240);console.log(kind,r)
   reached(r,576,-681);assert(!game.s.rover.toppled)
  }
  // Twice as wide as a car, round two sides of the zoo.
  game.at(440,-700,1.57);game.buggy.toggle('tractor');trip(405,-470)
  const r=run(120);console.log('tractor',r);reached(r,405,-470)
 },
 tour(){
  const stops=game.civic.tour()
  game.at(stops[0].x+4,stops[0].y,0);game.buggy.toggle('buggy');assert(game.s.rover)
  game.journeys.go(game.s,{name:'Zoo tour',stops,pace:4,tour:true})
  const seen=new Set();let still=0
  const r=run(900,(t,q)=>{
   const [x,y]=game.local(),{left,right}=game.civic.sights(x,y,q.rover.heading)
   if(left)seen.add(left);if(right)seen.add(right)
   if(t>5&&q.v<.3)still+=1/120
  })
  console.log('tour',r,'animals',seen.size,'standing still',still.toFixed(1))
  assert(!r.going&&/All done/.test(r.notice)&&seen.size===game.civic.byType.filter(Boolean).length)
  assert(r.top<5.2&&still<5)
 },
 saddle(){
  // An elephant takes the first two lanes, then a walker does the same.
  const stops=game.civic.tour().slice(0,17),end=stops.at(-1)
  game.at(stops[0].x,stops[0].y,0);mount(game.s,13,1.6)
  game.journeys.go(game.s,{name:'Zoo tour',stops,pace:4,tour:true})
  let r=run(400);console.log('elephant',r)
  assert(!r.going&&/All done/.test(r.notice)&&Math.hypot(r.x-end.x,r.y-end.y)<4&&r.top<5)
  game.at(-60,-300);trip(20,-420);r=run(90);console.log('walker',r);reached(r,20,-420,3)
  game.at(-60,-300);mount(game.s,139,3,{air:true});trip(576,-690)
  r=run(120);console.log('dragon',r);reached(r,576,-690,5);assert(game.s.jump<1)
 },
 water(){
  game.at(3600,900);game.buggy.toggle('ski');assert(game.s.rover,'no water craft')
  trip(3600,1000);let r=run(90);console.log('ski',r);reached(r,3600,1000,8)
  // A car stops at the shore instead of driving in.
  game.at(-60,-300,2);game.buggy.toggle('buggy');trip(-60,-340);r=run(60);reached(r,-60,-340)
 },
 control(){
  const {journeys}=game,start=()=>{game.at(400,-690,0);game.buggy.toggle('buggy');trip(405,-450)}
  // Someone walks into the way, stays a while and leaves.
  start();let closest=9,waited=0
  let r=run(90,(t,q)=>{
   const [x,y]=game.local();game.crowd=t<18?Array.from({length:14},(_,i)=>({x:380+4*i,y:-640,r:.6})):[]
   if(t<18){closest=Math.min(closest,Math.abs(y+640));if(q.v<.2&&t>3)waited+=1/120}
  })
  console.log('crowd',r,'closest',closest.toFixed(1),'waited',waited.toFixed(1))
  reached(r,405,-450);assert(closest>3&&waited>2)
  // The player's own steering wins, and the trip goes on afterwards.
  start();let turned
  r=run(90,(t,q)=>{if(t>4&&t<5.5){turned=q.rover.heading;return {forward:.4,side:1}}})
  console.log('own steering',r);reached(r,405,-450);assert(Math.abs(turned)>.2)
  // Stopping parks the vehicle at once and remembers what was left.
  start();r=run(9);assert(r.going&&game.s.v>4);journeys.stop(game.s)
  assert(!journeys.active(game.s)&&journeys.last.name==='there'&&journeys.last.stops.length===1)
  for(let i=0;i<480;i++)game.step(none)
  assert(game.s.v<.3,'still rolling at '+game.s.v)
  // A place shut in by a fence: go close, then say so. Never push at it.
  game.at(400,-690,0);game.buggy.toggle('buggy');trip(589,-581)
  r=run(200);console.log('fenced in',r);assert(!r.going&&/close|No way/.test(r.notice))
  // Mountains stand between home and the city.
  game.at(0,0);game.buggy.toggle('buggy');trip(-3572,-4050)
  r=run(40);console.log('mountains',r);assert(!r.going&&/No way over land/.test(r.notice)&&r.t<35)
  // Nobody can send a vehicle on a trip from inside another activity.
  game.at(0,-300);game.s.climb={};assert(journeys.refusal(game.s));assert(!journeys.go(game.s,{name:'x',stops:[{x:1,y:1}]}))
 },
 npc(){
  // A villager keeps their own legs and only asks where to go next.
  game.at(-60,-300)
  const plan=game.journeys.planner(),z=(x,y)=>m.footing(x,y,1e3),me={x:-60,y:-300,z:z(-60,-300),heading:0,speed:0}
  plan.set([{x:-20,y:-340}]);let to,t=0
  while(t<80&&(to=plan.guide(me,1/30,2)).state!=='done'){
   assert(to.state!=='stuck');const d=Math.hypot(to.x-me.x,to.y-me.y)||1;me.speed=Math.min(1.6,to.speed)
   me.x+=(to.x-me.x)/d*Math.min(d,me.speed/30);me.y+=(to.y-me.y)/d*Math.min(d,me.speed/30);me.z=z(me.x,me.y);t+=1/30
  }
  console.log('villager',t.toFixed(1),'s');assert(Math.hypot(me.x+20,me.y+340)<1.5)
 }
}
if(process.argv[1].endsWith('test-journeys.mjs'))for(const [name,f] of Object.entries(cases))if(!only||only===name)f()
