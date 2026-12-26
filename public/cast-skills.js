// What a character can do, as data. An ability such as lightning is written
// once, with settings, and any record that names it can do it. A habit is the
// same thing written inside one record, for what only that character does.
// Both are short lists of the words below. Nothing here is run as code, and
// `run` has a fixed amount of work for each look around, however many there are.
// docs/casts.md explains the words.
globalThis.castSkills=(()=>{
 const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k)
 const n=(lo,hi,def)=>({lo,hi,def}),color=def=>({color:true,def})
 // A setting is a range and what it is when a record doesn't say.
 const abilities={
  bite:{name:'Bite',about:'Hurts prey it touches',settings:{damage:n(1,1000,12),reach:n(0,8,.6),every:n(.3,60,1.2)},
   every:'@every',if:{near:'prey',within:'@reach'},do:[{harm:'@damage'}]},
  defend:{name:'Defend',about:'Strikes hunters that come too close',settings:{damage:n(1,1000,20),reach:n(0,8,.8),every:n(.3,60,1.6),push:n(0,30,7)},
   every:'@every',if:{near:'hunter',within:'@reach'},do:[{harm:'@damage'},{push:'@push'}]},
  leap:{name:'Leap',about:'Springs at prey from a few metres away',settings:{range:n(2,30,9),speed:n(2,25,9),every:n(1,120,5)},
   every:'@every',if:{near:'prey',within:'@range',beyond:3},do:[{leap:'@speed'}]},
  lightning:{name:'Lightning',about:'Strikes prey from afar with a flash',settings:{damage:n(1,1000,30),range:n(3,80,24),every:n(1,120,6),color:color('#bfe6ff')},
   every:'@every',if:{near:'prey',within:'@range'},do:[{beam:'@color',jagged:true},{harm:'@damage'},{push:3}]},
  ray:{name:'Ray',about:'A straight beam of light that hurts prey',settings:{damage:n(1,1000,8),range:n(3,80,20),every:n(.3,60,1.5),color:color('#7dffb0')},
   every:'@every',if:{near:'prey',within:'@range'},do:[{beam:'@color'},{harm:'@damage'}]},
  roar:{name:'Roar',about:'Frightens prey away for a while',settings:{range:n(3,60,18),seconds:n(1,30,4),every:n(2,300,20)},
   every:'@every',if:{near:'prey',within:'@range'},do:[{voice:true},{scare:'@seconds',around:'@range'}]},
  call:{name:'Call the pack',about:'When hurt, its own kind come to help',settings:{range:n(5,200,60),seconds:n(1,60,10),below:n(.05,1,.8),every:n(2,300,12)},
   every:'@every',if:{hurt:'@below'},do:[{voice:true},{gather:'@seconds',around:'@range'}]},
  heal:{name:'Heal',about:'Slowly gets its health back',settings:{amount:n(.1,500,3),every:n(.5,120,2)},
   every:'@every',if:{hurt:1},do:[{heal:'@amount'}]},
  mend:{name:'Mend',about:'Gives health back to the nearest friend who is hurt',settings:{amount:n(.1,500,5),range:n(.5,80,3),every:n(.5,120,2),color:color('#9dffcf')},
   every:'@every',if:{near:'patient',within:'@range'},do:[{beam:'@color'},{mend:'@amount'}]},
  burst:{name:'Burst',about:'Blows up when nearly beaten',settings:{size:n(1,20,6),damage:n(0,1000,40),below:n(.05,1,.25)},
   every:3600,if:{hurt:'@below'},do:[{blast:'@size',damage:'@damage'}]}}
 // Crafts: what an animal can do with land, water and wood. They have settings
 // like any ability, and a drive such as `build` puts them to use, so they have
 // no moment of their own. Colonies (colony.js) work by them.
 const crafts={
  swim:{name:'Swim',about:'Crosses water instead of going round it',settings:{speed:n(.1,20,1),sink:n(0,1,.6)}},
  gnaw:{name:'Gnaw',about:'Cuts wood with its teeth. Pace is centimetres of trunk in ten minutes',settings:{pace:n(.1,50,2)}},
  carry:{name:'Carry',about:'Takes one thing along. Kg is the most it can hold, slow what is left of its speed',settings:{kg:n(.01,5000,5),slow:n(.1,1,.7)}},
  place:{name:'Place',about:'Lays what it carries into something it builds',settings:{seconds:n(1,600,35)}}}
 const near=['prey','hunter','friend','patient','player','anyone']
 // The words a habit may use: what each takes, with its limits.
 const verbs={harm:n(0,1000),push:n(0,30),leap:n(0,25),beam:color(),scare:n(1,60),gather:n(1,60),heal:n(0,500),mend:n(0,500),blast:n(1,20),voice:{flag:true},learn:{ability:true},forget:{ability:true},strike:{force:true},spawn:{kind:true}}
 const extra={beam:{jagged:{flag:true}},scare:{around:n(1,60)},gather:{around:n(1,200)},blast:{damage:n(0,1000)},strike:{power:n(1,5),ring:n(0,400),life:n(5,600)},spawn:{count:n(1,6)}}
 // The forces of nature by name, the same list as `strikes` in game-check.js.
 const forces=['meteor','nuclear burst','volcano','fire','tsunami','tornado','earthquake','haboob','meteor shower','avalanche','mudslide','hurricane','flood','rain','thunderstorm']
 // The ones that need somebody to do it to.
 const aimed=['harm','push','leap','beam','mend']
 const hex=/^#[0-9a-f]{6}$/i

 function test(q,v,settings){
  if(typeof v==='string'&&v[0]==='@'){const s=settings?.[v.slice(1)];return !s?v+' is not a setting of this ability':!!q.color!==!!s.color?v+' is the wrong sort of setting':''}
  if(q.color)return typeof v==='string'&&hex.test(v)?'':'must be a colour such as #bfe6ff'
  if(q.flag)return typeof v==='boolean'?'':'must be true or false'
  if(q.force)return forces.includes(v)?'':'must be one of '+forces.join(', ')
  if(q.kind)return typeof v==='string'&&/^[A-Za-z][A-Za-z0-9]{0,23}$/.test(v)?'':'must be the name of a kind in the game'
  if(q.ability)return typeof v==='string'&&/^[a-z][A-Za-z0-9]{0,23}$/.test(v)?'':'must be the name of an ability'
  return Number.isFinite(v)&&v>=q.lo&&v<=q.hi?'':'must be a number from '+q.lo+' to '+q.hi
 }
 // Checks one ability or habit. `bad(place, what)` hears of every mistake.
 function check(o,at,bad,settings){
  if(!plain(o))return bad(at,'must be an object')
  const known=['every','if','do',...settings?['name','about','settings']:['name']]
  for(const k of Object.keys(o))if(!known.includes(k))bad(at,'unknown field '+k+'. Known: '+known.join(', '))
  const see=(q,v,here)=>{const why=test(q,v,settings);if(why)bad(here,why)}
  if(o.every===undefined)bad(at+'.every','is missing');else see(n(.3,3600),o.every,at+'.every')
  if(o.if!==undefined){
   if(!plain(o.if))bad(at+'.if','must be an object')
   else for(const [k,v] of Object.entries(o.if)){
    if(k==='near'){if(!near.includes(v))bad(at+'.if.near','must be one of '+near.join(', '))}
    else if(k==='alone'){if(typeof v!=='boolean')bad(at+'.if.alone','must be true or false')}
    else if(['within','beyond'].includes(k))see(n(0,200),v,at+'.if.'+k)
    else if(['hurt','chance'].includes(k))see(n(0,1),v,at+'.if.'+k)
    else bad(at+'.if','unknown field '+k+'. Known: near, within, beyond, hurt, chance, alone')
   }
  }
  if(!Array.isArray(o.do)||!o.do.length||o.do.length>6)return bad(at+'.do','must be a list of 1 to 6')
  o.do.forEach((d,i)=>{
   const here=at+'.do['+i+']',verb=plain(d)?Object.keys(d).filter(k=>has(verbs,k)):[]
   if(verb.length!==1)return bad(here,'needs exactly one of '+Object.keys(verbs).join(', '))
   see(verbs[verb[0]],d[verb[0]],here+'.'+verb[0])
   for(const [k,v] of Object.entries(d))if(k!==verb[0])has(extra[verb[0]]||{},k)?see(extra[verb[0]][k],v,here+'.'+k):bad(here,'unknown field '+k)
   if(aimed.includes(verb[0])&&!o.if?.near)bad(here,'needs somebody to do it to: add near to if')
  })
 }
 function checkSettings(own,settings,at,bad){
  if(own===true)return
  if(!plain(own))return bad(at,'must be true, or an object with settings')
  for(const [k,v] of Object.entries(own)){if(!has(settings,k))bad(at,'unknown setting '+k+'. Known: '+Object.keys(settings).join(', '));else{const why=typeof v==='string'&&v[0]==='@'?'must be a value':test(settings[k],v);if(why)bad(at+'.'+k,why)}}
 }
 // One ability with one record's settings filled in, ready to run.
 function fit(ability,own){
  const set=Object.fromEntries(Object.entries(ability.settings||{}).map(([k,s])=>[k,own?.[k]??s.def]))
  const fill=v=>typeof v==='string'&&v[0]==='@'?set[v.slice(1)]:Array.isArray(v)?v.map(fill):plain(v)?Object.fromEntries(Object.entries(v).map(([k,o])=>[k,fill(o)])):v
  return {name:ability.name,every:fill(ability.every),if:fill(ability.if||{}),do:fill(ability.do)}
 }

 // Runs everybody's skills. `cast` is what game-cast.js lends it. Looking for
 // somebody is the only work that grows, so it is counted, and whoever isn't
 // reached this time comes first the next.
 const WORK=3000,LOOK=.2
 function runner(cast){
  let next=0,from=0,spent=0,behind=0
  function fits(a,q,hit){
   if(q.hurt!==undefined&&!(a.hp<a.whole*q.hurt))return false
   if(q.chance!==undefined&&cast.roll()>q.chance)return false
   if(q.near){
    spent+=cast.size();hit.what=cast.nearest(a,q.near,(q.within??30),q.beyond||0)
    if(!hit.what)return false
   }
   if(q.alone!==undefined){spent+=cast.size();if(!cast.nearest(a,'friend',30,0)!==q.alone)return false}
   return true
  }
  function step(){
   if(cast.clock()<next)return
   next=cast.clock()+LOOK;spent=0
   const list=cast.actors(),all=list.length
   let seen=0
   for(;seen<all&&spent<WORK;seen++){
    const a=list[(from+seen)%all]
    if(a.gone||a.holder||!a.skills?.length)continue
    for(const k of a.skills){
     if(k.ready>cast.clock())continue
     const hit={}
     if(!fits(a,k.if,hit)){k.ready=cast.clock()+LOOK;continue}
     k.ready=cast.clock()+k.every;k.used=(k.used||0)+1
     for(const d of k.do){if(a.gone)break;cast.act(a,hit.what,d)}
    }
   }
   behind=all-seen;from=all?(from+seen)%all:0
  }
  return {step,get spent(){return spent},get behind(){return behind}}
 }
 return {abilities,crafts,near,verbs,forces,check,checkSettings,fit,runner}
})()
