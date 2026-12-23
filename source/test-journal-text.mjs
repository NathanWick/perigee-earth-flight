// The save text grows by the newest edits. It must always equal the text
// of the whole list, whatever happens to the list between two saves.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {performance} from 'node:perf_hooks'
const create=Function(readFileSync('public/world-vault.js','utf8')+';return openWorldVault')()
const storage=()=>{const a=new Map;return {getItem:k=>a.get(k)??null,setItem:(k,v)=>a.set(k,String(v)),removeItem:k=>a.delete(k),key:i=>[...a.keys()][i],get length(){return a.size}}}
const env={crypto,localStorage:storage(),sessionStorage:storage()},key='pg10:solo'
const v=create(env);await v.open()
const id=i=>i.toString(16).padStart(32,'0')
let seed=7,list=[],n=0
const random=()=>(seed=Math.imul(seed,48271)>>>0)/2**32
const edit=()=>[id(++n),n,-n,random()<.3?[1,10,-45]:n%400,random()<.3?235:7]
for(let round=0;round<1500;round++){
 const pick=random()
 if(pick<.6)for(let i=random()*4|0;i>=0;i--)list.push(edit())
 else if(pick<.75){const gone=random()*list.length|0;list=list.filter((_,i)=>i!==gone)}
 else if(pick<.8)list=list.slice(0,random()*list.length|0)
 else if(pick<.83)list=[]
 else if(pick<.86){v.setItem(key,JSON.stringify([edit()]));assert.equal(JSON.parse(v.getItem(key)).length,1)}
 else if(pick<.9&&list.length){list.pop();list.push(edit())}
 v.setJournal(list)
 const saved=await v.commit({},'Growing',round%9===0)
 assert.equal(saved.entries[key],JSON.stringify(list))
 assert.equal((await v.list())[0].edits,list.length)
}
// A direct write is never replaced by an older list.
v.setItem(key,'[]');await v.commit({},'Growing',true);assert.equal(v.getItem(key),'[]')
// The cost of a save follows the new edits, not the size of the world.
list=Array.from({length:60000},edit);v.setJournal(list);v.snapshot()
let full=performance.now();JSON.stringify(list);full=performance.now()-full
let grown=1e9
for(let i=0;i<5;i++){
 list.push(edit());v.setJournal(list)
 const t=performance.now();v.snapshot();grown=Math.min(grown,performance.now()-t)
}
assert(grown<full/2,'one new edit '+grown.toFixed(2)+' ms, whole list '+full.toFixed(2)+' ms')
console.log('Save text matches after 1,500 changes. One edit in 60,000 takes '+grown.toFixed(2)+' ms instead of '+full.toFixed(1))
