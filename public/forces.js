// The forces of nature as things that a game, a character or a rule can call:
// `strike` in docs/games.md. Each call gets a handle that says where the force
// is, how far it reaches, whether it has begun and whether it is over, so
// game-cast.js can treat it like anything else in a game. How a force looks,
// sounds and moves belongs to the world (world-events.js, flood.h, the sky).
//
// Most of them change the land for good, so they are only called in a world
// that is never saved (`ownWorld`). The brief ones can be called anywhere.
globalThis.forces=(()=>{
 const most=8,running=[]
 // Water that is let go here and then runs where the land takes it. Power is
 // how much of it comes: about 700 cubic metres a second for each step.
 const pour=4.4,dose=3000
 function flood(m,x,y,{power=3,life=30}){
  let age=0,next=0
  return {at:[x,y],r:9,due:0,begun:true,get over(){return age>=life},stop(){age=life},
   step(dt){
    age+=dt
    if(age<next||age>=life)return
    next=age+pour
    // Side by side, so that a strong one is a wide front and not a pillar.
    for(let i=0;i<power;i++){const a=i*2.4,d=i?12:0;m.pourWater(Math.round(x+d*Math.cos(a)),Math.round(y+d*Math.sin(a)),dose)}
   }}
 }
 // The whole sky, for a while. What it was before comes back.
 let sky=null
 function weather(kind,{life=300}){
  if(sky)sky.gone=true
  const mine=sky={was:sky?sky.was:s.climate||0,gone:false}
  s.climate=gameCheck.skies[kind];s.storm=null
  let age=0
  const end=()=>{if(sky===mine){s.climate=mine.was;sky=null}mine.gone=true}
  return {get at(){return alpine.local(s)},r:.01,due:0,begun:true,get over(){return mine.gone||age>=life},stop:end,step(dt){age+=dt;if(age>=life)end()}}
 }
 const able=()=>typeof s!=='undefined'&&s.walk&&!s.trip&&!(typeof room!=='undefined'&&room)
 // `o` is the call as it stands in the record, with its numbers filled in.
 function call(o,x,y){
  const m=able()&&alpine.hydro(),kind=o.strike
  if(!m||!gameCheck.strikes.includes(kind)||!globalThis.ownWorld&&!gameCheck.brief.includes(kind))return null
  for(let i=running.length;i--;)if(running[i].over)running.splice(i,1)
  if(running.length>=most)return null
  x=Math.round(x);y=Math.round(y)
  const force=kind==='flood'?flood(m,x,y,o):Object.hasOwn(gameCheck.skies,kind)?weather(kind,o):globalThis.worldEvents?.stage({kind,x,y,...o})
  if(!force)return null
  force.kind=kind;running.push(force)
  return force
 }
 function calm(){for(const q of running.splice(0))if(!q.over)q.stop()}
 // Every force has a picture already, the one on its button in God mode. Games
 // can use them by the same names.
 if(globalThis.gameIcons&&globalThis.worldEvents?.glyphs)worldEvents.options().forEach((n,i)=>{gameIcons[n.toLowerCase()]='<g transform="translate(4 4)" stroke="none">'+worldEvents.glyphs[i]+'</g>'})
 return {call,calm,get running(){return running.filter(q=>!q.over)}}
})()
