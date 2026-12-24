// Fly straight at 60 frames a second and time the ground work of every frame,
// with the look-ahead that the game runs between frames. Engine CPU only: no
// browser, trees in JavaScript, graphics card or page work.
// node source/bench-flight-ahead.mjs [height,speed[,east,north]] ...
import {m} from './earth-fixture.mjs'
import {performance} from 'node:perf_hooks'
m.worldLand(1);m.prepare();m.worldStreams(1);m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const near=new Int32Array(m.memory.buffer,m.batches(),12),far=new Int32Array(m.memory.buffer,m.terrainBands(),4)
m.enableWalkTrees();m.standOn(1);m.renderRange(1);m.detailRange(1);m.treeRange(1)
const f=v=>v.toFixed(1),runs=process.argv.slice(2).filter(a=>/^\d/.test(a))
let clock=0
for(const run of runs.length?runs:['60,153','320,260','900,700','320,66','120,40']){
 const [h,v,x=3600,y0=-300]=run.split(',').map(Number),frames=[],spent=[],total=[];let rebuilt=0,mid=0
 let y=y0,gap=1/60
 const frame=()=>{
  c.fill(0);c.set([x,y,h,clock,.3,.1,1.235,1,0,0,0,-.162,.987,0,.987,.162,1]);clock+=gap
  c[20]=c[114]=c[128]=c[224]=1;c[21]=m.elevation(x,y);c[22]=h;c[129]=v;c[134]=3;c[141]=8000
  c.set([1,-.421,-.441,.792,1,1.571,-.421,-.441,.792],170);c[209]=-.532;c[210]=-.557;c[243]=c[249]=1;c[244]=2
  const t=performance.now();m.render(860,440,h>=210?4:2,0)
  for(const l of [near.subarray(2,4),far.subarray(0,2),far.subarray(2,4)])if(l[0]>=0&&l[1])m.weld(l[0],l[1],0)
  const a=performance.now()
  if(far[2]>=0)rebuilt++;if(far[0]>=0)mid++
  m.surveyAhead?m.surveyAhead(0,v,0,1/60,a-t):old(a,v)
  const b=performance.now();return [a-t,b-a]
 }
 // The pacing of `surveyAhead` in alpine.js.
 const old=(now,v)=>{
  let calls=0,rate=0,done=false;const cap=5.8,spare=2
  for(let t=now;t<now+.55*spare||(48*calls<1.25*m.warmRate()/60&&t<now+.6*cap);t=performance.now()){calls++;if(!(m.warmTerrain(48,0,v,0)>0)){done=true;break}}
  calls=0
  for(let t=performance.now();t<now+spare||(calls<1.25*rate/60&&t<now+cap);t=performance.now()){calls++;if(!(rate=m.warmBands(0,v,0)))break}
  if(!done)while(performance.now()<now+spare&&m.warmTerrain(48,0,v,0)>0);
 }
 for(let i=0;i<40;i++){frame()}
 for(let i=0;i<240;i++){y+=v/60;const [a,b]=frame();frames.push(a);spent.push(b);total.push(a+b)}
 const mean=a=>a.reduce((s,n)=>s+n,0)/a.length,sort=a=>[...a].sort((p,q)=>p-q),o=sort(total)
 console.log(`${h} m at ${v} m/s: frame mean ${f(mean(frames))}, ahead ${f(mean(spent))}, together median ${f(o[120])} p95 ${f(o[228])} worst ${f(o[239])} ms; over 16.7: ${total.filter(v=>v>16.7).length} of 240; far rings renewed ${rebuilt}, middle ${mid}`)
}
