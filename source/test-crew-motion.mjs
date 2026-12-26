// A friend must move as evenly on this screen as on their own. Two pages, a
// room between them and a connection that is never quite on time.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {sync} from '../worker/session.js'
const read=p=>readFileSync(p,'utf8'),coop=read('public/coop.js'),from=coop.indexOf('function crewBlend'),to=coop.indexOf('function crewVector')
let clock=1e5
const R=6371000,HOME=.58
function page(start){
 const s={walk:true,body:0,lat:HOME,lon:-1.95,h:0,yaw:0,v:0,time:0,jump:0,tilt:0,stride:0}
 const world=vm.createContext({s,R,joined:true,peers:new Map(),performance:{now:()=>clock-start},mix:(a,b,t)=>a+(b-a)*t,sat:v=>Math.max(0,Math.min(1,v)),
  Math,Number,Array,Float32Array,Set,Map,console,
  snapshot:()=>[s.body,s.lat,s.lon,s.h,s.yaw,2,s.v,s.time,0,0,0,-1,0,0,s.jump,s.lat,s.lon],buggy:{pose:(p,s)=>p.set([2,0,0,0,1,s.rover.steer,0,0,0,s.rover.spin])}})
 vm.runInContext(coop.slice(from,to)+read('public/crew-motion.js')+';globalThis.motion=crewMotion',world)
 return {s,world,motion:world.motion,now:()=>clock-start}
}
let seed=7
const random=()=>(seed=seed*16807%2147483647)/2147483647
const middle=v=>v.reduce((a,b)=>a+b,0)/v.length
const spread=v=>{const m=middle(v);return Math.sqrt(middle(v.map(x=>(x-m)**2)))/Math.abs(m)}
// `trip` is the time a request takes one way, `news` the wait between two.
function play({move,seconds=14,trip=()=>35+30*random(),news=230,frame=1000/60}){
 const a=page(0),b=page(54321),post=[],answer=[]
 a.world.peers.set('b',{});let room=null,nextA=0,nextB=100,peer=null
 const seen=[],until=clock+seconds*1000,begun=clock
 while(clock<until){
  clock+=frame
  const t=(clock-begun)/1000
  move(a.s,t,frame/1000)
  const body=new Float32Array(120);body[1]=1.72;body[4]=1
  a.motion.due();a.motion.record(a.s,{body,ground:0})
  if(clock>=nextA){
   const state=a.world.snapshot();while(state.length<25)state.push(null)
   state.push(a.motion.packet(state)??null);const way=trip()
   post.push([clock+way,JSON.stringify(state)]);nextA=clock+2*way+news
  }
  while(post.length&&post[0][0]<=clock)room={state:post[0][1],stamp:post.shift()[0]}
  if(clock>=nextB){const way=trip();answer.push([clock+way,clock+2*way]);nextB=clock+2*way+news}
  while(answer.length&&answer[0][0]<=clock&&answer[0][1]<=clock){
   const [asked]=answer.shift()
   if(!room||room.stamp>asked&&!peer)continue
   if(peer?.stamp===room.stamp)continue
   const state=JSON.parse(room.state)
   b.world.peers.set('a',peer={a:state,from:peer?.a||state,at:b.now(),stamp:room.stamp,motion:b.motion.feed(peer?.motion||b.motion.track(),state,clock-room.stamp-trip())})
  }
  if(peer&&t>seconds*.4){const w=b.motion.pose(peer);seen.push({t,yaw:w.yaw,x:(w.lon+1.95)*R*Math.cos(HOME),y:(w.lat-HOME)*R,body:w.body&&[...w.body],car:w.car&&[...w.car]})}
 }
 return seen
}
const rates=(seen,f)=>seen.slice(1).map((q,i)=>f(seen[i],q)/(q.t-seen[i].t))
const turned=(p,q)=>Math.atan2(Math.sin(q.yaw-p.yaw),Math.cos(q.yaw-p.yaw))
const moved=(p,q)=>Math.hypot(q.x-p.x,q.y-p.y)
const circle=(s,t,dt)=>{s.yaw=1.4*t;s.v=4;s.lat+=4*Math.cos(s.yaw)*dt/R;s.lon+=4*Math.sin(s.yaw)*dt/R/Math.cos(HOME);s.stride=(s.stride+9*dt)%(2*Math.PI)}

{
 const seen=play({move:circle,seconds:40}),turn=rates(seen,turned),walk=rates(seen,moved)
 assert(Math.abs(middle(turn)-1.4)<.05,'turns as fast as they do');assert(Math.abs(middle(walk)-4)<.15,'walks as fast as they do')
 assert(spread(turn)<.09,'an even turn: '+spread(turn));assert(spread(walk)<.09,'an even walk: '+spread(walk))
 const steps=rates(seen,(p,q)=>q.body[5]-p.body[5]).filter(v=>Math.abs(v)<100)
 assert(Math.abs(middle(steps)-9)<.4&&spread(steps)<.12,'boots keep the pace of the walk')
 assert.equal(Math.fround(1.72),seen.at(-1).body[1]);assert.equal(seen.at(-1).body[4],1)
}
// A connection that stalls now and then, and a slow computer at the other end.
{
 const seen=play({move:circle,seconds:24,trip:()=>random()<.08?420:40+60*random()}),turn=rates(seen,turned)
 assert(Math.max(...turn)<2.1,'never jumps ahead to catch up: '+Math.max(...turn));assert(Math.min(...turn)>-.01,'never turns back')
 const slow=play({move:circle,frame:1000/9});assert(Math.max(...rates(slow,turned))<2.1&&spread(rates(slow,turned))<.2,'nine pictures a second')
}
// Looking about: the swing comes across whole, in its own time.
{
 const seen=play({move:(s,t)=>{s.yaw=Math.sin(5*t)}}),high=Math.max(...seen.map(q=>q.yaw))
 assert(high>.96,'the full swing: '+high)
}
// Quick travel is no walk, and a wheel may turn many times between two rows.
{
 const seen=play({move:(s,t)=>{s.lat=HOME+(t>9?400/R:0);s.lon=-1.95}}),places=new Set(seen.map(q=>Math.round(q.y)))
 assert.deepEqual([...places],[0,400],'nothing in between')
 const drive=play({move:(s,t,dt)=>{s.rover={spin:((s.rover?.spin||0)+50*dt)%(2*Math.PI),steer:Math.sin(t)};s.v=17;s.lat+=17*dt/R}})
 const spin=rates(drive,(p,q)=>q.car[9]-p.car[9]).filter(v=>Math.abs(v)<400)
 assert(Math.abs(middle(spin)-50)<2,'wheels: '+middle(spin));assert(drive.every(q=>q.car.length===27&&!q.body))
}
// The room keeps what this page sends, and turns away what it can't read.
{
 const a=page(0);a.world.peers.set('b',{})
 for(let i=0;i<60;i++){clock+=17;circle(a.s,i*.017,.017);const body=new Float32Array(120).fill(1.23456);a.motion.due();a.motion.record(a.s,{body,ground:0})}
 const state=a.world.snapshot(),path=a.motion.packet(state)
 assert(path.length>8&&JSON.stringify(path).length<6000,'small enough: '+JSON.stringify(path).length)
 let kept=null
 const db={prepare:q=>({bind:(...v)=>({q,v})}),batch:async list=>{kept=list.find(o=>/INSERT INTO pilots/.test(o.q)).v[3];return list.map(()=>({results:[]}))}}
 const ask=async (path,load,marks,toon)=>{const res=await sync(new Request('http://x/api/crew',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({room:'a'.repeat(32),pilot:'b'.repeat(32),state,kit:[0,0,0,0,0,100],poses:[],path,load,marks,toon})}),db);return res.status}
 assert.equal(await ask(path),200);assert.deepEqual(JSON.stringify(JSON.parse(kept)[25]),JSON.stringify(path))
 assert.equal(await ask([1,[0,2.98e10,-1.99e10,0,0,0,0,2]]),200,"the far side of the world")
 assert.equal(await ask(undefined),200);assert.equal(JSON.parse(kept)[25],undefined)
 for(const bad of [[],[1],[1,[0,0]],[1,[0,0,0,0,0,0,0,9]],[1,[0,0,0,0,0,0,0,2,1,200,1]],[1,[0,0,0,0,0,0,0,2,1,3]],[1,...Array(30).fill([0,0,0,0,0,0,0,2])],[1,[0,'x',0,0,0,0,0,2]]])assert.equal(await ask(bad),400,JSON.stringify(bad))
 // What someone carries: the pieces it came from and how they lie in the arms.
 const log=[.5,-1,1,.5,2,1,.2,6896677,5,0,0,0,0,0,0,0],held=[[[12,-34]],[log]]
 assert.equal(await ask(path,held),200);assert.deepEqual(JSON.parse(kept)[26],held)
 for(const bad of [[],[[],[]],[[[1]],[log]],[[[.5,1]],[log]],[[],[log.slice(1)]],[[],[[99,...log.slice(1)]]],[[],Array(13).fill(log)],'log'])assert.equal(await ask(path,bad),400,JSON.stringify(bad))
 // What someone has marked. A kind is one plain word, so it can't carry a message.
 const row=[1,0,12.5,-8,3,'animal',7]
 assert.equal(await ask(path,held,[row]),200);assert.deepEqual(JSON.parse(kept)[27],[row]);assert.deepEqual(JSON.parse(kept)[26],held)
 assert.equal(await ask(undefined,undefined,[row]),200);assert.deepEqual(JSON.parse(kept)[27],[row]);assert.equal(JSON.parse(kept)[26],null)
 for(const bad of [[],Array(6).fill(row),[row.slice(1)],[[0,...row.slice(1)]],[[1,-1,...row.slice(2)]],[[1,0,null,0,0,'tree',-1]],[[1,0,4e7,0,0,'tree',-1]],[[1,0,0,0,0,'Buy now',-1]],[[1,0,0,0,0,'tree',200]],'x'])assert.equal(await ask(path,held,bad),400,JSON.stringify(bad))
 // What a made character looks like: numbers only, so no name or text.
 const toon=[...Array(10).fill(0xffffff),...Array(19).fill(1.5)]
 assert.equal(await ask(path,held,[row],toon),200);assert.deepEqual(JSON.parse(kept)[28],toon);assert.deepEqual(JSON.parse(kept)[27],[row])
 for(const bad of [[],toon.slice(1),[...toon,1],[-1,...toon.slice(1)],[.5,...toon.slice(1)],[0x1000000,...toon.slice(1)],[...toon.slice(1),99],[...toon.slice(1),'hi'],'toon'])assert.equal(await ask(path,held,[row],bad),400,JSON.stringify(bad))
}
console.log('Friends turn, walk, step and drive at an even pace')
