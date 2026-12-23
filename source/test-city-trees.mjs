// City trees are ordinary trees around the player: found, felled, cleared and
// undone with the edits every other tree uses, and never planted twice.
import assert from 'node:assert/strict'
import {m,cityFixture} from './city-fixture.mjs'
const lib=cityFixture(),{at,civic,forge}=lib,city=civic.city,c=new Float32Array(m.memory.buffer,m.config(),256)
const view=p=>{const w=new Int32Array(m.memory.buffer),f=new Float32Array(m.memory.buffer),n=w[p/4],o=w[p/4+1]/4;return Array.from({length:n},(_,i)=>({x:f[o+13*i],y:f[o+13*i+1],hz:f[o+13*i+5]}))}
const [px,py]=city.pitch,cell=(x,y)=>[Math.floor((x-city.west)/px),Math.floor((y-city.south)/py)]
const spot=[-4171.7,-3819.9] // Nutmeg St & 6th Ave, in the park
at(...spot,0,city.grade)
assert.equal(m.metroPlant(...spot,1),1)
assert.equal(m.metroPlant(...spot,1),0,'planted again without moving')
// Every trunk in the nine blocks, found the way an axe finds it.
function survey([sx,sy]){
 const found=new Map(),[i,j]=cell(sx,sy)
 for(let x=city.west+(i-1)*px+1;x<city.west+(i+2)*px;x+=3)for(let y=city.south+(j-1)*py+1;y<city.south+(j+2)*py;y+=3)
  for(const a of [0,1.6,3.1,4.7])if(m.findTree(x,y,a,city.grade,0))found.set(Math.floor(c[162])+','+Math.floor(c[163]),[c[162],c[163],c[164]])
 return found
}
const trees=survey(spot)
assert(trees.size>90,'only '+trees.size+' trees near the park')
for(const [x,y,h] of trees.values()){
 assert(h>=4&&h<21,'height '+h);assert(city.inside(x,y,20))
}
const [x,y,h]=[...trees.values()].sort((a,b)=>Math.hypot(a[0]-spot[0],a[1]-spot[1])-Math.hypot(b[0]-spot[0],b[1]-spot[1]))[0]
// The trunk is solid until it is cut.
const [ci,cj]=cell(x,y)
assert(m.elevation(x,y)>city.grade+1,'walked through a trunk')
const before=forge.history().length
assert(forge.campEdit(x,y,95,50),'could not fell a city tree')
const added=forge.history().slice(before)
assert.equal(added.length,1);assert.equal(added[0].op[4],50,'a new kind of save entry')
// camp.js, which the fixture leaves out, passes the edit on like this.
m.fell(added[0].op[1],added[0].op[2])
assert(m.treeCut(Math.floor(x),Math.floor(y)))
const near=()=>m.findTree(x+.6,y,-Math.PI/2,city.grade,0)&&Math.hypot(c[162]-x,c[163]-y)<.01
assert(!near(),'the felled tree still stands')
assert(m.elevation(x,y)<city.grade+1,'an invisible trunk is left')
// Walk away: it stays cut in the distant shapes, and when back again.
const count=()=>view(m.metroCrowns(ci,cj)).length
assert.equal(count(),0,'drawn twice')
const away=[x+px*3.2,y]
assert(m.metroPlant(...away,1))
const left=count();assert(left>0&&left%5===0)
assert(m.metroPlant(...spot,1));assert(!near())
// Undo brings it back.
m.clearGrove()
m.metroPlant(...away,1);assert.equal(count(),left+5,'undo lost the tree')
m.metroPlant(...spot,1);assert(near(),'undo did not restore the tree')
// A building coming down leaves every other tree where it was.
const house=Array.from({length:m.metroTotal()},(_,k)=>city.describe(k)).find(b=>b.kind===4)
const home=[house.x,house.y];m.metroPlant(...home,1)
const old=survey(home);m.edit(Math.floor(house.x),Math.floor(house.y),0,236);m.metroPlant(...home,1)
const now=survey(home);let gone=0
for(const [k,t] of old)if(!now.has(k)){gone++;assert(Math.hypot(t[0]-house.x,t[1]-house.y)<30,'a tree moved')}
for(const k of now.keys())assert(old.has(k),'a tree appeared')
assert(gone<=3)
// Out of the city, and high above it, nothing is left behind.
assert.equal(m.metroPlant(...home,0),1);assert.equal(m.metroPlant(...home,0),0)
assert.equal(survey(spot).size,0)
console.log(trees.size+' trees near the park. Felling, distance, undo and falling buildings checked.')
