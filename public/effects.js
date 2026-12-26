// What one object does to another, and how strongly each takes part: `effects`
// in a record, docs/object-architecture.md. Giving and getting are two
// numbers, and neither touches anything else the object can do. The check, the
// server and every game read the one table below, so a new effect is a row here
// and one place that multiplies by it.
globalThis.effects=(()=>{
 // lo and hi bound a multiplier. 1 is how everything behaves that says nothing.
 // `ways` names the directions that something acts on: only those can be set.
 const list={
  damage:{ways:['gives','gets'],lo:0,hi:100,note:'Health lost to a blow. At 0 none is lost and no `hurt` is told. The contact is still told as `touch`, and still pushes'},
  gravity:{ways:['gets'],lo:-5,hi:5,note:'How strongly it falls, times its `weight` and the gravity of the place. At 0 it drifts, below 0 it rises. How heavy it is in a collision stays the same'},
  heat:{ways:['gives','gets'],lo:0,hi:100,note:'Warmth it gives off, times the kilowatts of its `heat`, and how fast it takes on the warmth around it. At 0 it stays as warm as it is'}}
 const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
 const amount=v=>v===true?1:v===false?0:v
 const both=Object.freeze({gives:1,gets:1}),usual=Object.freeze(Object.fromEntries(Object.keys(list).map(k=>[k,both])))
 function check(v,at,bad){
  if(!plain(v))return bad(at,'must be an object')
  for(const [k,q] of Object.entries(v)){
   const row=has(list,k)&&list[k],here=at+'.'+k
   if(!row){bad(at,'unknown effect '+k+'. Known: '+Object.keys(list).join(', '));continue}
   if(!plain(q)){bad(here,'must say '+row.ways.join(', ')+(row.ways.length>1?' or both':'')+', as in {"gets":0}');continue}
   for(const [way,n] of Object.entries(q)){
    if(!row.ways.includes(way))bad(here,'unknown field '+way+'. Known: '+row.ways.join(', '))
    else if(typeof n!=='boolean'&&(!Number.isFinite(n)||n<row.lo||n>row.hi))bad(here+'.'+way,'must be true, false or a number from '+row.lo+' to '+row.hi)
   }
  }
 }
 // These settings laid over those. What was there is never written to, since
 // many share it, so one of them can change and the others stay.
 function over(now,said){
  if(!said)return now
  const out={...now}
  for(const k of Object.keys(said))if(has(list,k)){
   const {gives=now[k].gives,gets=now[k].gets}=said[k]
   out[k]=Object.freeze({gives:amount(gives),gets:amount(gets)})
  }
  return Object.freeze(out)
 }
 // The plain numbers of a definition. Whoever says nothing shares one object.
 const of=said=>over(usual,said)
 // Two records of settings as one, still in the words of a record.
 const laid=(one,two)=>one&&two?Object.fromEntries([...new Set([...Object.keys(one),...Object.keys(two)])].map(k=>[k,{...one[k],...two[k]}])):two||one
 // How much of an effect arrives when one gives it and the other gets it.
 // Someone without settings, a fall or the clock counts as 1.
 const passes=(k,from,to)=>(from?from[k].gives:1)*(to?to[k].gets:1)
 return {list,usual,check,of,over,laid,passes}
})()
