// Processor time a frame for the water surface, drawn by the engine or handed
// to the graphics card. The two take turns in short blocks of the same scene,
// so a busy computer slows both alike. node source/bench-water-chip.mjs [scene]
import {performance as clock} from 'node:perf_hooks'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
const dam=()=>{for(let i=-24;i<=24;i+=8)for(let k=0;k<16;k++)m.edit(-3600+i,0,0,22);for(let i=0;i<240;i++)m.flowStep(.25)}
const flood=wait=>()=>{for(let i=0;i<12;i++)m.pourWater(-130+(i%4)*24,67+20*(i>>2),3000);for(let i=0;i<wait*4;i++)m.flowStep(.25)}
const scenes={
 lake:{at:[-3598,-38,38],before:dam,run(){}},
 dam:{at:[-3598,-38,38],before:dam,run(){for(let k=0;k<26;k++)m.edit(-3600,0,0,25)}},
 pour:{at:[-130,40,8],run:flood(0)},
 flood:{at:[-130,40,8],run:flood(55)},
 walk:{at:[-3598,-38,1.8],speed:3,run(){}},
 sea:{at:[-1100000,-60,3],speed:0,run(){}}
}
let time=0
m.worldStreams(1)
function frame(at,z,chip){
 const [x,y,h]=at
 c.set([x,y,h,time+=1/60,0,-1,1.19,1,0,0,0,.5,.866,0,.866,-.5,0]);c[20]=c[128]=c[131]=1;c[21]=z;c[22]=h
 c.set([1,-.6,0,.8,1,1,-.6,0,.8,0],170)
 m.waterChip(+chip);m.riverView(x,y,2100);m.flowStep(1/60);m.prepareFrame(1280,720,2,0)
 for(let i=0;i<9;i++)m.visualPass(i)
 const from=clock.now();m.visualPass(9);const spent=clock.now()-from
 m.finishFrame();while(m.waterSlice(64)&&clock.now()-from<6);
 return spent
}
for(const name of process.argv[2]?[process.argv[2]]:Object.keys(scenes)){
 const q=scenes[name],at=[...q.at]
 m.clearFlood();m.resetWorld();m.liveFlow(1);q.before?.()
 for(let i=0;i<40;i++)frame(at,m.elevation(at[0],at[1]),false)
 q.run()
 const spent=[[],[]],corners=[0,0]
 for(let block=0;block<16;block++)for(let i=0;i<36;i++){
  at[1]+=(q.speed||0)/60
  const t=frame(at,m.elevation(at[0],at[1]),block&1)
  if(i>5)spent[block&1].push(t)
  corners[block&1]=m.waveVertices()
 }
 const show=v=>{v.sort((a,b)=>a-b);return (v.reduce((a,b)=>a+b)/v.length).toFixed(2)+' ms, 95th '+v[v.length*.95|0].toFixed(2)+', worst '+v.at(-1).toFixed(2)}
 console.log(name.padEnd(6),'processor',show(spent[0]),'| chip',show(spent[1]),'| corners',corners.join(' '))
}
