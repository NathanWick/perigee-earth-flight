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
 // Things of a game that smoke (`smokes` on a kind): singed paint, a hot
 // engine, a burnt barn. Each puff leaves the thing, climbs, leans with the
 // wind and thins out. Its place follows from the clock alone.
 const smokers=()=>globalThis.games?.smokers||[]
 function haze(puffs,p,w,h,eye){
  const put=titanAir.lens(p,w,h,eye,.6),tints=titanAir.lights(p.sun?.[2]??.6),n=9,lasts=7
  for(const a of smokers().slice(0,8)){
   const [wx,wy]=globalThis.atmosphere?.wind?.(a.p[0],a.p[1])||[1,0],big=a.r
   for(let i=0;i<n;i++){
    const u=s.time/lasts+i/n,at=u-Math.floor(u),turn=2.4*i+1.7*(Math.floor(u)%97),out=big*(.35+.5*((i*.618)%1))
    const seen=put(a.p[0]+Math.cos(turn)*out+.12*wx*lasts*at,a.p[1]+Math.sin(turn)*out+.12*wy*lasts*at,a.p[2]+big*(.4+1.7*at),big*(.28+.75*at),.9)
    if(!seen)continue
    const thick=.55*a.def.smokes*smooth(0,.12,at)*smooth(1,.35,at)
    for(const [look,share] of tints)if(share*thick>.012)puffs.push([...seen,thick*share,titanAir.sprite(i%2,1,'smoke'+look),0])
   }
  }
  return puffs
 }
 // What thrust blows off the ground under it: a low bank that rolls outward,
 // brown from dry land and white from water.
 let swept=[]
 function wash(x,y,z,force,wet){
  for(let i=0;i<3;i++)swept.push({x,y,z,a:Math.random()*2*Math.PI,k:force,wet,born:s.time,seed:Math.floor(Math.random()*8)})
  if(swept.length>90)swept=swept.slice(-90)
 }
 function roll(puffs,p,w,h,eye){
  const put=titanAir.lens(p,w,h,eye,.6),tints=titanAir.lights(p.sun?.[2]??.6),lasts=4.5
  swept=swept.filter(q=>s.time>=q.born&&s.time-q.born<lasts)
  for(const q of swept){
   const t=(s.time-q.born)/lasts,out=4+26*q.k*(1-(1-t)**2.4),wide=1.5+5.5*q.k*Math.sqrt(t)
   const seen=put(q.x+Math.cos(q.a)*out,q.y+Math.sin(q.a)*out,q.z+.35*wide,wide,.5);if(!seen)continue
   const thick=(q.wet?.4:.5)*q.k*smooth(0,.08,t)*smooth(1,.3,t)
   for(const [look,share] of tints)if(share*thick>.012)puffs.push([...seen,thick*share,titanAir.sprite(q.seed%2,1,'smoke'+look),0])
  }
  return puffs
 }
 // Rows for puffs.js.
 function layer(p,w,h,eye){
  if(!p.basis)return null
  const smoke=smokers().length?haze([],p,w,h,eye):[]
  if(swept.length)roll(smoke,p,w,h,eye)
  if(!list.length)return smoke.length?smoke:null
  for(const q of list)q.time=s.time-q.born
  list=list.filter(q=>q.time>=0&&q.time<q.lasts[1])
  if(!list.length)return smoke.length?smoke:null
  const puffs=smoke.concat(titanAir.smoke(p,w,h,list,eye,.6)||[]),put=titanAir.lens(p,w,h,eye,.6)
  for(const q of list){
   hear(q,eye)
   const shine=smooth(.4,0,q.time),seen=shine>.01&&put(q.x,q.y,q.z+q.burst+.2*q.size,q.size*(1.2+3*q.time))
   if(seen)puffs.push([...seen,shine,flare(),1])
  }
  return puffs.length?puffs:null
 }
 return {add,wash,layer,clear(){list=[];swept=[]},get list(){return list},get busy(){return list.length>0||swept.length>0||smokers().length>0}}
})()
