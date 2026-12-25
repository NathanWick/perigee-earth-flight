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
   for(const f of [fact].flat())if(f)report(name,f)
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
// Who noticed whom, among the wild animals beside the player. The animals
// decide that themselves (wildMotives.of): one that stalks or chases has seen
// its prey, one that runs or hides has seen a danger. It is told once, when
// it begins. A few are asked each time, and only while somebody listens.
const onlookers=(animals,mind,where)=>{
 const busy=new Map(),hunting=[7,8],afraid=[4,5];let turn=0
 return {
  reset(){busy.clear();turn=0},
  read(){
   const all=animals(),at=where(),out=[],here=new Set(all.map(o=>o.id))
   if(!at)return
   for(const id of busy.keys())if(!here.has(id))busy.delete(id)
   turn=(turn+1)%3
   for(let i=turn;i<all.length;i+=3){
    const o=all[i],known=busy.has(o.id),was=busy.get(o.id),action=mind.action(o.id)
    const does=hunting.includes(action)?'chases':afraid.includes(action)?'flees':''
    if(!does){busy.set(o.id,'');continue}
    const q=mind.of(o.id),goal=q?.missions.find(n=>n.now),other=does==='chases'?goal?.prey:q?.threat,key=does+' '+(other||'')
    // The first look only learns what was already going on.
    if(does==='chases'&&!other||was===key)continue
    busy.set(o.id,key)
    if(!known||was?.startsWith(does))continue
    const name=species[o.type]
    out.push({who:['animal',name],what:other?[other==='person'?'person':'animal',other]:undefined,by:'other',name,other:other||'something',species:name,id:o.id,outcome:does,
     at:[o.x,o.y,o.z||0],metres:Math.round(Math.hypot(o.x-at[0],o.y-at[1])),distance:goal?.x===undefined?undefined:Math.round(Math.hypot(goal.x-o.x,goal.y-o.y))})
   }
   return out
  }
 }
}
signals.measure('saw',onlookers(
 ()=>typeof trail==='undefined'||(s.body||0)!==(globalThis.groundId||0)?[]:(trail.nearby?.()||[]).filter(o=>!o.ref&&!o.down),
 {of:id=>globalThis.wildMotives?.of(id),
  action(id){const m=alpine.hydro?.(),at=m?.wildMotives?.(id);return at?new Float64Array(m.memory.buffer,at,2)[1]:-1}},
 ()=>alpine.local(s)))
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
