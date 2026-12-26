// How a character from a cast makes up its mind. There is one way for all of
// them, a raptor or a robot: every drive has a weight that grows with its need,
// base + (1 - base) * need ^ rise, the character's own nature leans it, and the
// heaviest wins. So a starving one goes near a lion. What a drive may weigh and
// how bold or curious a kind can be are data (cast-check.js), and each one that
// appears draws its own values from those ranges.
globalThis.castMind=(()=>{
 // An hour of need passes in a minute, so a game sees whole lives.
 const HOUR=60,LOOK=.5,SIGHT=60,near01=n=>Math.max(0,Math.min(1,n))
 const eats=(a,o)=>!!o.def.group&&!!a.def.hunts?.includes(o.def.group)&&o.kind!==a.kind
 // What `near` in an ability means.
 const sorts={prey:eats,hunter:(a,o)=>eats(o,a),friend:(a,o)=>o.kind===a.kind&&o.team===a.team,// Somebody on its side who has lost health.
  patient:(a,o)=>o!==a&&!!a.team===!!o.team&&(a.team?o.team===a.team:o.kind===a.kind)&&o.hp<(o.whole??o.def.hp??0),player:(a,o)=>o.id===0,anyone:()=>true}
 // How a trait leans a drive. Half way changes nothing.
 const leans={safety:['bold',-1],defend:['fierce',1],company:['social',1],look:['curious',1],play:['playful',1],rest:['patient',1]}
 // How much a need of 0 to 1 matters to somebody with this drive.
 const weigh=(d,need)=>{const base=d.base??.1;return base+(1-base)*near01(need)**(d.rise??1)}
 const lean=(a,k)=>{const l=leans[k];return l?1+l[1]*((a.nature[l[0]]??.5)-.5)*1.2:1}
 // What it wants: as its kind, unless it got something of its own.
 const wants=a=>a.drives||a.def.drives||{}
 // It gets the wishes and the nature of a package while it lives, or loses the
 // wishes again. Its kind stays as it is.
 function gains(a,k,roll){
  if(!a.wits)born(a,roll)
  if(k.drives)a.drives={...wants(a),...Object.fromEntries(Object.entries(k.drives).filter(([,d])=>d).map(([n,d])=>[n,{...wants(a)[n],...d}]))}
  for(const [n,d] of Object.entries(k.drives||{}))if(d?.hours)a.needs[n]??=.8*roll()
  for(const [n,q] of Object.entries(k.nature||{}))if(q)a.nature[n]=q[0]+(q[1]-q[0])*roll()
 }
 function loses(a,k){
  if(!a.drives)return
  const own=a.def.drives||{};a.drives={...a.drives}
  for(const n of Object.keys(k.drives))if(own[n])a.drives[n]=own[n];else{delete a.drives[n];delete a.needs[n]}
 }
 // An individual, from the ranges of its type.
 function born(a,roll){
  a.whole=a.hp
  a.nature=Object.fromEntries(Object.entries(a.def.nature||{}).map(([k,[lo,hi]])=>[k,lo+(hi-lo)*roll()]))
  a.needs=Object.fromEntries(Object.entries(wants(a)).filter(([,d])=>d.hours).map(([k])=>[k,.8*roll()]))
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
  look:(a,s)=>s.anyone&&s.anyone.d>5&&s.anyone.d<40&&{need:a.needs.look??.5,go:{to:s.anyone.o,pace:.35,stop:4.5},length:6},
  play:(a,s)=>s.friend&&s.friend.d<16&&{need:a.needs.play??.3,go:{to:s.friend.o,pace:.8,stop:1.5},length:4}}
 // The wish it acts on now: {to|flee, pace, stop} or {still}.
 function wish(a,cast){
  const w=a.wits,now=cast.clock()
  if(now<w.next)return w.go
  const dt=w.seen?now-w.seen:0;w.seen=now;w.next=now+LOOK*(.8+.4*cast.roll())
  for(const [k,d] of Object.entries(wants(a)))if(k in a.needs)a.needs[k]=near01(a.needs[k]+(w.why===k&&w.go?.still||w.met===k?-dt/8:dt/(d.hours*HOUR)))
  const s=sense(a,cast.all());let best=null,most=0
  for(const [k,way] of Object.entries(ways)){
   const d=wants(a)[k],o=d&&way(a,s)
   if(!o)continue
   // What it is doing keeps some hold on it, or it would dither.
   const weight=weigh(d,o.need)*lean(a,k)*(w.why===k?1.2:1)*(w.why===k&&now<w.until?1.35:1)
   if(weight>most){most=weight;best={...o,why:k}}
  }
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
  if(best.why!==w.why)w.until=now+(best.length||1.5)
  w.why=best.why;w.go=best.go
  // Seen up close, or caught up with: that need is met for now.
  const who=best.go.to
  if(['look','play'].includes(best.why)&&who&&Math.hypot(who.p[0]-a.p[0],who.p[1]-a.p[1])<(best.go.stop||0)+1.5)w.met=best.why
  return w.go
 }
 // It has eaten what it caught.
 const fed=a=>{if(a.needs&&'food' in a.needs)a.needs.food=0}
 return {born,gains,loses,wish,weigh,lean,fed,sorts,eats}
})()
