// A trip to the Moon: the next planet loads unseen in a second page, which
// takes the flight over and ends it exactly like an ordinary arrival.
// Then the dust: grains follow the local gravity and coat the boots.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const src=name=>read('public/'+name+'.js','utf8')
const nodes=()=>({style:{},append(...a){this.kids=[...this.kids||[],...a]},remove(){this.gone=true},focus(){}})
const tick=()=>new Promise(ok=>setImmediate(ok))
// One page of the game: the real flight code and voyage.js around a stub of
// everything else. `up` is the page that opened it in a frame.
function page(groundId,up,frame){
 const w={navigator:{},setTimeout:(f,n)=>setImmediate(f),requestAnimationFrame:f=>setImmediate(f),frameElement:frame,innerWidth:1200}
 w.parent=up||w;w.log=[]
 w.document={hidden:false,createElement:nodes,body:Object.assign(nodes(),{children:[]}),getElementById:()=>null,querySelectorAll:()=>[]}
 w.worlds={solo:true,changed:false,async stage(end){w.log.push('stage');w.saved=structuredClone(end);this.solo=false},unstage(){w.log.push('unstage');this.solo=true},outdated:()=>w.worlds.changed}
 return Function('window','document','navigator','globalThis','location','clearTimeout','worlds',src('astronomy.min')+'\n'+src('sky-time')+'\n'+src('physics')+'\n'+src('universe')+`
  let gpuRender=()=>{},mobileDisplay=false,firstPerson=false,paused=false,panel='',room='',keys={},drag=null,audio=true,selectedBody=1,lastTime=0
  let started=false,softwareStarted=false,drawn=0
  const earthChart={},earthBoot={},sightings=new Set([4]),flightDeck={condition:.8,restoreHull(v){this.condition=v}}
  const resize=()=>{},draw=()=>{drawn++},displays=()=>{},soundIcon=()=>{},wakeAudio=()=>{},updateAudio=()=>{},sight=id=>sightings.add(id)
  const pad={stage:{index:0}}
  ${src('voyage').replace('globalThis.voyage=','const voyage=globalThis.voyage=')}
  let s=home();started=true
  window.voyage=voyage
  return {window,voyage,depart,travel,START,get s(){return s},set s(v){s=v},get drawn(){return drawn},get hull(){return flightDeck.condition},get seen(){return [...sightings]},get keys(){return keys},set keys(v){keys=v},
   set gpu(v){gpuRender=v},set paused(v){paused=v},step:()=>voyage.step(s,{transit:true})}
 `)(w,w.document,w.navigator,new Proxy(w,{get:(o,k)=>k==='groundId'?groundId:k in o?o[k]:globalThis[k]}),{href:'http://x/?dev=1#a'},()=>{},w.worlds)
}
const DT=1/60,ends=q=>[q.body,q.walk,q.wings,q.landed,q.jump,q.lat,q.lon,q.yaw,q.v,q.trip]
const start=w=>{w.s.wings=true;w.s.jump=300;assert(w.depart(w.s,1));w.s.trip.dest=[[1,0,0],[0,1,0],[0,0,1]]}
const fly=(w,seconds,then)=>{for(let i=0;i<seconds*60&&w.s.trip;i++){w.travel(w.s,DT);if(w.s.trip)w.step();then?.()}}
globalThis.groundId=0
// An ordinary flight, with nothing waiting to be loaded.
let w=page(1);start(w)
let n=0;while(w.s.trip&&n++<5000)w.travel(w.s,DT)
const plain=ends(w.s);assert.equal(plain[0],1);assert.equal(plain[4],w.START)
assert(Math.abs(n*DT-16)<.1,'an ordinary trip takes 16 s')
// Without a flight renderer nothing is loaded ahead. Fly on.
w=page(0);start(w);w.gpu=null;fly(w,17);assert.deepEqual(ends(w.s),plain);assert.deepEqual(w.window.log,[])

// The next planet loads in a frame. The save it opens is the arrival.
w=page(0);start(w);fly(w,1);assert.deepEqual(w.window.log,[],'never while the old ground is near')
fly(w,2);assert.deepEqual(w.window.log,['stage'])
assert.deepEqual(ends(w.window.saved),plain,'saved exactly like an ordinary arrival')
assert(w.s.trip&&w.s.body===0&&w.s.trip.time<4,'and the flight itself goes on untouched')
await tick();await tick()
const frame=w.window.document.body.kids[0]
assert.equal(frame.src,'http://x/?dev=1');assert(/opacity:0/.test(frame.style.cssText))
{let last=0;fly(w,60,()=>{assert(w.s.trip.time>=last);last=w.s.trip.time})}
assert(w.s.trip&&w.s.trip.time/16<.68&&w.s.trip.time/16>.66,'waits high above a planet that is still loading')

// The other page draws unseen, then takes over exactly there.
const k=page(1,w.window,frame);frame.contentWindow=Object.assign(k.window,{focus(){}})
assert(k.voyage.waiting)
Object.assign(k.s,w.window.saved)
for(let i=0;i<60&&!k.voyage.ready;i++)await tick()
assert(k.voyage.ready&&k.voyage.waiting&&k.drawn>=4);assert.equal(k.s.trip,null,'practice leaves the save alone')
w.keys={KeyW:true};w.paused=true;w.step();assert(k.voyage.waiting,'not under an open menu')
w.paused=false
const moment=structuredClone(w.s);w.step()
delete moment.feet
assert(!k.voyage.waiting);assert.deepEqual(k.s,moment,'the same flight to the last digit')
assert.notEqual(k.s,w.s);assert.deepEqual(k.keys,{KeyW:true});assert.equal(k.hull,.8);assert(k.seen.includes(4))
assert.equal(frame.style.opacity,'1');assert.equal(w.window.requestAnimationFrame(()=>assert.fail()),0,'the old page rests')
assert(!w.window.log.includes('unstage'),'and never writes to the world again')
{let last=k.s.jump,gap=0,before=k.s.trip.time;fly(k,20,()=>{assert(k.s.jump<=last+1e-6,'never backs away');last=k.s.jump;if(k.s.trip){assert(k.s.trip.time-before<=DT*1.0001);before=k.s.trip.time}})}
assert.deepEqual(ends(k.s),plain)

// Something changed on the way: load once more, then settle for a plain arrival.
w=page(0);start(w);fly(w,3);await tick();await tick()
const other=w.window.document.body.kids[0];other.contentWindow={voyage:{ready:true,take(){assert.fail()}}}
w.window.worlds.changed=true;fly(w,8);assert.equal(w.window.log.filter(x=>x==='stage').length,2);assert(other.gone)
await tick();await tick();w.window.document.body.kids[1].contentWindow=other.contentWindow
fly(w,20);assert.deepEqual(ends(w.s),plain);assert.equal(w.window.log.at(-1),'unstage');assert.equal(w.window.log.length,4)
// A page that cannot start gives way to the ordinary loading screen.
w=page(0);start(w);fly(w,3);await tick();await tick()
w.window.document.body.kids[0].contentWindow={voyage:{failed:true}}
fly(w,20);assert.deepEqual(ends(w.s),plain);assert.deepEqual(w.window.log,['stage','unstage'])

// Dust.
const box={document:{createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>({addColorStop(){}})),set:(o,k,v)=>(o[k]=v,true)})})}};Function('globalThis',src('boot-dust'))(box)
const d=box.bootDust
d.wear('1/1',0,false,true,1);d.press(0,0,5,0,3,false,0)
assert(d.grains.length>=20&&d.coat>0)
const air=(g)=>Math.max(...d.grains.map(b=>{let t=0;while(d.at(b,t,g))t+=.01;return t}))
assert(air(1.62)>4*air(9.81),'grains hang about six times longer on the Moon')
for(const b of d.grains)for(let t=0;t<3;t+=.05){const p=d.at(b,t,1.62);if(p)assert(p[2]>=4.97&&p[2]<6)}
for(let i=0;i<400;i++)d.press(0,0,5,0,5,i%50===0,0)
assert(d.coat===1&&d.grains.length<=640)
d.wear('1/1',60,false,true,1);assert.equal(d.coat,1,'more dust does not clean a boot')
d.wear('0/0',20,false,false,0);assert(d.coat<1&&d.coat>.7&&!d.grains.length);assert.deepEqual(d.tint,[176,173,166],'it stays Moon dust at home')
d.wear('0/0',2,true,false,0);assert.equal(d.coat,0,'water washes it off')
assert.equal(typeof m.bootDust,'function')
// Page changes must leave from the page that owns the address bar.
const shell=read('source/shell.html','utf8')
assert(shell.indexOf('./voyage.js')<shell.indexOf('id="load"')&&shell.indexOf('./regolith.js')<shell.indexOf('./scene.js')&&shell.indexOf('./boot-dust.js')<shell.indexOf('./footprints.js'))
for(const f of ['worlds','coop','account','game-update','fix-desk','boot'])for(const line of src(f).split('\n'))
 if(/location\.(reload|assign)\(/.test(line))assert(/voyage\?\.page/.test(line)&&!/^\s*\(/.test(line),f+': '+line.trim())
console.log('Moon trip: loaded ahead, taken over and landed; dust arcs and coats')
process.exit(0)
