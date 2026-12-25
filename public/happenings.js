// Events with a name. A rule of a game or of the open world (directors.js)
// says that something is going on, where, and for how long. They stand in the
// same lists as storms and floods: in the event viewer, on the maps and in Running
// events. They change nothing in the world and are never saved.
//  happenings.add({name,what,why,at:[x,y],r,seconds,tone,by})
// The same name from the same source is the same event: it is renewed.
globalThis.happenings=(()=>{
 const most=8,deepest=6
 let list=[],ids=0,depth=0
 // The world clock, like every other event, so a fast day ends them sooner.
 const clock=()=>globalThis.atmosphere?.time?.(s)??s.time
 const timing=e=>({gone:Math.max(0,clock()-e.start),left:Math.max(0,e.end-clock())})
 // One event may set off the next. A circle of them ends here.
 function tell(e,outcome){
  if(depth>=deepest)return
  depth++
  try{
   globalThis.signals?.report('event',()=>{
    const [x,y]=typeof alpine!=='undefined'?alpine.local(s):[NaN,NaN],d=e.at?Math.hypot(e.at[0]-x,e.at[1]-y):NaN
    return {value:'stories',name:e.name,outcome,by:e.by||'',at:e.at||undefined,metres:Number.isFinite(d)?Math.round(d):undefined}
   })
  }finally{depth--}
 }
 function finish(gone){
  if(!gone.length)return
  list=list.filter(e=>!gone.includes(e))
  for(const e of gone)tell(e,'ended')
 }
 function add({name,what='',why='',at=null,r=0,seconds=20,tone='',by='',over=false}){
  if(!name)return null
  const now=clock(),old=list.find(e=>e.name===name&&e.by===by)
  if(over){if(old)finish([old]);return null}
  const end=now+Math.max(1,Math.min(900,Number.isFinite(seconds)?seconds:20))
  if(old){Object.assign(old,{what,why,at,r,tone,end});return old}
  const e={id:++ids,name,what,why,at,r,tone,by,start:now,end}
  list=[...list,e]
  if(list.length>most)finish([list[0]])
  tell(e,'began')
  return e
 }
 // Called with the clock. A clock that was set back ends them too.
 function tick(){if(list.length){const now=clock();finish(list.filter(e=>now>=e.end||now<e.start-1))}}
 const clear=by=>{list=by===undefined?[]:list.filter(e=>e.by!==by)}
 return {add,tick,clear,timing,get list(){return list}}
})()
