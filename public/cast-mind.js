// How a character of a game makes up its mind. There is one way for all of
// them, a raptor or a robot, and it is the way of everybody else: weighing.js.
// Every drive and every want of its own gets a weight, and the heaviest wins. So a starving
// one goes near a lion. What a drive may weigh and how bold or curious a kind can be are data (cast-check.js), and each one that
// appears draws its own values from those ranges.
globalThis.castMind=(()=>{
 // An hour of need passes in a minute, so a game sees whole lives.
 const HOUR=60,LOOK=.5,SIGHT=60,near01=n=>Math.max(0,Math.min(1,n))
 const eats=(a,o)=>!!o.def.group&&!!a.def.hunts?.includes(o.def.group)&&o.kind!==a.kind
 // What `near` in an ability means.
 const sorts={prey:eats,hunter:(a,o)=>eats(o,a),friend:(a,o)=>o.kind===a.kind&&o.team===a.team,// Somebody on its side who has lost health.
  patient:(a,o)=>o!==a&&!!a.team===!!o.team&&(a.team?o.team===a.team:o.kind===a.kind)&&o.hp<(o.whole??o.def.hp??0),player:(a,o)=>o.id===0,anyone:()=>true}
 // How much a need of 0 to 1 matters to somebody with this drive and nature.
 const weight=(a,k,d,need)=>weighing.weigh(weighing.leaned(d.base??.1,weighing.lean(k,t=>a.nature?.[t])),d.rise??1,need)
 // Every share it knows by name: what its drives lack, what it feels for
 // reasons of its own or of the game, and what follows from how it is.
 const facts={
  hurt:a=>a.whole<Infinity?1-a.hp/a.whole:0,
  danger:(a,s)=>s.hunter?1-s.hunter.d/28:0,
  crowded:(a,s)=>s.anyone?1-s.anyone.d/20:0,
  alone:(a,s)=>s.friend?near01(s.friend.d/35):1,
  laden:a=>a.def.holds?a.held.length/a.def.holds:0,
  cold:a=>a.degrees===undefined?0:warmth.cold(a.degrees,a.def.mild),
  hot:a=>a.degrees===undefined?0:warmth.hot(a.degrees,a.def.mild)}
 const share=(a,k,s)=>a.feels?.[k]??a.needs[k]??facts[k]?.(a,s)??0
 // What drives it: as its kind, unless it got something of its own.
 const driven=a=>a.drives||a.def.drives||{},wanted=a=>a.wants||a.def.wants
 // It gets the wishes and the nature of a package while it lives, or loses the
 // wishes again. Its kind stays as it is.
 function gains(a,k,roll){
  if(!a.wits)born(a,roll)
  if(k.drives)a.drives={...driven(a),...Object.fromEntries(Object.entries(k.drives).filter(([,d])=>d).map(([n,d])=>[n,{...driven(a)[n],...d}]))}
  for(const [n,d] of Object.entries(k.drives||{}))if(d?.hours)a.needs[n]??=.8*roll()
  if(k.wants)a.wants={...wanted(a),...k.wants}
  if(k.feels){a.senses={...a.senses||a.def.feels,...k.feels};feel(a,k.feels,roll)}
  for(const [n,q] of Object.entries(k.nature||{}))if(q)a.nature[n]=q[0]+(q[1]-q[0])*roll()
 }
 function loses(a,k){
  for(const [part,came,rest] of [['drives',k.drives,a.needs],['wants',k.wants],['senses',k.feels,a.feels]]){
   if(!came||!a[part])continue
   const own=a.def[part==='senses'?'feels':part]||{};a[part]={...a[part]}
   for(const n of Object.keys(came))if(own[n])a[part][n]=own[n];else{delete a[part][n];if(rest)delete rest[n]}
  }
 }
 // What it feels to begin with: a share, or one that grows by the hour.
 function feel(a,feels,roll){
  a.feels||={}
  for(const [k,q] of Object.entries(feels||{}))a.feels[k]??=typeof q==='number'?q:q.start??.8*roll()
 }
 // An individual, from the ranges of its type.
 function born(a,roll){
  a.whole=a.hp
  a.nature=Object.fromEntries(Object.entries(a.def.nature||{}).map(([k,[lo,hi]])=>[k,lo+(hi-lo)*roll()]))
  a.needs=Object.fromEntries(Object.entries(driven(a)).filter(([,d])=>d.hours).map(([k])=>[k,.8*roll()]))
  if(a.def.feels)feel(a,a.def.feels,roll)
  a.wits={next:0,until:0,seen:0,turn:roll()*6.283}
 }
 // Everyone it can see, once, by what they are to it.
 function sense(a,all){
  const out={}
  for(const o of all){
   if(o===a||o.gone||o.holder)continue
   const d=Math.hypot(o.p[0]-a.p[0],o.p[1]-a.p[1],o.p[2]-a.p[2])
   if(d>SIGHT)continue
   for(const k of ['prey','hunter','friend','anyone'])if(sorts[k](a,o)&&!(out[k]?.d<=d)&&(k!=='anyone'||o.def.solid!==false&&!sorts.friend(a,o)))out[k]={o,d}
  }
  return out
 }
 // What each drive would have it do now. `need` is 0 to 1, how much it matters.
 const ways={
  safety:(a,s)=>s.hunter&&s.hunter.d<28&&{need:1.05-s.hunter.d/28,go:{flee:s.hunter.o,pace:1}},
  defend:(a,s)=>s.hunter&&s.hunter.d<12&&{need:(1-s.hunter.d/12)*(a.hp<a.whole?1:.6),go:{to:s.hunter.o,pace:.9}},
  food:(a,s)=>a.def.hunts?.length?s.prey&&{need:a.needs.food??1,go:{to:s.prey.o,pace:s.prey.d<22?1:.45}}:{need:a.needs.food??0,go:{still:true,graze:1},length:7},
  company:(a,s)=>s.friend&&s.friend.d>9&&{need:near01((s.friend.d-9)/35),go:{to:s.friend.o,pace:.5,stop:5}},
  rest:a=>({need:a.needs.rest??0,go:{still:true,doze:1},length:14}),
  // Nobody strolls about looking at things while a hunter comes near.
  look:(a,s)=>s.anyone&&s.anyone.d>5&&s.anyone.d<40&&{need:(a.needs.look??.5)*(1-near01(facts.danger(a,s))),go:{to:s.anyone.o,pace:.35,stop:4.5},length:6},
  play:(a,s)=>s.friend&&s.friend.d<16&&{need:a.needs.play??.3,go:{to:s.friend.o,pace:.8,stop:1.5},length:4}}
 // A want of its own, from the record or the game. It says itself which shares
 // speak for it and against it, and where it leads.
 function own(a,q,s,cast){
  const g=q.go,at=k=>weighing.want(q,n=>share(a,n,s))
  if(g.stay)return {weight:at(),go:{still:true},length:3}
  if(g.go==='home'){const h=a.home||a.p;return Math.hypot(h[0]-a.p[0],h[1]-a.p[1])>(g.stop??1)+.5||q.meets?{weight:at(),go:{spot:h,pace:g.pace??.6,stop:g.stop??1}}:null}
  const o=cast.find?.(a,g.seek||g.flee,g.within??1000)
  return o?{weight:at(),go:g.flee?{flee:o,pace:g.pace??1}:{to:o,pace:g.pace??.7,stop:g.stop??1}}:null
 }
 // Whoever got where it wanted to be has that need met, while it stays there.
 function met(a,q,dt){
  const g=q.go,to=g.stay?a.p:a.wits.go?.spot||a.wits.go?.to?.p
  if(!to||g.flee||Math.hypot(to[0]-a.p[0],to[1]-a.p[1])>(g.stop??1)+(a.wits.go.to?.r||0)+(a.r||0)+1)return
  for(const k of q.meets)if(a.feels&&k in a.feels)a.feels[k]=near01(a.feels[k]-dt/4);else if(k in a.needs)a.needs[k]=near01(a.needs[k]-dt/4)
 }
 // The wish it acts on now: {to|flee, pace, stop} or {still}.
 function wish(a,cast){
  if(!a.wits)born(a,cast.roll)
  const w=a.wits,now=cast.clock(),wants=wanted(a)
  if(now<w.next)return w.go
  const dt=w.seen?now-w.seen:0;w.seen=now;w.next=now+LOOK*(.8+.4*cast.roll())
  for(const [k,d] of Object.entries(driven(a)))if(k in a.needs)a.needs[k]=near01(a.needs[k]+(w.why===k&&w.go?.still||w.met===k?-dt/8:dt/(d.hours*HOUR)))
  for(const [k,q] of Object.entries(a.senses||a.def.feels||{}))if(q.hours)a.feels[k]=near01(a.feels[k]+dt/(q.hours*HOUR))
  if(wants?.[w.why]?.meets)met(a,wants[w.why],dt)
  const s=sense(a,cast.all());let best=null,most=0
  // What it is doing keeps some hold on it, or it would dither. That never
  // lifts it past a wish that is near its limit.
  const consider=(k,o,n)=>{const held=w.why===k?Math.min(n*(now<w.until?1.62:1.2),(1+n)/2):n;if(held>most){most=held;best={...o,why:k}}}
  for(const [k,way] of Object.entries(ways)){
   const d=driven(a)[k],o=d&&way(a,s)
   if(!o)continue
   consider(k,o,weight(a,k,d,o.need))
  }
  for(const k in wants){const o=own(a,wants[k],s,cast);if(o)consider(k,o,o.weight)}
  w.weight=most;w.met=null
  if(!best||most<.14){
   // Nothing presses. It wanders about its home, and stands now and then.
   if(w.why!=='roam'||now>w.until){
    const rest=w.why==='roam'&&cast.roll()<.45,home=a.home||a.p,far=6+18*cast.roll(),turn=cast.roll()*6.283
    w.why='roam';w.until=now+(rest?2+4*cast.roll():5+6*cast.roll())
    w.go=rest?{still:true}:{spot:[home[0]+far*Math.cos(turn),home[1]+far*Math.sin(turn),a.p[2]],pace:.35,stop:1}
   }
   return w.go
  }
  if(best.why!==w.why)w.until=now+(best.length||1.5)*(.5+(a.nature?.patient??.5))
  w.why=best.why;w.go=best.go
  // Seen up close, or caught up with: that need is met for now.
  const who=best.go.to
  if(['look','play'].includes(best.why)&&who&&Math.hypot(who.p[0]-a.p[0],who.p[1]-a.p[1])<(best.go.stop||0)+1.5)w.met=best.why
  return w.go
 }
 // It has eaten what it caught.
 const fed=a=>{if(a.needs&&'food' in a.needs)a.needs.food=0}
 return {born,gains,loses,wish,weight,facts,fed,sorts,eats}
})()
