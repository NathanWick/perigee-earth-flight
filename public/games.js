// Games on top of the world. The world runs by itself and reports what
// happened (signals.js). A game (game-list.js) is data that listens, counts
// and ends. It may bring its own actors (game-cast.js), which leave with it.
// Nothing here changes physics, terrain or a save, and with no game running
// nothing here runs.

// Plays one game. It knows nothing about the screen or the world, so the
// same rules can be tested, or run for somebody else, on their own.
// `act` carries out what a rule does to actors, `count` says how many are left.
// A game may have sections, such as a farm and a market. One is open at a time.
// Its rules, screen, controls and buttons come first and count only then.
const gameRun=(game,mode,{act,count,owns,now,loud,measure}={})=>{
 const scene=game.scene||{},vars={...game.vars,...mode?.set},tally=Object.entries(scene.tally||{}),mine=Object.entries(scene.mine||{}),measured=Object.entries(scene.measures||{})
 // What things do to each other, then what it is worth. Each sheet answers
 // on its own, so the goal can change while the world stays the same.
 const parts=game.sections||{},names=Object.keys(parts)
 const sheets=[['scene',scene.rules],...names.map(k=>[k,parts[k].rules,k]),['game',game.rules],['mode',mode?.rules]].filter(q=>q[1])
  .map(([title,rules,section])=>({title,section,rows:rules.map(rule=>({rule,carry:0,ready:0}))}))
 let part=names.length?game.begin||names[0]:null,asking=null
 const here=()=>part?parts[part]:{}
 const trace=[]
 const value=v=>typeof v==='string'&&v[0]==='$'?vars[v.slice(1)]:v
 const total=60*value(game.minutes??0)
 let left=total||Infinity,elapsed=0,over=null
 // Points in quick succession count more. Whatever goes wrong ends that.
 const chain={n:1,until:-1},link=mode?.chain||game.chain,hour=()=>now?now():elapsed
 // Scores to aim for, and a word of advice when nothing has happened a while.
 const medals=mode?.medals||game.medals||[],metals=['Bronze','Silver','Gold'],nudge=mode?.nudge||game.nudge
 const earned=()=>medals.filter(n=>(vars.score||0)>=n).length
 let still=0,advice=0
 // A condition is a value, a list of allowed values, or limits.
 function fits(test,v){
  // `who` and `what` carry a kind and its tags. Any of them will do.
  if(Array.isArray(v))return v.some(q=>fits(test,q))
  if(Array.isArray(test))return test.includes(v)
  if(test===null||typeof test!=='object')return value(test)===v
  if(!Number.isFinite(v))return false
  return !(v<value(test.min))&&!(v>value(test.max))&&!(v<=value(test.above))&&!(v>=value(test.below))
 }
 const all=(tests,row)=>Object.entries(tests||{}).every(([k,test])=>fits(test,row[k]))
 // An amount is a number, a name to look up, so much for each unit, or
 // [low, high]: anything between, whole if both ends are.
 const any=([a,b])=>Number.isInteger(a)&&Number.isInteger(b)?a+Math.floor(Math.random()*(b-a+1)):a+Math.random()*(b-a)
 const amount=(a,fact)=>Array.isArray(a)?any(a):typeof a==='object'?Math.round(Object.entries(a).reduce((sum,[k,each])=>sum+each*(fact[k]||0),0)):
  typeof a==='string'&&a[0]!=='$'?fact[a]||0:value(a)
 const clock=()=>{const t=Math.ceil(Math.max(0,left));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
 const words=n=>typeof n==='number'?String(Math.round(n)).replace('-','−'):n??''
 const fill=(text,fact={})=>text.replace(/\{(\w+)\}/g,(_,k)=>k==='left'?clock():words(fact[k]??vars[k]))
 const fields=rows=>rows.map(([name,text])=>[name,fill(text)])
 function finish(){
  recount()
  const row=[...mode?.results||[],...game.results||[]].find(r=>all(r.if,vars))||{title:'Game over',text:''}
  over={title:fill(row.title),text:fill(row.text||''),tone:row.tone||'',medal:metals[earned()-1]||''}
 }
 function settle(){if(!over&&(left<=0||[...here().end||[],...game.end||[],...mode?.end||[]].some(e=>all(e.if,vars))))finish()}
 const recount=()=>{if(count)for(const [k,tag] of tally)vars[k]=count(tag);if(owns)for(const [k,good] of mine)vars[k]=owns(good);if(measure)for(const [k,what] of measured)vars[k]=Math.round(measure(what));if(loud){const p=scene.player||{};if(p.loud)vars[p.loud]=Math.round(loud().loud);if(p.audible)vars[p.audible]=Math.min(100,Math.round(100*loud().audible))}}
 // Rules are tried in order. The first that fits answers, unless it lets
 // the ones below it look too. A meeting has two sides. Either may fit.
 function hear(name,fact){
  const said=[]
  if(over)return said
  const views=fact.flip?[fact,fact.flip]:[fact],fired=[],was=vars.score||0,had=earned()
  let bad=false,go=null
  for(const sheet of sheets){
   if(sheet.section&&sheet.section!==part)continue
   for(const [i,row] of sheet.rows.entries()){
    const {rule}=row
    if(over||![rule.on].flat().includes(name))continue
    recount()
    if(!all(rule.if,vars)||hour()<row.ready)continue
    const f=views.find(v=>all(rule.when,v))
    if(!f)continue
    let times=1
    if(rule.every){
     const [unit,size]=Object.entries(rule.every)[0]
     row.carry+=f[unit]||0
     times=Math.floor(row.carry/value(size)+1e-9);row.carry-=times*value(size)
    }
    if(times){
     if(rule.wait)row.ready=hour()+value(rule.wait)
     const before=vars.score||0,extra=rule.time?times*amount(rule.time,f):0
     if(extra&&left<Infinity)left=Math.min(3600,Math.max(0,left+extra))
     for(const [k,a] of Object.entries(rule.add||{}))vars[k]=(vars[k]||0)+times*amount(a,f)
     for(const [k,a] of Object.entries(rule.set||{}))vars[k]=amount(a,f)
     for(const [k,a] of Object.entries(rule.max||{}))vars[k]=Math.max(vars[k]||0,amount(a,f))
     const points=(vars.score||0)-before
     if(points<0||rule.tone==='bad'){chain.n=1;chain.until=-1;bad=true}
     else if(link&&points>0){
      chain.n=hour()<chain.until?Math.min(link.most,chain.n+1):1;chain.until=hour()+link.seconds
      vars.score+=points*(chain.n-1)
     }
     const n=(vars.score||0)-was
     if(rule.say){said.push({text:fill(rule.say,{...f,time:extra,gain:(n>0?'+':'')+words(n)}),tone:rule.tone||''});still=elapsed}
     if(rule.sound)said.push({text:'',sound:rule.sound})
     if(rule.pop)said.push({text:'',pop:fill(rule.pop,f),at:f.at})
     if(rule.do&&act)act(rule.do,f,value,t=>fill(t,f))
     // A question holds the game still until it is answered.
     if(rule.ask&&!asking){
      const {name,text,choices,face}=rule.ask
      asking={name:name||'',...face&&{face},text:fill(text,f),choices:choices.filter(c=>all(c.if,vars)).map(c=>({say:fill(c.say,f),value:c.value}))}
      if(asking.choices.length)said.push({text:'',ask:asking});else asking=null
     }
     if(rule.go&&rule.go!==part)go=rule.go
     fired.push(sheet.title+' '+(i+1))
    }
    if(!rule.more)break
   }
  }
  // What it was worth and where, for the screen to show on the spot.
  const gain=(vars.score||0)-was
  if(gain||bad)said.push({text:'',gain,bad,at:fact.at,times:gain>0?chain.n:1})
  if(gain)still=elapsed
  if(earned()>had)said.push({text:'',medal:metals[earned()-1]})
  // The last things that happened and why, to look back from any score.
  if(name!=='beat'&&(fired.length||fact.event)){
   trace.push({event:fact.event,cause:fact.cause||undefined,time:+elapsed.toFixed(2),name,who:label(fact.who,fact.whoId),what:label(fact.what,fact.whatId),by:fact.by,rules:fired,score:gain})
   if(trace.length>300)trace.shift()
  }
  recount();settle()
  if(go&&!over&&moves<6){moves++;part=go;said.push({text:'',go},...hear('entered',{value:go,by:'narrator'}));moves--}
  return said
 }
 let moves=0
 const answer=i=>{const c=asking?.choices[i];if(!c)return [];asking=null;return hear('chosen',{value:c.value,name:c.say,by:'player'})}
 const label=(tags,id)=>tags&&(tags[0]+(id>0?' '+id:''))
 function pass(seconds){
  if(over||asking)return []
  elapsed+=seconds;left=Math.max(0,left-seconds);recount();settle()
  if(over||!nudge||elapsed-still<nudge.after)return []
  still=elapsed
  return [{text:fill(nudge.say[advice++%nudge.say.length]),tone:''}]
 }
 return {game,mode,vars,hear,pass,value,all,clock,trace,answer,fill,
  // The first section opens like any other.
  open:()=>part?[{text:'',go:part},...hear('entered',{value:part,by:'narrator'})]:[],
  get part(){return part},get here(){return here()},get asking(){return asking},
  // What the player can do now: each is a button on the screen.
  get acts(){return [...here().acts||[],...mode?.acts||[],...game.acts||[]].filter(a=>all(a.if,vars))},
  // The section's word, or else the mode's, or else the game's.
  own:k=>here()[k]??mode?.[k]??game[k],
  // Where to go now: the rows whose `if` holds, a mode's before the game's.
  get guide(){return [...here().guide||[],...mode?.guide||[],...game.guide||[]].filter(r=>all(r.if,vars))},
  get chain(){const rest=chain.until-hour();return link&&chain.n>1&&rest>0?{n:chain.n,rest:rest/link.seconds}:null},
  get next(){const i=earned();return i<medals.length?[metals[i],medals[i]]:null},
  get left(){return left},get elapsed(){return elapsed},get over(){return over},get lines(){return fields(here().show||mode?.show||game.show||[])},
  signals:[...new Set(sheets.flatMap(q=>q.rows).flatMap(r=>r.rule.on))]}
}

// The referee: connects one run to the world, the clock and the screen.
const games=globalThis.games=(()=>{
 const $=id=>document.getElementById(id),card=$('gameCard')
 const title=card.querySelector('strong'),time=card.querySelector('time'),rows=card.querySelector('dl'),line=card.querySelector('p')
 const foot=card.querySelector('footer'),again=$('gameAgain'),leave=$('gameLeave')
 const icons=globalThis.gameIcons||{}
 const art=name=>()=>'<svg viewBox="0 0 48 48"><g stroke="#10293d" stroke-width="1.45" stroke-linejoin="round">'+(icons[name]||icons.dash||'')+'</g></svg>'
 // What the screen shows for a moment: points where they were won, a hit, a blow.
 let floats=[],hit=null,blow=null,leads=[],goal=0,beeped=0,frameOf=null
 let run=null,cast=null,alters=false,ears=[],timer=0,then=0,ticked=0,warned=0,said=null,shut=0,home,shown=''
 const best=new Map()
 // Games that arrived as data, newest first: from a note (fix-desk.js) or from
 // the public list (game-portal.js). Each source replaces only its own. They
 // are checked again here, because this is where they run.
 let made=[]
 const brought=new Map(),makers=new Map()
 const find=id=>gameList.find(g=>g.id===id)||made.find(g=>g.id===id)
 // `by` names who made each of them, where that is known.
 function bring(list,from='notes',by={}){
  for(const [id,name] of Object.entries(by))makers.set(id,name)
  const good=[]
  for(const g of list){
   const problems=gameCheck.check(g,species)
   if(problems.length)console.warn('A game was refused',problems)
   else if(!gameList.some(o=>o.id===g.id)&&!good.some(o=>o.id===g.id))good.push(g)
  }
  brought.set(from,good)
  made=[...brought.values()].flat()
  return good.map(g=>g.id)
 }
 // A model is a few plain solids. Their places and axes are worked out once,
 // from the thing's middle: forward, right and up.
 function carve(m){
  const solidIds={box:16,ball:17,tube:18,ring:19,hull:21}
  const parts=m.parts.flatMap(q=>{
   const [l,w,h]=Array.isArray(q.size)?q.size:[q.size,q.size,q.size],[a=0,b=0,c=0]=(q.turn||[]).map(n=>n*Math.PI/180)
   // Turned about up first, then tilted nose up, then rolled to the right.
   const f=[Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b)],side=[-Math.sin(a),Math.cos(a),0],top=[-Math.cos(a)*Math.sin(b),-Math.sin(a)*Math.sin(b),Math.cos(b)]
   const r=side.map((n,i)=>n*Math.cos(c)-top[i]*Math.sin(c)),u=side.map((n,i)=>n*Math.sin(c)+top[i]*Math.cos(c)),thick=q.thick??.06*l
   const half=q.shape==='tube'||q.shape==='ring'?[l/2,l/2,h/2]:[l/2,w/2,h/2],end=q.top??1
   const own={id:solidIds[q.shape],at:q.at||[0,0,0],f,r,u,half,end,spin:(q.spin||0)*Math.PI/180,paint:parseInt(q.color.slice(1),16),style:q.glow?1:0,shine:q.shine??.25,metal:q.metal||0,thick,
    reach:q.shape==='ring'?l/2+thick:q.shape==='tube'?Math.hypot(l/2*Math.max(1,end),h/2):q.shape==='ball'?Math.max(...half):Math.hypot(...half)}
   // How far its bow rises, the colour under its line, and the rest in one number.
   if(q.shape==='hull'){
    const [fore,aft,rise]=q.ends||[0,0,0],share=n=>Math.round(100*Math.min(.45,n/l)),whole=share(fore)*128+share(aft)*8192+Math.min(31,Math.round(4*rise))*524288
    Object.assign(own,{end:q.sheer||0,shine:parseInt((q.under||q.color).slice(1),16),metal:Math.round(100*(q.line??0))+whole,ends:[1-.02*share(fore),-1+.02*share(aft),Math.min(31,Math.round(4*rise))/4]})
   }
   const w0=q.lights;if(!w0)return [own]
   // Rows of lit windows are a part of their own: they have no wall behind them.
   return [own,{...own,id:22,ends:undefined,paint:parseInt(w0.color.slice(1),16),style:q.shape==='hull'?1:0,end:w0.gap??3,shine:w0.rows??1,metal:w0.tall??1,lamp:true}]
  })
  flush(parts)
  return {parts,reach:Math.max(...parts.map(p=>Math.hypot(...p.at)+p.reach))}
 }
 // Two solids of a model may end in the same plane, such as a stripe that is
 // flush with its board. Neither lies in front there, so the picture took now
 // one and now the other. The smaller side is meant to be seen: it gets a
 // `lift`, which the engine turns into a hair of depth (source/coachwork.h).
 function flush(parts){
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sides=[]
  for(const [i,p] of parts.entries()){
   p.lift=0;if(p.spin||p.id!==16&&p.id!==18)continue
   const own=[p.f,p.r,p.u],round=p.id===18
   for(let k=round?2:0;k<3;k++)for(const e of [-1,1]){
    const n=own[k].map(v=>v*e),wide=round?p.half[0]*(e>0?p.end:1):0,a=round?wide:p.half[(k+1)%3],b=round?wide:p.half[(k+2)%3]
    if(a*b>0)sides.push({i,p,n,mid:p.at.map((v,j)=>v+n[j]*p.half[k]),far:dot(n,p.at)+p.half[k],a,b,x:own[(k+1)%3],y:own[(k+2)%3],round,area:a*b*(round?Math.PI/4:1)})
   }
  }
  const meet=(q,o)=>{
   for(let u=-.9;u<1;u+=.2)for(let v=-.9;v<1;v+=.2){
    if(q.round&&u*u+v*v>1)continue
    const d=q.mid.map((w,j)=>w+q.x[j]*q.a*u+q.y[j]*q.b*v-o.mid[j]),s=dot(d,o.x)/o.a,t=dot(d,o.y)/o.b
    if(o.round?s*s+t*t<1:Math.abs(s)<1&&Math.abs(t)<1)return true
   }
   return false
  }
  const over=[]
  for(const [i,q] of sides.entries())for(const o of sides.slice(i+1)){
   if(q.i===o.i||Math.abs(q.far-o.far)>.001||dot(q.n,o.n)<.99999)continue
   if(Math.hypot(...q.mid.map((v,j)=>v-o.mid[j]))>Math.hypot(q.a,q.b)+Math.hypot(o.a,o.b))continue
   if(['paint','style','shine','metal'].every(k=>q.p[k]===o.p[k]))continue
   const [top,low]=q.area<o.area*.999?[q,o]:[o,q]
   if(meet(top,low))over.push([top.p,low.p])
  }
  // One may lie on another that itself lies on a third.
  for(let i=0;i<6;i++)for(const [top,low] of over)if(top.lift<=low.lift)top.lift=Math.min(6,low.lift+1)
 }
 // The lamps of a thing, turned down.
 const dimmed=(c,k)=>[16,8,0].reduce((n,b)=>n|Math.round((c>>b&255)*(.05+.95*k))<<b,0)
 // One row for each solid of a thing, where it is now.
 function solidsOf(a,clock){
  const k=a.def.size*(a.grown||1)*(a.picked>clock?1.16+.09*Math.sin(9*clock):1),here=a.shown||a,[f,r,u]=here.axes,out=v=>[0,1,2].map(i=>f[i]*v[0]+r[i]*v[1]+u[i]*v[2]),lit=a.lit>clock
  return a.def.model.parts.map(p=>{
   const at=out(p.at),t=p.spin*clock,c=Math.cos(t),n=Math.sin(t)
   const x=p.f.map((q,i)=>q*c+p.r[i]*n),y=p.r.map((q,i)=>q*c-p.f[i]*n)
   return {kind:{id:p.id},p:here.p.map((q,i)=>q+k*at[i]),axes:[out(x),out(y)],size:k*p.reach,paint:lit?0xffffff:a.lamps!==undefined&&(p.lamp||p.style===1)?dimmed(p.paint,a.lamps):p.paint,style:p.style,
    more:[...p.half.map(q=>q*k),p.id===19?p.thick*k:p.end,p.shine,p.metal],lift:p.lift}
  })
 }
 const lookOf=q=>Object.fromEntries(Object.entries(q).map(([k,v])=>[k,typeof v==='string'&&v[0]==='#'?parseInt(v.slice(1),16):v]))
 // A kind that looks like an animal gets that animal's size and feet.
 function cased(scene,book){
  const kinds={},models={}
  for(const [k,m] of Object.entries(scene.models||{}))models[k]=carve(m)
  for(const [k,own] of Object.entries(scene.kinds||{})){
   // A look that a cast has brings the whole character (cast-book.js).
   const theirs=book&&!Object.hasOwn(models,own.look)&&looks[own.look]===undefined,d=theirs&&castBook.kind(book,own.look,own)||(theirs&&gameCheck.find(species,own.look)<0?{...own,look:'crate'}:own)
   if(d.screen){kinds[k]=d;continue}
   if(d.parts)models[own.look]=carve(d.parts)
   // A person of this game: a look, on two legs.
   if(Object.hasOwn(scene.people||{},d.look)){
    const look=lookOf(scene.people[d.look]),tall=look.height??1
    kinds[k]={bounce:.1,turn:9,kg:72*tall**2.4,hover:.9*tall,r:.36,...d,person:characters.lend(look),size:tall};continue
   }
   if(d.beast!==undefined){kinds[k]=d;continue}
   if(Object.hasOwn(models,d.look)){const size=d.size??1;kinds[k]={...d,model:models[d.look],size,r:d.r??Math.max(.05,Math.min(20,.7*models[d.look].reach*size))};continue}
   const t=looks[d.look]||!d.look?-1:gameCheck.find(species,d.look)
   if(t<0){kinds[k]=d;continue}
   const size=d.size??spawnLife.scale(t),r=d.r??Math.max(.35,.62*size)
   kinds[k]={bounce:.1,turn:14,kg:60*size**3,...d,beast:t,size,r,hover:d.hover??(gameCheck.flies(t)?1.4+.3*size:Math.max(.2,.62*size))}
  }
  return {...scene,kinds,...book&&{learn:book.learn}}
 }
 // Why this game can't begin right now, or nothing.
 const why=id=>{const g=find(id);return !g?'This game is gone':blocked(g)||((g.narrator?.controls||g.modes.some(m=>m.narrator?.controls))&&!afoot()?'Stand on the ground first':'')}
 const blocked=g=>g.event&&!globalThis.simWorld?'Open it at nomanscraft.com/simulations':g.solo&&typeof room!=='undefined'&&room?'Solo play only':(s.body||0)!==(globalThis.groundId||0)||!s.walk?'Walk on Earth first':
  s.trip||s.homing?'Finish the current flight first':''
 // One soft tone of a game, as loud as other small sounds of the world.
 function ring(hz,length,level,late=0){
  if(typeof ac==='undefined'||!ac||typeof fxBus==='undefined'||!fxBus||!audio)return
  const at=ac.currentTime+late,o=ac.createOscillator(),g=ac.createGain()
  o.type='triangle';o.frequency.value=hz
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(level,at+.012);g.gain.exponentialRampToValueAtTime(.0004,at+length)
  o.connect(g);g.connect(fxBus);o.start(at);o.stop(at+length+.02)
 }
 const chime=(...notes)=>notes.forEach((n,i)=>ring(n,.4,.07,i*.05))
 const world=()=>[typeof room==='undefined'?'':room||'',globalThis.worldVault?.current?.id||'',s.body||0].join('/')
 function start(id,modeId){
  const game=find(id),mode=game?.modes?.find(m=>m.id===modeId)||game?.modes?.[0]
  if(!game)return false
  const why=blocked(game)
  if(why){notify(why);return false}
  // Characters that aren't here yet are fetched first, and then it begins.
  const book=game.cast&&castBook.get(game.cast)
  if(game.cast&&!book){
   castBook.load(game.cast).catch(e=>{
    // A cast that is gone doesn't take the games with it: crates stand in.
    console.warn('Cast',e);notify('The characters of this game can’t be reached, so crates stand in for them','warning');castBook.blank(game.cast)
   }).then(()=>run||start(id,modeId))
   return true
  }
  stop()
  // What changes the land happens in a world of its own, never in a save.
  const planet=game.world?.planet&&book?.worlds?.get(game.world.planet)
  if(globalThis.gameCheck?.ownWorld(game,book)&&(!globalThis.ownWorld||elsewhere(planet)||landOf(game)!==(globalThis.blankLand||0))||globalThis.blankLand&&!landOf(game))return moveOut(game,mode,planet)
  const plan=narration(game,mode);plan.unseen=!!mode.camera||!!(mode.view||game.view)?.on&&(mode.view||game.view).from==='behind'
  if(book?.changes?.length||book?.fixes?.length){castBook.alter(book);alters=true}
  if((plan.controls||game.sections||game.acts||mode.acts)&&!afoot()){notify('Stand on the ground first');return false}
  if(game.event)travelTo(game.event,game.scene?.town)
  const from=game.place&&{lat:s.lat,lon:s.lon,yaw:s.yaw,tilt:s.tilt}
  if(from){goTo(game.place.at,(game.place.facing||0)*Math.PI/180);plan.spots=Object.fromEntries(Object.entries(game.spots||{}).map(([k,p])=>[k,alpine.local({lat:p[0]*Math.PI/180,lon:p[1]*Math.PI/180})]))}
  if(landOf(game))goTo(blankMiddle,0)
  settleIn(plan,game,mode,from)
  const scene=(game.scene||game.narrator||mode.narrator)&&cased(game.scene||{},book);fallen=[]
  if(scene&&globalThis.remember&&Object.values(scene.kinds||{}).some(d=>d.lasts))scene.known=remember.of(lastingName(game))
  if(scene)cast=createCast(scene,around,heard,Math.random()*4294967296,plan)
  run=gameRun(game,mode,cast?{act:cast.act,count:cast.count,owns:cast.owns,loud:()=>cast.noise,measure:cast.measure,now:()=>cast.clock}:{});home=world();warned=run.left>90?60:10
  ears=run.signals.map(name=>signals.on(name,fact=>{heard(name,cast?cast.outside(fact):fact);cast?.settle()}))
  for(const [kind,change] of Object.entries(game.wild||{}))globalThis.wildRules?.set(kind,change)
  if(game.charisma!=null)globalThis.wildRules?.charisma(game.charisma)
  globalThis.worldContent?.lendMythical?.(Object.values(scene?.kinds||{}).some(d=>/^(dragon|unicorn)$/i.test(d.look)))
  // An empty land has no animals and no weather of its own, unless the game says so.
  if(game.world?.animals===false||landOf(game)&&!game.world.animals)globalThis.wildRules?.set('*',{count:0})
  if((game.world?.weather===false||landOf(game)&&!game.world.weather)&&typeof skyRules!=='undefined'&&!skyRules.calm){skyRules.set(s,'calm',true,true);cleared=true}
  const wears=game.scene?.player?.look
  if(wears)characters.dressUp(characters.lend(lookOf(game.scene.people[wears])))
  // Grass is short and thin in a game, so things in it are easy to see.
  globalThis.sward?.trim({tall:.5,thick:.6,...game.world?.grass})
  if(game.world?.festive===false&&typeof festive!=='undefined'&&festive){festive=false;merry=true}
  apply();dawn(1e4);cast?.begin(run)
  // Nothing wild stands where the scene asks for open ground.
  if(cast&&(scene.clear||game.world?.crystals===false))globalThis.townsite?.clear((scene.clear||[]).map(([r,f,wide])=>[...cast.frame.way(r,f).slice(0,2),wide]),cast.frame.o,game.world?.crystals===false)
  openUp(game,mode)
  if(game.equip!=null&&trail.selected!==game.equip){if(hold)hold.tool=trail.selected;hold&&(hold.busy=true);trail.select(game.equip);hold&&(hold.busy=false)}
  floats=[];hit=blow=null;leads=[];goal=best.get(game.id)||0;beeped=6
  last={id:game.id,mode:mode.id};tell(game.intro,'',9000);said.first=true;if(!game.cinema)chime(660,880)
  carry(run.open(),{});cast?.settle()
  then=performance.now();ticked=0;if(!timer)timer=setInterval(step,200)
  signals.report('game',()=>({name:game.name}))
  display();draw();return true
 }
 // Characters that stay (remember.js) belong to the game they are in. A draft or
 // a look at a cast has nobody who stays.
 const lastingName=game=>gameList.some(g=>g.id===game.id)?game.id:globalThis.gamePortal?.idOf(game.id)||''
 function keepLives(){const name=run&&cast?.lives&&lastingName(run.game);if(name)globalThis.remember?.keep(name,cast.lives())}
 // Before worlds.js saves on the way out, so a reload in the middle of a game
 // keeps them too.
 globalThis.addEventListener?.('pagehide',keepLives,true)
 // Which empty land a game asks for, 0 for the Earth.
 // Whether this is not the planet it asks for, or one that is kept: a game
 // never touches those.
 const elsewhere=planet=>{const here=globalThis.builtWorld;return here?!planet||planetMaker.idOf(here)!==planetMaker.idOf(planet)||!!globalThis.worldVault?.lasting:!!planet}
 const landOf=game=>globalThis.gameCheck?globalThis.gameCheck.blanks.indexOf(game.world?.blank)+1:0
 // Onto the ground at a latitude and longitude.
 function goTo([lat,lon],yaw){
  setGeo(s,lat*Math.PI/180,lon*Math.PI/180,yaw,0)
  // The land is only known exactly a moment later, so the first step finds the ground.
  Object.assign(s,{feet:undefined,tilt:0,v:0,east:0,north:0,jump:0,jv:0})
 }
 // The game goes along to the temporary world, whoever made it.
 function moveOut(game,mode,planet){
  try{sessionStorage.setItem('nmc.ownGame',JSON.stringify({game,mode:mode?.id,by:makers.get(game.id)||'',alone:!gameList.some(g=>g.id===game.id)}))}catch{}
  const id=globalThis.gamePortal?.idOf(game.id)||game.id
  notify('Opening a world of its own for this game')
  const to='/?world=own'+(landOf(game)?'&blank='+game.world.blank:'')+(planet?'&planet='+encodeURIComponent(planetMaker.pack(planet)):'')+'&game='+encodeURIComponent(id)+(mode?'&as='+encodeURIComponent(mode.id):'')
  if(globalThis.gamePortal?.leave)gamePortal.leave(to);else page().location.assign(to)
  return true
 }
 // A simulation takes the player to where and when it happened.
 function travelTo(q,town){
  // Long ago the land was another. `land` is where it looks like that today.
  const at=q.land||q.at
  setGeo(s,at[0]*Math.PI/180,at[1]*Math.PI/180,s.yaw,0)
  // A town of the scene stands before anybody looks at the place.
  if(town&&globalThis.simWorld)globalThis.townsite?.open(town,alpine.local(s))
  goTo(at,s.yaw)
  Object.assign(s,{storm:null,climate:gameCheck.skies[q.weather]||0,time:s.time})
  if(skyRules.calm)skyRules.set(s,'calm',false,true)
  // The sun stands where it stood, also for somebody who plays in endless day.
  if(skyRules.dayLock)skyRules.set(s,'dayLock',false,true)
  skyTime.set(Date.parse(q.date),1,false,true)
 }
 // On a deck or a floor, at a place of it, looking so far to the right of ahead.
 function embark(a,at,facing=0){if(!globalThis.decks||!a.body)return;s.yaw=bend(frames.course(a)+facing*Math.PI/180);s.tilt=0;decks.put(s,a,at)}
 // The frame, the opening shots and whose eyes these are.
 function openUp(game,mode){
  const q=mode.cinema||game.cinema,spot=p=>{
   if(Array.isArray(p)){const [e,n]=cast.frame.way(p[0],p[1]),o=cast.frame.o;return [o[0]+e,o[1]+n,p[2]]}
   const a=cast.whereIs(p);return a?Object.assign([a[0],a[1],1],{level:a[2]}):[...cast.frame.o.slice(0,2),1.5]
  }
  // What floats finds the water before anybody sees it.
  if(cast&&game.event)cast.advance(.02)
  if(mode.aboard){const a=cast?.actors.find(a=>a.tags.includes(mode.aboard.on));if(a)embark(a,mode.aboard.at,mode.aboard.facing)}
  if(!globalThis.vantage)return
  if(q)vantage.frame({bars:q.bars!==false,lens:q.lens,light:q.light})
  if(mode.camera){const c=mode.camera,p=spot(c.at||[0,-8,3]);p[2]+=around.floor(p[0],p[1],1e4);vantage.roam({at:p,reach:c.reach??300,high:c.high??150});seated=-1}
  if(q?.shots&&cast)vantage.shots(q.shots,spot,()=>{if(run?.game===game&&!run.over)tell(game.intro,'',7000)})
 }
 // A seat on or beside something: right, ahead and up from its middle.
 const seatOn=(on,[r,a,u]=[0,0,0])=>()=>{
  const o=cast?.whereIs(on,true);if(!o)return null
  const [f,w]=o.axes?[o.axes[0],o.axes[1]]:[[...cast.frame.way(0,1),0],[...cast.frame.way(1,0),0]],p=o.p||o
  const up=o.axes?.[2]||[0,0,1],[x,y,z]=[0,1,2].map(i=>p[i]+(f[i]||0)*a+(w[i]||0)*r+up[i]*u);return [x,y,Math.max(around.floor(x,y,p[2])+.25,z)]
 }
 // Behind something that is not the player: it goes round it as they look,
 // and farther back when the thing has grown.
 const chase=view=>()=>{
  const o=cast?.whereIs(view.on,true);if(!o)return null
  const p=(o.shown||o).p||o,k=o.grown||1,far=(view.distance??8)*k**.85,c=Math.cos(s.tilt),up=(view.at?.[2]??0)*k
  const x=p[0]-Math.sin(s.yaw)*c*far,y=p[1]-Math.cos(s.yaw)*c*far;return [x,y,Math.max(around.floor(x,y,1e4)+.4,p[2]+up+Math.sin(s.tilt)*far)]
 }
 // `follows` turns the view with the thing, and tips it with the slope. Looking
 // round still works, and comes back.
 function ridden(dt){
  const view=held()?.view,o=view?.follows&&view.on&&cast?.whereIs(view.on,true);if(!o?.axes)return
  const f=o.axes[0],k=1-Math.exp(-3.2*dt)
  s.yaw=bend(s.yaw+bend(Math.atan2(f[0],f[1])-s.yaw)*k)
  s.tilt+=(-(view.tilt||0)*Math.PI/180-(view.follows==='turn'?0:.85*Math.asin(near(f[2],[-1,1])))-s.tilt)*k
 }
 const afar=view=>!!view&&(view.from==='seat'||!!view.on),lensOf=view=>view?.from==='seat'?seatOn(view.on,view.at):view?.on?chase(view):null
 // The camera goes round the seats of its game, and then flies free again.
 let seated=-1
 function reseat(){
  const list=run?.mode?.camera?.seats||[];if(!list.length)return
  for(let i=0;i<=list.length;i++){
   seated=(seated+2)%(list.length+1)-1
   if(seated<0)break
   if(cast.whereIs(list[seated].on))break
  }
  const q=list[seated];vantage.sit(q?seatOn(q.on,q.at):null);tell(q?q.name:'Free camera','',2500)
 }
 function heard(name,fact){
  if(!run||run.over)return
  if(name==='ended')drop(fact.actors?.who)
  struck(name,fact)
  carry(run.hear(name,fact),fact)
 }
 // What the rules answered, brought to the ear and the eye.
 function carry(list,fact){
  for(const o of list){
   if(o.go){enter();continue}
   if(o.ask){ask(o.ask);continue}
   if(o.pop){rise(o.pop,{at:o.at,tone:'good',ms:1500});continue}
   if(!o.text&&!o.sound){flash(o,fact);continue}
   // One note, or a short tune with rests.
   if(typeof o.sound==='string'){globalThis.gameSounds?.play(o.sound);continue}
   if(o.sound){[o.sound].flat().forEach((n,i)=>n&&ring(n,.16,.06,i*.12));continue}
   tell(o.text,o.tone);if(!run.game.cinema)chime(o.tone==='bad'?220:o.tone==='good'?880:520)
  }
  if(run?.over)finish()
 }
 // ---- What it feels like ---------------------------------------------------
 // One answer to every hit, gain and blow, whatever game it is. A game says
 // nothing about it: it follows from who did what to whom.
 const shake=force=>globalThis.instruments?.thump?.(force)
 function rise(text,o={}){floats.push({text,born:performance.now(),ms:1300,...o});if(floats.length>14)floats.shift()}
 function struck(name,fact){
  if(fact.by!=='player')return
  const down=name==='ended'&&fact.why==='harm'||name==='animal'&&fact.outcome==='killed',on=name==='hurt'||name==='animal'&&fact.outcome==='hurt'
  if(!down&&!on)return
  hit={born:performance.now(),down};shake(down?.35:.15)
  if(name==='hurt'&&fact.actors?.who)fact.actors.who.lit=cast.clock+.1
 }
 function flash(o,fact){
  if(o.medal){rise(o.medal+' medal',{big:true,tone:'good',ms:2600});chime(660,880,1320);return}
  if(o.gain)rise((o.gain>0?'+':'')+words(o.gain),{at:o.at,tone:o.gain>0?'good':'bad',times:o.times})
  if(goal>0&&run.vars.score>goal){goal=0;rise('New best today',{big:true,tone:'good',ms:2200,low:true})}
  const {who,what}=fact.actors||{},me=cast?.you,other=who===me?what:what===me?who:null
  if(o.bad&&me&&other){blow={born:performance.now(),at:[...other.p]};shake(.8)}
 }
 const words=n=>String(Math.round(n)).replace('-','−')
 // ---- The field and the controls ------------------------------------------
 // A game may say how far the player can go and what they can do meanwhile.
 // With `controls`, whatever it doesn't list is off. All of it comes back the
 // moment the game is over, and so do the place and the tool in hand.
 let hold=null
 const afoot=()=>s.walk&&!s.rover&&!s.riding&&!s.wings&&!s.climb&&!s.skydive&&!s.swim
 // In the air on the suit, where the controls leave room for it.
 const aloft=()=>s.walk&&s.wings&&!s.rover&&!s.riding&&!s.climb&&!s.skydive&&!s.swim
 const held=()=>run&&!run.over?hold:null
 const near=(n,[a,b])=>Math.max(a,Math.min(b,n)),bend=n=>Math.atan2(Math.sin(n),Math.cos(n))
 const allows=what=>{const h=held();return !h?.controls||h.busy||!!h.controls[what]}
 // Only moving, aiming and shooting: no vehicles, building or travel.
 const penned=()=>{const h=held();return !!h?.controls&&!h.controls.roam}
 // The suit doesn't fly in a game or a simulation, unless the game is made
 // for it (`fly`) or the player wants it. The world outside is never asked.
 const flightSetting='gameFlight',flightSwitch=$('gameFlight')
 let flying=globalThis.playerSettings?.get(flightSetting)==='on'
 const mayFly=()=>flying||!(globalThis.simWorld||run&&!run.over)||!!run?.game.fly
 const flightWords='Flying in games · '
 function showFlight(){flightSwitch?.setAttribute('aria-pressed',String(flying))}
 function toggleFlight(){flying=!flying;globalThis.playerSettings?.set(flightSetting,flying?'on':'off');showFlight()}
 if(flightSwitch)flightSwitch.onclick=toggleFlight
 showFlight()
 // Whoever is in the air when flight ends comes down gently.
 function ground(q,input){
  if(!q.wings||q.riding||q.plunge||mayFly())return input
  if(q.swim)q.wings=q.gliding=false
  else q.gliding=q.landLatch=true
  return {...input,lift:0}
 }
 function settleIn({field,controls},game={},mode={},from=null){
  hold=null
  if(mode.camera)controls={turn:true,tilt:true}
  if(!field&&!controls&&!game.sections&&!game.acts&&!mode.acts&&!game.view&&!from)return
  const seat=mode.view||game.view,spot=field?.face&&(field.face==='woods'?woods():hillside(field,seat?.from==='seat'?Math.min(24,Math.max(0,-(seat.at?.[1]||0))):0))
  if(!spot&&field?.facing!=null)s.yaw=field.facing*Math.PI/180
  hold={field,controls,base:controls,camera:{third:s.third,far:s.walkDistance,tilt:s.tilt},far:!!from,back:from||(spot?{lat:s.lat,lon:s.lon,yaw:s.yaw,tilt:s.tilt}:null)}
  if(spot){move(spot.x,spot.y);s.yaw=spot.yaw;s.tilt=field.face!=='uphill'?0:-spot.pitch}
  hold.yaw=s.yaw
 }
 function move(x,y){const [a,b]=alpine.local(s);chartMove(s,x-a,y-b);s.v=s.east=s.north=s.jump=s.jv=0;s.walkOrbit=s.orbitReturn=0}
 function letGo(){
  const h=hold;hold=null
  if(!h)return
  if(h.view){s.third=h.camera.third;s.walkDistance=h.camera.far;s.walkOrbit=s.orbitReturn=0;if(world()===home)s.tilt=h.camera.tilt}
  if(world()!==home)return
  if(mine(steered()))mounts.off(true)
  // Where the player stood before, whatever the ground there is by now.
  if(h.back&&!h.left){setGeo(s,h.back.lat,h.back.lon,h.back.yaw,0);s.tilt=h.back.tilt;s.v=s.east=s.north=s.jump=s.jv=0;if(h.far)s.feet=alpine.hydro().terrainLevel(...alpine.local(s))}
  if(h.tool!==undefined&&trail.selected!==h.tool)trail.select(h.tool)
 }
 // A save in the middle of a game keeps the player as they were before it:
 // where they stood and how they looked at the world.
 function before(q){
  const h=held()
  if(!h||q!==s||world()!==home)return null
  const was={...q,walkOrbit:0,orbitReturn:0}
  if(h.view)Object.assign(was,{third:h.camera.third,walkDistance:h.camera.far,tilt:h.camera.tilt})
  if(h.back&&!h.left){setGeo(was,h.back.lat,h.back.lon,h.back.yaw,0);Object.assign(was,{tilt:h.back.tilt,v:0,east:0,north:0,jump:0,jv:0})}
  return was
 }
 // How far a turn may go. The mouse, a stick and a drag all ask.
 function swing(q,angle){
  const h=held()
  if(q!==s||!h)return angle
  if(run.asking||globalThis.vantage?.opening||h.view?.from==='above')return 0
  if(!h.controls||h.controls.turn===true)return angle
  const off=bend(q.yaw-h.yaw),limit=(h.controls.turn||[0,0]).map(n=>n*Math.PI/180)
  return near(off+angle,limit)-off
 }
 // What the player's own stick asks for, for a thing they play as.
 let own=[0,0]
 function rein(q,input){
  const c=held()?.controls
  if(q===s)input=handled(input)
  if(q===s&&run?.mode?.camera&&globalThis.vantage?.roaming)vantage.steer(input)
  if(q===s&&(held()&&run.asking||run&&!run.over&&globalThis.vantage?.opening||run?.mode?.camera))return {...input,side:0,forward:0,look:0,lift:0,vertical:0,boost:false,quick:false,superSprint:false,runBoost:false,fastDive:false}
  if(q!==s)return input
  input=ground(q,input)
  own=[unit(input.side),unit(input.forward)]
  if(!c||c.roam)return input
  const helm=mine(steered())
  return {...input,side:c.side||helm?input.side:0,forward:c.forward||helm?input.forward:0,lift:q.wings&&mayFly()?input.lift:0,vertical:0,boost:!!c.run&&input.boost,quick:!!c.run&&input.quick,superSprint:!!c.run&&input.superSprint,runBoost:!!c.run&&input.runBoost,fastDive:false}
 }
 // ---- Things of the screen --------------------------------------------------
 // A stick or a slider and the player's own keys are one input. Whichever is
 // moved, the other shows it, so nobody needs a mouse for it or a keyboard.
 // How far a key has moved a slider that stays where it is put, each second.
 const creep=1.1,unit=n=>Math.max(-1,Math.min(1,n||0)),controls=()=>run&&!run.over&&cast?cast.actors.filter(a=>a.def.screen&&!a.gone&&onView(a)):[]
 const onView=a=>(!a.def.screen.sections||a.def.screen.sections.includes(run.part))&&run.all(a.def.screen.if,run.vars)
 const goes=q=>q.input||(q.form==='stick'?'walk':q.way==='up'?'forward':'side')
 function handled(input){
  let out=input
  for(const a of controls()){
   const q=a.def.screen;if(q.form!=='stick'&&q.form!=='slider')continue
   const by=goes(q),up=q.way==='up'
   if(a.hand){
    // A slider that stays is a setting. Moving it is not walking.
    if(by==='none'||q.stays)continue
    const v=up?a.hand[1]:a.hand[0]
    out=by==='walk'?{...out,side:a.hand[0],forward:a.hand[1]}:{...out,[by]:v}
    if(Math.hypot(...a.hand)>.92)out.boost=true
   }else a.keys=by==='none'?null:by==='walk'?[unit(input.side),unit(input.forward)]:up?[0,unit(input[by])]:[unit(input[by]),0]
  }
  return out
 }
 // Each frame: where every control stands now, and what that means.
 function handle(dt){
  for(const a of controls()){
   const q=a.def.screen
   if(a.down&&q.again)touchOn(a)
   // Letting go is news too, so a button can mean as long as it is held.
   if(!a.down&&a.pressed){a.pressed=false;heard('release',cast.about(a,{value:a.kind,seconds:+(cast.clock-a.since).toFixed(2)}));cast?.settle();if(!run||run.over)return}
   if(q.form!=='stick'&&q.form!=='slider')continue
   // One that stays begins where its number does.
   const [lo,hi]=q.range||[-1,1],rest=q.form!=='slider'?0:q.stays&&q.sets&&q.rest==null?unit(2*(run.vars[q.sets]-lo)/(hi-lo||1)-1):q.rest||0,home=q.way==='up'?[0,rest]:[rest,0],was=a.set
   if(a.hand)a.set=a.hand
   else if(q.stays)a.set=(a.kept||home).map((n,i)=>Math.max(-1,Math.min(1,n+(a.keys?.[i]||0)*creep*dt)))
   else a.set=a.keys&&Math.hypot(...a.keys)>.02?a.keys:home
   a.kept=a.set
   if(a.set===was)continue
   globalThis.gameDisplay?.move(a.id,a.set)
   const v=q.form==='stick'?Math.hypot(...a.set):q.way==='up'?a.set[1]:a.set[0]
   if(q.sets){run.vars[q.sets]=+(lo+(hi-lo)*(v+1)/2).toFixed(3)}
   // Told when it really moved, ten times a second at most, and where it ends.
   const far=a.told?Math.hypot(a.set[0]-a.told[0],a.set[1]-a.told[1]):Math.hypot(a.set[0]-home[0],a.set[1]-home[1])
   if(far>.001)a.stir=true
  }
  for(const a of controls())if(a.stir&&cast.clock>=(a.next||0)){
   const q=a.def.screen,[x,y]=a.told=[...a.set];a.stir=false;a.next=cast.clock+.1
   heard('moved',cast.about(a,{value:+(q.form==='stick'?Math.min(1,Math.hypot(x,y)):q.way==='up'?y:x).toFixed(3),across:+x.toFixed(3),up:+y.toFixed(3)}));if(!run||run.over)return
  }
 }
 // A press is the act of that thing, whoever's finger, key or button it was.
 const pressable=a=>a.def.screen.form==='button'||!!a.def.screen.press
 function touchOn(a){
  const now=cast.clock,q=a.def.screen;if(!run||run.over||run.asking||resting()||a.gone||now<(a.wait??-1))return false
  a.wait=now+(q.again??.12);globalThis.gameDisplay?.flash(a.id)
  if(!a.pressed){a.pressed=true;a.since=now}
  const {ray,p}=reachOut();heard('act',cast.about(a,{value:a.kind,ray,at:p}));cast?.settle();return true
 }
 const hands={
  press(id,down){const a=cast?.actors.find(a=>a.id===id);if(!a)return;a.down=down;if(down)touchOn(a)},
  drag(id,at){const a=cast?.actors.find(a=>a.id===id);if(!a)return
   // A tap can be over before the next frame. A slider that stays keeps it.
   if(!at&&a.hand)a.kept=a.hand
   a.hand=at}}
 // What each of them reads now. The words are filled like all others.
 function display(){
  if(!globalThis.gameDisplay)return
  const list=run.asking?[]:controls().map(a=>{
   const q=a.def.screen,o={id:a.id,name:a.def.name||a.kind,spec:q,pictures:run.game.scene.pictures,press:pressable(a),label:q.label&&run.fill(q.label)}
   if(q.form==='meter'){
    const of=q.of&&cast.whereIs(q.of,true),v=q.of?of?.hp??0:run.value(q.value)||0,most=q.of?of?.def.hp||100:run.value(q.most)||100
    o.part=v/most;o.number=q.of?Math.round(100*Math.max(0,o.part))+'%':q.way==='round'?words(v):''
   }
   if(q.form==='board')Object.assign(o,{title:q.title&&run.fill(q.title),text:q.text&&run.fill(q.text),rows:q.rows?.map(([n,t])=>[run.fill(n),run.fill(t)])})
   if(q.form==='picture')o.count=q.count==null?1:Math.max(0,Math.min(40,Math.round(run.value(q.count)||0)))
   if(a.set)o.set=a.set
   const i=offers.findIndex(f=>f.thing===a);if(i>=0)o.key=keyName(i)
   return o
  })
  globalThis.gameDisplay.show(list,hands,card.hidden||getComputedStyle(card).visibility==='hidden'?null:frameOf)
 }
 // With a control to take hold of and no view to turn, the mouse is free.
 const freeHand=()=>{const c=held()?.controls;return !!c&&(!c.turn||hold.view?.from==='above')&&(!c.tilt||!!hold.view?.tilt)&&controls().some(a=>['stick','slider'].includes(a.def.screen.form)||pressable(a))}
 // The edge of the field holds the player, like a rail and not like a wall.
 function pen(q){
  const h=held()
  if(q!==s||!h)return
  // Whoever looks from somewhere else stays put, whatever the wind does.
  if(run.mode?.camera||afar(h.view)){h.still??=[q.lat,q.lon,q.jump||0];setGeo(q,h.still[0],h.still[1],q.yaw,0);q.v=q.east=q.north=q.jv=0;q.jump=h.still[2]}
  else h.still=null
  if(h.view)film(q,h)
  const locked=h.view?.tilt&&!afar(h.view),t=!locked&&h.controls?.tilt
  if(h.controls&&!locked&&t!==true){const [a,b]=t||[0,0];q.tilt=near(q.tilt,[-b*Math.PI/180,-a*Math.PI/180])}
  // A field can't follow a ship. Whoever went aboard is free of it.
  if(aboard())h.sailed=true
  if(!h.field||!cast||h.sailed)return
  const f=h.field,[x,y]=alpine.local(q),[right,ahead]=cast.frame.of([x,y]);let e=right,n=ahead
  if(f.radius){const k=Math.min(1,f.radius/(Math.hypot(right,ahead)||1));e*=k;n*=k}
  else{e=near(right,[-f.width/2,f.width/2]);n=near(ahead,[-(f.behind||0)-.5,f.ahead])}
  const out=Math.hypot(e-right,n-ahead)
  // Farther than anyone walks in one step: something else took them away.
  if(out>15){h.left=true;return}
  if(out>1e-4){const [dx,dy]=cast.frame.way(e-right,n-ahead);chartMove(q,dx,dy)}
 }
 // The camera a section asks for. From above the picture never turns: the
 // body turns to where it walks instead.
 function film(q,{view}){
  if(!afoot())return
  if(afar(view))return
  q.third=view.from!=='eyes'
  if(q.third)q.walkDistance=view.distance??(view.from==='above'?11:4)
  if(view.tilt)q.tilt=-view.tilt*Math.PI/180
  if(view.from!=='above')return
  const want=Math.hypot(q.east,q.north)>.3?Math.atan2(q.east,q.north):hold.facing??q.yaw,gap=bend(want-(hold.facing??q.yaw))
  hold.facing=bend((hold.facing??q.yaw)+Math.max(-.2,Math.min(.2,gap)))
  q.walkOrbit=bend(q.yaw-hold.facing);q.orbitReturn=0
 }
 // ---- The season and the hour a game shows ---------------------------------
 // Only the picture: the world's own clock, gardens and saves keep the real
 // one. The light follows the hour (skyRules.show), which may be one
 // of the game's numbers, and the leaves and the snow follow the month.
 let shownHour=null
 const skyTimeOf=()=>typeof skyTime==='undefined'?null:skyTime
 function dawn(dt){
  const q=run?.game.world,sky=skyTimeOf()
  if(!q||q.month==null&&q.hour==null||run.over)return
  const hour=q.hour==null?12:run.value(q.hour)
  // Evening to morning goes on through the night, never back through the day.
  const gap=shownHour==null?0:((hour-shownHour)%24+24)%24
  shownHour=shownHour==null||dt>1e3?hour:gap>23.5?hour:shownHour+gap*(1-Math.exp(-dt*3))
  if(q.hour!=null&&typeof skyRules!=='undefined')skyRules.show(shownHour)
  if(q.month!=null)sky?.stage?.(Date.UTC(new Date(sky.utc).getUTCFullYear(),q.month-1,18)+(shownHour-(s.lon||0)*12/Math.PI)*3600000)
 }
 // ---- Plants of a game -----------------------------------------------------
 // A kind with a `plant` grows the real one, leaf by leaf, on the graphics
 // card (plants.js). It swells to its next size instead of jumping.
 let sprigs=[],sprigAt=-1
 // What a beam pulled out of a farm's field is drawn the same way.
 const sprouts=()=>{const fallen=typeof farmland==='undefined'?[]:farmland.uprooted?.()||[],grown=planted();return fallen.length?[...grown,...fallen]:grown}
 function planted(){
  const list=typeof plants==='undefined'?null:plants.kinds
  if(!list||!troupe.length&&!cast)return []
  const dt=s.time-sprigAt;if(dt>=0&&dt<.05)return sprigs
  sprigAt=s.time;sprigs=[]
  for(const c of casts())for(const a of c.actors){
   const q=a.def.plant;if(!q||a.gone){a.sprig=null;continue}
   const kind=list.findIndex(k=>k.name===q.of);if(kind<0)continue
   if(a.sprig?.of!==q.of)a.sprig={of:q.of,g:Math.min(.02,q.grown??1)}
   a.sprig.g+=((q.grown??1)-a.sprig.g)*(1-Math.exp(-Math.min(.2,Math.max(0,dt))*4))
   const [w,d]=q.rows||[1,1],gap=q.gap??.6,[f,r]=a.axes,z=a.p[2]-(a.def.fixed?0:a.def.hover||0)+(q.up||0)
   for(let i=0;i<w;i++)for(let j=0;j<d;j++){
    const u=(i-(w-1)/2)*gap,v=(j-(d-1)/2)*gap,n=(a.seed*7+i*31+j*57)%97/97
    sprigs.push({x:a.p[0]+f[0]*v+r[0]*u,y:a.p[1]+f[1]*v+r[1]*u,z,size:(q.size??1)*(.92+.16*n),turn:n*6.28,grown:a.sprig.g,kind,rank:n,droop:q.droop})
   }
  }
  return sprigs
 }
 // Where the graphics card doesn't draw plants, the engine does, in plainer
 // shapes (orchard::guests).
 let rooted=0
 function plantOut(m){
  const list=sprouts(),n=Math.min(320,list.length);if(!m.guestPlants||!n&&!rooted)return
  const row=new Float32Array(m.memory.buffer,m.guestPlants(),1+n*10);rooted=row[0]=n
  for(let i=0;i<n;i++){const g=list[i];row.set([g.x,g.y,g.z,g.size,g.turn,g.grown,g.kind,g.droop||0,g.x-Math.fround(g.x),g.y-Math.fround(g.y)],1+i*10)}
 }
 // ---- The hands ------------------------------------------------------------
 // An act may show the real tool at work. It only looks like it: what comes of
 // it is up to the rules.
 let gesture=null,taste=null
 const wieldings={hoe:c=>{c[248]=15;c[250]=-1},seeds:(c,q)=>{c[248]=15;c[250]=q.seed},tin:c=>{c[248]=3;c[250]=1},pick:null}
 function gesturing(a,o){
  if(o?.p){const [x,y]=alpine.local(s);if(hold?.view?.from==='above'&&Math.hypot(o.p[0]-x,o.p[1]-y)>.3)hold.facing=Math.atan2(o.p[0]-x,o.p[1]-y)}
  if(!a.tool)return
  if(a.tool==='eat'||a.tool==='sip'){taste={kind:a.tool,born:performance.now(),ms:a.tool==='eat'?2200:1850};return}
  if(a.tool==='pick'){gesture=null;if(o?.p){const p=[...o.p];globalThis.fieldcraft?.reachTo?.([p[0],p[1],p[2]+.3])}return}
  gesture={tool:a.tool,start:s.time,at:o?.p?[...o.p]:null,seed:Math.max(0,typeof cropList==='undefined'?0:cropList.findIndex(q=>q[0]===a.seed))}
 }
 function wield(c,m){
  if(!gesture||!run||run.over)return
  const t=s.time-gesture.start
  if(!(t>=0&&t<1.5)){gesture=null;return}
  c[180]=c[182]=0;c[249]=Math.min(1,t/.52);wieldings[gesture.tool]?.(c,gesture)
  if(c[248]===15)m.hoeLift?.(1,1)
  if(gesture.tool==='seeds'&&gesture.at&&c[249]<1){const [x,y]=alpine.local(s);m.seedAim?.(gesture.at[0]-x,gesture.at[1]-y,gesture.at[2]+.1)}
 }
 // A small picture of somebody's face, for the talk box.
 const faces=new Map()
 function faceOf(name){
  const look=run?.game.scene?.people?.[name],m=alpine.hydro(),key=JSON.stringify(look)
  if(!look||!m?.gearPortrait||!m.wearLook)return null
  if(!faces.has(key))try{
   m.wearLook(0,characters.lend(lookOf(look)))
   const at=m.gearPortrait(11,0,2.2,-.25),full=document.createElement('canvas'),small=document.createElement('canvas')
   full.width=480;full.height=600;small.width=small.height=192
   full.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(m.memory.buffer,at,480*600*4).slice(),480,600),0,0)
   small.getContext('2d').drawImage(full,110,10,260,260,0,0,192,192);faces.set(key,small.toDataURL())
  }catch(e){console.warn('Portrait',e);faces.set(key,null)}
  finally{characters.redress()}
  return faces.get(key)
 }
 // Which way the body looks, for whatever it does with its hands.
 const facingNow=()=>hold?.view?.from==='above'?hold.facing??s.yaw:s.yaw
 // ---- Sections, buttons, questions and the laws ------------------------------
 let told=0,gap=.3
 let counted='',fresh=0,laws=null,roused=false,cleared=false,merry=false,pulled=null,offers=[],waits=new Map()
 const screen=()=>globalThis.gameScreen
 // Everything a section may set, put in force. What it leaves out is the game's.
 function apply(){
  const own=run.here,given=[run.game,run.mode,own].map(q=>q?.physics).filter(Boolean)
  laws=given.length?Object.assign({},...given):null
  // What a load, a level or tired legs change is one of the game's numbers.
  if(laws){const r=run;for(const [k,v] of Object.entries(laws))if(typeof v==='string'&&v[0]==='$')Object.defineProperty(laws,k,{get:()=>r.value(v)})}
  if(laws&&globalThis.physicalBodies){pulled??=physicalBodies.pull;physicalBodies.pull=pulled*(laws.gravity??1)}
  if(hold){
   hold.controls=own.controls||hold.base
   const view=run.own('view')||null
   if(hold.view&&!view){s.third=hold.camera.third;s.walkDistance=hold.camera.far}
   hold.view=view;hold.yaw=s.yaw;globalThis.vantage?.zoom?.(view?.lens)
   if(!run.mode?.camera&&globalThis.vantage)vantage.sit(lensOf(view))
   if(afar(view)&&view.tilt!==undefined&&!run.mode?.camera)s.tilt=-view.tilt*Math.PI/180
  }
  offers=[];screen()?.dress({...run.game.cinema&&{bare:true},...run.own('screen'),use:!hold?.controls||!!hold.controls.use,jump:!hold?.controls||!!hold.controls.jump,walk:!hold?.controls||['side','forward','roam'].some(k=>hold.controls[k])})
 }
 function enter(){
  apply()
  if(run.here.intro)tell(run.here.intro,'',7000)
 }
 function ask(q){
  offers=[]
  if(screen())screen().ask(q.face?{...q,face:faceOf(q.face)}:q,i=>{const r=run;if(!r?.asking)return;carry(r.answer(i),{});cast?.settle();if(run===r)offer()})
 }
 // The things that can be done right here, as buttons. The nearest thing in
 // front that fits is meant, and up to four are offered.
 // E steps sideways, so the first button is Y. A game whose own words name E was
 // made before that, and there E stays the button it says it is.
 const saysE=new WeakMap(),oldWords=game=>{
  if(!saysE.has(game))saysE.set(game,/(^|\W)E(?!\w)/.test(JSON.stringify(game).replace(/\\n/g,' ')))
  return saysE.get(game)
 }
 const keyList=()=>[run&&oldWords(run.game)?'KeyE':'KeyY','KeyR','KeyF','KeyG'],buttons=()=>allows('jump')?[2,3,1,12]:[0,2,3,1]
 function offer(){
  offers=[]
  if(!run||run.over||run.asking||!penned())return screen()?.offer([])
  if(run.mode?.camera)return screen()?.offer(run.mode.camera.seats?[{name:'Change view',key:typeof pad!=='undefined'&&pad.using?pad.legend('X'):keyName(0)}]:[],reseat)
  const look=facingNow()
  // The buttons that stand on the screen come first, so their keys never change
  // with what is near.
  for(const a of controls())if(pressable(a)&&offers.length<4)offers.push({a:{id:a.kind},o:null,name:a.def.name,thing:a})
  if(mine(steered())){if(offers.length===4)offers.pop();offers.push({a:{id:'letgo'},go:()=>mounts.off(),name:'Let go'})}
  // Where a game takes the keys away, its boats are boarded by a button of their own.
  if(offers.length<4&&!steered()){const o=hosts(false).map(o=>({o,d:o.gap})).filter(q=>q.d<4||q.o.on).sort((a,b)=>a.d-b.d)[0]?.o;if(o)offers.push({a:{id:'steer'},go:()=>mounts.take(Object.assign(o,{kind:'actor'})),name:'Steer '+o.name})}
  for(const a of run.acts){
   if(offers.length===4)break
   const o=a.near?cast?.within([a.near].flat(),a.within??2,look,f=>run.all(a.when,f)):null
   if(a.near&&!o)continue
   offers.push({a,o,name:run.fill(a.name,o?cast.about(o):{})})
  }
  const ours=offers.map((q,i)=>i).filter(i=>!offers[i].thing)
  screen()?.offer(ours.map(i=>({name:offers[i].name,key:keyName(i)})),k=>perform(ours[k]))
 }
 const letters={0:'A',1:'B',2:'X',3:'Y',12:'↑'},keyName=i=>typeof pad!=='undefined'&&pad.using?pad.legend(letters[buttons()[i]]):keyList()[i].slice(3)
 // Which button lets go of the helm. Where a game has buttons of its own that
 // is not always the usual one.
 function offKey(){
  if(!penned()||!mine(steered()))return ''
  offer();const i=offers.findIndex(q=>q.a.id==='letgo')
  return i<0?'':keyName(i)
 }
 // From the player's hand, the way they look.
 function reachOut(){
  const a=facingNow(),lift=hold?.view?.from==='above'?0:-s.tilt,ray=[Math.sin(a)*Math.cos(lift),Math.cos(a)*Math.cos(lift),Math.sin(lift)]
  return {ray,p:cast?cast.you.p.map((n,j)=>n+ray[j]*.8+(j===2?.4:0)):[0,0,0]}
 }
 function perform(i){
  offer()
  const q=offers[i],now=cast?cast.clock:performance.now()/1000
  if(!q)return false
  if(q.thing){touchOn(q.thing);return true}
  if(now<(waits.get(q.a.id)??-1))return true
  waits.set(q.a.id,now+(q.a.wait??.25))
  const {ray,p}=reachOut()
  screen()?.press(offers.slice(0,i).filter(o=>!o.thing).length)
  if(q.go){q.go();if(run&&!run.over)offer();return true}
  gesturing(q.a,q.o)
  if(cast){heard('act',cast.about(q.o,{value:q.a.id,ray,at:q.o?[...q.o.p]:p}));cast?.settle()}
  else heard('act',{value:q.a.id,by:'player'})
  if(run&&!run.over)offer()
  return true
 }
 // The keyboard, the mouse and the controller all end up here.
 function key(code,again){
  const h=held()
  if(!h)return false
  if(run.asking)return code!=='Escape'&&!!screen()?.key(code)
  if(run.mode?.camera&&!globalThis.vantage?.opening&&(code===keyList()[0]||code==='KeyV')){if(!again)reseat();return true}
  if(h.view&&code==='KeyV')return true
  if(!penned()||!run.acts.length&&!controls().some(pressable)&&!offers.length)return false
  // Nobody jumps there, so the space bar is the first button.
  const i=code==='Space'&&h.controls&&!allows('jump')?0:keyList().indexOf(code)
  // Held down, a button that may repeat does.
  if(offers[i]?.thing){if(!again){perform(i);down(offers[i]?.thing,()=>keyed.has(code));keyed.add(code)}return true}
  return i>=0&&i<Math.max(1,offers.length)&&(again||perform(i),true)
 }
 const keyed=new Set(),down=(a,still)=>{if(a){a.down=true;a.still=still}}
 globalThis.addEventListener?.('keyup',e=>{keyed.delete(e.code);for(const a of cast?.actors||[])if(a.still&&!a.still())a.down=a.still=null})
 function padded(pressed,btn=pressed){
  if(!held())return false
  if(run.asking){
   const name={0:'Enter',12:'ArrowUp',13:'ArrowDown'},k=Object.keys(name).find(k=>pressed[k]);if(k)screen()?.key(name[k])
   return true
  }
  if(globalThis.vantage?.opening){if(pressed[0]||pressed[1])vantage.skip();return true}
  if(run.mode?.camera&&(pressed[2]||pressed[3])){reseat();return true}
  const i=pressed[7]&&offers[0]?.thing?0:buttons().findIndex(b=>pressed[b])
  for(const a of cast?.actors||[])if(a.padKey!=null&&!btn[a.padKey]){a.down=false;a.padKey=null}
  if(i>=0&&offers[i]){const a=offers[i].thing;perform(i);const b=pressed[7]&&!i?7:buttons()[i];if(a&&!a.gone){a.down=true;a.padKey=b}pressed[b]=false}
  return false
 }
 // The mouse holds the first button down as long as it is pressed.
 let clicked=false
 globalThis.addEventListener?.('pointerup',()=>{clicked=false;for(const a of cast?.actors||[])if(a.still&&!a.still())a.down=a.still=null})
 const primary=()=>{
  if(!held()||run.asking||!offers.length)return false
  const a=offers[0].thing,done=perform(0);if(a&&!a.gone){clicked=true;down(a,()=>clicked)}
  return done
 }
 // An open slope that climbs away from the player, looked for close by, so
 // that a field with ranks in it can be seen from its foot. `back` is how far
 // behind the start a camera hangs: a tree there would hide the whole game.
 function hillside(f,back=0){
  const m=alpine.hydro(),[x0,y0]=alpine.local(s),known=new Map(),flat=f.face==='flat',most=flat?420:280,reach=flat?40:Infinity,w=Math.min(reach,f.width/2||f.radius),far=Math.min(reach,f.ahead||f.radius)
  // A small flat field shows every stone and tree in it, so it is searched
  // stone by stone, also behind the player.
  const small=flat&&w<=24&&far<=24,cell=small?2.5:8,hop=small?11:28,rear=small&&f.radius?-far:6,lines=small?Array.from({length:2*Math.floor(w/cell)+1},(_,i)=>(i-Math.floor(w/cell))*cell):[-w,-w/2,0,w/2,w]
  const land=(x,y)=>{
   const i=Math.round((x-x0)/cell),j=Math.round((y-y0)/cell),k=i*1000+j
   if(known.has(k))return known.get(k)
   const u=x0+i*cell,v=y0+j*cell,z=m.elevation(u,v),q=[z,m.waterDepth?.(u,v)>.1||m.solidHit?.(u,v,z,small?2:flat?3:2.5,2)||flat&&m.guestFits&&!m.guestFits(0,u,v)||Math.abs(m.footing(u,v,z+60)-z)>(small?.2:.6)?1:0]
   known.set(k,q);return q
  }
  let best=null
  const ways=f.facing==null?Array.from({length:16},(_,t)=>s.yaw+t*Math.PI/8):[f.facing*Math.PI/180]
  for(let d=0;d<=most;d+=hop){
   for(let k=0,n=Math.max(1,Math.round(d/(small?hop/6:7)));k<n;k++){
    const a=2*Math.PI*k/n,x=x0+d*Math.sin(a),y=y0+d*Math.cos(a),[z,shut]=land(x,y)
    if(shut)continue
    for(const yaw of ways){
     const sn=Math.sin(yaw),cs=Math.cos(yaw)
     let blocked=0,cells=0,lean=0,hidden=0,sight=-9
     if(back)for(let g=2-back;g<6;g+=cell)for(const e of [-w,-w/2,0,w/2,w])blocked+=3*land(x+sn*g+cs*e,y+cs*g-sn*e)[1]
     for(let g=rear;g<=far;g+=cell){
      const mid=land(x+sn*g,y+cs*g)[0],rise=(mid+1.4-z-1.7)/g
      if(g>0){if(rise<sight-.01)hidden++;sight=Math.max(sight,(mid-z-1.7)/g)}
      for(const e of lines){const q=land(x+sn*g+cs*e,y+cs*g-sn*e);blocked+=q[1];cells++;if(e===lines.at(-1))lean+=Math.abs(q[0]-land(x+sn*g-cs*e,y+cs*g+sn*e)[0])/(2*w)}
     }
     const rows=Math.ceil((far+1-rear)/cell),top=land(x+sn*far,y+cs*far)[0]-z,slope=top/far
     const score=flat?1-9*Math.abs(slope)-(small?30:7)*blocked/cells-5*lean/rows-d/700:5*Math.min(slope,.3)-5*Math.max(0,slope-.45)-6*blocked/cells-2*lean/rows-4*hidden/rows-d/500
     if(!best||score>best.score)best={score,x,y,yaw,pitch:.1+Math.atan2(top*.6-1,far*.6),slope,blocked:blocked/cells,hidden,d}
    }
   }
   if(best&&best.score>(flat?.8:.55)-d/1000)break
  }
  games.site=best
  return best
 }
 // Where trees stand close together on ground that is easy to walk, looked for
 // around the player from near to far.
 function woods(){
  const m=alpine.hydro(),[x0,y0]=alpine.local(s);let best=null
  for(let r=0;r<=900;r+=60){
   for(let k=0,n=Math.max(1,Math.round(r/14));k<n;k++){
    const a=2*Math.PI*k/n,x=x0+r*Math.sin(a),y=y0+r*Math.cos(a);let trees=0,bad=0,low=Infinity,high=-Infinity
    for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
     const u=x+i*20,v=y+j*20,z=m.elevation(u,v)
     trees+=m.treeNear?.(u,v,4)?1:0;bad+=m.waterDepth?.(u,v)>.1?1:0;low=Math.min(low,z);high=Math.max(high,z)
    }
    const score=trees-.4*(high-low)-3*bad-r/150
    if(!best||score>best.score)best={score,x,y,yaw:s.yaw,pitch:0,trees,d:r}
   }
   if(best.score>30)break
  }
  // A few steps aside, so that nobody starts inside a trunk.
  for(let i=0;i<60;i++){
   const a=i*2.4,x=best.x+.7*i*Math.sin(a),y=best.y+.7*i*Math.cos(a),z=m.elevation(x,y)
   if(!m.treeNear?.(x,y,3)&&!m.solidHit?.(x,y,z,1,2)&&!(m.waterDepth?.(x,y)>.1)){best.x=x;best.y=y;break}
  }
  games.site=best;return best
 }
 const barred='Not during this game'
 // Keys that still work when a game holds the controls. The rest wait.
 const kept=/^(Key[WASDQEXCMV]|Arrow\w+|Shift(Left|Right)|Space|Escape|Tab|Enter|F\d+|Equal|Minus)$/
 const mutes=code=>penned()&&!kept.test(code)&&!(allows('tools')&&/^Digit/.test(code))&&!(code==='Digit0'&&mayFly()&&allows('jump'))
 const bars=action=>action==='wings'&&!s.riding&&!mayFly()?'Off in games':penned()&&!(action==='wings'&&allows('jump'))&&!['games','fix','sound','fps','view','options'].includes(action)?barred:''
 // The little that a game's actors need to know of the real world.
 const voices=new Map(),sea=[0,0,0,0,0]
 let motion=null
 const around={
  // What carries besides the things of the game itself: cars and trucks.
  carriers:()=>typeof buggy==='undefined'?[]:buggy.carriers?.()||[],
  // Some time later: the picture goes dark, and when it opens the sun stands
  // where it stood then and what the disaster left in the air is gone.
  cut(o,p,way){
   if(!globalThis.simWorld)return false
   const go=()=>{if(!run)return;globalThis.forces?.calm();globalThis.shockwave?.clear();skyTime.set(Date.parse(o.cut),1,false,true);if(p&&!run.mode?.camera){move(...p);s.yaw=Math.atan2(way[0],way[1]);s.tilt=0}}
   globalThis.vantage?.dark?vantage.dark(go,o.title,o.text):go();return true
  },
  board:embark,
  // The forces of nature (forces.js). `heading` is a compass course.
  strike:(o,[x,y])=>globalThis.forces?.call({...o,heading:o.heading==null?undefined:o.heading*Math.PI/180,clock:(from=>()=>told-from)(told)},x,y),
  // A sky that burns, or goes dark (sky-mood.js).
  sky:(...o)=>globalThis.skyMood?.to(...o),
  dim:(share,over,tint)=>globalThis.vantage?.dim(share,over,tint),
  // Fire in the town of the scene.
  burn:(share,over)=>globalThis.townsite?.burn(share,over),
  // The player's eyes. About as wide as the picture.
  view(){
   const [x,y]=alpine.local(s),lift=-s.tilt,c=Math.cos(lift),m=alpine.hydro()
   return {eye:[x,y,alpine.height(s)+(s.jump||0)+1.6],way:[Math.sin(s.yaw)*c,Math.cos(s.yaw)*c,Math.sin(lift)],cos:.68,clear(a,b){
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/3)
    for(let i=1;i<n;i++)if(m.elevation(...[0,1].map(k=>a[k]+(b[k]-a[k])*i/n))>a[2]+(b[2]-a[2])*i/n)return false
    return things.clear(a,b)
   }}
  },
  face(p){
   const [x,y]=alpine.local(s),e=p[0]-x,n=p[1]-y,z=p[2]-alpine.height(s)-(s.jump||0)-1.6
   s.yaw=Math.atan2(e,n);s.tilt=-Math.max(-1,Math.min(1,Math.atan2(z,Math.hypot(e,n)||.01)));if(hold)hold.yaw=s.yaw
  },
  sound:(name,p)=>globalThis.gameSounds?.play(name,p),
  // Only a storm that is near enough moves a game's things, or the wave of a
  // bomb, also when it came by since the last frame. The wide wind of
  // a hurricane takes only what says how hard it holds on.
  wind(p,r,grip){
   if(!globalThis.forces?.running.length)return null
   const wave=globalThis.shockwave?.passed(p[0],p[1],0,gap)
   if(wave)return wave
   const q=alpine.funnel
   if(!globalThis.shockwave?.active&&(q?Math.hypot(q[0]-p[0],q[1]-p[1])>90*q[3]:grip==null||s.eventStorm?.kind!==9))return null
   return alpine.flow(p[0],p[1],p[2]-r,{tall:2*r,dry:true})?.air||null
  },
  event:o=>globalThis.happenings?.add({...o,by:run?.game.name||''}),
  depth:(x,y)=>alpine.hydro().waterDepth?.(x,y)||0,
  slide:(x,y)=>globalThis.slides?.active?slides.over(x,y):null,
  date:()=>globalThis.worldClimate&&typeof skyTime!=='undefined'?{utc:skyTime.utc,hour:worldClimate.calendar(s).hour}:null,
  laws:()=>laws,blast(p,size){const wet=laws?.world!=='none'&&around.depth(p[0],p[1])>2;globalThis.gameBlasts?.add(p,size,wet?around.sea(...p)[0]:undefined)},
  floor(x,y,z){
   // Without the land, things rest on a level at the height of the start.
   if(laws?.world==='none')return cast?.frame.o[2]-.95||0
   const m=alpine.hydro();return physicalBodies.bed(m,x,y,m.footing(x,y,z+.3))
  },
  // The water at a place and how it runs, and the ground under it.
  sea(x,y,z){
   if(laws?.world==='none'){sea[4]=around.floor(x,y,z);sea[0]=sea[4];sea[1]=sea[2]=sea[3]=0;return sea}
   const m=alpine.hydro(),at=m.waterMotion(x,y,z);if(motion?.buffer!==m.memory.buffer||motion.byteOffset!==at)motion=new Float32Array(m.memory.buffer,at,4)
   for(let i=0;i<4;i++)sea[i]=motion[i]
   sea[4]=around.floor(x,y,z);return sea
  },
  // The wind that raises the waves under a hull.
  weather:(x,y,z)=>laws?.world==='none'?null:globalThis.breeze?.at(s,x,y,z),
  // How warm the air or the water is there. A game may say it for all of it.
  air([x,y,z]){
   const wet=laws?.world!=='none'&&(alpine.hydro().waterDepth?.(x,y)||0)>.4&&z<alpine.hydro().terrainLevel(x,y)+.2
   return {degrees:laws?.degrees??(laws?.world==='none'?15:globalThis.worldClimate?.at(x,y,z,.7,skyTime.utc).temperature??15),wet}
  },
  // Real fires near the player, gathered on squares of 8 m: [x, y, z, kW].
  fires([x,y]){
   const near=new Map()
   if(laws?.world!=='none')for(const f of globalThis.wildfire?.fires||[])for(const c of f.live){
    if(Math.abs(c.x-x)>150||Math.abs(c.y-y)>150)continue
    const k=Math.floor(c.x/8)+','+Math.floor(c.y/8),q=near.get(k)
    if(q)q[3]+=60;else near.set(k,[c.x,c.y,c.z??around.floor(c.x,c.y,1e4),60])
   }
   return near.values()
  },
  // The player's weight on whatever they stand on or steer.
  rider:a=>globalThis.decks?.on===a||steered()===a?80:0,
  // What a hull touches. Whatever is far lighter gives way.
  bumps(box,a){
   if(laws?.world&&laws.world!=='all')return []
   const h=physicalBodies.hull(box)
   return things.standing(h.x,h.y,h.reach).concat(things.around(h.x,h.y,h.reach,['item','actor','person','animal'])).filter(o=>!(o.mass<.05*a.kg)).map(o=>physicalBodies.touch(h,o,0)).filter(c=>c?.gap<0)
  },
  // Something of a game that breaks stands still for a moment, and the game goes on.
  broke(a,e){console.error('Part of a game broke: '+(a.def.name||a.kind),e)},
  gravity:()=>physicalBodies.gravity(),
  // Thrust close to the ground: loose dust flies off flat where there is no
  // air to stop it, and rolls out in a low bank everywhere else.
  wash(p,floor,force){
   if(laws?.world==='none')return
   if(noAir())globalThis.bootDust?.blow(p[0],p[1],floor,force,s.time)
   else globalThis.gameBlasts?.wash(p[0],p[1],floor,force,around.depth(p[0],p[1])>.1)
  },
  put:(x,y)=>{move(x,y);if(hold)s.yaw=hold.yaw},
  // things.js answers for trunks, rocks, vehicles, people and giants alike.
  sweep:(a,b,r)=>laws?.world&&laws.world!=='all'?null:things.sweep(a,b,r,['actor']),
  // An animal steps by the same rules as the wild ones: up a kerb, not a wall.
  walk([x0,y0,z0],x,y,r){
   if(laws?.world&&laws.world!=='all')return around.floor(x,y,z0)
   const m=alpine.hydro(),z=m.footing(x,y,z0+.85),w=Math.min(.9,r)
   return Math.abs(z-z0)>.8||m.ceiling?.(x,y,z)-z<.7||m.waterDepth?.(x,y)>1.2||m.solidStep?.(x0,y0,x,y,z,w)?null:z
  },
  fits(x,y,z,r){
   if(laws?.world==='none')return true
   const m=alpine.hydro(),w=Math.min(1.2,r)+.2
   return !(m.solidHit?.(x,y,z,w,1)||m.waterDepth?.(x,y)>.6||Math.abs(z-m.elevation(x,y))>.7||m.ceiling?.(x,y,z)-z<2||z-m.footing(x,y,z-1.2)>.3)
  },
  // Places the land has of its own, by what a game may `find`.
  sites:{water:(x,y,range)=>globalThis.ponds?.near(x,y,range)},
  // What the narrator asks of the wild: a real animal that fits the wish.
  // Friends would not see it, so in a shared world nature provides alone.
  seen:(x,y)=>!!alpine.hydro().guestSeen?.(x,y),
  animals:{
   // The wild ones have one place to gather a kind (wild-rules.js).
   rally(name,at){try{globalThis.wildRules.rally(name,at?{x:at[0],y:at[1]}:null);roused=true;return true}catch{return false}},
   able:()=>!(typeof room!=='undefined'&&room)&&!!alpine.hydro()?.guestPut,
   put(name,fits,x,y,roll){
    const m=alpine.hydro(),type=species.findIndex(n=>n.toLowerCase()===name.toLowerCase())
    if(type<0||!m.guestFits(type,x,y))return null
    for(let i=0;i<400;i++){
     const n=roll()*4294967296>>>0,[id,scale]=new Float64Array(m.memory.buffer,m.guestLook(type,n),2),traits={...animalTraits({id,type,scale}),species:species[type],type,id}
     if(!fits(traits))continue
     const slot=m.guestPut(type,n,x,y)
     return slot<0?null:{slot,id,traits}
    }
    return null
   },
   look(h){const m=alpine.hydro(),at=m.guestSpot(h.slot,h.id);if(!at)return null;const [alive,x,y]=new Float64Array(m.memory.buffer,at,3);return {alive:!!alive,p:[x,y,0]}},
   leave(h){alpine.hydro()?.guestLeave?.(h.slot,h.id)}
  },
  // A call from somewhere: fainter with distance, one voice a kind at a time.
  voice(a,notes){
   const now=performance.now();if(now-(voices.get(a.kind)||-1e9)<700)return
   const [x,y]=alpine.local(s),near=1/(1+Math.hypot(a.p[0]-x,a.p[1]-y)/12);if(near<.12)return
   voices.set(a.kind,now);notes.forEach((n,i)=>n&&ring(n,.32,.09*near,i*.16))
  },
  player(){const [x,y]=alpine.local(s);return {p:[x,y,alpine.height(s)+(s.jump||0)+.95],v:[s.east||0,s.north||0,0],yaw:s.yaw,air:s.jump||0,fall:-(s.jv||0),low:(s.crouch||0)>.3}},
  hand:()=>[...run?.asking||globalThis.vantage?.opening?[0,0]:own,s.yaw],
  rain(){const [x,y]=alpine.local(s);return globalThis.atmosphere?.rain?.(x,y)||0}
 }
 // Things that rules of the open world brought (directors.js). They rest,
 // unseen, while a game runs, so a game always has its field to itself.
 let troupe=[]
 const host=c=>{troupe.push(c)},dismiss=c=>{troupe=troupe.filter(o=>o.cast!==c)}
 // ---- What hums as it goes --------------------------------------------------
 const noAir=()=>typeof kind==='function'&&[1,3].includes(kind(s.body))
 // Whatever the player sits in or looks out of is heard from inside.
 function humming(){
  if(!globalThis.hums)return
  const quiet=paused||!audio||resting()||!run||run.over||typeof fxBus==='undefined'||!fxBus
  const list=quiet?[]:cast?.actors.filter(a=>a.def.hums&&!a.gone&&!a.holder&&!(a.def.hums==='rocket'&&a.trip?.over))||[]
  if(!list.length)return hums.running&&hums.step([],{})
  const eye=globalThis.vantage?.view,[x,y]=alpine.local(eye||s),on=eye&&(run.mode?.camera?.seats?.[seated]?.on||(run.mode?.camera?null:held()?.view?.on)),from=on&&cast.whereIs(on,true),floor=around.floor(x,y,1e4)
  const inside=a=>a.held.includes(cast.you)||aboard()===a||from===a
  hums.step(list.map(a=>({key:a.id,name:a.def.hums,p:a.p,v:a.v,loud:a.def.loud,inside:inside(a)})),{p:[x,y,eye?eye.anchor+eye.h:floor+(s.jump||0)+1.6],yaw:eye?.yaw??s.yaw,v:list.find(inside)?.v},{ac,out:fxBus,air:!noAir()})
 }
 const outdoors=()=>run&&!run.over?[]:troupe.map(o=>o.cast),casts=()=>cast?[cast,...outdoors()]:outdoors()
 // Lightning and rays, from one middle to the other, turned as they run.
 const beamRows=()=>casts().flatMap(c=>(c.beams||[]).concat(c.ropes||[]).map(b=>{
  const from=b.a.gone?b.from:(b.a.shown||b.a).p,to=b.o.gone?b.to:(b.o.shown||b.o).p,d=to.map((q,i)=>q-from[i]),l=Math.hypot(...d)||1,f=d.map(q=>q/l)
  const side=Math.hypot(f[0],f[1])>.01?[f[1],-f[0],0]:[1,0,0],k=Math.hypot(...side)
  return {kind:{id:20},p:from.map((q,i)=>q+d[i]/2),axes:[f,side.map(q=>q/k)],size:l/2+1,paint:b.color,style:1,more:[l/2,b.jagged?.05:.035,b.jagged?Math.min(.9,.05*l+.12):0,b.seed?b.seed+Math.floor((c.clock-b.born)*14):0]}
 }))
 // Moves the actors in step with the physics, so a pause stops them too.
 // A game that breaks is closed. It never takes the world down with it.
 function frame(dt){
  if(resting()||run?.asking)return humming()
  gap=Math.max(.3,Math.min(2,dt*1.5));if(!globalThis.effectStudio?.active)globalThis.vantage?.step(dt)
  if(!run||run.over)for(const o of [...troupe])o.advance(dt)
  dawn(dt)
  if(cast)try{if(!run.over){handle(dt);if(run&&!run.over)cast?.advance(dt);ridden(dt);wake()}}
  catch(e){console.error('Game stopped',e);stop();return notify('This game stopped because of a mistake in it','warning')}
  humming()
  for(const b of fallen){b.age+=dt;b.roll=Math.min(1.54,b.roll+b.spin*dt);b.spin+=9*dt}
  if(fallen[0]?.age>20)fallen.shift()
 }
 // Animals of a game that lost their life lie down for a moment, and leave
 // with the game. They are no part of the real wildlife.
 let fallen=[]
 function drop(a){
  if(a?.def.beast===undefined||a.cause!=='harm')return
  fallen.push({id:beastId(a),type:a.def.beast,name:a.def.name,scale:a.def.size,x:a.p[0],y:a.p[1],z:around.floor(...a.p),a:Math.atan2(a.axes[0][1],a.axes[0][0]),
   phase:a.gait||0,motion:0,color:0,resident:true,age:0,roll:.05,spin:1.5,side:a.id%2?1:-1})
  if(fallen.length>24)fallen.shift()
 }
 // What lies in the water leaves its mark there (waves.js).
 function wake(){
  if(globalThis.waves&&!globalThis.groundId)for(const c of casts())for(const a of c.actors){
   const b=a.body;if(!b||a.gone||a.holder||!(b.wet>.05)||b.small&&!a.def.steer)continue
   const o=afloat.outline(a);waves.stir('cast'+a.id,{x:o.x,y:o.y,yaw:b.yaw,long:b.L,wide:b.W,go:[a.v[0]-b.stream[0],a.v[1]-b.stream[1]]})
  }
 }
 const beastId=a=>0x70000000+a.seed%0xffff*256+a.id%256
 // The same rows that the zoo's animals use, for companions.js to publish.
 let gaitAt=0
 function populate(x,y,push,range=86){
  if(!troupe.length&&!cast)return
  const dt=Math.max(0,Math.min(.1,s.time-gaitAt));gaitAt=s.time
  for(const c of casts())if(c!==cast||!run.over)for(const a of c.actors){
   if(a.def.beast===undefined||a.gone||a.holder?.def.inside)continue
   const pace=a.holder?a.scramble||0:Math.min(1,Math.hypot(a.v[0],a.v[1])/4);a.pace=(a.pace||0)+(pace-(a.pace||0))*(1-Math.exp(-8*dt))
   a.gait=(a.gait??a.seed%7)+dt*(.24+a.pace*3.7)
   const soft=1-Math.exp(-3*dt);a.graze=(a.graze||0)+((a.want==='graze'?1:0)-(a.graze||0))*soft;a.doze=(a.doze||0)+((a.want==='rest'&&a.pace<.05?1:0)-(a.doze||0))*soft
   if(Math.hypot(a.p[0]-x,a.p[1]-y)>range)continue
   // On a ship it leans with the deck (Slope in companions.h), and staggers.
   const {p,axes}=a.shown||a,deck=v=>Math.round(2048*Math.asin(near(v,[-.47,.47])))+1024
   push({lean:a.holder?.def.aboard?-3-2048*deck(axes[0][2])-deck(axes[1][2]):0,id:beastId(a),type:a.def.beast,name:a.def.name,scale:a.def.size*(a.grown||1),x:p[0],y:p[1],z:p[2]-a.def.hover,a:Math.atan2(axes[0][1],axes[0][0]),
    phase:a.gait,motion:a.pace,graze:a.graze,doze:a.doze,color:0,resident:true,publicPen:true},-3)
  }
  for(const b of fallen)if(Math.hypot(b.x-x,b.y-y)<range)push({...b,glance:b.side*b.roll,graze:Math.min(1,b.roll*.69)},-5)
 }
 // The people of a game, for trail.js to publish among everybody else. One
 // that a storm carries off, or that lost its life, lies.
 let strideAt=0
 function people(x,y){
  const list=[],dt=Math.max(0,Math.min(.1,s.time-strideAt));strideAt=s.time
  for(const c of casts())for(const a of c.actors){
   if(a.def.person===undefined||a.gone||a.holder?.def.inside)continue
   const {p,axes}=a.shown||a,v=Math.hypot(a.v[0],a.v[1]),tall=a.def.size;a.pace=(a.pace||0)+(Math.min(1,v/2.45/tall)-(a.pace||0))*(1-Math.exp(-16*dt));a.steps=((a.steps||0)+dt*v*4.25/tall)%(2*Math.PI)
   a.flat=Math.max(0,Math.min(1.54,(a.flat||0)+(a.aloft?6:-2)*dt))
   if(Math.hypot(a.p[0]-x,a.p[1]-y)<300)list.push({look:a.def.person,x:p[0],y:p[1],z:p[2]-a.def.hover,a:Math.atan2(axes[0][1],axes[0][0]),phase:a.steps,gait:a.flat>.01?-a.flat:a.def.pose&&a.pace<.05?gameCheck.poses.indexOf(a.def.pose)+2:a.pace})
  }
  return list
 }
 // The sword reaches a game's actors when nothing real is nearer.
 function slash(from,way,far,wide){
  for(const c of casts()){const a=(c!==cast||!run.over)&&c.reach(from,way,far,wide);if(a){c.shot(a,way,6,1.4,'blade');return true}}
  return false
 }
 const looks={rock:8,crate:9,bolt:10,drone:11,camp:12,bell:13,walker:14,lantern:15}
 // What the lamps of a game's things light up, for camp.js: a street light, a
 // ship's deck, a lantern in a hand.
 function lights(x,y){
  const list=[]
  for(const c of casts())for(const a of c.actors){
   if(a.gone||!a.def.lamps||a.lamps===0||Math.hypot(a.p[0]-x,a.p[1]-y)>400)continue
   for(const q of a.def.lamps){const [u,v,z]=frames.world(a,q.slice(0,3).map(n=>n*(a.def.size||1)));if(Math.hypot(u-x,v-y)<70)list.push({x:u,y:v,z:z-1.67,light:q[3]*(a.lamps??1),still:true})}
  }
  return list
 }
 // Ropes of whatever is let down from its place on board.
 const ropes=()=>casts().flatMap(c=>c.actors.filter(a=>a.hang>.3&&a.holder&&!a.gone).flatMap(a=>{
  const {p,axes:[f,r]}=a.shown||a,b=afloat.box(a.def),l=a.hang/2
  return [b.back*.8,b.front*.8].map(n=>({kind:{id:18},p:p.map((q,i)=>q+f[i]*n+(i===2?l+b.top*.5:0)),axes:[f,r],size:l+1,paint:0xb9a57c,style:0,more:[.03,.03,l,1,.1,0]}))
 }))
 // The same rows that loose parts use, for the engine to draw.
 const rows3d=()=>(globalThis.townsite?.step(),beamRows()).concat(ropes(),casts().flatMap(c=>c.actors.filter(a=>(a.def.model||looks[a.def.look])&&!a.holder?.guest&&!a.holder?.def.inside).flatMap(a=>a.def.model?solidsOf(a,c.clock):({kind:{id:looks[a.def.look]},p:(a.shown||a).p,axes:(a.shown||a).axes,size:a.def.size?a.def.size*(a.grown||1):a.r,paint:a.lit>c.clock?0xffffff:a.def.paint||0,style:looks[a.def.look]>12?Math.floor((c.clock*.5+a.seed*.13)*64)%64:a.seed%64}))))
 // What an actor is made of: one that looks like an animal is flesh.
 const madeOf=def=>def.beast===undefined&&def.person===undefined?'stone':'flesh'
 // Every tool asks this, so it says what it met, like all kinds in things.js.
 function aimed(from,way,len){
  const hit=casts().map(c=>c.ray(from,way,len)).filter(Boolean).sort((a,b)=>a.d-b.d)[0]
  return hit&&Object.assign(hit,{name:hit.actor.def.name||'Thing',material:madeOf(hit.actor.def)})
 }
 const shot=(a,...hit)=>casts().find(c=>c.actors.includes(a))?.shot(a,...hit)
 // Outlines for things.js: each actor is a ball, as a short upright column.
 // One that floats or is steered has the box of its hull instead.
 const outlines=(x,y,r)=>casts().flatMap(c=>c===cast&&run.over?[]:c.actors).filter(a=>!a.gone&&!a.holder&&a.def.solid!==false&&!a.def.passes&&!a.def.carried&&Math.hypot(a.p[0]-x,a.p[1]-y)<r+a.r).map(a=>(
  {kind:'actor',id:a.id,actor:true,tags:a.tags,name:a.def.name,x:a.p[0],y:a.p[1],z:a.p[2]-a.r*.8,h:a.r*1.6,r:a.r*.9,mass:a.def.fixed?Infinity:a.kg,rides:a.rest?.of,velocity:[a.v[0],a.v[1]],strike(nx,ny,j){if(!a.def.fixed){a.v[0]+=nx*j/a.kg;a.v[1]+=ny*j/a.kg;a.asleep=false}},...a.body&&hullOf(a)}))
 const hullOf=a=>{const h=physicalBodies.hull(afloat.outline(a)),low=a.p[2]+a.body.box.keel;return {x:h.x,y:h.y,z:low,h:a.body.box.top-a.body.box.keel,r:a.def.aboard?a.body.W:Math.max(a.body.L,a.body.W),hull:h}}
 // ---- On board and at the helm ------------------------------------------------
 // Everything with floors of its own, for decks.js.
 const ships=()=>cast||troupe.length?casts().flatMap(c=>c.actors.filter(a=>a.def.aboard&&!a.gone&&!a.holder&&a.body)):[]
 const mine=a=>!!cast?.actors.includes(a),steered=()=>s.climb?.mount?.o?.actor||null
 // Whoever is on board or steers something of this game is still in it.
 const aboard=()=>!!cast&&(mine(steered())||mine(globalThis.decks?.on))
 // Whoever floats about after their boat was wrecked is, too.
 const seaworthy=()=>!!cast&&Object.values(cast.kinds||{}).some(d=>globalThis.afloat?.has(d))
 const captains=new Map()
 const seatOf=a=>{if(!captains.has(a.def))captains.set(a.def,decks.helm(a.def));return captains.get(a.def)}
 function hosts(any){
  const [x,y]=alpine.local(s),live=casts().filter(c=>c!==cast||!run?.over)
  return live.flatMap(c=>c.actors).filter(a=>a.def.steer&&!a.gone&&!a.holder&&a.body&&afloat.near(a,x,y,8)).map(a=>{
   const q=hullOf(a),on=globalThis.decks?.on===a,[f,l]=q.hull.local(x,y)
   return {id:a.id,actor:a,name:a.def.name||'Boat',x:q.x,y:q.y,z:q.z,h:q.h,r:q.r,hull:q.hull,reach:on?200:5+Math.max(a.body.L,a.body.W)-q.r,wet:true,steers:true,on,gap:Math.hypot(Math.max(0,Math.abs(f)-q.hull.length),Math.max(0,Math.abs(l)-q.hull.width))}
  }).concat(any?outlines(x,y,9).filter(o=>o.h>.46&&!o.hull).map(o=>({...o,reach:6,name:o.name||'Thing'})):[])
 }
 function seats(o){
  const a=o.actor
  if(!a?.def){const q=casts().flatMap(c=>c.actors).find(a=>a.id===o.id&&!a.gone&&!a.holder);return q?[{name:'On top',at:[q.p[0],q.p[1],q.p[2]+.8*q.r]}]:[]}
  if(a.gone||a.holder||!casts().some(c=>c.actors.includes(a)))return []
  return [{name:'Helm',at:frames.world(a,seatOf(a)),yaw:frames.course(a),stand:true}]
 }
 // Forward and back are the throttle, left and right the rudder. The view
 // turns with the bow, and looking around is free.
 function reins(o){
  const a=o.actor
  if(!a?.def?.steer)return null
  let yaw=frames.course(a)
  const inside=globalThis.decks?.on===a?decks.at.slice():null
  return {
   rise:0,words:{move:'steer',hammer:'',sweep:'',stomp:'',both:''},
   steer(dt,input){
    const c=casts().find(c=>c.actors.includes(a));if(!c||a.gone)return false
    const now=frames.course(a);s.yaw=bend(s.yaw+bend(now-yaw));yaw=now
    a.helm={forward:near(input.forward||0,[-1,1]),side:near(input.side||0,[-1,1]),until:c.clock+.4};a.asleep=false
    return true
   },
   strike(){},call(){},off(){a.helm=null},
   // Back to the place on board, or stand on its deck.
   perch(){if(!a.def.aboard||a.gone)return false;s.climb=null;decks.put(s,a,inside||seatOf(a));return true},
   speed:()=>Math.hypot(a.v[0],a.v[1]),
   lens(p,third,eye){
    const [x,y]=alpine.local(p)
    if(!third){const q=frames.world(a,seatOf(a));return [q[0]-x,q[1]-y,q[2]+1.72-eye]}
    const f=p.basis[2],b=a.body.box,top=frames.world(a,[(b.front+b.back)/2,(b.left+b.right)/2,b.top]),far=(6+1.15*(b.front-b.back)+.6*(b.top-b.keel))*near((s.walkDistance||3.75)/3.75,[.6,2.2])
    const u=top[0]-far*f[0],v=top[1]-far*f[1],z=Math.max(top[2]+.6+.1*far-far*f[2],around.floor(u,v,1e4)+1.2,(alpine.hydro().terrainLevel(u,v)||0)+1.2)
    return [u-x,v-y,z-eye]
   }
  }
 }
 // What a beam can hold of them: whatever has weight, somebody or something.
 // Nobody walks while they are off their feet (`tossed` in game-cast.js).
 const loose=(line,far)=>!cast||run?.over?[]:cast.actors.filter(a=>!a.gone&&!a.holder&&!a.guest&&!a.def.fixed&&(a.def.weight||a.def.floats!==undefined||a.def.steer||a.def.beast!==undefined||a.def.person!==undefined)&&things.beside(line,far,...a.p,a.r)).map(a=>(
  {key:a,name:a.def.name||'Thing',kg:a.kg,ball:[...a.p,a.r*.9],foot:a.p[2]-a.r,hold:()=>({kind:'actor',meets:true,alive:()=>!a.gone&&!a.holder&&!!cast?.actors.includes(a),
   at:()=>[...a.p],velocity:()=>[...a.v],pull:()=>physicalBodies.gravity()*(a.def.weight||1)*a.effects.gravity.gets,push(d){a.asleep=false;if(cast.legs(a))a.tossed=true;a.v=a.v.map((n,i)=>n+d[i])}})}))
 function tell(text,tone='',ms=5000){
  const hold=run?.game.cinema&&text?Math.max(ms,Math.min(9000,2800+text.length*52)):ms
  if(run?.game.cinema)globalThis.vantage?.say(text,tone,hold)
  said={text,tone,until:performance.now()+hold}
 }
 function deafen(){for(const off of ears)off();ears=[]}
 function finish(){
  // Whoever wins on board stays there. A world of its own has no place to go
  // back to, and where they began may be under water by now.
  deafen();if(!(globalThis.ownWorld&&aboard()))letGo();unset(true)
  const score=run.vars.score
  if(Number.isFinite(score))best.set(run.game.id,Math.max(best.get(run.game.id)??-Infinity,score))
  // What became of it all stays until the player has read it.
  shut=globalThis.ownWorld?Infinity:performance.now()+20000
  if(!run.game.cinema)chime(...run.over.tone==='good'?[660,880,1175]:[520,390])
  draw()
 }
 function stop(){
  keepLives();deafen();clearInterval(timer);timer=0;
  if(run&&(roused||run.game.wild||run.game.charisma!=null||run.game.world?.animals===false||landOf(run.game)))globalThis.wildRules?.reset()
  if(alters){alters=false;castBook.alter(null)}
  roused=false;unset();globalThis.worldContent?.lendMythical?.(false)
  fallen=[];floats=[];leads=[];hit=blow=null;if(hold)letGo();cast?.leave()
  if(run)globalThis.happenings?.clear(run.game.name)
  if(typeof characters!=='undefined')characters.giveBack?.()
  run=said=cast=null;shut=0;shown='';card.hidden=true
 }
 // The world's own laws, sky and screen come back.
 function unset(over=false){
  // The picture stays as it is under the words at the end.
  if(over){globalThis.vantage?.say('')}
  else{globalThis.vantage?.clear();globalThis.skyMood?.clear();globalThis.townsite?.close();globalThis.townsite?.clear([],[0,0]);globalThis.forces?.calm()}
  if(pulled!=null)physicalBodies.pull=pulled
  pulled=null
  if(cleared&&typeof skyRules!=='undefined')skyRules.set(s,'calm',false,true)
  shownHour=null;gesture=null;taste=null;sprigs=[]
  if(typeof characters!=='undefined')characters.dressUp?.(0)
  // The light, the clear head and the holiday come back at once.
  skyTimeOf()?.stage?.(null);if(typeof skyRules!=='undefined')skyRules.show?.(null)
  if(merry){festive=true;merry=false}
  globalThis.sward?.trim()
  globalThis.nerves?.clear()
  laws=null;cleared=false;offers=[];waits=new Map();over&&run.game.cinema?screen()?.offer([]):screen()?.clear();globalThis.gameDisplay?.clear();globalThis.gameBlasts?.clear()
 }
 const resting=()=>!started||paused||document.hidden
 function step(){
  if(!run)return
  // A game with things of its own has one clock, that of its things: `after`,
  // `beat`, `wait` and the time left stay together, also on a computer that is
  // too slow for the world to keep up.
  const now=performance.now(),real=Math.min(1,(now-then)/1000),dt=cast&&!run.over?cast.clock-ticked:real;then=now;ticked=cast?.clock??0
  veil()
  if(world()!==home)return stop()
  if(!run.over&&hold&&(hold.left||penned()&&!afoot()&&!aloft()&&!aboard()&&!(s.swim&&seaworthy())&&!held()?.view?.on)){hold.left=true;stop();return notify('You left the game')}
  if(run.over){
   told+=dt
   // Time spent behind a menu doesn't count as shown.
   if(resting()||getComputedStyle(card).visibility==='hidden')shut+=dt*1000
   else if(now>shut)return stop()
   return draw()
  }
  if(resting())return
  if(run.asking){display();return draw()}
  if(globalThis.vantage?.opening)return draw()
  told+=dt;signals.sample(dt);if(!run)return
  if(run.over)return
  for(const o of run.pass(dt))tell(o.text,o.tone,7000)
  if(run.over)return finish()
  if(cast)leads=cast.leads(run.guide,run.all,leads).map(t=>({...t,say:t.row.say,close:t.row.close,edge:t.row.edge,color:tones[t.row.tone||'']}))
  offer()
  const dread=run.own('nerves')
  if(dread){const n=Math.max(0,Math.min(1,run.value(dread.value)/run.value(dread.most)));globalThis.nerves?.set(n);if(n>.05)signals.report('mood',()=>({from:'game',danger:.95*n,seconds:1}))}
  if(document.pointerLockElement&&freeHand())document.exitPointerLock?.()
  const bars=run.own('screen')?.bars
  if(bars)screen()?.bars(bars.map(b=>({name:run.fill(b.name),part:run.value(b.value)/run.value(b.most),text:words(run.value(b.value)),color:b.color})))
  frameOf=card.getBoundingClientRect?.()||null
  display()
  // The last seconds can be heard.
  if(run.left>5)beeped=6
  else if(Math.ceil(run.left)<beeped){beeped=Math.ceil(run.left);chime(beeped>1?600:900)}
  if(run.left<=warned){
   tell(warned>10?'One minute left':'Ten seconds left','',3500);chime(740);warned=warned>10?10:-1
  }
  draw()
 }
 // Films, maps and open panels own the screen.
 function veil(){
  card.toggleAttribute('data-veiled',!!panel||!!globalThis.godMode?.active||document.body.classList.contains('questFilm')||!!globalThis.vantage?.opening||getComputedStyle($('hud')).visibility==='hidden')
 }
 function draw(){
  const over=run.over,note=over?(over.medal?over.medal+' medal. ':'')+over.text:said&&performance.now()<said.until?said.text:''
  const key=typeof pad!=='undefined'&&pad.using?pad.legend('LB + RB'):typeof mobileDisplay!=='undefined'&&mobileDisplay?'':'Tab'
  const hint=!key||over&&run.game.event?'':over?'Play again: '+key+' › Games':'Leave: '+key+' › Games'
  const next=run.next,lines=over?[]:[...run.lines,...next?[[next[0]+' at',words(next[1])]]:[]],tone=over?over.tone:note?said.tone:''
  // A quiet card leaves the picture alone until there is something new on it.
  // Touch keeps it, since the way out is on it.
  const quiet=!over&&key?run.own('screen')?.quiet:null
  if(lines.join()!==counted){counted=lines.join();fresh=performance.now()}
  if(note)fresh=performance.now()
  card.toggleAttribute('data-quiet',quiet!=null&&performance.now()-fresh>=1000*quiet)
  const stamp=[over?.title,run.clock(),lines.join(),note,tone,hint].join('|')
  if(stamp===shown)return
  shown=stamp
  card.hidden=false;card.dataset.state=over?'over':'play';card.dataset.tone=tone
  // Out of the way while playing: after the first words, how to leave is
  // only said again at the end. Touch keeps the button in sight.
  card.toggleAttribute('data-small',!over&&!!key&&!(note&&said.first))
  title.textContent=over?over.title:run.game.name
  time.textContent=over||run.left===Infinity?'':run.clock();time.dataset.low=String(!over&&run.left<=10)
  rows.replaceChildren(...lines.map(([name,text])=>{
   const box=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd')
   dt.textContent=name;dd.textContent=text;box.append(dt,dd);return box
  }))
  line.textContent=note;line.hidden=!note
  again.hidden=!over;leave.textContent=globalThis.ownWorld&&!run.game.event?'Back to your world':run.game.event?over?'More simulations':'Leave':over?'Close':'Leave game'
  foot.querySelector('span').textContent=hint
 }
 // What was played last can begin again, also after its card is gone. The
 // storm of a simulation, or of a game with a world of its own, has been over
 // the land, so that world is made anew, also when nothing got to begin.
 let last=null
 const page=()=>globalThis.voyage?.page||globalThis
 const apart=g=>!!g&&(!!g.event||!!globalThis.gameCheck?.ownWorld(g,g.cast&&castBook.get(g.cast)))
 const staged=()=>!!globalThis.ownWorld&&(!last||apart(find(last.id)))
 function replay(){
  if(staged())page().location.reload()
  else if(last)start(last.id,last.mode)
 }
 // What Start over would start, or nothing.
 function past(){
  const g=last&&find(last.id)
  return g?{name:g.name,mode:g.modes.find(m=>m.id===last.mode)?.name||''}:staged()?{name:globalThis.simWorld?'This simulation':'This game',mode:''}:null
 }
 const away=()=>{const sim=run?.game.event;stop();if(globalThis.ownWorld)page().location.assign(sim?'/simulations':globalThis.gamePortal?.home()||'/')}
 again.onclick=replay;leave.onclick=away
 // A choice made in Settings leaves the map, wheel or God mode underneath.
 const act=go=>()=>{if($('menu').open)leaveOverlay();menu(false);go()}
 // A temporary world is only for what happened there, so another game chosen
 // in it opens in the player's own world, or in a new one of its own.
 function choose(g,mode){
  if(globalThis.ownWorld&&apart(g))return moveOut(g,g.modes.find(m=>m.id===mode))
  const id=globalThis.ownWorld&&(gameList.includes(g)?g.id:globalThis.gamePortal?.idOf(g.id))
  if(id)page().location.assign((g.solo?'/':gamePortal.home())+'?game='+encodeURIComponent(id)+'&as='+encodeURIComponent(mode))
  else start(g.id,mode)
 }
 // From Settings the dial lies on top of that page, and Back returns to it.
 function open(inside=false){
  const playing=run&&!run.over,before=past()
  const tile=g=>{
   const why=blocked(g)
   return {name:g.name,note:why||(best.has(g.id)?'Best today '+best.get(g.id):made.includes(g)?(makers.has(g.id)?'By '+makers.get(g.id):'Made for you')+' · '+g.note:g.note),disabled:!!why,art:art(g.icon),examples:[],
    children:why?null:g.modes.map(m=>({name:m.name,note:m.note,art:art(g.icon),choose:act(()=>choose(g,m.id))}))}
  }
  if(!inside){menu(true);$('menu').close()}
  itemDial.show({title:'Games',detail:playing?run.game.name+(run.left<Infinity?' · '+run.clock()+' left':''):'Play in this world',exit:()=>{if(!inside)menu(false)},items:[
   ...playing?[{name:'Leave game',note:run.game.name,art:art('leave'),choose:act(away)}]:[],
   ...before?[{name:playing?'Start over':'Play again',note:before.name+(before.mode?' · '+before.mode:''),art:art('again'),choose:act(replay)}]:[],
   ...globalThis.gamePortal?[{name:'Games by players',note:'Find one that somebody made',art:art('portal'),choose:()=>gamePortal.open(inside)},
    {name:'Simulations',note:'Be there when it really happened',art:art('past'),choose:()=>gamePortal.events(inside)}]:[],
   ...globalThis.ownWorld&&globalThis.gamePortal&&(globalThis.simWorld||!playing)?[{name:'Back to your world',note:'Leaves this temporary world',art:art('leave'),choose:act(()=>page().location.assign(gamePortal.home()))}]:[],
   ...made.filter(g=>!g.event).map(tile),
   {name:'Built-in games',note:gameList.length+' to choose from',art:art('dash'),children:gameList.map(tile)},
   ...globalThis.builds?[builds.option()]:[],
   {name:flightWords+(flying?'On':'Off'),note:flying?'The suit flies in every game and simulation':'The suit stays on the ground in games and simulations',art:art('wings'),examples:[],choose:()=>{toggleFlight();open(inside)}}]})
 }
 // The same two things at the top of Settings.
 const pick=$('pickGame'),restart=$('restartGame'),status=$('gameStatus')
 function settings(){
  if(!restart)return
  const before=past(),playing=run&&!run.over
  restart.hidden=!before
  restart.textContent=playing||staged()?'Start over':'Play again'
  status.textContent=before?(playing?'Playing ':'Last played: ')+before.name+(before.mode?' · '+before.mode:''):'Choose something to play. You can start it over from here.'
 }
 if(pick)pick.onclick=()=>open(true)
 if(restart)restart.onclick=act(replay)
 settings()
 // ---- Drawn over the picture ------------------------------------------------
 const tones={good:'#a8ffd8',bad:'#ff9c8a','':'#ffe39a'}
 const {pill,pointer}=wayArrow
 function marks(p){
  if(p.vantage)return
  if(!run&&!troupe.some(o=>o.cast.actors.length)||typeof hidden!=='undefined'&&hidden||run&&card.hasAttribute('data-veiled')||!run&&(panel||globalThis.godMode?.active))return
  const now=performance.now(),{x,y,spot,turnTo}=wayArrow.sight(p)
  ctx.save();ctx.textAlign='center';ctx.font='600 '+12*dpr+'px system-ui'
  for(const c of outdoors())names(c,spot,x,y)
  if(run&&!run.over&&cast){names(cast,spot,x,y);aim(spot,now);wayArrow.draw(p,leads,frameOf)}
  if(run)feel(spot,turnTo,now)
  ctx.restore()
 }
 // A name and a distance over whatever the kind says is worth finding.
 function names(c,spot,x,y){
  for(const a of c.actors){
   const d=Math.hypot(a.p[0]-x,a.p[1]-y)
   if(!a.def.mark||a.holder||d<(a.def.markFrom??6))continue
   const at=spot(a.p,a.def.markUp??.8)
   if(!at)continue
   const color=a.def.markColor||'#ffe39a'
   const stock=a.def.shows?.map(k=>a.purse.count(k)+' '+c.named(k,a.purse.count(k))).join(', ')
   pill(a.def.mark+(stock?' · '+stock:'')+' · '+Math.round(d)+' m',at[0],at[1]-15*dpr,color)
   ctx.beginPath();ctx.moveTo(at[0]-4*dpr,at[1]-5*dpr);ctx.lineTo(at[0]+4*dpr,at[1]-5*dpr);ctx.lineTo(at[0],at[1]);ctx.fill()
  }
 }
 // What the first button would do something with.
 function aim(spot,now){
  const o=offers.find(q=>q.o)?.o,at=o&&!o.gone&&spot(o.p,o.r+.35)
  if(at)pointer(at[0],at[1]-(12+3*Math.sin(now/240))*dpr,Math.PI,7*dpr,'#fff')
 }
 // The card lies over the picture, so nothing is drawn where it would hide.
 const under=(u,v,room)=>wayArrow.under(frameOf,u,v,room)
 // Points, hits and blows of the last moment.
 function feel(spot,turnTo,now){
  globalThis.nerves?.draw(ctx,W,H,dpr)
  if(taste)drawTaste(now)
  floats=floats.filter(f=>now-f.born<f.ms)
  for(const f of floats){
   const k=(now-f.born)/f.ms,at=f.at?.length>2&&spot(f.at,1.2)||[W/2,f.big?H*(f.low?.31:.25):H*.42],size=(f.big?26:17+5*Math.min(3,(f.times||1)-1))*dpr*(1+.5*Math.max(0,1-k*8))
   ctx.globalAlpha=Math.min(1,3*(1-k));ctx.font='800 '+size+'px system-ui'
   const text=f.text+(f.times>1?'  ×'+f.times:''),v=under(at[0],at[1]-(f.big?0:46*dpr*k),f.big?size+30*dpr:size)
   ctx.lineWidth=4*dpr;ctx.lineJoin='round';ctx.strokeStyle='rgba(8,22,34,.75)';ctx.strokeText(text,at[0],v);ctx.fillStyle=tones[f.tone||''];ctx.fillText(text,at[0],v)
  }
  ctx.globalAlpha=1
  const chain=run.over?null:run.chain
  if(chain){
   const u=W/2+58*dpr,v=H/2+44*dpr
   ctx.font='800 '+18*dpr+'px system-ui';ctx.lineWidth=3*dpr;ctx.strokeStyle='rgba(8,22,34,.6)';ctx.beginPath();ctx.arc(u,v,19*dpr,0,7);ctx.stroke()
   ctx.strokeStyle='#ffe39a';ctx.beginPath();ctx.arc(u,v,19*dpr,-Math.PI/2,-Math.PI/2+2*Math.PI*chain.rest);ctx.stroke();ctx.fillStyle='#ffe39a';ctx.fillText('×'+chain.n,u,v+6*dpr)
  }
  if(hit){
   const k=(now-hit.born)/(hit.down?380:220)
   if(k>1)hit=null
   else{
    ctx.globalAlpha=1-k;ctx.strokeStyle=hit.down?tones.bad:'#fff';ctx.lineWidth=(hit.down?3:2)*dpr;ctx.beginPath()
    for(const [e,n] of [[1,1],[1,-1],[-1,1],[-1,-1]]){const a=(7+5*k)*dpr,b=a+(hit.down?9:6)*dpr;ctx.moveTo(W/2+e*a,H/2+n*a);ctx.lineTo(W/2+e*b,H/2+n*b)}
    ctx.stroke();ctx.globalAlpha=1
   }
  }
  if(blow){
   const k=(now-blow.born)/650
   if(k>1)blow=null
   else{
    const g=ctx.createRadialGradient(W/2,H/2,.32*Math.hypot(W,H),W/2,H/2,.56*Math.hypot(W,H));g.addColorStop(0,'rgba(255,60,40,0)');g.addColorStop(1,'rgba(255,60,40,'+.5*(1-k)+')')
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H)
    const a=turnTo(blow.at)-Math.PI/2;ctx.strokeStyle='rgba(255,110,90,'+(1-k)+')';ctx.lineWidth=7*dpr;ctx.lineCap='round';ctx.beginPath();ctx.arc(W/2,H/2,.2*Math.min(W,H),a-.4,a+.4);ctx.stroke()
   }
  }
 }
 // First-person animated eating and sipping foreground illustration (`tool:'eat'|'sip'`).
 function drawTaste(now){
  const k=(now-taste.born)/taste.ms
  if(k>=1){taste=null;return}
  const ease=t=>t<0?0:t>1?1:t*t*(3-2*t)
  const rise=ease(k/.24)*(1-ease((k-.74)/.26)),u=Math.min(W,H)*.0019
  ctx.save()
  if(taste.kind==='eat'){
   // Ceramic noodle bowl rising from lower-left with broth, steam, and red chopsticks lifting noodles.
   const bx=W*.44,by=H*(1.14-.32*rise),bw=152*u,bh=92*u,bite=Math.sin(Math.PI*ease((k-.16)/.62))
   // Soft steam wisps
   for(let i=0;i<3;i++){
    const st=(k*2.4+i*.33)%1,sx=bx+(i-1)*36*u+Math.sin(st*6+i)*14*u,sy=by-30*u-st*110*u
    ctx.strokeStyle='rgba(246,238,220,'+(0.28*rise*(1-st)*Math.sin(st*Math.PI))+')';ctx.lineWidth=6*u;ctx.lineCap='round'
    ctx.beginPath();ctx.moveTo(sx,sy+24*u);ctx.quadraticCurveTo(sx+12*u,sy+10*u,sx-8*u,sy-16*u);ctx.stroke()
   }
   // Bowl body
   const bg=ctx.createLinearGradient(bx-bw,by,bx+bw,by+bh);bg.addColorStop(0,'#e6dcc4');bg.addColorStop(.55,'#cbbda0');bg.addColorStop(1,'#8d7c63')
   ctx.fillStyle=bg;ctx.beginPath();ctx.ellipse(bx,by,bw,bh,0,0,Math.PI);ctx.closePath();ctx.fill()
   ctx.strokeStyle='#3f5c78';ctx.lineWidth=4*u;ctx.beginPath();ctx.ellipse(bx,by+12*u,bw*.96,bh*.62,0,.12,Math.PI-.12);ctx.stroke()
   // Rim & warm broth
   ctx.fillStyle='#ede4ce';ctx.beginPath();ctx.ellipse(bx,by,bw,bh*.34,0,0,Math.PI*2);ctx.fill()
   const soup=ctx.createRadialGradient(bx-20*u,by-4*u,10*u,bx,by,bw*.9);soup.addColorStop(0,'#c88e4b');soup.addColorStop(1,'#7d4f22')
   ctx.fillStyle=soup;ctx.beginPath();ctx.ellipse(bx,by+2*u,bw*.88,bh*.26,0,0,Math.PI*2);ctx.fill()
   // Green onion flecks on broth
   ctx.fillStyle='#638542'
   for(const [ox,oy] of [[-42,-3],[26,6],[-8,9],[54,-5]]){ctx.beginPath();ctx.ellipse(bx+ox*u,by+oy*u,10*u,4*u,.3,0,Math.PI*2);ctx.fill()}
   // Lifted noodles & red lacquer chopsticks rising smoothly toward viewer
   const ny=by-10*u-bite*118*u,nx=bx+16*u+bite*12*u
   if(bite>.03){
    ctx.strokeStyle='#ecd8a2';ctx.lineWidth=4.5*u;ctx.lineCap='round'
    for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(nx+i*7*u,ny);ctx.quadraticCurveTo(nx+i*10*u+Math.sin(k*14+i)*6*u,ny+42*u,bx+i*11*u,by+2*u);ctx.stroke()}
   }
   const tipX=nx-18*u,tipY=ny+2*u,buttX=W*.78,buttY=H*.92-bite*95*u
   ctx.strokeStyle='#8f2b21';ctx.lineWidth=7.5*u;ctx.lineCap='round'
   ctx.beginPath();ctx.moveTo(tipX,tipY);ctx.lineTo(buttX,buttY);ctx.stroke()
   ctx.beginPath();ctx.moveTo(tipX+8*u,tipY-11*u);ctx.lineTo(buttX+10*u,buttY-26*u);ctx.stroke()
  }else{
   // Celadon stoneware teacup rising and tilting for a warm sip of barley tea.
   const sip=Math.sin(Math.PI*ease((k-.22)/.52)),cx=W*.54,cy=H*(1.12-.36*rise)-sip*56*u,cw=68*u,ch=98*u
   ctx.translate(cx,cy);ctx.rotate(-.24*sip)
   for(let i=0;i<2;i++){
    const st=(k*2.1+i*.48)%1,sx=(i-.5)*26*u+Math.sin(st*5+i)*9*u,sy=-ch*.5-st*75*u
    ctx.strokeStyle='rgba(246,238,220,'+(0.25*rise*(1-st)*Math.sin(st*Math.PI))+')';ctx.lineWidth=5*u;ctx.lineCap='round'
    ctx.beginPath();ctx.moveTo(sx,sy+18*u);ctx.quadraticCurveTo(sx+9*u,sy+4*u,sx-6*u,sy-14*u);ctx.stroke()
   }
   const cg=ctx.createLinearGradient(-cw,0,cw,0);cg.addColorStop(0,'#4f6e64');cg.addColorStop(.42,'#709487');cg.addColorStop(1,'#3a524a')
   ctx.fillStyle=cg;ctx.beginPath();ctx.moveTo(-cw,-ch*.35);ctx.lineTo(-cw*.84,ch*.52);ctx.ellipse(0,ch*.52,cw*.84,cw*.24,0,Math.PI,0,true);ctx.lineTo(cw,-ch*.35);ctx.closePath();ctx.fill()
   ctx.fillStyle='#89ab9e';ctx.beginPath();ctx.ellipse(0,-ch*.35,cw,cw*.28,0,0,Math.PI*2);ctx.fill()
   ctx.fillStyle='#8a6732';ctx.beginPath();ctx.ellipse(0,-ch*.33,cw*.86,cw*.21,0,0,Math.PI*2);ctx.fill()
  }
  ctx.restore()
 }
 const button=$('openGames');if(button)button.onclick=()=>{menu(false);open()}
 return {lights,offKey,wield,plantOut,plants:sprouts,get centred(){return held()?.view?.from==='above'},get mayFly(){return mayFly()},around,ring,cased,host,dismiss,drop,open,settings,replay,start,stop,before,why,art,step,frame,people,reseat,keepLives,madeOf,allows,swing,rein,pen,mutes,bars,key,pad:padded,primary,perform,hands,get pointer(){return freeHand()},get smokers(){return casts().flatMap(c=>c.actors.filter(a=>a.def.smokes&&!a.gone&&!a.holder))},get laws(){return laws},get offers(){return offers.map(q=>({id:q.a.id,name:q.name,on:q.o?.kind}))},answer:i=>screen()?.choose(i),get penned(){return penned()},marks,get leads(){return leads},outlines,ships,hosts,seats,reins,get aboard(){return aboard()},loose,aimed,shot,slash,bring,populate,find,get made(){return made},get rows(){return rows3d()},get cast(){return cast},get trace(){return run?.trace||[]},list:gameList,get active(){return run&&{id:run.game.id,mode:run.mode?.id,vars:{...run.vars},left:run.left,over:run.over,section:run.part,asking:run.asking}}}
})()
