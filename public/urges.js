// Priorities that somebody puts into a character's list from outside: the
// engine, a game or the player. The character weighs each one against its own,
// so a frightened animal that was sent home runs first and walks home after.
//  urges.add(who,{go:'home'},600)          off home, for ten minutes at most
//  urges.add(who,{go:{x,y}},60,{rank:.7})  to a place, unless it needs a meal more
//  urges.add([a,b,c],{stay:true},20)       wait here
//  urges.end(owner)                        takes back all that one owner asked for
// who is an animal's number, a pet, a member of the herd, a character or a
// Titan ('titan '+id), or a list of them. `rank` is how much it matters, from 0 to 1, on the same scale
// as wildMotives and things.mind: danger is .9 and up, a real hunger or thirst
// .6 and up. The default, .85, comes after danger and before a meal. add()
// returns a function that takes it back. They are never saved, and nobody can
// move the animals of a shared room.
globalThis.urges=(()=>{
 const rows=new Map() // who, and what was asked of it, the strongest first
 let engine=null,sent=false,dirty=false,last=-Infinity
 const now=()=>typeof s==='undefined'?0:globalThis.livingClock?.now()??s.time
 const shared=()=>typeof room!=='undefined'&&!!room
 function add(who,to,seconds=Infinity,{rank=.85,owner=null}={}){
  const p=to?.go
  if(!to||!(to.stay||p==='home'||Number.isFinite(p?.x+p?.y)))throw new Error('A priority needs {go:\'home\'}, {go:{x,y}} or {stay:true}')
  if(!(rank>0&&rank<=1))throw new Error('The rank of a priority is above 0 and at most 1')
  if(!(seconds>0))throw new Error('A priority has to last some seconds')
  const each=Array.isArray(who)?who:[who],mine=[]
  for(const w of each){
   if(w==null)continue
   const row={who:w,to,rank,owner,until:now()+seconds}
   if(!rows.has(w))rows.set(w,[])
   const list=rows.get(w);list.push(row);list.sort((a,b)=>b.rank-a.rank)
   mine.push(row)
  }
  dirty=true
  return ()=>drop(row=>mine.includes(row))
 }
 function drop(test){
  for(const [who,list] of rows){
   const kept=list.filter(row=>!test(row))
   if(kept.length===list.length)continue
   kept.length?rows.set(who,kept):rows.delete(who);dirty=true
  }
 }
 // The strongest one it has now, or undefined.
 const top=who=>rows.size?rows.get(who)?.find(row=>row.until>now()):undefined
 // In the words of things.mind.
 const wants=who=>(rows.get(who)||[]).filter(row=>row.until>now()).map(row=>({name:row.to.stay?'Wait here':row.to.go==='home'?'Go home':'Go there',weight:row.rank,now:false}))
 // Where it is to go, or null when it does not know a home.
 function place(row,o=row.who){
  if(row.to.stay)return {x:o.x,y:o.y}
  if(row.to.go!=='home')return row.to.go
  return globalThis.things?.home?.(typeof o.kind==='string'?o.kind:o.type!=null&&typeof o.id==='number'?'animal':'person',o)||o.home||null
 }
 // Wild animals live in the engine, which weighs theirs. It is told of changes
 // only, and again after it was replaced.
 function tick(m){
  const t=now()
  if(t<last||t>=last+.25){
   if(t<last)drop(row=>row.until-t>86400*400&&row.until<Infinity)
   last=t;drop(row=>row.until<=t)
  }
  if(!m?.wildUrge||!dirty&&m===engine)return
  engine=m;dirty=false
  if(sent)m.clearUrges();sent=false
  if(shared())return
  for(const [who,[row]] of rows)if(typeof who==='number'){
   const p=row.to.go
   m.wildUrge(who,row.to.stay?2:p==='home'?1:0,p?.x||0,p?.y||0,row.rank);sent=true
  }
 }
 return {add,top,wants,place,tick,end:owner=>drop(row=>row.owner===owner),done:who=>{if(rows.delete(who))dirty=true},clear(){rows.clear();dirty=true},get size(){return rows.size}}
})()
