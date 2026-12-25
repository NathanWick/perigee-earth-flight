// How fast every kind of creature goes, and a card to change it while watching:
// God mode, World, Speeds. A kind has a walk and a run of its own, in metres a
// second. The card makes the whole kind do everything that many times faster.
// It never changes a world: the factors belong to the player on this computer,
// and in a room with others every kind goes at its natural speed.
//
// What it lists comes from `sources`. A new sort of creature adds one with:
//  key           a name of its own, for keeping the factors
//  list()        those nearby: [{id,kind,name,x,y,d,tall,speed?,driven?}]
//  kinds()       optional: kinds that can be chosen though none is nearby
//  call(kind)    optional: brings one of those here
//  gait(kind)    {walk,run} in m/s, or null
//  factor(kind)  how many times faster than natural it goes now
//  hasten(kind,f)
globalThis.creatureSpeeds=(()=>{
 const steps=[.25,.5,.75,1,1.25,1.5,2,2.5,3,4,5,6,8,10,12,16,20],MPH=2.236936,keep='creatureSpeeds'
 const sources=[]
 let kept={}
 // The player's own choice, once the page has loaded all of its scripts.
 document.addEventListener('perigeeready',()=>{
  try{kept=JSON.parse(playerSettings.get(keep))||{}}catch{}
  for(const source of sources)for(const [kind,f] of Object.entries(kept[source.key]||{}))if(steps.includes(f))source.hasten(+kind,f)
 })
 function hasten(source,kind,f){
  source.hasten(kind,f);const own=kept[source.key]??={}
  if(f===1)delete own[kind];else own[kind]=f
  playerSettings.set(keep,JSON.stringify(kept))
 }
 // --- The card -----------------------------------------------------------
 const card=document.createElement('section');card.id='speedCard';card.hidden=true;card.setAttribute('aria-label','Creature speeds')
 card.innerHTML=`<div class="speedTitle"><button data-do="prev" aria-label="Previous creature">‹</button><div><strong></strong><small></small></div><button data-do="next" aria-label="Next creature">›</button><button data-do="close" aria-label="Close speeds">×</button></div>
 <div class="speedNow"><b></b><span></span></div>
 <div class="speedStep"><button data-do="slower" aria-label="Slower">−</button><output aria-live="polite"></output><button data-do="faster" aria-label="Faster">+</button></div>
 <p></p>
 <div class="speedRow"><button data-do="follow"></button><button data-do="natural">Natural</button><button data-do="all">All natural</button></div>
 <small class="speedKeys"></small>`
 document.body.append(card)
 const part=q=>card.querySelector(q),button=k=>part('[data-do="'+k+'"]')
 let chosen=null,shown=[],timer=0,following=false,calling=-1e9,awaited=null
 const same=(a,b)=>!!a&&!!b&&a.source===b.source&&a.kind===b.kind
 const alone=()=>!(typeof room!=='undefined'&&room)
 // One entry for each kind: what the player rides, then every kind of Titan,
 // then the animals, each by the nearest one.
 function survey(){
  const out=[]
  for(const source of sources){
   const near=new Map();for(const o of source.list().sort((a,b)=>!!b.driven-!!a.driven||a.d-b.d))if(!near.has(o.kind))near.set(o.kind,o)
   const here=[...near.values()].map(o=>({source,kind:o.kind,name:o.name,o})),gone=(source.kinds?.()||[]).filter(k=>!near.has(k.kind)).map(k=>({source,kind:k.kind,name:k.name,o:null}))
   // Always in the same order, or the arrows would run in circles.
   out.push(...here.concat(gone).sort(source.kinds?(a,b)=>a.kind-b.kind:(a,b)=>a.name.localeCompare(b.name)))
  }
  shown=out.filter(e=>e.o?.driven).concat(out.filter(e=>!e.o?.driven))
  // The same one stays in view while others come and go.
  const now=shown.find(e=>same(e,chosen))
  if(now){if(following&&chosen.o&&now.o&&now.o.id!==chosen.o.id)now.o=chosen.source.list().find(o=>o.id===chosen.o.id)||now.o;chosen=now}
  else if(chosen)chosen={...chosen,o:null}
  // At first whoever you ride, or else the nearest Titan.
  else chosen=shown.find(e=>e.o?.driven)||shown.filter(e=>e.o&&e.source===sources[0]).sort((a,b)=>a.o.d-b.o.d)[0]||shown[0]||null
 }
 function step(d){
  if(!chosen||!alone())return
  const f=chosen.source.factor(chosen.kind);let i=0;while(i<steps.length-1&&steps[i]<f-1e-6)i++
  hasten(chosen.source,chosen.kind,steps[Math.max(0,Math.min(steps.length-1,i+d))]);draw()
 }
 function turn(d){
  survey();if(!shown.length)return
  const i=shown.findIndex(e=>same(e,chosen));chosen=shown[(i+d+shown.length)%shown.length]
  if(following){if(chosen.o)track();else stop()}
  draw()
 }
 const god=()=>globalThis.godMode?.active
 function stop(){if(following){following=false;globalThis.godMode?.follow?.(null)}}
 function track(){
  if(!chosen)return
  if(!chosen.o){
   if(!chosen.source.call||performance.now()-calling<4000)return
   calling=performance.now();awaited=chosen;chosen.source.call(chosen.kind);draw();return
  }
  const {source}=chosen,id=chosen.o.id,tall=chosen.o.tall
  following=!!globalThis.godMode?.follow?.(()=>source.find(id),tall,()=>{following=false;draw()})
  draw()
 }
 function reset(all){
  if(all)for(const source of sources)for(const kind of Object.keys(kept[source.key]||{}))hasten(source,+kind,1)
  else if(chosen)hasten(chosen.source,chosen.kind,1)
  draw()
 }
 const mph=v=>{v*=MPH;return v<10?v.toFixed(1).replace(/\.0$/,''):Math.round(v).toLocaleString('en-US')}
 const set=(el,text)=>{if(el.textContent!==text)el.textContent=text}
 function draw(){
  if(card.hidden)return
  const padded=typeof pad!=='undefined'&&pad.using,e=chosen,open=alone()
  if(!e){set(part('strong'),'No creatures here');set(part('.speedTitle small'),'Move the view to some')}
  const f=e?e.source.factor(e.kind):1,gait=e&&e.source.gait(e.kind),far=e?.o?.d||0
  if(e){
   set(part('strong'),e.name)
   set(part('.speedTitle small'),e.o?.driven?'You are riding it':e.o?far<1000?Math.round(far/5)*5+' m away':(far/1000).toFixed(1)+' km away':'None nearby')
  }
  set(part('.speedNow b'),e?.o?mph(e.o.speed??0):'–');set(part('.speedNow span'),'mph now')
  set(part('output'),open?'× '+f+(f===1?' natural':''):'Natural')
  set(part('p'),!open?'Speeds can be changed in your own world, not in a shared one.':gait?'Walks '+mph(gait.walk*f)+' mph · runs '+mph(gait.run*f)+' mph':e?'Flies or digs its own way':'')
  const go=button('follow');set(go,!e?.o&&e?.source.call?awaited?'On its way':'Call one here':following?'Following':'Follow')
  go.hidden=!!e?.o&&(!god()||!!e.o.driven);go.disabled=!e||!e.o&&!e.source.call;go.setAttribute('aria-pressed',String(following))
  button('slower').disabled=!open||!e||f<=steps[0];button('faster').disabled=!open||!e||f>=steps.at(-1)
  button('natural').disabled=!e||f===1;button('all').disabled=!sources.some(s=>Object.keys(kept[s.key]||{}).length)
  set(part('.speedKeys'),padded?god()?'D-pad: speed and creature · '+pad.legend('A')+' follow · '+pad.legend('B')+' close':'Change speeds with the D-pad in God mode':'↑ ↓ speed · ← → creature'+(god()?' · Enter follow':'')+' · Esc close')
 }
 function tick(){
  survey()
  // The one that was called has arrived.
  if(awaited&&!same(awaited,chosen))awaited=null
  if(awaited&&chosen.o){awaited=null;if(god())track()}
  draw()
 }
 function open(){
  if(!card.hidden)return
  card.hidden=false;chosen=null;survey();clearInterval(timer);timer=setInterval(tick,200);draw()
 }
 function close(){stop();card.hidden=true;clearInterval(timer)}
 const actions={prev:()=>turn(-1),next:()=>turn(1),close,slower:()=>step(-1),faster:()=>step(1),follow:()=>following?(stop(),draw()):track(),natural:()=>reset(false),all:()=>reset(true)}
 card.addEventListener('click',e=>{const k=e.target.closest?.('[data-do]')?.dataset.do;if(k){actions[k]();e.target.closest('button').blur()}})
 const keys={ArrowUp:'faster',ArrowDown:'slower',ArrowLeft:'prev',ArrowRight:'next',Enter:'follow',Escape:'close'}
 // Before the game hears about it, but never out of a menu or a text field.
 // God mode listens before this file does, so it asks here first.
 function heard(e){
  const k=keys[e.code]
  if(!k||card.hidden||e.ctrlKey||e.metaKey||e.altKey||typeof paused!=='undefined'&&paused||typeof panel!=='undefined'&&panel||e.target?.matches?.('input,textarea,select')||k==='follow'&&button('follow').hidden)return false
  e.preventDefault();e.stopImmediatePropagation();if(!e.repeat||k==='faster'||k==='slower')actions[k]()
  return true
 }
 window.addEventListener('keydown',heard,true)
 // God mode hands the D-pad, A and B over while the card is open.
 function buttons(edge){
  if(card.hidden)return false
  const k=edge[12]?'faster':edge[13]?'slower':edge[14]?'prev':edge[15]?'next':edge[0]?'follow':edge[1]?'close':''
  if(k&&!(k==='follow'&&button('follow').hidden))actions[k]()
  return !!k
 }
 return {add:source=>{sources.push(source)},open,close,toggle:()=>card.hidden?open():close(),pad:buttons,heard,sources,steps,get active(){return !card.hidden}}
})()
// The Titans, creature by creature of titan-kinds.js.
creatureSpeeds.add({
 key:'titans',list:()=>giants.speeds.list(),kinds:()=>giants.speeds.kinds(),find:id=>giants.speeds.find(id),call:kind=>giants.summon(kind),
 gait(kind){const k=giants.speeds.kinds().find(k=>k.kind===kind);return k?.walk?k:null},factor:giants.speeds.factor,hasten:giants.speeds.hasten
})
// The animals. Those that fly keep the speed their wings give them.
creatureSpeeds.add((()=>{
 const was=new Map()
 const all=()=>trail.nearby().filter(o=>lifeProfiles[o.type]?.gait)
 // Nobody keeps their speed, so it is read off the way they make.
 function speed(o){
  const now=performance.now(),q=was.get(o.id)
  if(!q||now-q.t>2500){was.set(o.id,{x:o.x,y:o.y,t:now,v:0});return 0}
  if(now-q.t>=180){const v=Math.hypot(o.x-q.x,o.y-q.y)/(now-q.t)*1000;q.v+=(v-q.v)*.6;q.x=o.x;q.y=o.y;q.t=now}
  return q.v
 }
 const eye=()=>{const p=globalThis.godMode?.active&&godMode.camera;return alpine.local(p||s)}
 return {
  key:'animals',
  list(){
   if(was.size>400)was.clear()
   const [x,y]=eye(),mount=s.riding?.animal?.id
   return all().map(o=>({id:o.id,kind:o.type,name:species[o.type],x:o.x,y:o.y,d:Math.hypot(o.x-x,o.y-y),tall:(o.scale||o.k||1)*1.3,speed:speed(o),driven:o.id===mount}))
  },
  find(id){const o=trail.nearby().find(o=>o.id===id);return o?{x:o.x,y:o.y}:null},
  gait:kind=>lifeProfiles[kind].gait,factor:kind=>wildRules.factor(kind),hasten:(kind,f)=>wildRules.speed(kind,f)
 }
})())
