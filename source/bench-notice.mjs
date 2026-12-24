// How much the rule in notice.h saves. Plays the same walk with it on and off
// in turn, in one process, and times the wildlife and people passes.
// node source/bench-notice.mjs [place ...]
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
m.terrainBands();m.detailRange?.(2.5);m.enableWalkTrees()
c[20]=c[131]=1;c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
const places={savanna:[0,-3600],meadow:[0,-3560],zoo:[270,-40],delta:[-3600,3600],wood:[3600,0]}
const want=process.argv.slice(2),rows=[],med=a=>a.sort((x,y)=>x-y)[a.length>>1],mean=a=>a.reduce((n,x)=>n+x,0)/a.length
let clock=40
for(const [name,[x,y]] of Object.entries(places)){
 if(want.length&&!want.includes(name))continue
 const out={on:[],off:[]},sizes={on:[],off:[]}
 for(let round=0;round<6;round++)for(const mode of ['on','off']){
  m.noticeEnable(+(mode==='on'))
  for(let i=0;i<60;i++){
   const yaw=.4*Math.sin(clock*.5),f=Math.cos(yaw),g=Math.sin(yaw),q=y+3*Math.sin(clock*.2),dip=.1,r=Math.sqrt(1-dip*dip)
   c.set([x,q,1.72,clock+=1/60,0,-1,1.235,f,-g,0,g*dip,f*dip,r,g*r,f*r,-dip,0]);c[128]=1;c[21]=m.walkHeight(x,q);c[22]=1.72
   const first=m.prepareFrame(960,540,2,0),t=performance.now(),last=m.visualPass(1),e=performance.now()-t
   for(let j=2;j<10;j++)m.visualPass(j)
   m.finishFrame()
   if(i>8){out[mode].push(e);sizes[mode].push(last-first)}
  }
 }
 rows.push({name,animals:c[220],vertices:med(sizes.off),'every frame':+mean(out.off).toFixed(2),'when noticed':+mean(out.on).toFixed(2),'p95 before':+out.off[Math.floor(out.off.length*.95)]?.toFixed(2)})
 const p=a=>a.sort((x,y)=>x-y)[Math.floor(a.length*.95)]
 rows.at(-1)['p95 before']=+p(out.off).toFixed(2);rows.at(-1)['p95 after']=+p(out.on).toFixed(2)
}
console.table(rows);console.log('built',m.noticeCount(0),'held',m.noticeCount(1))
