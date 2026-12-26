// A town that belongs to a simulation (`scene.town` in docs/games.md). The
// engine draws and flattens it from one plan (source/quarter.h). This file
// hands the plan over, lets the waves of explosions bring its houses down and
// takes it away again. Nothing of it is saved.
globalThis.townsite=(()=>{
 let live=null
 const engine=()=>{const m=typeof alpine==='undefined'?null:alpine.hydro?.();return m?.quarterOpen?m:null}
 // A way of [east, north, half width] points becomes stretches of two.
 const stretches=list=>(list||[]).flatMap(w=>w.slice(1).map((b,i)=>[w[i][0],w[i][1],b[0],b[1],w[i][2],b[2]]))
 function open(plan,[x,y]){
  const m=engine();if(!m)return 0
  const [e,n]=plan.middle||[0,0],shift=q=>q.map((v,i)=>i<4?v-(i%2?n:e):v)
  const rivers=stretches(plan.rivers).map(shift),roads=stretches(plan.roads).map(shift),clear=(plan.clear||[]).map(([a,b,r])=>[a-e,b-n,r])
  new Float32Array(m.memory.buffer,m.quarterPlan(),2048).set([plan.reach,plan.blend??800,plan.level??4,(plan.turn||0)*Math.PI/180,...plan.block||[60,44],plan.lane??5,plan.seed||1,rivers.length,roads.length,clear.length,plan.deep??3.2,plan.sea?1:0,plan.houses??1,plan.ground?parseInt(plan.ground.slice(1),16):-1,...[...rivers,...roads,...clear].flat()])
  const houses=m.quarterOpen(x+e,y+n)
  live={x:x+e,y:y+n,grip:plan.grip??22,burnt:0,from:0,to:0,start:0,over:1,houses}
  return houses
 }
 function close(){if(live){engine()?.quarterClose();live=null}}
 // Fire goes through what has fallen, up to a share of it, in so many seconds.
 function burn(share,over=60){if(live)Object.assign(live,{from:live.burnt,to:share,start:s.time,over:Math.max(1,over)})}
 // How far from a blast its wind still brings such houses down.
 function falls(r,grip){let a=0,b=12000;for(let i=0;i<20;i++){const d=(a+b)/2;shockwave.peak(r,d)>grip?a=d:b=d}return a}
 function step(){
  if(!live)return
  live.burnt=live.from+(live.to-live.from)*Math.min(1,Math.max(0,(s.time-live.start)/live.over))
  const wave=globalThis.shockwave?.waves.reduce((a,b)=>!a||b.r>a.r?b:a,null)
  // A wave that has died away leaves everything as it lies.
  if(wave)live.wave={u:wave.x-live.x,v:wave.y-live.y,metres:shockwave.speed*Math.max(0,wave.age),ruin:falls(wave.r,live.grip)}
  const w=live.wave;if(w)engine()?.quarterWave(w.u,w.v,wave?w.metres:1e6,w.ruin,live.burnt)
 }
 // Round places without trees, bushes, rocks and ore, as [east, north, metres],
 // and whether stones on other worlds are plain, without crystals.
 let opened=false
 function clear(list,[x,y],plain=false){
  const m=typeof alpine==='undefined'?null:alpine.hydro?.();if(!m?.clearingOpen||!list.length&&!plain&&!opened)return
  new Float32Array(m.memory.buffer,m.clearingPlan(),72).set(list.slice(0,24).flat());m.clearingOpen(x,y,Math.min(24,list.length),plain?1:0);opened=list.length>0||plain
 }
 return {open,close,clear,burn,step,falls,get live(){return live}}
})()
