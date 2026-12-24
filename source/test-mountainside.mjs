// The detail on mountainsides (public/mountainside.js) and its place in the ground shader.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const box={};Function('globalThis',read('public/mountainside.js','utf8'))(box)
const {volume,shader,side,unit}=box.mountainside
const a=volume(),at=(i,j,k,c)=>a[4*((k*side+j)*side+i)+c]/127.5-1
assert.equal(a.length,4*side**3)
assert.deepEqual(volume(),a,'every computer must show the same mountain')
// It has to average to nothing: that is how detail leaves with distance.
for(let c=0;c<4;c++){
 let sum=0,square=0
 for(let i=c;i<a.length;i+=4){const v=a[i]/127.5-1;sum+=v;square+=v*v}
 const n=side**3
 assert(Math.abs(sum/n)<.015,'channel '+c+' is tinted '+sum/n)
 assert(Math.sqrt(square/n)>.25&&Math.sqrt(square/n)<.65,'channel '+c+' contrast')
}
// No seam where the volume repeats, on any axis.
for(const step of [(i,u,v)=>[i,u,v],(i,u,v)=>[u,i,v],(i,u,v)=>[u,v,i]]){
 const jump=i=>{let s=0;for(let u=0;u<side;u++)for(let v=0;v<side;v++)s+=Math.abs(at(...step(i,u,v),3)-at(...step((i+1)%side,u,v),3));return s}
 let inside=0;for(let i=0;i<side-1;i++)inside=Math.max(inside,jump(i))
 assert(jump(side-1)<=inside*1.15,'seam in the rock relief')
}
// The slopes stored beside the height belong to it.
let agree=0;for(let i=1;i<side-1;i++)for(let j=0;j<side;j++)agree+=Math.sign(at(i+1,j,9,3)-at(i-1,j,9,3))*at(i,j,9,0)
assert(agree>0)
// The camera's place wraps at 1024 m. Whole windings keep the pattern still
// when it does, and even ones also where the east axis is halved.
const winds=[...shader.matchAll(/crag\(at[^;]*?vec2\((-?\d+)\.,(-?\d+)\.\)/g)].flatMap(q=>[+q[1],+q[2]])
assert.equal(winds.length,8);assert(winds.every(v=>v%2===0),'uneven windings '+winds)
const ground=read('public/alpine.js','utf8'),shell=read('source/shell.html','utf8')
assert(shell.indexOf('./mountainside.js')>0&&shell.indexOf('./mountainside.js')<shell.indexOf('./alpine.js'),'loaded before the ground shader')
assert.equal(shell.split('./mountainside.js').length,2)
// Other planets have their own ground.
assert(ground.indexOf('col=mountainside(')>ground.indexOf('if(offworld.x>0.){'))
assert(ground.indexOf('mountainside.attach(gl,loc)')>0);assert.equal(unit,31)
console.log('mountainsides: relief repeats without a seam and averages out')
