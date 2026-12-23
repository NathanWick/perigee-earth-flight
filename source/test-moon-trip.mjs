// A trip to the Moon: the approach holds for its pictures, continues on the
// other side of the page change and ends exactly like an ordinary arrival.
// Then the dust: grains follow the local gravity and coat the boots.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const src=name=>read('public/'+name+'.js','utf8')
const storage=new Map(),nodes=()=>({style:{},setAttribute(){},append(...a){this.kids=[...this.kids||[],...a]},remove(){this.gone=true},
 animate(frames){return this.motion={frames,currentTime:0}},getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>({addColorStop(){}})),set:(o,k,v)=>(o[k]=v,true)})})
globalThis.sessionStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}
globalThis.innerWidth=1200;globalThis.innerHeight=700;globalThis.Image=function(){return nodes()}
globalThis.document={createElement:nodes,body:nodes(),getElementById:()=>null,hidden:false}
const timer=globalThis.setInterval;globalThis.setInterval=(...a)=>{const t=timer(...a);t.unref();return t}
const world=(groundId,kept)=>{
 storage.clear();if(kept)storage.set('perigee.voyage',JSON.stringify(kept))
 globalThis.groundId=groundId;globalThis.worlds={solo:true}
 return Function(src('astronomy.min')+'\n'+src('sky-time')+'\n'+src('physics')+'\n'+src('universe')+`
  let W=1200,H=700,gpuRender=()=>{},mobileDisplay=false,firstPerson=false
  ${src('voyage').replace('globalThis.voyage=','const voyage=globalThis.voyage=')}
  const s=home()
  return {s,voyage,depart,travel,START,step:()=>voyage.step(s,{transit:true}),set gpu(v){gpuRender=v}}
 `)()
}
const DT=1/60,ends=q=>[q.body,q.walk,q.wings,q.landed,q.jump,q.lat,q.lon,q.yaw,q.v,q.trip]
const start=w=>{w.s.wings=true;w.s.jump=300;assert(w.depart(w.s,1));w.s.trip.dest=[[1,0,0],[0,1,0],[0,0,1]]}
// An ordinary flight, with nothing waiting to be loaded.
let w=world(1);start(w);w.s.trip.to=1
let n=0;while(w.s.trip&&n++<5000)w.travel(w.s,DT)
const plain=ends(w.s);assert.equal(plain[0],1);assert.equal(plain[4],w.START)
assert(Math.abs(n*DT-16)<.1,'an ordinary trip takes 16 s')
// With another surface to load, the flight cannot run past its pictures,
// even when one slow frame covers seconds of it.
w=world(0);start(w);w.s.trip.time=9
for(let i=0;i<600;i++)w.travel(w.s,DT)
assert(w.s.trip&&w.s.trip.time/16<=.69&&w.s.trip.time/16>.68,'holds for the pictures')
// Without a flight renderer there is nothing to picture. Fly on.
w=world(0);start(w);w.gpu=null;for(let i=0;i<1000&&w.s.trip;i++)w.travel(w.s,DT)
assert.deepEqual(ends(w.s),plain)
// The pictures only ever grow, and never past what the long lens shows.
{let last=1;assert.equal(w.voyage.growth(0),1);for(let t=.1;t<45;t+=.1){const v=w.voyage.growth(t);assert(v>last&&v<3.9);last=v}}
// The other side of the page change.
const {suit,from,to,duration,lat,lon,yaw,h}={suit:true,from:0,to:1,duration:16,lat:.5,lon:-1.9,yaw:0,h:300}
const kept={at:.6,centre:.51,born:Date.now()-3000,images:['a','b','c'],trip:{suit,from,to,duration,lat,lon,yaw,h,pitch:0,bank:0,v:0,time:.6*16,dest:[[1,0,0],[0,1,0],[0,0,1]]}}
w=world(1,kept);assert(w.voyage.active,'the pictures are up before the game');assert.equal(storage.size,0,'and are used once')
// The saved arrival: hovering above the Moon.
Object.assign(w.s,{body:1,walk:true,wings:true,landed:true,jump:w.START})
for(let i=0;i<5;i++)w.step()
assert(w.s.trip&&w.s.trip.time/16>.6&&w.s.trip.time/16<.8,'picks the flight up near where it was')
{let last=w.s.jump=9e9;for(let i=0;i<900&&w.s.trip;i++){w.travel(w.s,DT);if(w.s.trip)w.step();assert(w.s.jump<=last+1e-6,'never backs away');last=w.s.jump}}
for(let i=0;i<20000&&w.s.trip;i++)w.travel(w.s,DT)
{const got=ends(w.s);assert.deepEqual([got[0],got[1],got[2],got[3],got[4],got[9]],[plain[0],plain[1],plain[2],plain[3],plain[4],plain[9]]);assert(Math.abs(got[5]-plain[5])+Math.abs(got[6]-plain[6])<1e-9)}
// Old pictures, or a page that opened somewhere else, change nothing.
w=world(1,{...kept,born:Date.now()-60000});assert(!w.voyage.active)
w=world(0,kept);w.step();assert(!w.s.trip&&!w.voyage.active)

// Dust.
const box={document:globalThis.document};Function('globalThis',src('boot-dust'))(box)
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
// The page shows the pictures before anything else loads.
const shell=read('source/shell.html','utf8')
assert(shell.indexOf('./voyage.js')<shell.indexOf('id="load"')&&shell.indexOf('./regolith.js')<shell.indexOf('./scene.js')&&shell.indexOf('./boot-dust.js')<shell.indexOf('./footprints.js'))
console.log('Moon trip: held, resumed and landed; dust arcs and coats')
process.exit(0)
