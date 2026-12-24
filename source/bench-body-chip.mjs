// Processor time a frame for herds and crowds, built by the engine (which
// lets far ones keep a pose for a moment) or handed
// to the graphics card. The two take turns in short blocks of the same scene.
// node source/bench-body-chip.mjs
import {performance as clock} from 'node:perf_hooks'
import {m} from './earth-fixture.mjs'
const view=(at,n)=>new Float32Array(m.memory.buffer,at,n),c=view(m.config(),256),scene=view(m.trailObjects(),512)
m.terrainBands();m.renderRange(2);m.treeRange(2.5)
const scenes={'big meadow':{y:-3600,pass:1},'village green':{y:0,pass:1},
 '40 people, close':{near:5,pass:2},'40 people, 14 m':{near:14,pass:2},
 '40 trolls, close':{near:5,pass:2,troll:1},'40 trolls, 14 m':{near:14,pass:2,troll:1}}
let time=45
new Uint32Array(m.memory.buffer,m.actorKeys(),64).set(Array.from({length:64},(_,i)=>i+100))
for(const [name,q] of Object.entries(scenes)){
 const y=q.y??-3.6;m.villageTrolls(q.troll||0);c[247]=q.near?40:0
 if(q.near)for(let i=0;i<40;i++){const u=(i%8-3.5)*1.4,v=y+q.near+Math.floor(i/8)*1.5;scene.set([3+i%4,u,v,m.elevation(u,v),-Math.PI/2,.6,0,0],8*i)}
 const spent=[[],[]]
 for(let i=0;i<360;i++){
  const chip=(i>>3)&1
  c.set([0,y,1.72,time+=1/60,0,-1,1.235,1,0,0,0,.18,.98,0,.98,-.18,0]);c[20]=c[128]=c[131]=c[132]=c[134]=c[144]=1;c[21]=m.walkHeight(0,y);c[22]=1.72
  c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
  m.bodyChip(chip);m.prepareFrame(1280,720,2,0)
  for(let k=0;k<q.pass;k++)m.visualPass(k)
  const from=clock.now();m.visualPass(q.pass);if(chip)m.bodyChipSort();const t=clock.now()-from
  for(let k=q.pass+1;k<10;k++)m.visualPass(k)
  m.finishFrame();if(i>40)spent[chip].push(t)
 }
 const show=v=>{v.sort((a,b)=>a-b);return (v.reduce((a,b)=>a+b)/v.length).toFixed(2)+' ms, 95th '+v[v.length*.95|0].toFixed(2)}
 console.log(name.padEnd(18),'processor',show(spent[0]),'| chip',show(spent[1]))
}
