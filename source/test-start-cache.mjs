// A kept start must leave the engine exactly as a start of its own does, and
// a change to anything it was made from must never read an old one.
import assert from 'node:assert/strict'
import {started} from './start-cache.mjs'
const same=(a,b)=>{
 a=new Uint8Array(a.memory.buffer);b=new Uint8Array(b.memory.buffer)
 assert.equal(a.length,b.length)
 for(let p=0;p<a.length;p+=65536)assert(!Buffer.compare(a.subarray(p,p+65536),b.subarray(p,p+65536)),'memory differs near byte '+p)
}
const {m:kept}=await import('./earth-fixture.mjs?kept')
process.env.PERIGEE_START='fresh'
const {m:fresh}=await import('./earth-fixture.mjs?fresh')
delete process.env.PERIGEE_START
const {m:again}=await import('./earth-fixture.mjs?again')
same(fresh,kept);same(fresh,again)
// They also go on alike: a hundred pictures at the zoo.
const play=m=>{
 const c=new Float32Array(m.memory.buffer,m.config(),256);let seen=0
 for(let i=0;i<100;i++){
  c.set([900+i*3,-1500,1.72,1+i*.1,0,0,1.19,1,0,0,0,0,1,0,1,0,0]);c[20]=c[128]=1;c[21]=m.elevation(c[0],c[1])
  seen+=m.render(160,90,2,0)
 }
 return seen
}
assert.equal(play(kept),play(fresh));same(fresh,kept)
// What the start does and what it is told both choose the file.
const look=m=>new Float32Array(m.memory.buffer,m.config(),1)[0]
const mark=v=>started(new Function('m',`new Float32Array(m.memory.buffer,m.config(),1)[0]=${v}`))
assert.equal(look(mark(3)),3);assert.equal(look(mark(4)),4);assert.equal(look(mark(3)),3)
for(const v of [5,6])assert.equal(look(started(m=>{new Float32Array(m.memory.buffer,m.config(),1)[0]=v},[],String(v))),v)
console.log('A kept start is the same as a fresh one, byte for byte')
