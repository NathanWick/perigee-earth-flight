// Plays rules in the open world, while no game runs. A director is a record
// (director-list.js) in the words of a game: `rules` that wait for signals,
// `narrator.watch` for invisible things that wait at a place or for a time,
// and `narrator.setup` for what a rule may bring: real animals, or things of
// its own from `scene.kinds`, with properties, a goal and a random place. The rules are read by
// gameRun and carried out by createCast, the same two that play games.
// Nothing here is saved. What happened is forgotten with the page.
globalThis.directors=(()=>{
 const every=500
 let runs=[],words=[],timer=0,then=0,home='',quiet=-1e9
 const world=()=>[typeof room==='undefined'?'':room||'',globalThis.worldVault?.current?.id||'',s.body||0,globalThis.groundId||0].join('/')
 const resting=()=>!started||paused||document.hidden||!!s.trip||(s.body||0)!==(globalThis.groundId||0)
 const playing=()=>{const g=globalThis.games?.active;return !!g&&!g.over}
 let opened=0
 function open(def){
  // Friends in a shared world could not see its things.
  if(def.scene&&typeof room!=='undefined'&&room)return
  const problems=gameCheck.director(def,species)
  if(problems.length)return console.warn('A director was refused',problems)
  const o={def,ears:[]},plan={setup:{},...def.narrator,open:true,first:1e5*(1+opened++%50)}
  const around={...games.around,event:e=>happenings.add({...e,by:def.name})}
  // A mistake in one record closes that record and nothing else.
  o.safe=work=>{try{work()}catch(e){console.error('Director stopped',def.id,e);close(o);runs=runs.filter(q=>q!==o)}}
  o.hear=(name,fact)=>{
   if(resting()||!def.always&&playing())return
   const who=fact.actors?.who
   if(name==='hurt'&&who&&fact.by==='player')who.lit=o.cast.clock+.1
   if(name==='ended')games.drop(who)
   for(const q of o.run.hear(name,fact)){
    if(q.sound)[q.sound].flat().forEach((n,i)=>n&&games.ring(n,.16,.06,i*.12))
    else if(q.text)speak(q.text)
   }
  }
  o.cast=createCast({most:40,...games.cased(def.scene||{})},around,o.hear,Math.random()*4294967296,plan)
  o.run=gameRun({vars:{},results:[],...def},null,{act:o.cast.act,count:o.cast.count,owns:o.cast.owns,now:()=>o.cast.clock})
  o.safe(()=>o.cast.begin(o.run))
  games.host({cast:o.cast,advance:dt=>o.safe(()=>o.cast.advance(dt))})
  // What the cast itself tells is heard already.
  o.ears=o.run.signals.map(name=>signals.on(name,fact=>o.safe(()=>{o.hear(name,o.cast.outside(fact));o.cast.settle()})))
  return o
 }
 function close(o){for(const off of o.ears)off();o.ears=[];games.dismiss(o.cast);o.cast.leave();happenings.clear(o.def.name)}
 function shut(){for(const o of runs)close(o);runs=[];words=[]}
 // One notice after the other, and never over somebody else's.
 function speak(text){if(words.length<4&&!words.some(w=>w.text===text))words.push({text,at:performance.now()})}
 function say(now){
  words=words.filter(w=>now-w.at<30000)
  if(!words.length||now<quiet||panel||$('note').textContent)return
  notify(words.shift().text);quiet=now+3200
 }
 function step(){
  const now=performance.now(),dt=Math.min(1,(now-then)/1000);then=now
  if(typeof started==='undefined'||!started)return
  if(world()!==home){shut();home=world();happenings.clear();if((s.body||0)===(globalThis.groundId||0))runs=directorList.map(open).filter(Boolean)}
  if(resting())return
  happenings.tick();tellSights();say(now)
  // While a game runs it reads the measured signals (games.js), only once.
  if(!playing())signals.sample(dt)
 }
 function begin(){if(!timer){then=performance.now();timer=setInterval(step,every)}}
 // For the test and for trying a record: replaces those that run now.
 function play(list){shut();home=world();runs=list.map(open).filter(Boolean);return runs.length}
 begin()
 return {play,step,get list(){return runs.map(o=>o.def)},get trace(){return Object.fromEntries(runs.map(o=>[o.def.id,o.run.trace]))}}
})()
