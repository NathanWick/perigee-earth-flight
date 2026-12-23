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
// Without a card that can hold the models, nothing attaches and the engine
// goes on drawing its own trees.
m.standOn(0)
const {treeline}=Function('globalThis',readFileSync('public/trees.js','utf8')+';return {treeline:globalThis.treeline}')({})
let on=0
assert.equal(treeline.attach({getParameter:()=>16,MAX_COMBINED_TEXTURE_IMAGE_UNITS:1},{standFill(){},standOn(){on++}}),null)
assert.equal(on,0)
console.log('Trees on the card stand where the player meets them and follow the date',{trunks,summer:summer.length/16})
