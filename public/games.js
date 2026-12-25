// Games on top of the world. The world runs by itself and reports what
// happened (signals.js). A game (game-list.js) is data that listens, counts
// and ends. It may bring its own actors (game-cast.js), which leave with it.
// Nothing here changes physics, terrain or a save, and with no game running
// nothing here runs.

// Plays one game. It knows nothing about the screen or the world, so the
// same rules can be tested, or run for somebody else, on their own.
// `act` carries out what a rule does to actors, `count` says how many are left.
const gameRun=(game,mode,{act,count,owns,now}={})=>{
 const scene=game.scene||{},vars={...game.vars,...mode?.set},tally=Object.entries(scene.tally||{}),mine=Object.entries(scene.mine||{})
 // What things do to each other, then what it is worth. Each sheet answers
 // on its own, so the goal can change while the world stays the same.
 const sheets=[scene.rules,game.rules,mode?.rules].filter(Boolean).map(rules=>rules.map(rule=>({rule,carry:0,ready:0})))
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
 // An amount is a number, a name to look up, or so much for each unit.
 const amount=(a,fact)=>typeof a==='object'?Math.round(Object.entries(a).reduce((sum,[k,each])=>sum+each*(fact[k]||0),0)):
  typeof a==='string'&&a[0]!=='$'?fact[a]||0:value(a)
 const clock=()=>{const t=Math.ceil(Math.max(0,left));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
 const words=n=>typeof n==='number'?String(Math.round(n)).replace('-','−'):n??''
 const fill=(text,fact={})=>text.replace(/\{(\w+)\}/g,(_,k)=>k==='left'?clock():words(fact[k]??vars[k]))
 const fields=rows=>rows.map(([name,text])=>[name,fill(text)])
 function finish(){
  recount()
  const row=[...mode?.results||[],...game.results||[]].find(r=>all(r.if,vars))||{title:'Game over',text:''}
  over={title:row.title,text:fill(row.text||''),tone:row.tone||'',medal:metals[earned()-1]||''}
 }
 function settle(){if(!over&&(left<=0||[...game.end||[],...mode?.end||[]].some(e=>all(e.if,vars))))finish()}
 const recount=()=>{if(count)for(const [k,tag] of tally)vars[k]=count(tag);if(owns)for(const [k,good] of mine)vars[k]=owns(good)}
 // Rules are tried in order. The first that fits answers, unless it lets
 // the ones below it look too. A meeting has two sides. Either may fit.
 function hear(name,fact){
  const said=[]
  if(over)return said
  const views=fact.flip?[fact,fact.flip]:[fact],fired=[],was=vars.score||0,had=earned()
  let bad=false
  sheets.forEach((sheet,page)=>{
   for(const [i,row] of sheet.entries()){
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
     if(rule.do&&act)act(rule.do,f,value)
     fired.push((['scene','game','mode'][scene.rules?page:page+1])+' '+(i+1))
    }
    if(!rule.more)break
   }
  })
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
  return said
 }
 const label=(tags,id)=>tags&&(tags[0]+(id>0?' '+id:''))
 function pass(seconds){
  if(over)return []
  elapsed+=seconds;left=Math.max(0,left-seconds);recount();settle()
  if(over||!nudge||elapsed-still<nudge.after)return []
  still=elapsed
  return [{text:fill(nudge.say[advice++%nudge.say.length]),tone:''}]
 }
 return {game,mode,vars,hear,pass,value,all,clock,trace,
  // Where to go now: the rows whose `if` holds, a mode's before the game's.
  get guide(){return [...mode?.guide||[],...game.guide||[]].filter(r=>all(r.if,vars))},
  get chain(){const rest=chain.until-hour();return link&&chain.n>1&&rest>0?{n:chain.n,rest:rest/link.seconds}:null},
  get next(){const i=earned();return i<medals.length?[metals[i],medals[i]]:null},
  get left(){return left},get elapsed(){return elapsed},get over(){return over},get lines(){return fields(mode?.show||game.show||[])},
  signals:[...new Set(sheets.flat().flatMap(r=>r.rule.on))]}
}

// The referee: connects one run to the world, the clock and the screen.
const games=globalThis.games=(()=>{
 const $=id=>document.getElementById(id),card=$('gameCard')
 const title=card.querySelector('strong'),time=card.querySelector('time'),rows=card.querySelector('dl'),line=card.querySelector('p')
 const foot=card.querySelector('footer'),again=$('gameAgain'),leave=$('gameLeave')
 const icons={
  hunt:'<path fill="none" stroke="#ffda84" stroke-width="3.4" stroke-linecap="round" d="M21 25Q8 22 7 5M8 14 2 10M12 20 14 10M27 25Q40 22 41 5M40 14 46 10M36 20 34 10"/><path fill="#b87549" d="M17 25H31L29 39 24 45 19 39Z"/><path fill="#fff1d2" d="M20 38H28L24 45Z"/><circle cx="20" cy="31" r="1.7" fill="#10293d"/><circle cx="28" cy="31" r="1.7" fill="#10293d"/>',
  dash:'<path fill="#8edcff" d="M4 40 18 12H30L44 40Z"/><path d="M24 15V20M24 25V30M24 34V40" stroke="#fff5db" stroke-width="3.4"/><path fill="#ff7a5c" d="M31 4V18H28V4ZM31 4H43L39 8 43 12H31Z"/>',
  camp:'<path fill="#4fd1a5" d="M6 38 24 10 42 38Z"/><path fill="#10293d" d="M24 22 31 38H17Z"/><path d="M24 10V3" stroke="#fff5db" stroke-width="3"/><path fill="#e2683f" d="M24 3H36L32 6 36 9H24Z"/>',
  storm:'<path fill="#a59a8c" d="M17 12 30 9 38 18 35 30 22 34 11 25Z"/><path fill="#7a6d62" d="M22 34 35 30 38 18 28 24Z"/><path fill="#c9bfb2" d="M6 36 12 33 16 38 11 43 5 41ZM36 36 42 34 45 40 39 44Z"/>',
  march:'<path fill="#e05fb0" d="M8 18A8 8 0 0 1 24 18V22H21V19H18V23H14V19H11V22H8Z"/><path fill="#45c9b0" d="M26 18A8 8 0 0 1 42 18V22H39V19H36V23H32V19H29V22H26Z"/><path fill="#8ec86a" d="M3 44Q22 26 45 34V44Z"/><path fill="#8edcff" d="M20 44V38H23V34H26V38H29V44Z"/>',
  market:'<path fill="#ff7a5c" d="M6 8H42L45 19H3Z"/><path fill="#fff5db" d="M13.500 19 15 8H24V19ZM33 8 34.500 19H24V8Z"/><path fill="#b87549" d="M7 21H41V42H7Z"/><circle cx="18" cy="31" r="5" fill="#ffc84c"/><circle cx="30" cy="31" r="5" fill="#ffc84c"/>',
  leave:'<path fill="#ff9c8a" d="M10 10H38V38H10Z"/>',
  again:'<path fill="none" stroke="#83f6c4" stroke-width="5" stroke-linecap="round" d="M37 15A16 16 0 1 0 40 27"/><path fill="#83f6c4" d="M42 5V19H28Z"/>'
 }
 const art=name=>()=>'<svg viewBox="0 0 48 48"><g stroke="#10293d" stroke-width="1.45" stroke-linejoin="round">'+(icons[name]||icons.dash)+'</g></svg>'
 // What the screen shows for a moment: points where they were won, a hit, a blow.
 let floats=[],hit=null,blow=null,leads=[],goal=0,beeped=0,frameOf=null
 let run=null,cast=null,ears=[],timer=0,then=0,warned=0,said=null,shut=0,home,shown=''
 const best=new Map()
 // Games that arrived as data (fix-desk.js), newest first. They are checked
 // again here, because this is where they run.
 let made=[]
 const find=id=>gameList.find(g=>g.id===id)||made.find(g=>g.id===id)
 function bring(list){
  const good=[]
  for(const g of list){
   const problems=gameCheck.check(g,species)
   if(problems.length)console.warn('A game was refused',problems)
   else if(!gameList.some(o=>o.id===g.id)&&!good.some(o=>o.id===g.id))good.push(g)
  }
  made=good
  return made.map(g=>g.id)
 }
 // A kind that looks like an animal gets that animal's size and feet.
 function cased(scene){
  const kinds={}
  for(const [k,d] of Object.entries(scene.kinds||{})){
   const t=looks[d.look]||!d.look?-1:gameCheck.find(species,d.look)
   if(t<0){kinds[k]=d;continue}
   const size=d.size??spawnLife.scale(t),r=d.r??Math.max(.35,.62*size)
   kinds[k]={bounce:.1,turn:14,kg:60*size**3,...d,beast:t,size,r,hover:d.hover??(gameCheck.flies(t)?1.4+.3*size:Math.max(.2,.62*size))}
  }
  return {...scene,kinds}
 }
 const blocked=g=>g.solo&&typeof room!=='undefined'&&room?'Solo play only':(s.body||0)!==(globalThis.groundId||0)||!s.walk?'Walk on Earth first':
  s.trip||s.homing?'Finish the current flight first':''
 const chime=(...notes)=>{if(typeof sound==='function')for(const n of notes)sound(n,.4,.035)}
 const world=()=>[typeof room==='undefined'?'':room||'',globalThis.worldVault?.current?.id||'',s.body||0].join('/')
 function start(id,modeId){
  const game=find(id),mode=game?.modes?.find(m=>m.id===modeId)||game?.modes?.[0]
  if(!game)return false
  const why=blocked(game)
  if(why){notify(why);return false}
  stop()
  const plan=narration(game,mode)
  if(plan.controls&&!afoot()){notify('Stand on the ground first');return false}
  settleIn(plan)
  const scene=(game.scene||game.narrator||mode.narrator)&&cased(game.scene||{});fallen=[]
  if(scene)cast=createCast(scene,around,heard,Math.random()*4294967296,plan)
  run=gameRun(game,mode,cast?{act:cast.act,count:cast.count,owns:cast.owns,now:()=>cast.clock}:{});home=world();warned=run.left>90?60:10
  ears=run.signals.map(name=>signals.on(name,fact=>{heard(name,cast?cast.outside(fact):fact);cast?.settle()}))
  for(const [kind,change] of Object.entries(game.wild||{}))globalThis.wildRules?.set(kind,change)
  if(game.charisma!=null)globalThis.wildRules?.charisma(game.charisma)
  cast?.begin(run)
  if(game.equip!=null&&trail.selected!==game.equip){if(hold)hold.tool=trail.selected;hold&&(hold.busy=true);trail.select(game.equip);hold&&(hold.busy=false)}
  floats=[];hit=blow=null;leads=[];goal=best.get(game.id)||0;beeped=6
  tell(game.intro,'',9000);said.first=true;chime(660,880)
  then=performance.now();if(!timer)timer=setInterval(step,200)
  draw();return true
 }
 function heard(name,fact){
  if(!run||run.over)return
  if(name==='ended')drop(fact.actors?.who)
  struck(name,fact)
  for(const o of run.hear(name,fact)){
   if(!o.text&&!o.sound){flash(o,fact);continue}
   if(o.sound){if(typeof sound==='function')sound(o.sound,.12,.03);continue}
   tell(o.text,o.tone);chime(o.tone==='bad'?220:o.tone==='good'?880:520)
  }
  if(run.over)finish()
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
 const held=()=>run&&!run.over?hold:null
 const near=(n,[a,b])=>Math.max(a,Math.min(b,n)),bend=n=>Math.atan2(Math.sin(n),Math.cos(n))
 const allows=what=>{const h=held();return !h?.controls||h.busy||!!h.controls[what]}
 // Only moving, aiming and shooting: no vehicles, building or travel.
 const penned=()=>{const h=held();return !!h?.controls&&!h.controls.roam}
 function settleIn({field,controls}){
  hold=null
  if(!field&&!controls)return
  const spot=field?.face==='uphill'&&hillside(field)
  hold={field,controls,back:spot?{lat:s.lat,lon:s.lon,yaw:s.yaw,tilt:s.tilt}:null}
  if(spot){move(spot.x,spot.y);s.yaw=spot.yaw;s.tilt=-spot.pitch}
  hold.yaw=s.yaw
 }
 function move(x,y){const [a,b]=alpine.local(s);chartMove(s,x-a,y-b);s.v=s.east=s.north=s.jump=s.jv=0;s.walkOrbit=s.orbitReturn=0}
 function letGo(){
  const h=hold;hold=null
  if(!h||world()!==home)return
  if(h.back&&!h.left){setGeo(s,h.back.lat,h.back.lon,h.back.yaw,0);s.tilt=h.back.tilt;s.v=s.east=s.north=s.jump=s.jv=0}
  if(h.tool!==undefined&&trail.selected!==h.tool)trail.select(h.tool)
 }
 // How far a turn may go. The mouse, a stick and a drag all ask.
 function swing(q,angle){
  const h=held()
  if(q!==s||!h?.controls||h.controls.turn===true)return angle
  const off=bend(q.yaw-h.yaw),limit=(h.controls.turn||[0,0]).map(n=>n*Math.PI/180)
  return near(off+angle,limit)-off
 }
 function rein(q,input){
  const c=held()?.controls
  if(q!==s||!c||c.roam)return input
  return {...input,side:c.side?input.side:0,forward:c.forward?input.forward:0,lift:0,vertical:0,boost:!!c.run&&input.boost,quick:!!c.run&&input.quick,superSprint:!!c.run&&input.superSprint,runBoost:!!c.run&&input.runBoost,fastDive:false}
 }
 // The edge of the field holds the player, like a rail and not like a wall.
 function pen(q){
  const h=held()
  if(q!==s||!h)return
  const t=h.controls?.tilt
  if(h.controls&&t!==true){const [a,b]=t||[0,0];q.tilt=near(q.tilt,[-b*Math.PI/180,-a*Math.PI/180])}
  if(!h.field||!cast)return
  const f=h.field,[x,y]=alpine.local(q),[right,ahead]=cast.frame.of([x,y]);let e=right,n=ahead
  if(f.radius){const k=Math.min(1,f.radius/(Math.hypot(right,ahead)||1));e*=k;n*=k}
  else{e=near(right,[-f.width/2,f.width/2]);n=near(ahead,[-(f.behind||0)-.5,f.ahead])}
  const out=Math.hypot(e-right,n-ahead)
  // Farther than anyone walks in one step: something else took them away.
  if(out>15){h.left=true;return}
  if(out>1e-4){const [dx,dy]=cast.frame.way(e-right,n-ahead);chartMove(q,dx,dy)}
 }
 // An open slope that climbs away from the player, looked for close by, so
 // that a field with ranks in it can be seen from its foot.
 function hillside(f){
  const m=alpine.hydro(),[x0,y0]=alpine.local(s),cell=8,known=new Map(),w=f.width/2||f.radius,far=f.ahead||f.radius
  const land=(x,y)=>{
   const i=Math.round((x-x0)/cell),j=Math.round((y-y0)/cell),k=i*1000+j
   if(known.has(k))return known.get(k)
   const u=x0+i*cell,v=y0+j*cell,z=m.elevation(u,v),q=[z,m.waterDepth?.(u,v)>.1||m.solidHit?.(u,v,z,2.5,1)||Math.abs(m.footing(u,v,z+60)-z)>.6?1:0]
   known.set(k,q);return q
  }
  let best=null
  for(let d=0;d<=280;d+=28){
   for(let k=0,n=Math.max(1,Math.round(d/7));k<n;k++){
    const a=2*Math.PI*k/n,x=x0+d*Math.sin(a),y=y0+d*Math.cos(a),[z,shut]=land(x,y)
    if(shut)continue
    for(let t=0;t<16;t++){
     const yaw=s.yaw+t*Math.PI/8,sn=Math.sin(yaw),cs=Math.cos(yaw)
     let blocked=0,cells=0,lean=0,hidden=0,sight=-9
     for(let g=6;g<=far;g+=cell){
      const mid=land(x+sn*g,y+cs*g)[0],rise=(mid+1.4-z-1.7)/g
      if(rise<sight-.01)hidden++
      sight=Math.max(sight,(mid-z-1.7)/g)
      for(const e of [-w,-w/2,0,w/2,w]){const q=land(x+sn*g+cs*e,y+cs*g-sn*e);blocked+=q[1];cells++;if(e===w)lean+=Math.abs(q[0]-land(x+sn*g-cs*e,y+cs*g+sn*e)[0])/(2*w)}
     }
     const rows=Math.ceil((far-5)/cell),top=land(x+sn*far,y+cs*far)[0]-z,slope=top/far
     const score=5*Math.min(slope,.3)-5*Math.max(0,slope-.45)-6*blocked/cells-2*lean/rows-4*hidden/rows-d/500
     if(!best||score>best.score)best={score,x,y,yaw,pitch:.1+Math.atan2(top*.6-1,far*.6),slope,blocked:blocked/cells,hidden,d}
    }
   }
   if(best&&best.score>.55-d/1000)break
  }
  games.site=best
  return best
 }
 const barred='Not during this game'
 // Keys that still work when a game holds the controls. The rest wait.
 const kept=/^(Key[WASDXCMV]|Arrow\w+|Shift(Left|Right)|Space|Escape|Tab|Enter|F\d+|Equal|Minus)$/
 const mutes=code=>penned()&&!kept.test(code)&&!(allows('tools')&&/^Digit/.test(code))
 const bars=action=>penned()&&!['games','fix','sound','fps','view','options'].includes(action)?barred:''
 // The little that a game's actors need to know of the real world.
 const around={
  floor(x,y,z){const m=alpine.hydro();return physicalBodies.bed(m,x,y,m.footing(x,y,z+.3))},
  gravity:()=>physicalBodies.gravity(),
  put:(x,y)=>{move(x,y);if(hold)s.yaw=hold.yaw},
  // things.js answers for trunks, rocks, vehicles, people and giants alike.
  sweep:(a,b,r)=>things.sweep(a,b,r,['actor']),
  // An animal steps by the same rules as the wild ones: up a kerb, not a wall.
  walk([x0,y0,z0],x,y,r){
   const m=alpine.hydro(),z=m.footing(x,y,z0+.85),w=Math.min(.9,r)
   return Math.abs(z-z0)>.8||m.ceiling?.(x,y,z)-z<.7||m.waterDepth?.(x,y)>1.2||m.solidStep?.(x0,y0,x,y,z,w)?null:z
  },
  fits(x,y,z,r){
   const m=alpine.hydro(),w=Math.min(1.2,r)+.2
   return !(m.solidHit?.(x,y,z,w,1)||m.waterDepth?.(x,y)>.6||Math.abs(z-m.elevation(x,y))>.7||m.ceiling?.(x,y,z)-z<2||z-m.footing(x,y,z-1.2)>.3)
  },
  // Places the land has of its own, by what a game may `find`.
  sites:{water:(x,y,range)=>globalThis.ponds?.near(x,y,range)},
  // What the narrator asks of the wild: a real animal that fits the wish.
  // Friends would not see it, so in a shared world nature provides alone.
  seen:(x,y)=>!!alpine.hydro().guestSeen?.(x,y),
  animals:{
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
  player(){const [x,y]=alpine.local(s);return {p:[x,y,alpine.height(s)+(s.jump||0)+.95],v:[s.east||0,s.north||0,0],yaw:s.yaw}}
 }
 // Moves the actors in step with the physics, so a pause stops them too.
 // A game that breaks is closed. It never takes the world down with it.
 function frame(dt){
  if(!cast||resting())return
  try{if(!run.over)cast.advance(dt)}
  catch(e){console.error('Game stopped',e);stop();return notify('This game stopped because of a mistake in it','warning')}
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
 const beastId=a=>0x70000000+a.seed%0xffff*256+a.id%256
 // The same rows that the zoo's animals use, for companions.js to publish.
 let gaitAt=0
 function populate(x,y,push,range=86){
  if(!cast)return
  const dt=Math.max(0,Math.min(.1,s.time-gaitAt));gaitAt=s.time
  if(!run.over)for(const a of cast.actors){
   if(a.def.beast===undefined||a.gone)continue
   const pace=Math.min(1,Math.hypot(a.v[0],a.v[1])/4);a.pace=(a.pace||0)+(pace-(a.pace||0))*(1-Math.exp(-8*dt))
   a.gait=(a.gait??a.seed%7)+dt*(.24+a.pace*3.7)
   if(Math.hypot(a.p[0]-x,a.p[1]-y)>range)continue
   push({id:beastId(a),type:a.def.beast,name:a.def.name,scale:a.def.size,x:a.p[0],y:a.p[1],z:a.p[2]-a.def.hover,a:Math.atan2(a.axes[0][1],a.axes[0][0]),
    phase:a.gait,motion:a.pace,color:0,resident:true,publicPen:true},-3)
  }
  for(const b of fallen)if(Math.hypot(b.x-x,b.y-y)<range)push({...b,glance:b.side*b.roll,graze:Math.min(1,b.roll*.69)},-5)
 }
 // The sword reaches a game's actors when nothing real is nearer.
 function slash(from,way,far,wide){
  const a=!run?.over&&cast?.reach(from,way,far,wide)
  if(a)cast.shot(a,way,6,1.4,'blade')
  return !!a
 }
 const looks={rock:8,crate:9,bolt:10,drone:11,camp:12,bell:13,walker:14,lantern:15}
 // The same rows that loose parts use, for the engine to draw.
 const rows3d=()=>cast?cast.actors.filter(a=>looks[a.def.look]&&!a.holder?.guest).map(a=>({kind:{id:looks[a.def.look]},p:a.p,axes:a.axes,size:a.def.size??a.r,paint:a.lit>cast.clock?0xffffff:a.def.paint||0,style:looks[a.def.look]>12?Math.floor((cast.clock*.5+a.seed*.13)*64)%64:a.seed%64})):[]
 // What an actor is made of: one that looks like an animal is flesh.
 const madeOf=def=>def.beast===undefined?'stone':'flesh'
 // Every tool asks this, so it says what it met, like all kinds in things.js.
 function aimed(from,way,len){
  const hit=cast?.ray(from,way,len)
  return hit&&Object.assign(hit,{name:hit.actor.def.name||'Thing',material:madeOf(hit.actor.def)})
 }
 const shot=(...hit)=>cast?.shot(...hit)
 // Outlines for things.js: each actor is a ball, as a short upright column.
 const outlines=(x,y,r)=>!cast||run?.over?[]:cast.actors.filter(a=>!a.gone&&!a.holder&&a.def.solid!==false&&!a.def.passes&&!a.def.carried&&Math.hypot(a.p[0]-x,a.p[1]-y)<r+a.r).map(a=>(
  {kind:'actor',id:a.id,actor:true,tags:a.tags,name:a.def.name,x:a.p[0],y:a.p[1],z:a.p[2]-a.r*.8,h:a.r*1.6,r:a.r*.9,mass:a.def.fixed?Infinity:a.kg,velocity:[a.v[0],a.v[1]],strike(nx,ny,j){if(!a.def.fixed){a.v[0]+=nx*j/a.kg;a.v[1]+=ny*j/a.kg;a.asleep=false}}}))
 // What a beam can hold of them: whatever has weight and no will of its own.
 const loose=(line,far)=>!cast||run?.over?[]:cast.actors.filter(a=>!a.gone&&!a.holder&&!a.guest&&!a.def.fixed&&!a.mind&&a.def.weight&&a.def.beast===undefined&&things.beside(line,far,...a.p,a.r)).map(a=>(
  {key:a,name:a.def.name||'Thing',kg:a.kg,ball:[...a.p,a.r*.9],foot:a.p[2]-a.r,hold:()=>({kind:'actor',meets:true,alive:()=>!a.gone&&!a.holder&&!!cast?.actors.includes(a),
   at:()=>[...a.p],velocity:()=>[...a.v],pull:()=>physicalBodies.gravity()*a.def.weight,push(d){a.asleep=false;a.v=a.v.map((n,i)=>n+d[i])}})}))
 function tell(text,tone='',ms=5000){said={text,tone,until:performance.now()+ms}}
 function deafen(){for(const off of ears)off();ears=[]}
 function finish(){
  deafen();letGo()
  const score=run.vars.score
  if(Number.isFinite(score))best.set(run.game.id,Math.max(best.get(run.game.id)??-Infinity,score))
  shut=performance.now()+20000
  chime(...run.over.tone==='good'?[660,880,1175]:[520,390])
  draw()
 }
 function stop(){
  deafen();clearInterval(timer);timer=0;
  if(run&&(run.game.wild||run.game.charisma!=null))globalThis.wildRules?.reset()
  fallen=[];floats=[];leads=[];hit=blow=null;if(hold)letGo();cast?.leave()
  run=said=cast=null;shut=0;shown='';card.hidden=true
 }
 const resting=()=>!started||paused||document.hidden
 function step(){
  if(!run)return
  const now=performance.now(),dt=Math.min(1,(now-then)/1000);then=now
  veil()
  if(world()!==home)return stop()
  if(!run.over&&hold&&(hold.left||penned()&&!afoot())){hold.left=true;stop();return notify('You left the game')}
  if(run.over){
   // Time spent behind a menu doesn't count as shown.
   if(resting()||getComputedStyle(card).visibility==='hidden')shut+=dt*1000
   else if(now>shut)return stop()
   return draw()
  }
  if(resting())return
  signals.sample(dt);if(!run)return
  if(run.over)return
  for(const o of run.pass(dt))tell(o.text,o.tone,7000)
  if(run.over)return finish()
  if(cast)leads=cast.leads(run.guide,run.all,leads)
  frameOf=card.getBoundingClientRect?.()||null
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
  card.toggleAttribute('data-veiled',!!panel||!!globalThis.godMode?.active||document.body.classList.contains('questFilm')||getComputedStyle($('hud')).visibility==='hidden')
 }
 function draw(){
  const over=run.over,note=over?(over.medal?over.medal+' medal. ':'')+over.text:said&&performance.now()<said.until?said.text:''
  const key=typeof pad!=='undefined'&&pad.using?pad.legend('LB + RB'):typeof mobileDisplay!=='undefined'&&mobileDisplay?'':'Tab'
  const hint=!key?'':over?'Play again: '+key+' › Games':'Leave: '+key+' › Games'
  const next=run.next,lines=over?[]:[...run.lines,...next?[[next[0]+' at',words(next[1])]]:[]],tone=over?over.tone:note?said.tone:''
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
  again.hidden=!over;leave.textContent=over?'Close':'Leave game'
  foot.querySelector('span').textContent=hint
 }
 const replay=()=>{if(run)start(run.game.id,run.mode?.id)}
 again.onclick=replay;leave.onclick=stop
 function open(){
  const act=go=>()=>{menu(false);go()}
  const playing=run&&!run.over
  menu(true);$('menu').close()
  itemDial.show({title:'Games',detail:playing?run.game.name+' · '+run.clock()+' left':'Play in this world',exit:()=>menu(false),items:[
   ...playing?[{name:'Leave game',note:run.game.name,art:art('leave'),choose:act(stop)}]:[],
   ...run?[{name:playing?'Start over':'Play again',note:run.game.name+(run.mode?' · '+run.mode.name:''),art:art('again'),choose:act(replay)}]:[],
   ...[...made,...gameList].map(g=>{
    const why=blocked(g)
    return {name:g.name,note:why||(best.has(g.id)?'Best today '+best.get(g.id):made.includes(g)?'Made for you · '+g.note:g.note),disabled:!!why,art:art(g.icon),examples:[],
     children:why?null:g.modes.map(m=>({name:m.name,note:m.note,art:art(g.icon),choose:act(()=>start(g.id,m.id))}))}
   })]})
 }
 // ---- Drawn over the picture ------------------------------------------------
 const tones={good:'#a8ffd8',bad:'#ff9c8a','':'#ffe39a'}
 function pill(text,x,y,color){
  const w=ctx.measureText(text).width/2+7*dpr
  ctx.fillStyle='rgba(8,22,34,.62)';ctx.beginPath();ctx.roundRect(x-w,y-10*dpr,2*w,20*dpr,9*dpr);ctx.fill()
  ctx.fillStyle=color;ctx.fillText(text,x,y+4*dpr)
 }
 // A pointer whose tip looks along `turn`: 0 is up, a quarter turn is right.
 function pointer(x,y,turn,size,color){
  ctx.save();ctx.translate(x,y);ctx.rotate(turn)
  ctx.beginPath();ctx.moveTo(0,-size);ctx.lineTo(size*.78,size*.72);ctx.lineTo(0,size*.3);ctx.lineTo(-size*.78,size*.72);ctx.closePath()
  ctx.lineJoin='round';ctx.lineWidth=size*.34;ctx.strokeStyle='rgba(8,22,34,.8)';ctx.stroke();ctx.fillStyle=color;ctx.fill();ctx.restore()
 }
 function marks(p){
  if(!run||typeof hidden!=='undefined'&&hidden||card.hasAttribute('data-veiled'))return
  const now=performance.now(),[x,y]=alpine.local(s),eye=alpine.height(p)+p.h
  const spot=(q,up=0)=>{const at=pointInView(p,q[0]-x,q[1]-y,q[2]+up-eye);return at&&at[0]>=0&&at[0]<=W&&at[1]>=0&&at[1]<=H?at:null}
  // Which way something is from where the player looks, 0 ahead.
  const [rx,ry]=p.basis[0],turnTo=q=>{const e=q[0]-x,n=q[1]-y;return Math.atan2(e*rx+n*ry,n*rx-e*ry)}
  ctx.save();ctx.textAlign='center';ctx.font='600 '+12*dpr+'px system-ui'
  if(!run.over&&cast){names(spot,x,y);lead(spot,turnTo,x,y,now)}
  feel(spot,turnTo,now)
  ctx.restore()
 }
 // A name and a distance over whatever the kind says is worth finding.
 function names(spot,x,y){
  for(const a of cast.actors){
   const d=Math.hypot(a.p[0]-x,a.p[1]-y)
   if(!a.def.mark||a.holder||d<(a.def.markFrom??6))continue
   const at=spot(a.p,a.def.markUp??.8)
   if(!at)continue
   const color=a.def.markColor||'#ffe39a'
   const stock=a.def.shows?.map(k=>a.purse.count(k)+' '+cast.named(k,a.purse.count(k))).join(', ')
   pill(a.def.mark+(stock?' · '+stock:'')+' · '+Math.round(d)+' m',at[0],at[1]-15*dpr,color)
   ctx.beginPath();ctx.moveTo(at[0]-4*dpr,at[1]-5*dpr);ctx.lineTo(at[0]+4*dpr,at[1]-5*dpr);ctx.lineTo(at[0],at[1]);ctx.fill()
  }
 }
 // The card lies over the picture, so nothing is drawn where it would hide.
 const under=(u,v,room)=>frameOf&&u>(frameOf.left-60)*dpr&&u<(frameOf.right+60)*dpr?Math.max(v,frameOf.bottom*dpr+room):v
 // Where to go: over the thing itself while it is in view, else an arrow
 // beside the middle of the picture that says which way to turn.
 function lead(spot,turnTo,x,y,now){
  const ring=.27*Math.min(W,H)
  for(const t of leads){
   const q=t.at(),d=q&&Math.hypot(q[0]-x,q[1]-y)
   if(!q||d<(t.row.close??5))continue
   const color=t.row.tone?tones[t.row.tone]:tones[''],text=(t.row.say?t.row.say+' · ':'')+Math.round(d)+' m',at=spot(q,t.up)
   if(at){
    if(t.row.edge)continue
    const hop=Math.abs(Math.sin(now/330))*5*dpr,top=under(at[0],Math.max(at[1]-(t.named?24*dpr:0),64*dpr),54*dpr)
    // Something with a name over it already only needs what to do there.
    if(!t.named)pill(text,at[0],top-36*dpr-hop,color)
    else if(t.row.say&&t.row.say!==t.named)pill(t.row.say,at[0],top-36*dpr-hop,color)
    pointer(at[0],top-13*dpr-hop,Math.PI,9*dpr,color);continue
   }
   // It swings to a new heading instead of jumping.
   const want=turnTo(q);t.turn??=want;t.turn+=Math.atan2(Math.sin(want-t.turn),Math.cos(want-t.turn))*.25
   const e=Math.sin(t.turn),n=-Math.cos(t.turn),size=(t.row.edge?10:15)*dpr*(1+.08*Math.sin(now/(d<40?90:200)))
   // Nothing to aim at through a sight: only the big arrow stays.
   if(t.row.edge&&s.scoped)continue
   const u=W/2+e*ring*1.25;let v=under(u,H/2+n*ring,46*dpr)
   if(n<0&&Math.hypot(u-W/2,v-H/2)<44*dpr)v=H/2+ring*.8
   pointer(u,v,t.turn,size,color)
   if(!t.row.edge)pill(text,u+e*(24*dpr+ctx.measureText(text).width/2),v+n*30*dpr,color)
  }
 }
 // Points, hits and blows of the last moment.
 function feel(spot,turnTo,now){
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
 const button=$('openGames');if(button)button.onclick=()=>{menu(false);open()}
 return {open,start,stop,step,frame,madeOf,allows,swing,rein,pen,mutes,bars,get penned(){return penned()},marks,get leads(){return leads},outlines,loose,aimed,shot,slash,bring,populate,find,get made(){return made},get rows(){return rows3d()},get cast(){return cast},get trace(){return run?.trace||[]},list:gameList,get active(){return run&&{id:run.game.id,mode:run.mode?.id,vars:{...run.vars},left:run.left,over:run.over}}}
})()
