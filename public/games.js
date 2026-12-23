// Games on top of the world. The world runs by itself and reports what
// happened (signals.js). A game (game-list.js) is data that listens, counts
// and ends. Nothing here changes physics, terrain, animals or a save, and
// with no game running nothing here runs.

// Plays one game. It knows nothing about the screen or the world, so the
// same rules can be tested, or run for somebody else, on their own.
const gameRun=(game,mode)=>{
 const vars={...game.vars,...mode?.set},carry=game.rules.map(()=>0)
 const value=v=>typeof v==='string'&&v[0]==='$'?vars[v.slice(1)]:v
 const total=60*value(game.minutes??0)
 let left=total||Infinity,elapsed=0,over=null
 // A condition is a value, a list of allowed values, or limits.
 function fits(test,v){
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
  const row=(game.results||[]).find(r=>all(r.if,vars))||{title:'Game over',text:''}
  over={title:row.title,text:fill(row.text||''),tone:row.tone||''}
 }
 function settle(){if(!over&&(left<=0||(game.end||[]).some(e=>all(e.if,vars))))finish()}
 // Rules are tried in order. The first that fits answers, unless it lets
 // the ones below it look too.
 function hear(name,fact){
  const said=[]
  if(over)return said
  for(const [i,rule] of game.rules.entries()){
   if(rule.on!==name||!all(rule.if,vars)||!all(rule.when,fact))continue
   let times=1
   if(rule.every){
    const [unit,size]=Object.entries(rule.every)[0]
    carry[i]+=fact[unit]||0
    times=Math.floor(carry[i]/size+1e-9);carry[i]-=times*size
   }
   if(times){
    const before=vars.score||0
    for(const [k,a] of Object.entries(rule.add||{}))vars[k]=(vars[k]||0)+times*amount(a,fact)
    for(const [k,a] of Object.entries(rule.set||{}))vars[k]=amount(a,fact)
    for(const [k,a] of Object.entries(rule.max||{}))vars[k]=Math.max(vars[k]||0,amount(a,fact))
    const n=(vars.score||0)-before
    if(rule.say)said.push({text:fill(rule.say,{...fact,gain:(n>0?'+':'')+words(n)}),tone:rule.tone||''})
   }
   if(!rule.more)break
  }
  settle()
  return said
 }
 function pass(seconds){
  if(over)return
  elapsed+=seconds;left=Math.max(0,left-seconds);settle()
 }
 return {game,mode,vars,hear,pass,clock,get left(){return left},get elapsed(){return elapsed},get over(){return over},get lines(){return fields(game.show||[])},
  signals:[...new Set(game.rules.map(r=>r.on))]}
}

// The referee: connects one run to the world, the clock and the screen.
const games=globalThis.games=(()=>{
 const $=id=>document.getElementById(id),card=$('gameCard')
 const title=card.querySelector('strong'),time=card.querySelector('time'),rows=card.querySelector('dl'),line=card.querySelector('p')
 const foot=card.querySelector('footer'),again=$('gameAgain'),leave=$('gameLeave')
 const icons={
  hunt:'<path fill="none" stroke="#ffda84" stroke-width="3.4" stroke-linecap="round" d="M21 25Q8 22 7 5M8 14 2 10M12 20 14 10M27 25Q40 22 41 5M40 14 46 10M36 20 34 10"/><path fill="#b87549" d="M17 25H31L29 39 24 45 19 39Z"/><path fill="#fff1d2" d="M20 38H28L24 45Z"/><circle cx="20" cy="31" r="1.7" fill="#10293d"/><circle cx="28" cy="31" r="1.7" fill="#10293d"/>',
  dash:'<path fill="#8edcff" d="M4 40 18 12H30L44 40Z"/><path d="M24 15V20M24 25V30M24 34V40" stroke="#fff5db" stroke-width="3.4"/><path fill="#ff7a5c" d="M31 4V18H28V4ZM31 4H43L39 8 43 12H31Z"/>',
  leave:'<path fill="#ff9c8a" d="M10 10H38V38H10Z"/>',
  again:'<path fill="none" stroke="#83f6c4" stroke-width="5" stroke-linecap="round" d="M37 15A16 16 0 1 0 40 27"/><path fill="#83f6c4" d="M42 5V19H28Z"/>'
 }
 const art=name=>()=>'<svg viewBox="0 0 48 48"><g stroke="#10293d" stroke-width="1.45" stroke-linejoin="round">'+(icons[name]||icons.dash)+'</g></svg>'
 let run=null,ears=[],timer=0,then=0,warned=0,said=null,shut=0,home,shown=''
 const best=new Map()
 const blocked=g=>g.solo&&typeof room!=='undefined'&&room?'Solo play only':(s.body||0)!==(globalThis.groundId||0)||!s.walk?'Walk on Earth first':
  s.trip||s.homing?'Finish the current flight first':''
 const chime=(...notes)=>{if(typeof sound==='function')for(const n of notes)sound(n,.4,.035)}
 const world=()=>[typeof room==='undefined'?'':room||'',globalThis.worldVault?.current?.id||'',s.body||0].join('/')
 function start(id,modeId){
  const game=gameList.find(g=>g.id===id),mode=game?.modes?.find(m=>m.id===modeId)||game?.modes?.[0]
  if(!game)return false
  const why=blocked(game)
  if(why){notify(why);return false}
  stop()
  run=gameRun(game,mode);home=world();warned=run.left>90?60:10
  ears=run.signals.map(name=>signals.on(name,fact=>{
   for(const o of run?.hear(name,fact)||[]){tell(o.text,o.tone);chime(o.tone==='bad'?220:o.tone==='good'?880:520)}
   if(run?.over)finish()
  }))
  if(game.equip!=null&&trail.selected!==game.equip)trail.select(game.equip)
  tell(game.intro,'',9000);chime(660,880)
  then=performance.now();if(!timer)timer=setInterval(step,200)
  draw();return true
 }
 function tell(text,tone='',ms=5000){said={text,tone,until:performance.now()+ms}}
 function deafen(){for(const off of ears)off();ears=[]}
 function finish(){
  deafen()
  const score=run.vars.score
  if(Number.isFinite(score))best.set(run.game.id,Math.max(best.get(run.game.id)??-Infinity,score))
  shut=performance.now()+20000
  chime(...run.over.tone==='good'?[660,880,1175]:[520,390])
  draw()
 }
 function stop(){
  deafen();clearInterval(timer);timer=0;run=said=null;shut=0;shown='';card.hidden=true
 }
 const resting=()=>!started||paused||document.hidden
 function step(){
  if(!run)return
  const now=performance.now(),dt=Math.min(1,(now-then)/1000);then=now
  veil()
  if(world()!==home)return stop()
  if(run.over){
   // Time spent behind a menu doesn't count as shown.
   if(resting()||getComputedStyle(card).visibility==='hidden')shut+=dt*1000
   else if(now>shut)return stop()
   return draw()
  }
  if(resting())return
  signals.sample(dt)
  if(run.over)return
  run.pass(dt)
  if(run.over)return finish()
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
  const over=run.over,note=over?over.text:said&&performance.now()<said.until?said.text:''
  const key=typeof pad!=='undefined'&&pad.using?pad.legend('LB + RB'):typeof mobileDisplay!=='undefined'&&mobileDisplay?'':'Tab'
  const hint=!key?'':over?'Play again: '+key+' › Games':'Leave: '+key+' › Games'
  const lines=over?[]:run.lines,tone=over?over.tone:note?said.tone:''
  const stamp=[over?.title,run.clock(),lines.join(),note,tone,hint].join('|')
  if(stamp===shown)return
  shown=stamp
  card.hidden=false;card.dataset.state=over?'over':'play';card.dataset.tone=tone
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
   ...gameList.map(g=>{
    const why=blocked(g)
    return {name:g.name,note:why||(best.has(g.id)?'Best today '+best.get(g.id):g.note),disabled:!!why,art:art(g.icon),examples:[],
     children:why?null:g.modes.map(m=>({name:m.name,note:m.note,art:art(g.icon),choose:act(()=>start(g.id,m.id))}))}
   })]})
 }
 const button=$('openGames');if(button)button.onclick=()=>{menu(false);open()}
 return {open,start,stop,step,list:gameList,get active(){return run&&{id:run.game.id,mode:run.mode?.id,vars:{...run.vars},left:run.left,over:run.over}}}
})()
