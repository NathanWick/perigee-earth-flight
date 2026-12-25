// Avalanches and mudslides: material that gravity pulls down the real land,
// that digs a track, leaves new ground, carries bodies, and comes to rest.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const F=(at,n)=>[...new Float32Array(m.memory.buffer,at,n)],X=-2670,Y=653
const level=(x,y)=>m.terrainLevel(x,y),news=()=>F(m.slideNews(),20)
const shape=()=>{let n=0;for(let w=F(m.slideWant(),9);w[0];w=F(m.slideWant(),9)){n++;m.slideGive(w[0],w[1],m.earthSlip(w[2],w[3],w[4],w[5],0,w[6],w[7]))}return n}
const run=(seconds,dt=1/30)=>{for(let t=0;t<seconds;t+=dt){m.slideStep(dt);shape()}}

assert.equal(m.slidesOn(),0);assert.equal(news()[0],0,'nothing to do costs nothing')
const flows=(x,y,o=0)=>F(m.flowAt(x,y,level(x,y)-o,1.7,75,.6,0,0,0),14)
for(const [material,name] of [[0,'snow'],[1,'mud'],[2,'rock']]){
 m.resetWorld();m.seedVillage()
 assert.equal(m.slideStart(material,X,Y,3),1,name)
 shape()
 let [,,,,x,y]=news(),top=level(x,y),fastest=0,moved=false,volume=0
 for(let t=0;t<70&&news()[8];t+=.5){
  run(.5)
  const q=news();fastest=Math.max(fastest,q[13]);volume=Math.max(volume,q[10])
  assert(q.every(Number.isFinite),name+' stays finite');assert(q[14]<30,name+' never piles up into a tower')
  const f=flows(q[6],q[7],2);if(f[12]>.1&&Math.hypot(f[10],f[11])>2&&Math.hypot(f[7],f[8])>.5)moved=true
 }
 const q=news()
 assert(!q[8],name+' comes to rest');assert(fastest>4&&fastest<46,name+' runs: '+fastest)
 assert(level(q[6],q[7])<top-20,name+' goes downhill');assert(q[15]>60,name+' leaves its slope')
 assert(volume<6e4,name+' does not grow without end: '+volume)
 assert(moved,name+' carries whoever stands in it')
 const lies=F(m.slideAt(q[6],q[7]),4);assert(Math.hypot(lies[1],lies[2])<.5)
 // It settles away by itself, and what it did to the land stays.
 const now=level(X,Y);m.slideStop(0);assert.equal(m.slidesOn(),0)
 assert(Math.abs(level(X,Y)-now)<8)
}
// The track is dug and the debris raises the ground, and a reset takes it back.
m.resetWorld();m.seedVillage()
const spots=[];for(let y=Y-400;y<=Y+400;y+=8)for(let x=X-400;x<=X+400;x+=8)spots.push([x,y])
const was=spots.map(p=>level(...p))
m.slideStart(1,X,Y,3);run(45);m.slideStop(0)
const change=spots.map((p,i)=>level(...p)-was[i])
assert(Math.min(...change)<-1.5,'a scar');assert(Math.max(...change)>.8,'debris');assert(change.filter(v=>Math.abs(v)>.3).length<spots.length/3,'only along the slide')
m.resetWorld();m.seedVillage();assert.deepEqual(spots.map(p=>level(...p)),was,'undone')
// A hill behind it slows nothing down: level ground lets it lie.
let flat;for(let x=600;!flat&&x<4000;x+=60)for(let y=-3000;y<3000;y+=60){const z=level(x,y);if(m.waterDepth(x,y)<=0&&[40,-40].every(d=>Math.abs(level(x+d,y)-z)<.6&&Math.abs(level(x,y+d)-z)<.6)&&Math.abs(level(x+90,y+90)-z)<2){flat=[x,y];break}}
if(flat){m.slideStart(0,...flat,1);run(12);assert(news()[15]<160,'no slope, no avalanche: '+news()[15]);m.slideStop(0)}
// Fresh earth shows where it was torn open, on the snow as well.
assert(read('source/earth.cpp','utf8').includes('history::torn(x,y)'))
// Four at once, no more. Each has its own number.
assert.deepEqual([0,1,2,0,1].map((k,i)=>m.slideStart(k,X+i*150,Y,1)),[1,2,3,4,0]);m.slideStop(2);assert.equal(m.slideStart(1,X,Y,1),2);m.slideStop(0)

// The page: edits are ordinary, undoable ones, and nothing built is touched.
const edits=[],page=(over={})=>{
 const g={groundId:0,eventSources:[],...over.g}
 const box=Function('globalThis','alpine','forge','fieldcraft','room','performance',read('public/slides.js','utf8')+';return globalThis.slides')(g,
  {hydro:()=>over.m||m,local:()=>[X,Y]},{strokeId:()=>'0'.repeat(28),earthSlip:(x,y,r,k,way,stroke,n)=>{edits.push([x,y,r,k]);return m.earthSlip(x,y,r,k,0,...way)?'edit'+n:null}},
  over.craft||{timberNear:()=>false},over.room||'',performance)
 return {slides:box,g}
}
const actor={walk:true,jump:0}
{
 const {slides,g}=page(),story=slides.start('mud',X,Y,{power:3,cast:7,cause:'called'})
 assert(story&&slides.active&&slides.moving&&edits.length>2)
 for(let i=0;i<300;i++)slides.step(actor,1/30)
 const [card]=slides.report();assert.equal(card.name,'Mudslide');assert(card.volume>1000&&card.moving&&card.dir)
 assert(slides.rumble(X,Y).loud>slides.rumble(X+3000,Y+3000)?.loud||!slides.rumble(X+3000,Y+3000),'fades with distance')
 assert(g.eventSources[0].active()&&g.eventSources[0].detail().includes('Mudslide'))
 // Paused from the list of events: it neither moves nor ages.
 g.eventSources[0].hold(true);const age=slides.list[0].age;slides.step(actor,1);assert.equal(slides.list[0].age,age);g.eventSources[0].hold(false)
 slides.stop(3);assert(slides.active,'another cast');slides.stop(7);assert(!slides.active)
 // A skipped night leaves the outcome at once.
 slides.start('snow',X,Y,{power:1});for(let i=0;i<6&&slides.moving;i++)slides.step(actor,3600,true);assert(!slides.moving,'at rest after a skipped night');slides.stop()
}
edits.length=0
{
 const {slides}=page({craft:{timberNear:()=>true}});slides.start('mud',X,Y,{power:3})
 for(let i=0;i<200;i++)slides.step(actor,1/30)
 assert.equal(edits.length,0,'a built place is not dug away or buried');slides.stop()
}
assert.equal(page({room:'crew'}).slides.start('mud',X,Y),null,'not in a shared world')
// The edits: older pages read them as a plain hole or mound, new ones as one stroke.
const forge=read('public/forge.js','utf8');assert(forge.includes("const slid='51de0ff5'"))
const shell=read('source/shell.html','utf8');assert(shell.indexOf('./slides.js')>0&&shell.indexOf('./slides.js')<shell.indexOf('./world-events.js'))
console.log('PASS: snow, mud and rock run downhill, dig, pile up, carry bodies, come to rest and leave builds alone')
