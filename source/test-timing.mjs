import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const script=name=>read('public/'+name+'.js','utf8')
const ctx=new Proxy({},{get:()=>()=>{}})
const el=()=>({style:{},classList:{toggle(){},remove(){}},firstChild:{},querySelector:el,getContext:()=>ctx,append(){},replaceChildren(){this.innerHTML=''},setAttribute(){}})
const env={body:el(),createElement:el,addEventListener(){}}
let now=0
const [fps,scope,key,create]=Function('document','window','$','performance','const s={},alpine={},handlers={},earthBoot={state:{}};'+script('pacing').replace('return {sample,invalidate,show}', 'return {sample,invalidate,n,old,avg,low,stats,meter}')+'\n'+script('profiler').replace('return {get on()','return {classify,trace,bands,summary,live,get on()')+';return [pacing,costScope,handlers,frameMeter]')(env,env,el,{now:()=>now})
const close=(v,n,tol=.001)=>assert.ok(Math.abs(v-n)<tol,v+' vs '+n)
key.F10()
for(let i=0;i<=1500;i++){
 if(i===740){fps.invalidate();scope.invalidate();now+=100000}
 now+=i<=1000?20:40
 fps.sample(now,5,'Surface CPU')
 const s=now
 scope.begin(now);scope.measure(i<=1000?'Tornado':'Sky',1);now+=5;scope.end(s);now-=5
}
assert.match(scope.live.textContent,/25.0 fps/)
const result=scope.summary()
assert.equal(result.ms,5)
assert.equal(result.list.find(s=>s.name==='Sky').percent,20)
assert(!result.list.find(s=>s.name==='Tornado'))
for(const [i,[z]] of scope.bands.entries()){
 const h=Math.max(0,z),code='L'+String(i).padStart(2,'0')
 scope.landing({h,body:0,weather:[0]},.55,'GPU',h+50)
 assert(scope.trace.innerHTML.startsWith('<strong>'+code))
}
scope.landing({walk:true});assert(!scope.trace.innerHTML)
key.F10()
for(let i=0;i<9;i++)fps.sample(now+=40,5,'Surface CPU')
assert.equal(fps.n.textContent,'25.0')
// Account for the slower frames that have just rolled into the old window.
const beyond=Math.max(0,fps.meter.result.bins.at(-1).t-39980)
assert.equal(fps.old.textContent,'Prev '+(50-25*beyond/20000).toFixed(1))
assert.equal(fps.avg.textContent,'20s 25.0')
console.log('F3 current and previous 20s, F10 timing, pause exclusion, isolated pass share and live landing codes passed')

// A 100 ms stall that used to leave 120 on screen must be visible at the
// first paint after the lost time. No clipping even over multi-second stalls.
for(const hz of [30,60,90,120,144,165,240]){
 const m=create(),r=m.result
 const step=1000/hz
 for(let i=0;i<=hz*42;i++)m.sample(step*i,1)
 close(r.fps,hz);close(r.avg,hz);close(r.old,hz)
 assert(m.sample(42100,1))
 close(r.fps,(hz*.15+1)*4);close(r.peak,100)
 assert(r.bins.at(-1).peak>=99.99)
 if(hz===120)console.log('Live at 120 Hz, 100 ms hitch:',r.fps.toFixed(1),'fps, 20s',r.avg.toFixed(1),'fps, worst',r.peak.toFixed(1),'ms')
 for(let i=1;i<=hz;i++)m.sample(42100+i*step,1)
 close(r.fps,hz);close(r.peak,100)
 for(let i=hz+1;i<=hz*3;i++)m.sample(42100+i*step,1)
 close(r.peak,step)
 m.sample(48100,12)
 close(r.fps,1/3);close(r.peak,3000)
 m.invalidate();m.sample(108100,12);m.sample(108100+step,2)
 close(r.peak,step);close(r.fps,hz)
 assert(r.bins.length<200)
}
// The simulation and reprojection loop may run at 120 Hz while the orbital
// worker supplies only 30 new images. A stopped worker must reach zero.
const flight=script('flight')
const source=Function('alpine','flightGL','gpuRender','scene','displayed','before','alpha',flight.slice(flight.indexOf('function sceneSource('),flight.indexOf('function draw(){'))+';return sceneSource(alpha,before)')
const m=create(),world={accelerated:true},gl={isContextLost:()=>false}
let image={}
for(let i=0;i<=600;i++){
 const old=image
 if(!(i%4))image={}
 const fresh=source(world,gl,null,image,image,old,0)
 assert.equal(!!fresh,!(i%4))
 m.sample(i*1000/120,1,!!fresh)
}
close(m.result.fps,30);close(m.result.avg,30,.5)
for(let i=1;i<=60;i++)m.sample(5000+i*1000/120,1,false)
close(m.result.fps,0);assert(m.result.peak>400)
assert.equal(source(world,gl,null,image,image,image,.75),'Surface WebGL')
assert.equal(source(world,gl,true,null,null,null,0),'Flight WebGL')
assert.equal(source(world,{isContextLost:()=>true},true,null,null,null,0),null)
console.log('30–240 Hz, stalled callbacks, hidden time, cached worker images, renderer transitions and stopped scene passed')

// Exercise the game-loop reporting path all the way to the visible fields.
// The very next callback must expose a stall even if little CPU time was
// spent in draw(), and an early input draw must not add a second frame.
const report=Function('pacing','performance',
 'let earlyScene=null,extraWork=0;'+flight.slice(flight.indexOf('function reportFrame('),flight.indexOf('function tick(t,early='))+
 ';return (early=false)=>{if(early){earlyScene="Surface CPU";extraWork=2}reportFrame("Surface CPU",1)}')(fps,{now:()=>now})
fps.invalidate()
const base=now
for(let i=0;i<=360;i++){now=base+i*1000/120;report(i%3===0)}
assert.equal(fps.n.textContent,'120.0')
now+=100;report()
assert.equal(fps.n.textContent,'76.0')
assert.equal(fps.low.textContent,'100 ms · 10.0 fps')
for(let i=1;i<=120;i++){now=base+3100+i*1000/120;report()}
assert.equal(fps.n.textContent,'120.0')
assert.equal(fps.low.textContent,'100 ms · 10.0 fps')
console.log('F3 on-screen values 120.0 → 76.0 → 120.0, retained 100 ms / 10.0 fps low')
