// Replay frame times. Weak machines settle on less, strong ones keep all.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const make=Function(read('public/auto-graphics.js','utf8')+';return autoGraphics')()
const memory=()=>{const a={};return {getItem:k=>a[k]??null,setItem(k,v){a[k]=v},a}}
// cost(tier) is the frame time. Resolution is already as low as it goes
// whenever the last frame was late.
function play(g,seconds,cost,from=1){
 let t=from,moves=0,tier=g.tier
 for(const end=from+seconds*1000;t<end;){
  const dt=cost(g.tier);t+=dt
  g.frame(t,true,dt>18.8?.735:1,dt>18.8)
  if(g.tier!==tier){moves++;tier=g.tier}
 }
 return {t,moves}
}
let g=make(memory())
assert.equal(play(g,120,()=>16.7).moves,0)
assert.equal(g.scale('range',2),2,'a strong computer draws every setting in full')
// A weak computer steps down once and remembers it.
const store=memory();g=make(store)
let r=play(g,60,k=>[45,30,17][k])
assert.equal(g.tier,2);assert.equal(r.moves,2)
assert(g.scale('treeRange',2.5)<=1.01)
assert.equal(make(store).tier,2,'remembered on the next visit')
// It tries more detail now and then, ever less often, not every few seconds.
r=play(g,1800,k=>[45,30,17][k],r.t)
assert(r.moves>=2&&r.moves<=12,'changes in half an hour '+r.moves)
// Less work later (a quieter place) restores the full view.
g=make(store);play(g,400,()=>16.7);assert.equal(g.tier,0)
// A display locked to 30 frames a second gains nothing, so nothing is cut.
g=make(memory());play(g,120,()=>33.3);assert.equal(g.tier,0)
// Pauses, hidden tabs and single hitches never count.
g=make(memory());let t=1
for(let i=0;i<3000;i++){t+=i%40?16.7:180;g.frame(t,i%500>5,1,true)}
assert.equal(g.tier,0)
// Turning it off restores the chosen distances at once.
g=make(store);play(g,60,k=>[45,30,17][k]);assert.equal(g.tier,2)
assert.equal(g.toggle(),false);assert.equal(g.scale('range',2),2)
play(g,60,()=>60);assert.equal(g.tier,0)
assert.equal(make(store).on,false)
assert.doesNotThrow(()=>make(null))
console.log('Automatic graphics settle, remember, recover, ignore locked displays and pauses')
