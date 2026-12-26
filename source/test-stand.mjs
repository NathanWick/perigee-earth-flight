// The trees a graphics card draws must be the very trees the player walks
// into and chops, and their looks must follow from the date alone.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
const day=n=>{m.natureDate(n);const a=(n%365.2425)/365.2425*2*Math.PI;m.solarSeason(-23.44*Math.cos(a+.17)*Math.PI/180,-23.44*Math.cos(a-.5)*Math.PI/180)}
const square=(layer,i,j)=>{const n=m.standFill(layer,i,j);return new Float32Array(m.memory.buffer,m.standSites(),n*16).slice()}
const around=(x,y,range)=>{
 const found=[]
 for(const layer of [0,1,2]){
  const side=m.standSquare(layer)
  for(let j=Math.floor((y-range)/side);j<=Math.floor((y+range)/side);j++)for(let i=Math.floor((x-range)/side);i<=Math.floor((x+range)/side);i++){
   const s=square(layer,i,j)
   for(let k=0;k<s.length;k+=16)found.push({x:i*side+s[k],y:j*side+s[k+1],z:s[k+2],h:s[k+3]})
  }
 }
 return found
}
const solid=(x,y)=>{const p=m.contactSites(x,y,0),n=new Float32Array(m.memory.buffer,p,1)[0],v=new Float32Array(m.memory.buffer,p+4,n*8).slice(),t=[];for(let k=0;k<n;k++)if(v[k*8]===0)t.push({x:v[k*8+3],y:v[k*8+4],z:v[k*8+5],h:v[k*8+6]});return t}
m.standOn(1);day(170)
// Every trunk that stops the player is drawn there, at that height.
let trunks=0
for(let k=0;k<160;k++){
 const x=-900+k%16*120,y=-1100+Math.floor(k/16)*190,drawn=around(x,y,12)
 for(const t of solid(x,y)){
  trunks++
  const same=drawn.filter(d=>Math.hypot(d.x-t.x,d.y-t.y)<.02)
  assert.equal(same.length,1,`trunk at ${t.x}, ${t.y} is drawn ${same.length} times`)
  assert(Math.abs(same[0].h-t.h)<.01&&Math.abs(same[0].z-t.z)<.05,'a drawn trunk has another size or height')
 }
}
assert(trunks>60,'too few trunks to compare')
// In flight a square is collected a few rows at a time, with the same result.
for(const layer of [0,1,2])for(const [i,j] of [[-2,-1],[3,2]]){
 const whole=square(layer,i,j);let n,calls=0
 m.standPart(layer,i,j);m.standPart(layer,i+1,j)
 while((n=m.standPart(layer,i,j))<0)calls++
 assert(calls>4,'the square came in one go')
 assert.deepEqual(new Float32Array(m.memory.buffer,m.standSites(),n*16),whole,'a square in parts has other trees')
}
// A date gives one look, however it was reached, and the seasons differ.
const s=m.standSquare(1),place=[Math.floor(-262/s),Math.floor(-14/s)]
const looks=n=>{day(n);return square(1,...place)}
const summer=looks(170),later=looks(170+731)
assert(summer.length>16*20)
for(let n=171;n<=170+731;n+=40)looks(n)
assert.deepEqual(looks(170+731),later,'playing the years through changed the trees')
assert.deepEqual(looks(170),summer,'returning to a date changed the trees')
const mean=(a,o)=>{let t=0,n=0;for(let k=0;k<a.length;k+=16)if(a[k+13]>=0){t+=a[k+o];n++}return t/n}
const winter=looks(15)
assert(mean(summer,13)>.95,'trees are bare in summer')
assert(mean(winter,13)<mean(summer,13)-.15,'trees keep their leaves in winter')
// Trees grow with the years and never leave their places.
const spots=a=>{const p=[];for(let k=0;k<a.length;k+=16)p.push(a[k]+','+a[k+1]);return p.sort()}
assert.deepEqual(spots(later),spots(summer))
// A felled tree is gone from the list, and the list says that it changed.
day(170)
let felled
for(let k=0;k<100&&!felled;k++)felled=solid(-900+k%10*120,-1100+Math.floor(k/10)*190)[0]
const before=m.standStamp(),count=around(felled.x,felled.y,1).filter(d=>Math.hypot(d.x-felled.x,d.y-felled.y)<.02).length
m.fell(Math.floor(felled.x),Math.floor(felled.y))
assert.equal(count,1)
assert.notEqual(m.standStamp(),before)
assert.equal(around(felled.x,felled.y,1).filter(d=>Math.hypot(d.x-felled.x,d.y-felled.y)<.02).length,0,'a felled tree is still drawn')
// A cut log says on each corner where it lies on the bark of its own kind.
{
 const look=(x,y,ahead)=>{c.set([x,y-ahead,1.72,c[3]+1/30,0,0,1.235,1,0,0,0,0,1,0,1,0,0]);c[21]=m.walkHeight(x,y-ahead);c[22]=1.72;m.render(960,600,2,0);return new Uint32Array(m.memory.buffer,m.geometry(),12*m.triangles())}
 c[128]=c[131]=c[20]=1;c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170);m.enableWalkTrees()
 const x=300,y=300,z=m.elevation(x,y)+.4,row=new Float32Array(m.memory.buffer,m.stemData(),16)
 for(const [bark,kind] of [[0x70432a,0],[0x693c25,1],[0xcac6aa,2],[0x755137,3]]){
  row.fill(0);row.set([x-1,y,z,x+1,y,z,.25,bark,3]);m.stemSize(1,1)
  const v=look(x,y,3),seen=new Set();let n=0
  for(let i=3;i<v.length;i+=4)if(v[i]>>>24===79){
   const r=v[i]&7,g=v[i]>>8&7,b=v[i]>>16&15,bits=r|g<<3|b<<6;n++
   assert((bits&15)<=8);assert.equal(bits>>4&3,kind,'a log wears the bark of another tree');seen.add(bits>>6)
  }
  assert(n>=30,'a log has no bark');assert.deepEqual([...seen].sort((a,b)=>a-b),[0,6],'bark is stretched along a log of two metres')
 }
 m.stemSize(0,1)
}
// Without a card that can hold the models, nothing attaches and the engine
// goes on drawing its own trees.
m.standOn(0)
const {treeline}=Function('globalThis',readFileSync('public/trees.js','utf8')+';return {treeline:globalThis.treeline}')({})
let on=0
assert.equal(treeline.attach({getParameter:()=>16,MAX_COMBINED_TEXTURE_IMAGE_UNITS:1},{standFill(){},standOn(){on++}}),null)
assert.equal(on,0)
// Bare twigs stay whole lines in every size of their picture. A line thinner
// than a pixel breaks into specks, which look like grain in the crown.
{
 let size=0,thinnest=9,lines=0
 const pen=new Proxy({stroke(){lines++;thinnest=Math.min(thinnest,this.lineWidth*size)},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4).fill(255)}),createLinearGradient:()=>({addColorStop(){}})},{get:(t,k)=>k in t?t[k]:()=>{}})
 const canvas={getContext:()=>pen,set width(n){size=n}},page=Function('globalThis','document',readFileSync('public/trees.js','utf8')+';return globalThis.treeline')({},{createElement:()=>canvas})
 for(const kind of [12,13])assert.deepEqual(page.drawn(kind,512).map(d=>Math.sqrt(d.length/4)),[512,256,128,64,32,16,8,4,2,1])
 assert(lines>200&&thinnest>=1,'twigs of '+thinnest+' pixels fall apart')
}
// A carried tree is looked for where it is now, not where it grew.
const pose=(state,sine,cosine,shift)=>{const c=new Float32Array(36);c[3]=14;c.set([0,0,1.6,sine],16);c.set([1,0,0,cosine],20);c.set(shift,24);c[28]=state;return c}
const near=(a,b)=>a.forEach((v,i)=>assert(Math.abs(v-b[i])<1e-4,a+' '+b))
near(treeline.middle(pose(0,0,1,[0,0,0]),0),[0,0,7])
near(treeline.middle(pose(1,1,0,[0,0,0]),0),[5.4,0,1.6])
near(treeline.middle(pose(2,1,0,[-120,6,9]),0),[-114.6,6,10.6])
// In fast flight the forest far ahead has to be ready before it comes in view.
{
 let clock=0;const cost=[.63,1.1,.9],any=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>1:any,apply:()=>any,construct:()=>any})
 const gl=new Proxy({},{get:(t,k)=>k==='getParameter'?()=>64:/^[A-Z_0-9]+$/.test(k)?1:()=>any})
 const world={standSquare:k=>[160,320,640,0,36][k],standBeds:()=>0,standSites:()=>0,memory:{buffer:new ArrayBuffer(1<<20)},standOn(){},standStamp:()=>1,standBrushStamp:()=>1,standPart:layer=>{clock+=cost[layer]||.1;return 0},standFill:layer=>{clock+=cost[layer]||.1;return 0}}
 const page=Function('globalThis','performance','document','OffscreenCanvas','shadowMaps',readFileSync('public/trees.js','utf8')+';return globalThis.treeline')({},{now:()=>clock},any,any,{shader:''})
 const forest=page.attach(gl,world,()=>any,false),depth=[640,1550,2240],reach=2
 const away=(q,x,y)=>Math.hypot(Math.max(q.west-x,0,x-q.west-q.wide),Math.max(q.south-y,0,y-q.south-q.deep))
 let y=0,empty=0
 forest.tend(0,0,reach,true,900)
 for(let i=0;i<600;i++){
  const began=clock;y+=25;forest.tend(0,y,reach,false,900)
  assert(clock-began<8,'the forest took '+(clock-began)+' ms of one frame')
  for(const q of forest.squares.values())if(q.stamp===null&&q.layer<3&&away(q,0,y)<.8*depth[q.layer]*reach)empty++
  clock=Math.max(clock,began+16.7)
 }
 assert.equal(empty,0,'patches of forest were still empty in view')
 // At 1,000 feet and 600 m/s, even a square built in pieces should use
 // short slices while outside the draw distance. Check the return leg too.
 forest.tend(0,y,reach,true,305)
 let current='',rows=0
 world.standPart=(layer,i,j)=>{
  const key=[layer,i,j].join()
  if(key!==current){current=key;rows=0}
  clock+=cost[layer]/8
  if(++rows<8)return -1
  rows=0;return 0
 }
 const times=[]
 for(let i=0;i<600;i++){
  const began=clock;y+=i<300?10:-10
  forest.tend(0,y,reach,false,305)
  times.push(clock-began)
  for(const q of forest.squares.values())if(q.stamp===null)
   assert(away(q,0,y)>=depth[q.layer]*reach,'a tree square entered view unfinished '+[i,q.layer,q.away,away(q,0,y),forest.stats.waiting])
  clock=began+1000/60
 }
 assert(times.sort((a,b)=>a-b)[570]<2.5,'distant squares took too much of the frame')
}
console.log('Trees on the card stand where the player meets them and follow the date',{trunks,summer:summer.length/16})
