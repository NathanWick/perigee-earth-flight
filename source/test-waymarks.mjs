// Markers with the real engine: what the crosshair lands on, taking one away,
// following whatever moves, and what a friend's game is told.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const read=name=>readFileSync('public/'+name+'.js','utf8')
let now=1e4,note='',crowd=[],named=null
const s={at:[0,0],body:0,time:1,yaw:0,tilt:0},root={worldVault:{current:{id:'a'}}},peers=new Map()
const things={around:(x,y,r)=>crowd.filter(o=>Math.hypot(o.x-x,o.y-y)<r).map(o=>({...o})),who:o=>o.id??null,again:(kind,id,x,y,r)=>crowd.find(o=>o.kind===kind&&o.id===id&&Math.hypot(o.x-x,o.y-y)<r),
 reach:()=>named,card:()=>null,number:()=>'n1'}
const ctx=new Proxy({},{get:(o,k)=>k==='measureText'?t=>({width:7*t.length}):o[k]??(()=>{}),set:(o,k,v)=>{o[k]=v;return true}})
const make=()=>Function('globalThis','s','alpine','things','performance','notify','peers','ctx',`
 const W=1600,H=900,dpr=1,hidden=false,room='r',joined=true,species=['Rabbit','Elk']
 const callsign=()=>'Comet 1A',surfaceDelta=(q,x,y)=>[x-q.at[0],y-q.at[1]],wayArrow={pill(){}}
 const pointInView=(p,e,n,z)=>{const [a,b,c]=p.basis.map(r=>r[0]*e+r[1]*n+r[2]*z);return c<.1?null:[W/2+a*H/c,H/2-b*H/c,H/c]}
 ${read('aiming')}
 const aiming=globalThis.aiming
 ${read('waymarks')}
 return globalThis.waymarks`)(root,s,{hydro:()=>m,local:()=>s.at,height:()=>0},things,{now:()=>now},t=>note=t,peers,ctx)
const w=make()
// A camera at a place that looks along a heading, `down` radians below level.
function look(x,y,yaw,down,up=1.72){
 s.at=[x,y];now+=400
 const [a,b,c,d]=[Math.sin(yaw),Math.cos(yaw),Math.sin(down),Math.cos(down)]
 const p={h:m.terrainLevel(x,y)+up,basis:[[b,-a,0],[a*c,b*c,d],[a*d,b*d,-c]]}
 w.draw(p);return p
}
const dist=(o,p)=>Math.hypot(o.x-s.at[0],o.y-s.at[1],o.z-p.h)

// Open ground at the player's feet, and the same spot again takes it away.
let p=look(-40,-60,.5,.35),a=w.mark()
assert.equal(a.kind,'ground');assert(Math.abs(a.z-m.terrainLevel(a.x,a.y))<.02,'on the ground: '+a.z)
assert(dist(a,p)<30);assert.match(note,/^Marked · \d+ m$/)
look(-40,-60,.5,.35);w.mark();assert.equal(w.list().length,0);assert.match(note,/removed/)

// From high up a place kilometres away, on the ridge that is drawn.
p=look(1500,-2100,2.6,.05,400);const start=performance.now(),far=w.aim(),took=performance.now()-start
assert(far.d>3000&&Math.abs(far.z-m.drawHeight(far.x,far.y))<3,'far away: '+JSON.stringify(far));assert(took<150,'took '+took)
// Nothing to mark in the sky.
look(1500,-2100,1,-1.2);assert.equal(w.mark(),undefined);assert.match(note,/Nothing to mark/)

// Water is marked on its surface, not on its bed.
let shore
for(let r=50;r<4000&&!shore;r+=25)for(let i=0;i<32&&!shore;i++){const x=r*Math.cos(i/5),y=r*Math.sin(i/5);if(m.waterDepth(x,y)>1&&m.solidRay(x,y,m.terrainLevel(x,y)+25,0,0,-1,24)<0)shore=[x,y]}
look(...shore,0,Math.PI/2-.001,20);const sea=w.aim()
assert.equal(sea.kind,'water');assert(Math.abs(sea.z-m.terrainLevel(sea.x,sea.y)-m.waterDepth(sea.x,sea.y))<.1)

// Whoever stands before the ground is meant, by name, and is followed.
const elk={kind:'animal',id:77,type:1,x:-40,y:-50,z:m.terrainLevel(-40,-50),h:1.5,r:.5};crowd=[elk]
look(-40,-60,0,.09);const e=w.mark();assert.equal(e.who,77);assert.equal(e.name,'Elk')
elk.x=-33;look(-40,-60,0,.4);assert.equal(w.list()[0].x,-33)
crowd=[];look(-40,-60,0,.4);assert.equal(w.list()[0].x,-33,'gone from sight it keeps its last place')
// A wall or a trunk is asked for its name.
named={kind:'tree',name:'Pine'};look(-40,-60,1.4,.3);assert.equal(w.mark().name,'Pine');named=null

// Five at most. The oldest makes room.
for(let i=0;i<5;i++){look(-40,-60,2+i*.4,.3);w.mark()}
assert.equal(w.list().length,w.limit);assert(!w.list().some(o=>o.name==='Elk'));assert.match(note,/oldest/)
// What friends are sent: numbers and one plain word, never a name.
for(const r of w.packet())assert(r.length===7&&/^[a-z]{2,12}$/.test(r[5])&&r.every((v,i)=>i===5||Number.isFinite(v)))
assert(JSON.stringify(w.packet()).length<400)
// A planet trip hands them over. Another world starts without any.
const kept=structuredClone(w.stage),next=make();next.stage=kept;assert.equal(next.list().length,5)
root.worldVault.current={id:'b'};look(-40,-60,0,.4);assert.equal(w.list().length,0);assert.equal(w.packet(),undefined)

// A friend's markers show in their colour. A new one nearby is announced once,
// what stood there before is not. They leave with the friend.
const friend=[0];friend[27]=[[1,0,-30,-40,2,'animal',1]];peers.set('3f22',{a:friend});note='';look(-40,-60,0,.4)
assert.equal(note,'');assert.equal(w.list()[0].name,'Elk');assert.equal(w.list()[0].by,'3f22')
friend[27]=[...friend[27],[2,0,-30,-10,2,'constructor',-1]];look(-40,-60,0,.4);assert.equal(note,'Comet 1A marked a place · 51 m')
note='';look(-40,-60,0,.4);assert.equal(note,'')
const north=w.ticks().find(t=>t.id==='3f22/2');assert(Math.abs(north.turn-Math.atan2(10,50))<1e-9)
s.body=1;assert.equal(w.list().length,0,'only on its own world');s.body=0
peers.clear();assert.equal(w.list().length,0)
console.log('Markers: ground, ridges, water, things that move and friends')
