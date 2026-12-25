// What this player did during a visit, for the owner's list of visitors. It
// listens to the same signals as games do, adds them up and hands the sums to
// play-time.js. Nothing here touches the world or a save.
//  [what, detail, how many, seconds since it began]
globalThis.createDeeds=(signals,place,now=()=>performance.now())=>{
 const most=40
 let list=new Map(),last=''
 function note(what,detail='',n=1){
  detail=String(detail??'').slice(0,40)
  const key=what+'|'+detail,old=list.get(key)
  if(old)old.n+=n
  // A long visit keeps its first forty things and goes on counting those.
  else if(list.size<most)list.set(key,{what,detail,n,at:now()})
 }
 for(const what of ['fell','trim','mine','shape','place','fit','door','roof','till','plant','adopt','photo','hurl','track'])signals.on(what,()=>note(what))
 signals.on('travel',f=>note('travel',f.by,f.metres))
 signals.on('catch',f=>note('catch',f.species))
 signals.on('animal',f=>{if(f.by==='player'&&f.outcome!=='hurt')note(f.outcome==='killed'?'killed':'struck',f.species)})
 signals.on('vehicle',f=>{if(f.driver==='player')note(f.outcome==='flooded'?'flooded':'wrecked',f.kind)})
 signals.on('game',f=>note('game',f.name))
 signals.on('power',f=>note('power',f.name))
 return {
  note,
  // Asked every few seconds. Arriving somewhere counts once each time.
  look(){const at=place();if(at&&at!==last){last=at;note('went',at)}},
  take(){
   const out=[...list.values()].map(d=>[d.what,d.detail,Math.round(d.n),Math.round((now()-d.at)/1000)]).filter(d=>d[2]>0)
   const kept=list;list=new Map()
   // Put back what the server did not get.
   return {out,back(){const newer=list;list=kept;for(const d of newer.values()){const old=list.get(d.what+'|'+d.detail);if(old)old.n+=d.n;else if(list.size<most)list.set(d.what+'|'+d.detail,d)}}}
  }
 }
}
globalThis.deeds=createDeeds(signals,()=>{
 if((s.body||0)!==(globalThis.groundId||0)||s.h>20000)return s.body?titleOf(s.body):'Space'
 if(s.body)return titleOf(s.body)
 const [x,y]=alpine.local(s)
 return globalThis.civic?.name?.(x,y)||(typeof park!=='undefined'&&park.name(park.near(x,y)))||globalThis.worldClimate?.current?.()?.region||''
})
