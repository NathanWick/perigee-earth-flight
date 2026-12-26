'use strict'
// Dust from boots on worlds without rain. Every grain follows the arc that
// the local gravity gives it, so on the Moon a step throws a low, slow fan
// that falls back as one sheet. Some of it stays on the boots. Session only.
const bootDust=(()=>{
 // Kind of world: sunlit grain, and the coat it leaves on a boot.
 const tones={1:['#cbc8c1',[176,173,166]],2:['#e0a274',[168,96,60]],3:['#cdb99e',[158,140,118]]}
 const tone=k=>tones[k]||tones[3]
 const most=640
 let grains=[],coat=0,world=null,soil=1,sprite=null,painted=''
 const rand=(a,b)=>a+Math.random()*(b-a)
 function kick(x,y,z,yaw,force,landing,now){
  const n=Math.round(landing?90+60*force:24+22*force)
  for(let i=0;i<n;i++){
   // A step throws forward off the toe. A landing throws all around.
   const turn=landing?Math.random()*Math.PI*2:yaw+rand(-1.15,1.15)+(i%5===0?Math.PI:0)
   const v=(landing?rand(.5,2.9):rand(.15,1.25))*(.55+.6*force),east=Math.sin(turn),north=Math.cos(turn)
   const veil=i%3===0
   grains.push({x:x+east*.09,y:y+north*.09,z:z+.015,e:east*v,n:north*v,u:rand(.25,1)*(landing?1.05:.82)*(.6+.55*force),
    size:veil?rand(.05,.11):rand(.0025,.0085),veil,born:now})
  }
  if(grains.length>most)grains=grains.slice(-most)
 }
 // One boot has pressed into loose ground at (x, y, z).
 function press(x,y,z,yaw,speed,landing,now){
  const force=Math.max(0,Math.min(1,landing?speed/7:.2+speed/7))
  kick(x,y,z,yaw,force,landing,now)
  coat=Math.min(1,coat+(landing?.12+.1*force:.014+.012*force))
 }
 // Thrust over loose ground without air: every grain leaves flat and fast,
 // in rays from the foot of the plume, and nothing slows it before it lands.
 function blow(x,y,z,force,now){
  for(let i=0,n=Math.round(10+22*force);i<n;i++){
   const turn=(Math.floor(Math.random()*26)+rand(-.12,.12))*Math.PI/13,v=rand(9,34)*(.35+.65*force),east=Math.sin(turn),north=Math.cos(turn),veil=i%2===0,out=rand(1,4.5)
   grains.push({x:x+east*out,y:y+north*out,z:z+.05,e:east*v,n:north*v,u:v*rand(.03,.09),size:veil?rand(.35,1.1):rand(.01,.03),veil,flat:veil,born:now})
  }
  if(grains.length>most)grains=grains.slice(-most)
 }
 // Water washes it off. Clean ground and grass brush it away slowly.
 function wear(where,dt,wet,dusty,kind){
  if(dusty)soil=kind
  if(where!==world){world=where;grains=[]}
  if(wet)coat=Math.max(0,coat-dt*.7)
  else if(!dusty)coat=Math.max(0,coat-dt*.009)
 }
 function paint(kind,light){
  const [grain]=tone(kind),shade=Math.round((.2+.8*light)*20)/20,key=grain+shade
  if(painted===key)return sprite
  painted=key
  sprite=document.createElement('canvas');sprite.width=sprite.height=32
  const g=sprite.getContext('2d'),c=[1,3,5].map(i=>Math.round(parseInt(grain.slice(i,i+2),16)*shade)).join()
  const fill=g.createRadialGradient(16,16,0,16,16,16)
  fill.addColorStop(0,'rgba('+c+',1)');fill.addColorStop(.45,'rgba('+c+',.55)');fill.addColorStop(1,'rgba('+c+',0)')
  g.fillStyle=fill;g.fillRect(0,0,32,32)
  return sprite
 }
 // Where a grain is after t seconds. Null once it is back on the ground.
 function at(b,t,g){
  const h=b.u*t-.5*g*t*t
  return t<0||h<-.02&&t>.05?null:[b.x+b.e*t,b.y+b.n*t,b.z+h]
 }
 function draw(p,pen,view){
  if(!grains.length)return
  const {gravity:g,x,y,z,project,light,kind}=view,image=paint(kind,light)
  pen.save()
  grains=grains.filter(b=>{
   const t=p.time-b.born,spot=at(b,t,g)
   if(!spot||t>4)return false
   const seen=project(p,spot[0]-x,spot[1]-y,spot[2]-z)
   if(!seen)return true
   const [u,v,r]=seen,flight=2*b.u/g,age=t/flight
   const wide=1+1.8*age,size=b.veil?Math.max(3,Math.min(260,r*b.size*wide)):Math.max(1.3,r*b.size*2)
   pen.globalAlpha=b.veil?matter.gas.seen(.35,1,wide,1-age**3)*Math.min(1,t*9):.9*Math.min(1,2.6*(1-age))
   if(pen.globalAlpha>0)b.flat?pen.drawImage(image,u-2.2*size,v-.5*size,4.4*size,size):pen.drawImage(image,u-size,v-size,2*size,2*size)
   return true
  })
  pen.restore()
 }
 return {press,blow,wear,draw,at,tone,get tint(){return tone(soil)[1]},get coat(){return coat},get grains(){return grains},reset(){grains=[];coat=0}}
})()
if(typeof globalThis!=='undefined')globalThis.bootDust=bootDust
