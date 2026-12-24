// Layers over nature. Whatever someone sets off, or a storm leaves behind, is
// one row with a place, a size and the two dates between which it exists:
//  {x,y,r,at,ends,...its own numbers}, dates in seconds on the world clock.
// Its kind says in one formula what it is at any date, exactly as nature does
// for a tree or a tide. So a row costs nothing while nobody asks, skipping a
// year and watching it pass give the same answer, and at the end it is noise
// and the row is gone. A kind fills in:
//  state(o,t)     what it is at that date. The caller sees no other form of it.
//  causes(o,a,b)  what it brings about after a and up to b: rows with `at`, the
//                 exact date of each, never the date of the frame that asked
//  limit, weigh(o,t)  how many can exist, and which one matters least
globalThis.layers=(()=>{
 const kinds=new Map()
 function define(kind,{state,causes,limit=256,weigh=(o,t)=>o.ends-t}){
  if(kinds.has(kind))throw new Error('There is already a layer called '+kind)
  kinds.set(kind,{state,causes,limit,weigh})
 }
 const fine=o=>o&&[o.x,o.y,o.r,o.at,o.ends].every(Number.isFinite)&&Math.abs(o.x)<3e7&&Math.abs(o.y)<1.6e7&&o.r>0&&o.ends>o.at&&
  Object.values(o).every(v=>typeof v==='number'?Number.isFinite(v):typeof v==='string'?v.length<24:!!v&&typeof v==='object'&&Object.values(v).every(Number.isFinite))
 // The rows of one world.
 function book(saved){
  const rows=new Map()
  const list=kind=>rows.get(kind)||rows.set(kind,[]).get(kind)
  function add(kind,o){
   const {limit,weigh}=kinds.get(kind),all=list(kind)
   if(!fine(o))return null
   if(all.length>=limit){
    let least=0,low=Infinity
    all.forEach((q,i)=>{const w=weigh(q,o.at);if(w<low){low=w;least=i}})
    if(weigh(o,o.at)<low)return null
    all.splice(least,1)
   }
   all.push(o)
   return o
  }
  // Everything of a kind as it is at that date.
  function at(kind,t){
   const {state}=kinds.get(kind),out=[]
   for(const o of list(kind))if(t>=o.at&&t<o.ends)out.push(state(o,t))
   return out
  }
  function causes(from,to){
   const out=[]
   for(const [kind,all] of rows){
    const k=kinds.get(kind)
    if(k.causes)for(const o of all)out.push(...k.causes(o,from,to))
   }
   return out.sort((a,b)=>a.at-b.at)
  }
  function prune(t){
   for(const all of rows.values())for(let i=all.length-1;i>=0;i--)if(all[i].ends<=t)all.splice(i,1)
  }
  if(saved&&typeof saved==='object')for(const kind of kinds.keys())
   if(Array.isArray(saved[kind]))for(const o of saved[kind].slice(0,kinds.get(kind).limit))add(kind,o)
  return {list,add,at,causes,prune,toJSON:()=>Object.fromEntries([...rows].filter(([,all])=>all.length))}
 }
 return {define,book,kinds}
})()
