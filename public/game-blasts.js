// Explosions that belong to a game. The cloud is worked out by blast.js and
// drawn with the soft banks of titan-air.js, like every other blast, so this
// file only keeps the list, the flash, the sound and the shake. The land, its
// trees and everything the player built stay as they are. What a blast does to
// a game's own things is worked out in game-cast.js.
globalThis.gameBlasts=(()=>{
 const most=10,sat=v=>Math.max(0,Math.min(1,v)),smooth=(a,b,v)=>{const u=sat((v-a)/(b-a));return u*u*(3-2*u)}
 let list=[],glow=null
 function flare(){
  if(glow)return glow
  glow=document.createElement('canvas');glow.width=glow.height=64
  const pen=glow.getContext('2d'),g=pen.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'rgba(255,246,214,1)');g.addColorStop(.3,'rgba(255,196,96,.75)');g.addColorStop(1,'rgba(255,120,30,0)')
  pen.fillStyle=g;pen.fillRect(0,0,64,64);return glow
 }
 // `size` is how far it reaches in metres. blast.js counts in craters.
 function add([x,y,z],size){
  const floor=typeof alpine!=='undefined'?alpine.hydro?.()?.footing?.(x,y,z+1):z,low=Number.isFinite(floor)?Math.min(floor,z):z
  list.push({kind:1,power:1,r:.5*size,size,lofts:.6,x,y,z:low,burst:z-low>size?z-low:0,lasts:[2.2,5.5],born:s.time,time:0,heard:false,
   wind:globalThis.atmosphere?.wind?.(x,y)||[0,0]})
  if(list.length>most)list.shift()
 }
 // Sound takes its time, so a far one is seen first and heard later.
 function hear(q,eye){
  const d=Math.hypot(q.x-eye.x,q.y-eye.y,q.z-eye.z)
  if(q.heard||343*q.time<d)return
  q.heard=true
  if(q.time>4)return
  const from=Math.atan2(q.x-eye.x,q.y-eye.y)-s.yaw,loud=Math.min(1,q.size/14)
  if(typeof trailSound==='function')trailSound('meteor',1.25-.3*loud,d+90*(1-loud),{power:1,small:true,pan:Math.sin(from)})
  globalThis.instruments?.thump?.(sat(1.6*q.size/(d+4))*.9)
 }
 // Rows for puffs.js.
 function layer(p,w,h,eye){
  if(!list.length||!p.basis)return null
  for(const q of list)q.time=s.time-q.born
  list=list.filter(q=>q.time>=0&&q.time<q.lasts[1])
  if(!list.length)return null
  const puffs=titanAir.smoke(p,w,h,list,eye,.6)||[],put=titanAir.lens(p,w,h,eye,.6)
  for(const q of list){
   hear(q,eye)
   const shine=smooth(.4,0,q.time),seen=shine>.01&&put(q.x,q.y,q.z+q.burst+.2*q.size,q.size*(1.2+3*q.time))
   if(seen)puffs.push([...seen,shine,flare(),1])
  }
  return puffs.length?puffs:null
 }
 return {add,layer,clear(){list=[]},get list(){return list}}
})()
