// What just happened in the world, told once to anyone who wants to know.
// The simulation reports plain facts here and never learns who listens.
// Games, and anything else that keeps count, listen without touching physics.
//
//  signals.report('animal',()=>({species:'Red deer',outcome:'killed',…}))
//
// The fact is only worked out while somebody listens. docs/games.md lists
// every signal and its fields.
const createSignals=()=>{
 const ears=new Map(),samplers=new Map()
 const live=name=>!!ears.get(name)?.size
 function report(name,fact={}){
  if(!live(name))return
  const f=typeof fact==='function'?fact():fact
  for(const hear of [...ears.get(name)])try{hear(f,name)}catch(e){console.warn('Signal',name,e)}
 }
 function on(name,hear){
  if(!ears.has(name))ears.set(name,new Set())
  // A measurement starts fresh with its first listener.
  if(!live(name))samplers.get(name)?.reset?.()
  ears.get(name).add(hear)
  return ()=>ears.get(name).delete(hear)
 }
 // Some facts are measured, not announced. A sampler runs only while its
 // signal has a listener.
 const measure=(name,sampler)=>samplers.set(name,sampler)
 function sample(seconds){
  for(const [name,sampler] of samplers)if(live(name)){
   const fact=sampler.read(seconds)
   if(fact)report(name,fact)
  }
 }
 return {report,on,live,measure,sample}
}
// Ground covered since the last reading, and by what means. Fast travel,
// respawns and trips between planets are jumps, not distance.
const odometer=(where,means)=>{
 let last
 return {
  reset(){last=null},
  read(seconds){
   const at=where(),by=means(),old=last
   last=at&&{at,by}
   if(!at||!old||old.by!==by)return
   const metres=Math.hypot(at[0]-old.at[0],at[1]-old.at[1])
   return metres>.02&&metres<Math.max(15,1000*seconds)?{metres,by}:null
  }
 }
}
const signals=globalThis.signals=createSignals()
// Time itself, for things that happen every so often.
signals.measure('beat',{read:seconds=>({seconds})})
signals.measure('travel',odometer(
 ()=>typeof s==='object'&&s&&!s.trip&&!s.homing&&(s.body||0)===(globalThis.groundId||0)?alpine.local(s):null,
 ()=>s.rover?'vehicle':s.riding?'animal':!s.walk?'ship':s.wings?'wings':'foot'))
// Who an animal is, flattened for rules: `points` is both antlers together.
// wild-traits.js owns the answer. Without it, a steady stand-in made from
// the animal's id keeps games playable.
const animalTraits=({id,type,scale})=>{
 const name=species[type],t=globalThis.wildTraits?.of({id,type,scale})||standInTraits(id,name,scale)
 const points=t.antlers?t.antlers[0]+t.antlers[1]:0
 return {...t,mass:Math.round(t.mass||0),horn:t.horn||0,trophy:t.trophy||0,points,label:t.label||name}
}
const standInTraits=(id,name,scale)=>{
 const roll=n=>{let x=Math.imul((id>>>0)^n,0x7feb352d);x=Math.imul(x^x>>>15,0x846ca68b);return ((x^x>>>16)>>>0)/4294967296}
 const male=roll(1)<.5,deer=lifeProfiles[species.indexOf(name)]?.sexes.horn==='antler',stage=deer&&scale<.7?'young':'adult'
 const side=n=>Math.max(1,Math.round(1+5*roll(2)+roll(n)))
 return {sex:male?'male':'female',stage,mass:things.mass('animal',{type:species.indexOf(name),scale}),antlers:male&&deer&&stage==='adult'?[side(3),side(4)]:null,horn:0,label:name}
}
