// The one clock of everything alive: animals, people, pets and Titans. It is
// the player's own time plus a lead that only grows. The player always walks
// and strikes at normal speed. docs/things.md, "When time goes faster".
//  - Up to 4 times, creatures really move that much faster and still see the
//    player.
//  - Above that the player is out of the world. Nobody sees or hurts them,
//    creatures keep going 4 times as fast, and the time still owed is paid at
//    once when the clock slows down: everybody is where they would have been.
//  - A shared room goes up to 4 times. Its server keeps the lead, so every
//    player's Titans agree.
globalThis.livingClock=(()=>{
 const most=4,longest=7*86400
 let lead=0,owed=0,shown=-Infinity,room=null,gone=false
 const speed=()=>typeof skyTime==='undefined'?1:skyTime.speed
 const paceOf=v=>v>1?Math.min(v,most):1
 const pace=()=>paceOf(speed())
 const away=()=>!room&&speed()>most
 const time=()=>typeof s==='undefined'?0:s.time
 // Called wherever the player's own time moves on by dt seconds.
 function step(dt,q){
  if(!(dt>0)||q&&q!==s)return
  lead+=dt*(pace()-1)
  if(away()!==gone){
   gone=!gone
   if(typeof notify==='function')notify(gone?'Traveling through time · Nobody can see or reach you':'Back in the world · Everybody has moved on')
  }
  if(away())owed=Math.min(longest,owed+dt*(speed()-most))
  else if(owed)settle()
 }
 // Pay what is owed. The engine and the Titans find everybody's place from
 // the clock alone. Whoever rides somebody has been with them all along, so
 // then nobody jumps.
 function settle(){if(!(typeof s!=='undefined'&&(s.riding||s.climb)))lead+=owed;owed=0}
 // A jump on the calendar, such as one hour ahead.
 function skip(seconds){if(seconds>0&&!room){owed=Math.min(longest,owed+seconds);if(!away())settle()}}
 const now=()=>time()+lead
 // The same clock for a moment the player's own time names. The view is drawn
 // a fraction of a step behind, and that fraction is short in creature time.
 function at(t){
  const gap=time()-t
  let v=now()-(gap>=0&&gap<.25?gap*pace():gap)
  // A change of speed must not send a creature back in time.
  if(gap>=0&&gap<.25){if(v<shown&&shown-v<1)v=shown;shown=v}
  return v
 }
 // A shared room: seconds on the server's clock, turned into creature time.
 function share(value){
  if(value&&Number.isFinite(value.lead)&&Number.isFinite(value.since))room={...value,pace:paceOf(value.speed)}
  else room=null
 }
 const shared=t=>room?t+room.lead+Math.max(0,t-room.since)*(room.pace-1):t
 function reset(){room=null;owed=0;shown=-Infinity}
 return {most,step,skip,now,at,share,shared,reset,get pace(){return pace()},get away(){return away()},get lead(){return lead}}
})()
