// Exercise actual geographic pages, the software sampler and the edit
// atlas against the same Earth survey used by flight and the overhead map.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const js=n=>read('public/'+n+'.js','utf8')
let calls=0,points=0
const wasm={...m,orbitalRows(a,b,x,y,s,l,r){
 calls++
 points+=(b-a)*(r-l)
 assert((b-a)*(r-l)<=128,'unbounded browser fallback')
 m.orbitalRows(a,b,x,y,s,l,r)
}}
const src=['physics','universe','alpine'].map(js).join('\n').replace('let m,config,nHull','let m=wasm,config,nHull')
const {alpine,smooth,R,HOME_LAT,HOME_LON}=Function('wasm',src+';return {alpine,smooth,R,HOME_LAT,HOME_LON}')(wasm)
const eye=(x,y,h)=>({lon:HOME_LON+x/(R*Math.cos(HOME_LAT)),lat:HOME_LAT+y/R,h,body:0})
function settle(p){
 let pages
 for(let i=0;i<410;i++){
  pages=alpine.regional(p)
  if(pages.length===3&&pages.every(t=>t?.weight===1&&Math.max(Math.abs(t.dx),Math.abs(t.dy))<=16*t.step))return pages
 }
 assert.fail('regional data not complete')
}
const view=eye(0,0,72000)
const start=performance.now(),pages=settle(view)
assert.deepEqual(pages.map(t=>t.step),[4096,1024,256])
assert.equal(points,3*128*128)
assert(pages[1].step*10<Math.PI*R/1536)
const elapsed=performance.now()-start
for(const t of pages){
 assert.equal(t.color.byteLength,65536)
 assert(t.color.some((v,i)=>i%4===3&&v===255))
}
const warm=performance.now()
for(let i=0;i<500;i++){
 const p={...view,h:5000+i*4100,pitch:.006*i,sun:[.5,.35,Math.sin(i)],cloudTime:98*i}
 const next=alpine.regional(p)
 for(let k=0;k<3;k++)assert.strictEqual(next[k].color,pages[k].color)
}
const cost=performance.now()-warm
assert.equal(points,3*128*128,'zoom, sun or weather rebuilt terrain')
assert.equal(alpine.regional({...view,body:1}).length,0)
const shifted=settle(eye(6000,0,20000))
assert.equal(points,3*128*128+128*32,'only the exposed strip is new')
for(let j=0;j<128;j++)assert.deepEqual(shifted[2].color.slice(j*512,j*512+384),pages[2].color.slice(j*512+128,(j+1)*512))
assert.strictEqual(settle(view)[2].color,pages[2].color,'revisit reused data')
const worker=js('world')
const use=Function('regionTiles','smooth','mix',worker.slice(worker.indexOf('function blend('),worker.indexOf('function sample('))+
 worker.slice(worker.indexOf('const localCover='),worker.indexOf('function orbit(p)'))+
 ';return (p,x,y)=>[regionAt(p,x,y,128),...localCover]')(pages.map(t=>new Uint32Array(t.color.buffer)),smooth,(x,y,w)=>x*(1-w)+y*w)
const sample=use(pages,0,0)
assert.equal(sample[0],1)
assert.deepEqual(sample.slice(1,4),Array.from(pages[2].color.slice(8256*4,8256*4+3)))
assert.equal(use(pages,300000,0)[0],0)
console.log('Regional cover',calls,'slices,',points,'samples, cold',elapsed.toFixed(1),'ms, 500 cached zooms',cost.toFixed(1),'ms')
// The edited material is a separate, sparse atlas. A second impact or a
// drawn channel cannot re-fetch an isolated, unrelated part of the map.
const ops=[],god=js('god')
const surface=Function('alpine','forge','HOME_LAT',god.slice(god.indexOf(' let nextHealing='),god.indexOf(' // Draw only transient'))+';return surface')(
 {hydro:()=>m,local:p=>p.chart},{history:()=>ops.map(op=>({op}))},HOME_LAT)
function stamp(x,y,r,k){assert(m.edit(x,y,r,k));ops.push([ops.length,x,y,r,k])}
stamp(-300000,0,31000,44)
const lens={chart:[-300000,0],h:8200,lat:HOME_LAT}
const [detail,base]=surface(lens)
assert(detail.r<base.r)
stamp(80000,50000,12000,45)
const far=surface(lens)
assert(far.includes(base)&&far.includes(detail),'remote edit discarded existing pages')
const river=[120,13000,100,-298500,0]
new Int32Array(m.memory.buffer,m.riverPen(),4).set([-301500,0,...river.slice(3)])
assert(m.drawRiver(2,...river.slice(0,3)))
ops.push([ops.length,-301500,0,river,49])
const cut=surface(lens)
assert(!cut.includes(base)&&!cut.includes(detail),'new channel reused stale pages')
assert(cut.includes(far.find(t=>t.x===80000)),'drawn river rebuilt unrelated crater')
assert.strictEqual(alpine.regional(view)[1].color,pages[1].color)
const colors=new Uint8Array(m.memory.buffer,m.approachColors(),65536)
m.orbitalRows(0,128,0,0,4096,0,128)
assert.deepEqual(colors,pages[0].color,'mutable edits leaked into static cover')
console.log('Isolated edits, channel bounds and worker chart sampling passed')
// A later outlet can reach the far end of several touching old basins.
stamp(200000,100000,10000,44)
stamp(216000,100000,10000,44)
const inland=surface().find(t=>t.x===200000)
assert(inland)
stamp(232000,100000,10000,44)
const connected=surface()
assert(!connected.includes(inland),'an earlier pool kept an obsolete shoreline')
assert(connected.includes(far.find(t=>t.x===80000)),'connected update spread beyond its basin')
// A changing camera cannot create one pending callback per frame or
// publish a partly overwritten page. A late callback must use the latest
// coordinates. Simulate a browser with just one available row per turn.
const jobs=[]
const session=Function('wasm','document','requestIdleCallback',src+';return alpine')(wasm,{hidden:false},f=>jobs.push(f))
const run=()=>jobs.shift()({timeRemaining:()=>0})
for(let i=0;i<25;i++)session.regional(view)
assert.equal(jobs.length,1)
run()
const away=eye(524288,262144,72000)
assert(session.regional(away).every(p=>!p))
for(let i=0;i<127;i++)run()
assert(session.regional(away).every(p=>!p))
run()
const page=session.regional(away)[1]
assert(page&&page.weight<1)
m.orbitalRows(0,128,524288,262144,1024,0,128)
assert.deepEqual(page.color,colors)
console.log('Connected basins, idle cancellation and atomic publication passed')

// Start the next 256 m page before crossing its 4096 m key boundary.
// A second call in the same frame must continue the pending strip.
const moving=Function('wasm',src+';return alpine')(wasm)
const follow=(x,time)=>moving.regional({...eye(x,0,10000),time})[2]
for(let i=0;i<410;i++)follow(3000,1)
const oldPage=follow(3000,1),count=points
for(let i=0;i<130;i++)follow(3250,1.05)
const predicted=follow(3250,1.05)
assert.notEqual(predicted.id,oldPage.id)
assert(Math.abs(predicted.dx-(3250-8192))<1e-6)
assert.equal(points-count,128*32)
assert.equal(follow(3250,1.1).id,oldPage.id,'stopping restores the retained page')
assert.equal(points-count,128*32)
console.log('Bounded flight prediction, strip reuse and stopping passed')

// At most six completed pages per scale. Cross the seventh key and
// verify the evicted centre can be regenerated byte-for-byte on return.
const initial=settle(view)[2]
const beforeEviction=performance.now()
for(let i=1;i<=6;i++)settle(eye(i*8192,0,10000))
const returnStart=performance.now()
const regenerated=settle(view)[2]
assert.notEqual(regenerated.id,initial.id)
assert.deepEqual(regenerated.color,initial.color)
console.log('Six shifts including eviction',(returnStart-beforeEviction).toFixed(1),
 'ms, cold return',(performance.now()-returnStart).toFixed(1),'ms')
