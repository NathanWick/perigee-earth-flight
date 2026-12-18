import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const ctx=new Proxy({},{get:()=>()=>{}})
const el=()=>({style:{},classList:{toggle(){}},firstChild:{},querySelector:el,getContext:()=>ctx,append(){},replaceChildren(){this.innerHTML=''},setAttribute(){}})
const env={body:el(),createElement:el,addEventListener(){}}
let now=0
const [fps,scope,key]=Function('document','window','$','performance','const s={},alpine={},handlers={};'+read('public/pacing.js','utf8').replace('return {sample,invalidate}','return {n,v,stats,sample,invalidate}')+'\n'+read('public/profiler.js','utf8').replace('return {get on()','return {classify,trace,bands,summary,get on()')+';return [pacing,costScope,handlers]')(env,env,el,{now:()=>now})
key.F10()
for(let i=0;i<=1500;i++){
 if(i===740){fps.invalidate();scope.invalidate();now+=100000}
 now+=i<=1000?20:40
 fps.sample(now,5)
 const s=now
 scope.begin(now);scope.measure(i<=1000?'Tornado':'Sky',1);now+=5;scope.end(s);now-=5
}
assert.equal(fps.n.textContent,'25')
assert.equal(fps.v.textContent,'Prev 50')
const result=scope.summary()
assert.equal(result.ms,5)
assert.equal(result.list.find(s=>s.name==='Sky').percent,20)
assert(!result.list.find(s=>s.name==='Tornado'))
for(const [i,[z]] of scope.bands.entries()){
 const h=Math.max(0,z),code='L'+String(i).padStart(2,'0')
 scope.landing({h,body:0,weather:[0]},.55,'GPU',h+50)
 assert(scope.trace.innerHTML.startsWith('<strong>'+code))
}
scope.landing({walk:true});assert(!scope.trace.innerHTML)
console.log('20s rolling averages, previous 20s, pause exclusion, isolated pass share, live landing codes and clearing passed')
