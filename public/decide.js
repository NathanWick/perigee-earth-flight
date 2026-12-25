// The one decision model, for every mind on the page: people, pets, exhibits,
// cars and Titans. source/drives.h has the same rule for the wild animals.
// Facts go in as needs from 0 to 1, each option gets a weight,
//  weight = base + (1 - base) * need^rise, scaled by the individual's nature,
// and the strongest option that finds something to do wins. What a kind is
// like is a row in source/natures.mjs. No kind has code of its own.
//  decide.pick(o,[{name,drive,need,act}])   what o does now, and why
//  decide.slot(type,seed,n)                 what a penned animal does in its
//    n-th spell. It follows from the clock, so all players see the same.
//  decide.penned(r,seed,time,place)         stands it there, doing that
globalThis.decide=(()=>{
 const {weigh}=natures,TAU=Math.PI*2,clamp=v=>Math.max(0,Math.min(1,v))
 const smooth=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)}
 // A number from 0 to 1 that only depends on what goes in.
 const dice=(a,b,c=0)=>{let h=Math.imul(a|0,0x9e3779b1)^Math.imul(b|0,0x85ebca6b)^Math.imul(c|0,0xc2b2ae35);h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39);return ((h^h>>>15)>>>0)/4294967296}
 const rows=new Map()
 const row=type=>{let r=rows.get(type);if(!r)rows.set(type,r=natures.of(type)||natures.of(0));return r}
 const forget=()=>rows.clear()
 // Its own place in the range of its kind, for life.
 const nature=(type,seed,key)=>{const [lo,hi]=row(type).nature[key];return lo+(hi-lo)*dice(seed,natures.natures.indexOf(key),1601)}
 const lean={safety:['bold',1.4,-.8],defend:['fierce',.7,.6],company:['social',.6,.8],look:['curious',.5,1],play:['playful',.5,1]}
 function weight(type,seed,drive,need){
  const [base,rise]=row(type).drives[drive],q=lean[drive]
  return weigh(Math.min(.97,base*(q?q[1]+q[2]*nature(type,seed,q[0]):.88+.24*dice(seed,natures.drives.indexOf(drive),7))),rise,need)
 }
 // Options from the strongest down, until one of them acts. `act` returns null
 // when there is nothing to do about it here. `weight` stands in for a need
 // that is already weighed, such as a priority from urges.js. It keeps to what
 // it does unless something else matters clearly more. What is left of the
 // list stays on o.wants, in the words of things.mind.
 function pick(o,options,keep=.06){
  const list=options.filter(q=>q&&(q.weight??=weight(q.type??'person',q.seed??0,q.drive,q.need??0))>0)
  const score=q=>q.weight+(q.name===o.doing?keep:0)
  list.sort((a,b)=>score(b)-score(a))
  let result=null,now=null,first=0
  for(;first<list.length;first++){result=list[first].act();if(result!=null){now=list[first];break}}
  o.doing=now?.name
  o.wants=list.slice(first).map(q=>({name:q.name,weight:Math.min(1,q.weight),now:q===now}))
  return result
 }
 // How the needs of an animal in a pen rise and fall. Slow for rest, so that a
 // nap lasts, quick for the rest. Curiosity and play never press. Nothing stays
 // interesting for ever, so each also has its ups and downs.
 const wave=(seed,n,k,span)=>{const t=n/span+dice(seed,k,5)*span,i=Math.floor(t),f=t-i;return dice(seed,i,k)*(1-f)+dice(seed,i+1,k)*f}
 const acts=['eat','drink','rest','look','play']
 function slot(type,seed,n){
  const need={eat:wave(seed,n,11,1.5),drink:.6*wave(seed,n,12,1),rest:.15+.6*wave(seed,n,13,5),look:.3*wave(seed,n,14,1),play:.35*wave(seed,n,15,1)}
  const drive={eat:'food',drink:'water',rest:'rest',look:'look',play:'play'}
  let best='rest',most=-1
  for(const a of acts){const w=weight(type,seed,drive[a],need[a])*(a==='rest'?.2+.8*wave(seed,n,16,4):.4+.6*wave(seed,n,a.charCodeAt(1),2));if(w>most){most=w;best=a}}
  return best
 }
 // One spell lasts longer for the patient. The clock alone says which it is in.
 const spell=(type,seed)=>26+34*nature(type,seed,'patient')
 const turn=(a,b,k)=>a+k*Math.atan2(Math.sin(b-a),Math.cos(b-a))
 // Where it goes for something. place.spots has a list of [x,y,facing] for each
 // act, seen from place.x, place.y. Resting twice in a row stays put.
 function at(place,type,seed,n){
  const act=slot(type,seed,n);let since=n
  if(act==='rest')while(n-since<40&&slot(type,seed,since-1)==='rest')since--
  const list=place.spots[act]||place.spots.look,[x,y,a]=list[Math.floor(dice(seed,since,31)*list.length)]
  return {act,x,y,a,since}
 }
 function penned(r,seed,time,place){
  const type=r.type,span=spell(type,seed),t=time/span+dice(seed,3,9)*64,n=Math.floor(t),e=(t-n)*span
  // Three places at most are ever needed: where it was, is, and goes.
  let q=r.spell
  if(q?.n!==n||q.place!==place)r.spell=q={n,place,from:at(place,type,seed,n-1),to:at(place,type,seed,n)}
  const {from,to}=q,dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy)
  const size=r.scale||1,pace=place.pace*(.62*Math.sqrt(size)+.25),walk=d/pace*1.3,f=walk?Math.min(1,e/walk):1,k=f*f*(3-2*f)
  const way=d>.05?Math.atan2(dy,dx):to.a,stood=e-walk,left=span-e
  r.act=f<1?'walk':to.act
  r.x=place.x+from.x+dx*k;r.y=place.y+from.y+dy*k
  r.motion=f<1?Math.min(1,6*f*(1-f)*.72):0
  r.phase=(d*k*3.6/size+seed)%(200*Math.PI)
  r.a=f<1?turn(from.a,way,smooth(0,1.6,e)):turn(way,to.a,smooth(0,1.6,stood))
  const still=f<1?0:smooth(.6,2.4,stood)*smooth(0,1.4,left)
  r.graze=still*(to.act==='eat'||to.act==='drink'?Math.sin(time*.21+seed)>-.6?1:.15:0)
  r.sipping=to.act==='drink'&&r.graze>.31
  // A nap goes on over the end of a spell. It gets up to go somewhere else.
  const on=to.act==='rest'&&slot(type,seed,n+1)==='rest',before=to.act==='rest'&&to.since<n
  r.doze=to.act==='rest'?(before?1:smooth(2,6,stood))*(on?1:smooth(.2,3,left)):0
  r.glance=(1-r.graze)*(1-r.doze)*(to.act==='look'?.24:.12)*Math.sin(time*(to.act==='look'?.8:.45)+seed)
  if(to.act==='play'&&f>=1){
   // Whole laps, so it is back where it began when the spell ends.
   const laps=Math.max(1,Math.round(stood+left>9?(stood+left)/11:1)),u=clamp(stood/(stood+left)),v=u-Math.sin(TAU*u)/TAU*.6,b=laps*TAU*v,w=place.romp
   r.x+=w*Math.sin(b);r.y+=.6*w*(1-Math.cos(b))*place.inward
   r.motion=Math.min(1,.9*smooth(0,1.2,stood)*smooth(0,1.2,left));r.phase=(b*w*3/size+seed)%(200*Math.PI)
   // The heading keeps counting past a full turn, or it would spin back.
   const h=Math.atan2(.6*Math.sin(b),Math.cos(b))
   r.a=turn(way,0,smooth(0,1.2,stood))+place.inward*(h+TAU*Math.round((b-h)/TAU))
  }
  return r
 }
 return {forget,weight,nature,pick,slot,penned,dice}
})()
