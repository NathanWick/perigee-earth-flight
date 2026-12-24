// The rain trial: the graphics card places the drops from two pictures of the
// roofs and a few numbers. The processor's version stays in the game untouched,
// and both know the same ground.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
m.resetWorld();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
let time=3
const look=(chip,{x=5,y=-20,kind=3,wet=1,hw=1,h=1.72}={})=>{
 c.fill(0);c[20]=c[128]=1
 c.set([x,y,h,time+=.016,wet,.4,1.1,1,0,0,0,0,1,0,1,0,0],0)
 c[21]=m.elevation(x,y);c[134]=kind;c[244]=4
 m.rainChip(chip);m.prepareFrame(640,360,hw,0)
 let from=0;for(let i=0;i<8;i++){const n=m.visualPass(i);if(i<7)from=n;else return n-from}
}
const view=()=>new Float32Array(m.memory.buffer,m.rainChipView(),40)
const drops=look(0);assert(drops>5000);assert.equal(view()[0],0)
assert.equal(look(1),0,'the processor draws no drop');assert.equal(view()[0],1)
assert(look(1,{hw:0})>1000,'the plain renderer keeps its own rain')
assert.equal(look(1,{wet:0}),0);assert.equal(view()[0],0,'dry weather asks for nothing')
look(1,{h:700});assert.equal(view()[0],0)
look(1,{kind:7});assert.equal(view()[1],2,'hail')
// Every pixel within reach holds the height of what stands there.
const check=(x,y,why)=>{
 const v=view()
 for(const [far,n,metre,reach] of [[0,128,.25,11],[1,256,1,98]]){
  const z=new Float32Array(m.memory.buffer,m.roofMap(far),n*n),cx=Math.floor(x/metre),cy=Math.floor(y/metre)
  assert.equal(v[28+4*far],cx&n-1);assert.equal(v[29+4*far],cy&n-1)
  let unseen=0
  for(let k=0;k<700;k++){
   const a=k*2.4,r=reach*Math.sqrt(k/700),i=Math.floor(cx+r*Math.cos(a)/metre),j=Math.floor(cy+r*Math.sin(a)/metre)
   const got=z[(j&n-1)*n+(i&n-1)]
   if(got<-9e5){unseen++;continue}
   assert(Math.abs(got-m.elevation((i+.5)*metre,(j+.5)*metre))<.001,why+' '+[far,i,j,got])
  }
  assert.equal(unseen,0,why+': all of it is painted')
 }
}
for(let i=0;i<60;i++)look(1)
check(5,-20,'standing')
for(let i=0;i<90;i++)look(1,{x:5+i*.2})
check(5+89*.2,-20,'walking')
// A jump across the map never leaves the old roofs over the new place.
look(1,{x:-900.5,y:700.5})
{const z=new Float32Array(m.memory.buffer,m.roofMap(1),65536)
 let known=0
 for(let k=0;k<300;k++){const i=-901+(k%35)*5-85,j=700+Math.floor(k/35)*20-85;if(Math.hypot(i+901,j-700)>98)continue
  const got=z[(j&255)*256+(i&255)];if(got>-9e5){known++;assert(Math.abs(got-m.elevation(i+.5,j+.5))<.001)}}
 assert(known<300)}
for(let i=0;i<60;i++)look(1,{x:-900.5,y:700.5})
check(-900.5,700.5,'arrived')
m.rainChip(0)
// The page repeats the engine's volumes and starts with the usual version.
const page=read('public/rain-chip.js','utf8'),storms=read('source/storms.h','utf8')
const rows=(text)=>[...text.matchAll(/[\[{]([\d.,f]+)[\]}]/g)].map(a=>a[1].split(',').map(parseFloat))
assert.deepEqual(rows(page.match(/shells=\[(.*)\]\n/)[1]),rows(storms.match(/shells\[\]=\{([\s\S]*?)\n\};/)[1]))
const trial=(stored,card='Apple M2')=>{
 const box={localStorage:{getItem:()=>stored,setItem(k,v){stored=v}}}
 for(const f of ['chip-work','rain-trial'])Function('globalThis','localStorage','document','chipWork',read('public/'+f+'.js','utf8'))(box,box.localStorage,{getElementById:()=>null},box.chipWork)
 box.chipWork.meet({RENDERER:1,getParameter:()=>card})
 return box.rainTrial
}
const plain=trial(null,'llvmpipe');plain.attach({getExtension:()=>null});assert.equal(plain.mode,'old','no graphics card')
const usual=trial(null);usual.attach({getExtension:()=>null})
assert.equal(usual.mode,'chip');assert.equal(usual.more,1)
const kept=trial('old');kept.attach({getExtension:()=>null});assert.equal(kept.chip,false,'a choice already made stays')
usual.set(2);assert(usual.chip&&usual.more===4)
const without=trial('chip');assert.equal(without.chip,false,'nothing changes until the card is ready')
// What the test says holds the frame rate back.
const side=(fps,cpu,card)=>usual.limit({time:1000/fps*100,frames:100,ms:cpu*100,card:card*50,cards:card?50:0})
assert.match(side(60,6,7),/Neither/);assert.match(side(30,30,9),/processor sets/);assert.match(side(30,8,32),/graphics chip sets/);assert.match(side(30,8,0),/hides/)
const shell=read('source/shell.html','utf8'),order=['haboob','rain-chip','rain-trial','alpine'].map(n=>shell.indexOf('./'+n+'.js'))
assert(order[0]>0&&order.every((v,i)=>!i||v>order[i-1]))
console.log('Rain on the graphics card: same roofs, and the old version one press away')
