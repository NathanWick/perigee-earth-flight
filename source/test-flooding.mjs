// Water inside a hull (public/flooding.js) and what games do with it: a hole
// sinks a ship by its own physics, a small one with walls between the rooms does
// not, a boat comes down on ropes and floats off, and people keep their deck.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const run=f=>(0,eval)(readFileSync(new URL('../public/'+f,import.meta.url),'utf8'))
run('flooding.js')
const liner=o=>flooding.begin({long:269,wide:28,tall:22,full:.65,line:10.5,rooms:16,walls:14,...o}),kg=10.5*.65*269*28
const sink=(w,most=6000)=>{let t=0;while(!w.sunk&&t<most){flooding.step(w,.1,kg);t+=.1}return t}
{
 const w=liner();for(let i=0;i<3000;i++)flooding.step(w,.1,kg)
 assert(Math.abs(w.line-10.5)<.05&&Math.abs(w.trim)<1e-3&&!w.share,'A whole hull lies still')
}
{
 // Six rooms open at the bow: it settles by the bow and goes down.
 const w=liner();flooding.leak(w,{at:[88,13,4],size:9,long:84})
 let last=w.line;for(let i=0;i<1000;i++)flooding.step(w,.1,kg)
 assert(w.line>last+.5&&w.trim>.005,'The bow goes down');assert(w.list>0&&w.list<.12,'It leans to the side of the hole')
 assert.equal(w.water[0],0,'The stern is still dry')
 const t=sink(w);assert(t<2000&&w.trim>.2,'It sinks, bow first')
 const slow=liner();flooding.leak(slow,{at:[88,13,4],size:3,long:84});assert(sink(slow,9000)>2*t,'A smaller hole gives more time')
}
{
 // One room open is no danger: the water stops at the level of the sea.
 const w=liner();flooding.leak(w,{at:[60,13,4],size:9});assert(sink(w,3000)>=3000,'One full room does not sink it')
 assert(w.line<12.5,'It only lies a little deeper');assert.equal(w.water.filter(n=>n>1).length,1)
}
{
 // Without walls the same hole fills everything.
 const w=liner({rooms:1});flooding.leak(w,{at:[60,13,4],size:9});assert(sink(w,9000)<9000,'Without walls it goes down')
 assert(Math.abs(w.trim)<.02)
}
console.log('A hull fills, tips and sinks, and walls between its rooms save it')
