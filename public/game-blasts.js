// Explosions that belong to a game. The cloud is worked out by blast.js and
// drawn with the soft banks of titan-air.js, like every other blast, so this
// file only keeps the list, the flash, the sound and the shake. The land, its
// trees and everything the player built stay as they are. What a blast does to
// a game's own things is worked out in game-cast.js.
globalThis.gameBlasts=(()=>{
 const most=10,sat=v=>Math.max(0,Math.min(1,v)),smooth=(a,b,v)=>{const u=sat((v-a)/(b-a));return u*u*(3-2*u)}
 let list=[],jets=[],glow=null
 function flare(){
  if(glow)return glow
  glow=document.createElement('canvas');glow.width=glow.height=64
  const pen=glow.getContext('2d'),g=pen.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'rgba(255,246,214,1)');g.addColorStop(.3,'rgba(255,196,96,.75)');g.addColorStop(1,'rgba(255,120,30,0)')
  pen.fillStyle=g;pen.fillRect(0,0,64,64);return glow
 }
 // `size` is how far it reaches in metres. blast.js counts in craters.
 function add([x,y,z],size,sea){
  const floor=typeof alpine!=='undefined'?alpine.hydro?.()?.footing?.(x,y,z+1):z,low=Number.isFinite(floor)?Math.min(floor,z):z
  // On deep water most of what it lifts is water: a white column, and less fire.
  // `sea` is the height of that water.
  const wet=sea!==undefined&&Math.abs(z-sea)<.3*size
  if(wet){jets.push({x,y,z:sea,size,born:s.time});if(jets.length>most)jets.shift()}
  list.push({kind:1,power:1,r:(wet?.22:.5)*size,size,lofts:.6,x,y,z:wet?sea:low,burst:!wet&&z-low>size?z-low:0,lasts:[2.2,5.5].map(v=>v*Math.sqrt(Math.max(1,size/40))),born:s.time,time:0,heard:false,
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
  for(const a of smokers().filter(a=>typeof a.def.smokes==='object').slice(0,12))column(puffs,a,put,tints)
  for(const a of smokers().filter(a=>typeof a.def.smokes!=='object').slice(0,8)){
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
 // A tall column, `smokes:{high:400,wide:14,oil:true,fire:true,at}`: what burns
 // for hours. It climbs ever more slowly, spreads and leans with the wind, and
 // at its foot flames flicker. Again only the clock says where each puff is.
 const place=a=>{const {p,axes:[f,r,u]}=a.shown||a,[x,y,z]=a.def.smokes.at||[0,0,0];return p.map((n,i)=>n+f[i]*x+r[i]*y+u[i]*z)}
 function column(puffs,a,put,tints){
  const {high=60,wide=3,thick=.8,oil,fire}=a.def.smokes,o=place(a),[wx,wy]=globalThis.atmosphere?.wind?.(o[0],o[1])||[1,0],n=Math.max(30,Math.min(70,Math.round(2.4*high/wide))),lasts=8+high/7,grown=Math.min(1,(a.age??1e3)/(.5*lasts)),kind=oil?'oil':'smoke'
  for(let i=0;i<n;i++){
   const u=s.time/lasts+i/n,at=u-Math.floor(u),run=Math.floor(u)%97;if(at>grown)continue
   const turn=2.4*i+1.7*run,out=wide*(.25+1.1*at)*((i*.618+run*.37)%1),up=high*(1-(1-at)**1.7),r=wide*(.55+3.4*at**.8)
   const seen=put(o[0]+Math.cos(turn)*out+.75*wx*lasts*at**1.3,o[1]+Math.sin(turn)*out+.75*wy*lasts*at**1.3,o[2]+up+.4*r,r,.9);if(!seen)continue
   const dense=thick*smooth(0,.03,at)*smooth(1,.45,at)
   for(const [look,share] of tints)if(share*dense>.012)puffs.push([...seen,dense*share,titanAir.sprite(i%2,i%3?1:-1,kind+look),0])
  }
  if(fire)for(let i=0;i<9;i++){
   const u=s.time*(.9+.07*i)+i*.37,at=u-Math.floor(u),turn=2.4*i+1.3*Math.floor(u),out=.8*wide*((i*.618)%1)
   const seen=put(o[0]+Math.cos(turn)*out,o[1]+Math.sin(turn)*out,o[2]+wide*(.15+1.1*at),wide*(.55-.3*at),1.35)
   if(seen)puffs.push([Math.max(.6,seen[0]*.995),...seen.slice(1),grown*smooth(0,.12,at)*smooth(1,.4,at),titanAir.sprite(i%2,1,'fire'),0])
  }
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
   for(const [look,share] of tints)if(share*thick>.012)puffs.push([...seen,thick*share,titanAir.sprite(q.seed%2,1,(q.wet?'spray':'smoke')+look),0])
  }
  return puffs
 }
 // Water thrown up by a blast: it goes up like a stone, hangs and comes down as
 // a curtain that spreads over the surface.
 function fountains(puffs,p,w,h,eye){
  const g=gravityHere(),put=titanAir.lens(p,w,h,eye,.6),tints=titanAir.lights(p.sun?.[2]??.6),lasts=q=>2.2*Math.sqrt(2.4*q.size/g)+1.6
  jets=jets.filter(q=>s.time>=q.born&&s.time-q.born<lasts(q))
  for(const q of jets){
   const t=s.time-q.born,all=lasts(q),n=34,any=(i,k)=>{const v=Math.sin(i*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)}
   for(let i=0;i<n;i++){
    // The middle goes highest, the rim falls first.
    const share=(i+.5)/n,rush=Math.sqrt(2*g*2.1*q.size*(.04+.96*share)),up=rush*t-.5*g*t*t,turn=6.283*any(i,1),out=q.size*(.03+.2*any(i,2)*(1.15-share))*(1+.6*t),wide=q.size*(.13+.05*any(i,3)+.05*t)
    const seen=put(q.x+Math.cos(turn)*out,q.y+Math.sin(turn)*out,q.z+Math.max(.3*wide,up),wide,.6);if(!seen)continue
    const thick=.85*smooth(0,.1,t)*smooth(all,.4*all,t)*(up<0?.55:1)
    for(const [look,part] of tints)if(part*thick>.012)puffs.push([...seen,thick*part,titanAir.sprite(i%2,i%3?1:-1,'spray'+look),0])
   }
  }
  return puffs
 }
 // Rows for puffs.js.
 function layer(p,w,h,eye){
  if(!p.basis)return null
  const smoke=smokers().length?haze([],p,w,h,eye):[]
  if(swept.length)roll(smoke,p,w,h,eye)
  if(jets.length)fountains(smoke,p,w,h,eye)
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
 return {add,wash,layer,clear(){list=[];swept=[];jets=[]},get list(){return list},get busy(){return list.length>0||jets.length>0||swept.length>0||smokers().length>0}}
})()
