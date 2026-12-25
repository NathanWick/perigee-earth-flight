// One recipe the player wants to make. A card counts what is still missing,
// and the arrow of way-arrow.js leads to the nearest place that has some of it.
//
// It works for any recipe, because nothing about one is written here: what it
// needs and what each good comes from is asked of makings.js, what is in the
// pack of camp.js, and where things are of the field guide's search. The pin is
// the player's own choice on this computer, like a setting, and in no world.
globalThis.recipePin=(()=>{
 const setting='pinnedRecipe',color='#83f6c4'
 const element=(tag,parent)=>{const e=document.createElement(tag);parent?.append(e);return e}
 const card=element('button',$('hud'));card.id='pinCard';card.type='button';card.hidden=true;card.tabIndex=-1
 const title=element('strong',card),list=element('ul',card),foot=element('small',card)
 let key=playerSettings.get(setting)||'',shown='',due=0,target=null,arrow=null,found=[]
 const kit=()=>fieldcraft.pinning
 const recipe=()=>key?kit().recipe(key):null
 const set=k=>{key=k;playerSettings.set(setting,k);due=0;target=arrow=null;found=[];sampled.clear();if(!k)hide()}
 function toggle(k){
  const on=key!==k
  set(on?k:'')
  notify((on?'Pinned · ':'No longer pinned · ')+(kit().recipe(k)?.name||'Recipe'))
  return on
 }
 // Of several prices, the one the player is closest to.
 function shortage(ways){
  let best=null
  for(const needs of ways){
   const rows=Object.entries(needs).map(([k,n])=>({k,n,has:kit().has(k)})),left=rows.reduce((a,r)=>a+Math.max(0,r.n-r.has),0)
   if(!best||left<best.left)best={rows,left}
  }
  return best
 }
 // ---- Where to get it -------------------------------------------------------
 // Places a good may come from, as {id, says, near()}. `near` gives the closest
 // one known so far, null while still looking and undefined when there is none.
 // What is only made from something else leads to that instead.
 function places(k,depth=0){
  // Coins lie nowhere: they are earned.
  if(k==='coins')return []
  const out=[],good=makings.goods[k],ways=makings.sources(k),grows=ways.some(w=>!w.recipe)
  if(good.lies>=0)out.push({good:k,says:'Pick it up',close:1.5,near:()=>kit().lying(k)})
  if(good.kept)out.push({good:k,says:'Pick it',near:()=>good.kept.near?.()})
  for(const way of ways){
   if(way.kind)out.push({good:k,says:way.says,search:{id:'pin.'+way.kind,kind:way.kind,type:-1}})
   else if(way.ore!=null)out.push({good:k,says:'Mine it',pick:true,search:{id:'pin.ore'+way.ore,kind:'mineral',type:way.ore}})
   else if(way.found)out.push({good:k,says:'Mine it',pick:true,search:{id:'pin.'+k,kind:'mineral',type:3,gem:{name:k,sources:way.found}}})
   else if(way.ground)out.push({good:k,says:'Dig here',near:()=>dig(way.ground)})
   else if(way.recipe&&depth<3&&!grows)
    for(const r of shortage([way.recipe.needs]).rows)if(r.has<r.n)out.push(...places(r.k,depth+1))
  }
  return out
 }
 // Ground of a kind, looked for in widening rings, a few spots a picture.
 const sampled=new Map(),rings=[0];for(let r=4;r<2500;r*=1.35)rings.push(r)
 function dig(names){
  const m=alpine.hydro(),[x,y]=alpine.local(s),id=names.join(),now=performance.now()
  let q=sampled.get(id)
  if(!q||q.done&&(Math.hypot(x-q.x,y-q.y)>(q.at?12:200)||now-q.time>15000))sampled.set(id,q={x,y,n:0,at:q?.at||null,time:now})
  for(let i=0;i<6&&!q.done;i++){
   const ring=Math.ceil(q.n/12),turn=(q.n+ring*.5)*Math.PI/6,a=q.x+rings[ring]*Math.sin(turn),b=q.y+rings[ring]*Math.cos(turn)
   q.n++
   const hit=names.includes(kinds.ground[m.materialAt(a,b,m.elevation(a,b))])
   if(hit)q.at=[a,b]
   else if(ring===rings.length-1){q.at=null;q.done=true}
   if(hit){q.done=true;q.time=now}
  }
  return q.at||(q.done?undefined:null)
 }
 // The nearest of all of them, or how the search stands.
 function look(rows){
  const all=rows.filter(r=>r.has<r.n).flatMap(r=>places(r.k)),[x,y]=alpine.local(s)
  const searches=[...new Map(all.filter(p=>p.search).map(p=>[p.search.id,p.search])).values()]
  const tasks=searches.length?fieldGuide.seek(searches):new Map()
  let best=null,busy=false
  for(const p of all){
   const task=p.search&&tasks.get(p.search.id),at=p.search?task?.point?[task.point.x,task.point.y]:task?.done?undefined:null:p.near()
   if(at===null)busy=true
   if(!at)continue
   const d=Math.hypot(at[0]-x,at[1]-y)
   if(!best||d<best.d)best={...p,at,d,cave:task?.point?.source===8,...p.search?.gem&&{says:makings.finds[[3,4].includes(task.point.source)?'rock':'crystal'].says}}
  }
  return {best,busy,all}
 }
 // ---- On the screen ---------------------------------------------------------
 function hide(){if(!card.hidden)card.hidden=true;shown=''}
 const playing=()=>{const g=globalThis.games?.active;return !!g&&!g.over}
 const showing=p=>started&&!paused&&!hidden&&!panel&&!p?.mirror&&!s.trip&&(s.walk||s.h<3000)&&!playing()&&!globalThis.godMode?.active&&!document.body.classList.contains('questFilm')
 const button=()=>typeof pad!=='undefined'&&pad.using?pad.legend('X'):typeof mobileDisplay!=='undefined'&&mobileDisplay?'Tap':'Z'
 function frame(p){
  const r=key&&showing(p)?recipe():null
  if(!r)return hide()
  const now=performance.now(),earth=!globalThis.groundId&&!s.body
  if(now>=due){
   due=now+150
   const {rows,left}=shortage(r.ways)
   found=rows
   const {best,busy,all}=left&&earth?look(rows):{all:[]}
   // The same row while it leads to the same place, so the arrow turns smoothly.
   const id=best&&best.good+best.at.map(Math.round)
   target=best||null
   if(!best)arrow=null
   else if(arrow?.id!==id){
    const m=alpine.hydro(),z=best.cave?m.tubeBed(...best.at)+1:m.elevation(...best.at)
    arrow={id,at:()=>[...best.at,z],up:best.search?.kind==='tree'?2.2:1,say:makings.goods[best.good].name,color,close:best.close??3,turn:arrow?.turn}
   }
   const needsPick=best?.pick&&!fieldcraft.goods.pick&&!fieldcraft.unlimited
   draw(r,rows,!left?button()+' · Ready to make':!earth?'Gather this on Earth':best?(needsPick?'Needs a pickaxe':best.says)+' · '+wayArrow.away(best.d):
    busy?'Looking for the nearest…':all.length?'None nearby':'Not found in the wild',left,!!left&&earth&&!best&&!busy&&rows.some(q=>q.has<q.n&&makings.goods[q.k]?.worth),!!left&&!rows.some(q=>q.has<q.n&&q.k!=='coins'))
  }
  if(arrow&&!globalThis.pocketPhone?.shooting)wayArrow.draw(p,[arrow])
 }
 function draw(r,rows,text,left,trade,poor){
  if(poor)text='Sell something for coins, in Trade in your backpack'
  if(trade)text+=' · Trade in your backpack sells it'
  // Free materials don't need any of this, but a goal is still a goal.
  if(left&&fieldcraft.unlimited)text+='\nFree here: '+button()+' makes it now'
  const stamp=[r.name,text,...rows.map(q=>q.k+q.n+'/'+q.has)].join('|')
  card.hidden=false
  if(stamp===shown)return
  shown=stamp;card.dataset.ready=String(!left)
  title.textContent=r.name;foot.textContent=text
  list.replaceChildren(...rows.map(q=>{
   const li=element('li'),name=element('span',li),n=element('b',li)
   li.dataset.done=String(q.has>=q.n)
   name.textContent=makings.goods[q.k]?.name||'Coins';n.textContent=q.has===Infinity?'∞':Math.min(q.has,q.n)+' / '+q.n
   return li
  }))
 }
 card.onclick=()=>{if(key)kit().open(key)}
 return {toggle,frame,is:k=>key===k,
  // Made, so it is off the list.
  made(k){if(key===k)set('')},
  get key(){return key},get ready(){const r=recipe();return r&&!shortage(r.ways).left?key:''},
  // For tests: what the card and the arrow say now.
  get state(){return {key,rows:found,target,arrow}}}
})()
