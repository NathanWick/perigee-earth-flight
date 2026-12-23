// Cost of each large event against the same view once it is over. The live
// clock runs at 60 Hz. CPU only, through retained-buffer welding. The browser,
// GPU, network and storage are excluded.
import {readFileSync} from 'node:fs'
import {performance} from 'node:perf_hooks'
import {m} from './earth-fixture.mjs'
const sites=Function(readFileSync('public/sandbox.js','utf8')+';return fieldExperiments')()(m,()=>true)
const site=id=>sites.find(s=>s.id===id)
const c=new Float32Array(m.memory.buffer,m.config(),256)
const layers=new Int32Array(m.memory.buffer,m.batches(),12),outer=new Int32Array(m.memory.buffer,m.terrainBands(),4)
const from=id=>({setup(){site(id).setup?.()},run(){site(id).run()}})
const step=n=>{for(let i=0;i<n*4;i++)m.flowStep(.25)}
const dam=(x,y,dx,dy,width,tool,n)=>{for(let i=-width;i<=width;i+=8)for(let k=0;k<n;k++)m.edit(x+dx*i,y+dy*i,0,tool)}
const salt=[-18037,13617]
const cases={
 pour:{at:[-130,40,8],run(){m.pourWater(-130,67,3000)}},
 pourPit:{at:[400,112,20],setup(){m.edit(400,138,14,44)},run(){m.pourWater(400,138,3000)}},
 damClose:{at:[-3598,-38,38],run(){dam(-3600,0,1,0,24,22,16)}},
 damBreak:{at:[-3598,-38,38],setup(){dam(-3600,0,1,0,24,22,16);step(60)},run(){for(let k=0;k<26;k++)m.edit(-3600,0,0,25)}},
 saltClose:{at:[salt[0]+2,salt[1]-38,38],run(){dam(...salt,0,1,60,22,16)}},
 saltBreak:{at:[salt[0]+2,salt[1]-38,38],setup(){dam(...salt,0,1,60,22,16);step(60)},run(){for(let k=0;k<26;k++)m.edit(...salt,0,25)}},
 trench:{at:[-3576,-21,16],...from('branch')},
 quarry:{at:[3664,-3640,11],...from('oasis')},
 inlet:{at:[-206078,319060,42],...from('overflow')},
 basin:{at:[-237824,357600,30],...from('basin')},
 surge:{at:[-1100000,-60,12],run(){m.startSurge(-1100000,0,3,1)}}
}
let clock=0
const slices=[]
m.worldStreams(1)
export function frame([x,y,h],water=true,z){
 c.set([x,y,h,clock+=1/60,0,-1,1.19,1,0,0,0,.5,.866,0,.866,-.5,0])
 c[20]=c[128]=c[131]=1;c[21]=z;c[22]=h
 c.set([1,-.6,0,.8,1,1,-.6,0,.8,0],170)
 const a=performance.now()
 if(water){m.riverView(x,y,2100);m.flowStep(1/60)}
 const b=performance.now()
 m.prepareFrame(1280,720,2,0)
 const d=performance.now()
 for(let j=0;j<10;j++)m.visualPass(j)
 m.finishFrame()
 const e=performance.now()
 for(const list of [layers,outer])for(let j=0;j<list.length;j+=2)if(list[j]>=0&&list[j+1])m.weld(list[j],list[j+1],0)
 // The game surveys moving water in the time left after each frame.
 const f=performance.now()
 if(m.waterSlice&&!process.argv.includes('--whole'))while(m.waterSlice(64)&&performance.now()-f<2);
 const g=performance.now()
 slices.push(g-f)
 return [b-a,d-b,e-d,f-e,g-a]
}
const pick=process.argv.slice(2).filter(a=>cases[a])
for(const [name,q] of Object.entries(cases)){
 if(pick.length&&!pick.includes(name))continue
 m.clearFlood();m.resetWorld();m.liveFlow(1);q.setup?.()
 const z=m.elevation(q.at[0],q.at[1])
 for(let i=0;i<20;i++)frame(q.at,true,z)
 const a=performance.now();q.run();m.waterWork();const edit=performance.now()-a
 const mean=rows=>rows[0].map((_,k)=>rows.reduce((s,r)=>s+r[k],0)/rows.length)
 const out={event:name,edit:edit.toFixed(0)}
 for(const t of [0,5,15,30]){
  const rows=[]
  for(let i=0;i<90;i++)rows.push(frame(q.at,true,z))
  const held=[];for(let i=0;i<30;i++)held.push(frame(q.at,false,z))
  const v=mean(rows),still=mean(held.slice(5))[4],worst=Math.max(...rows.map(r=>r[4]))
  out['t'+t]=v.map(n=>n.toFixed(1)).join('/')+' max '+worst.toFixed(0)+' still '+still.toFixed(1)+' w'+m.waterSignals()
  for(let i=0;i<({0:3.5,5:8.5,15:13.5,30:0})[t]*4;i++)m.flowStep(.25)
 }
 console.log(JSON.stringify(out),'tiles',m.flowTiles(),'verts',m.waveVertices())
}
