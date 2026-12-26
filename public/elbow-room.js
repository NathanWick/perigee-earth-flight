// Nobody stands inside somebody else. One rule for everyone the page moves on
// foot: residents, city walkers, whoever is asked along, and every person or
// animal of a game. Wild animals have the same rule in `neighbours` in
// source/minds.h, herds and pets their own in herd.js and companions.js.
// This file knows no kinds. Whoever moves them lists them:
//  who     the record that `step` moves, x, y, z where it is, in metres
//  r, kg   half the width of the body and its weight
//  vx, vy  how it moves; `fixed` when it can't be moved at all
globalThis.elbowRoom=(()=>{
 const TOUCH=.01,GOING=.12
 // Which way a goes round b: past the side it is on already, or else to the
 // right, so two who meet head on both do the same and get past.
 function round(a,x,y,speed){
  const u=a.vx/speed,v=a.vy/speed
  if(u*x+v*y>=0)return [0,0]
  const right=x*v-y*u>=-.08*Math.hypot(x,y)
  return right?[v,-u]:[-v,u]
 }
 // Moves a by d metres along the way from b, and round it when it was walking.
 function yieldTo(a,x,y,d,speed,step){
  if(d<1e-5)return true
  const [s,t]=speed>GOING?round(a,x,y,speed):[0,0],e=x+.9*s,f=y+.9*t,l=Math.hypot(e,f)||1
  for(const [p,q] of s||t?[[e/l,f/l],[x,y]]:[[x,y]]){
   const to=[a.x+p*d,a.y+q*d]
   if(step(a.who,...to)){[a.x,a.y]=to;return true}
  }
  return false
 }
 // One moment for everybody in the list. `step(who,x,y)` moves one there and
 // says whether it could. `mix(a,b)` is true for two who may overlap.
 function part(list,dt,step,mix){
  if(!(dt>0)||list.length<2)return 0
  let met=0
  const pressed=new Set()
  list.sort((a,b)=>a.x-a.r-(b.x-b.r))
  for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
   const a=list[i],b=list[j]
   // Whoever was moved a little in this pass is still found in the next one.
   if(b.x-b.r>a.x+a.r+.1)break
   const wide=a.r+b.r;let x=a.x-b.x,y=a.y-b.y
   if(a.fixed&&b.fixed||Math.abs(y)>=wide||Math.abs(a.z-b.z)>1)continue
   const d=Math.hypot(x,y),deep=wide-d
   if(deep<=TOUCH||mix?.(a.who,b.who))continue
   met++
   // On nearly the same spot any way out will do: a heap fans out evenly.
   if(d>.08){x/=d;y/=d}else{const w=2.4*(i+3*j);x=Math.cos(w);y=Math.sin(w)}
   const fast=Math.hypot(a.vx,a.vy),quick=Math.hypot(b.vx,b.vy)
   const go=Math.min(deep,Math.max(1.2,1.2*(fast+quick))*Math.min(.1,dt))
   // Whoever walks makes room for whoever stands, and the light for the heavy.
   const m=a.fixed?0:b.kg*(fast>GOING?20:1),n=b.fixed?0:a.kg*(quick>GOING?20:1),k=m/(m+n)
   if(fast>GOING&&quick<=GOING)pressed.add(a.who)
   if(quick>GOING&&fast<=GOING)pressed.add(b.who)
   // With a wall behind one, the other goes the whole way.
   if(!yieldTo(a,x,y,go*k,fast,step)&&!b.fixed)yieldTo(b,-x,-y,go*k,quick,step)
   if(!yieldTo(b,-x,-y,go*(1-k),quick,step)&&!a.fixed)yieldTo(a,x,y,go*(1-k),fast,step)
  }
  for(const {who} of list)who.press=pressed.has(who)?(who.press||0)+dt:Math.max(0,(who.press||0)-dt)
  return met
 }
 // Who wants to stand near something, and finds the places taken, waits where
 // they are until it goes farther off. `left` is how far they still wanted.
 function waits(o,left){
  if(o.waits!=null){if(left<o.waits)return true;o.waits=null;o.press=0}
  if(!(o.press>1)||left>2.5)return false
  o.waits=left+.7
  return true
 }
 // The nearest place where a body of radius r stands clear of the others.
 // `fits(x,y)` says whether the ground there will do.
 function clear(x,y,z,r,others,fits=()=>true){
  const near=others.filter(o=>Math.abs(o.z-z)<=1&&Math.hypot(o.x-x,o.y-y)<8*r+o.r)
  const open=(u,v)=>near.every(o=>Math.hypot(o.x-u,o.y-v)>=r+o.r-TOUCH)
  if(open(x,y))return [x,y]
  for(let ring=1;ring<=6;ring++)for(let i=0;i<6*ring;i++){
   const w=Math.PI*(2*i+ring)/(6*ring),u=x+1.1*r*ring*Math.cos(w),v=y+1.1*r*ring*Math.sin(w)
   if(open(u,v)&&fits(u,v))return [u,v]
  }
  return [x,y]
 }
 return {part,waits,clear}
})()
