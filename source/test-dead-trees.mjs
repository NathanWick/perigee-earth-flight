// An axe marks every trunk it hits: living, dead of old age or burnt. The wound
// must be in the picture, not only in the count of blows.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
m.enableWalkTrees();m.forestParts()
c[128]=c[131]=c[20]=1
c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
function look(x,y){
 c.set([x,y,1.72,c[3]+1/30,0,0,1.235,1,0,0,0,0,1,0,1,0,0]);c[21]=m.walkHeight(x,y);c[22]=1.72
 m.render(960,600,2,0)
}
// Corners drawn on the trunk within 12 cm of a height above its root.
function ring(x,y,height){
 look(x,y-2.2)
 const n=3*m.triangles(),v=new Float32Array(m.memory.buffer,m.geometry(),4*n),z=m.terrainLevel(x,y)+height-c[21]-1.72
 let k=0
 for(let i=0;i<v.length;i+=4)if(Math.hypot(v[i],v[i+2]-2.2)<1&&Math.abs(v[i+1]-z)<.12)k++
 return k
}
function trees(sx,sy,most){
 const found=new Map()
 for(let x=sx-70;x<sx+70&&found.size<most;x+=5)for(let y=sy-70;y<sy+70&&found.size<most;y+=5)
  if(m.findTree(x,y,0,m.elevation(x,y),0)&&c[164]>3)found.set(c[162]+','+c[163],[c[162],c[163],c[164]])
 return [...found.values()]
}
const cut=([x,y])=>{m.setCut(x,y,1.08);assert(m.notch(x,y,Math.PI/2,.4)>0)}
let marked=0
function check(list,name){
 for(const t of list){
  cut(t);assert(ring(t[0],t[1],1.08)>8,name+' at '+t.map(v=>v.toFixed(1))+' shows no cut');marked++
 }
}
check(trees(300,300,14),'a tree in the forest')
// Three known trees that died of old age, among the first ones reported.
check([[228.2828369140625,272.2622985839844],[227.0061492919922,297.6650390625],[-72.53150939941406,5221.484375]],'a dead tree')
// Burn a stand of trees, then cut one.
const stand=trees(900,-700,10)
assert(stand.length>5)
assert(m.edit(870,-730,90,48),'the fire left no mark')
const burnt=stand.filter(t=>m.regionCover(t[0],t[1])===2)
assert(burnt.length>3,'burnt '+burnt.length)
const [x,y]=burnt[0]
assert(ring(x,y,1.08)<=8,'an untouched burnt trunk is smooth')
check(burnt,'a burnt tree')
console.log('The axe left a visible cut in '+marked+' trees, '+burnt.length+' of them burnt')
