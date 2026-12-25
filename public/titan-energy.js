'use strict'
// Energy a Titan gathers and lets go: beams, bolts, great spheres, the fire
// that stands around it, and shields. This file only knows light. Who fires,
// at whom and what it does there is told in giants.js, or in the file of a
// Titan that doesn't walk.
//
// A light is one of these, in metres on the chart:
//  {kind:'orb',at,r,power}               a ball of energy, gathering or flying
//  {kind:'beam',from,to,r,power}         a ray between two places
//  {kind:'burst',at,r,age}               where one lands, seconds ago
//  {kind:'aura',at,r,h,power}            flames around a body standing at `at`
//  {kind:'shield',at,r,power}            a bubble in front of a body
//  {kind:'trail',from,to,r,power}        what a body leaves that dashed by
// Each has `tint`, one of the names in `tints`, and may have `seed`.
globalThis.titanEnergy=(()=>{
 const TAU=2*Math.PI,SIDE=64
 const sat=v=>Math.max(0,Math.min(1,v)),smooth=(a,b,v)=>{const u=sat((v-a)/(b-a));return u*u*(3-2*u)}
 const mix=(a,b,u)=>a+(b-a)*u
 const rand=i=>{const v=Math.sin(i*127.1+11.7)*43758.55;return v-Math.floor(v)}
 const tints={ember:[255,112,28],frost:[64,164,255],gold:[255,190,48],jade:[58,255,170],violet:[186,86,255],storm:[120,214,255]}
 const art=new Map()
 function canvas(key,paint){
  if(art.has(key))return art.get(key)
  const c=document.createElement('canvas');c.width=c.height=SIDE
  const pen=c.getContext('2d'),image=pen.createImageData(SIDE,SIDE)
  for(let j=0;j<SIDE;j++)for(let i=0;i<SIDE;i++){
   const [r,g,b,a]=paint((i+.5)/SIDE*2-1,(j+.5)/SIDE*2-1);image.data.set([r,g,b,255*sat(a)],4*(j*SIDE+i))
  }
  pen.putImageData(image,0,0);art.set(key,c);return c
 }
 // White in the middle, its colour around that, then nothing.
 const core=()=>canvas('core',(x,y)=>[255,255,255,smooth(1,.42,Math.hypot(x,y))])
 const halo=tint=>canvas('halo'+tint,(x,y)=>[...tints[tint],Math.max(0,1-Math.hypot(x,y))**1.7])
 const ring=tint=>canvas('ring'+tint,(x,y)=>{const r=Math.hypot(x,y);return [...tints[tint],smooth(.62,.86,r)*smooth(1,.9,r)+.10*smooth(.9,.3,r)]})
 // A tongue of fire, wide at the foot.
 const flame=tint=>canvas('flame'+tint,(x,y)=>{
  const up=(1-y)/2,wide=.62*Math.pow(sat(1-up),.6)*smooth(0,.16,up),q=Math.abs(x+.16*Math.sin(up*7)*up)/Math.max(.01,wide),c=tints[tint],a=smooth(1,.15,q)
  return [...c.map(v=>mix(v,255,.55*a*a*(1-up))),a*smooth(1,.55,up)]
 })
 // `lens` turns a place and a size into a place in the picture (titanAir.lens).
 function layer(lens,lights,t,{light=false}={}){
  const puffs=[]
  const add=(x,y,z,r,tall,power,image,solid)=>{
   if(power<.01)return
   // The white heart lies in front of its own glow.
   const q=lens(x,y,z,r,tall);if(q)puffs.push([image===art.get('core')?Math.max(q[0]*.9,q[0]-2.5*r):q[0],q[1],q[2],q[3],q[4],Math.min(1,power*smooth(.05,.5,q[0]/r)),image,solid?0:1])
  }
  const orb=(x,y,z,r,tint,power,seed)=>{
   const beat=1+.07*Math.sin(t*31+seed)+.05*Math.sin(t*47+2*seed)
   // Light alone is lost against a bright sky, so its colour covers a little.
   add(x,y,z,2.5*r*beat,1,.8*power,halo(tint),true);add(x,y,z,4.2*r*beat,1,.5*power,halo(tint));add(x,y,z,1.7*r,1,.7*power,halo(tint));add(x,y,z,.95*r*beat,1,power,core(),true)
  }
  for(const a of lights){
   const {tint,power=1,seed=1,r}=a
   if(a.kind==='orb'){
    orb(...a.at,r,tint,power,seed)
    // While it gathers, sparks fly in from all around.
    if(a.gather)for(let i=0,n=light?6:16;i<n;i++){
     const f=(t*1.5+rand(seed+i))%1,s=seed+7*i+Math.floor(t*1.5+rand(seed+i)),b=TAU*rand(s),c=2*rand(s+1)-1,far=(1-f)**1.4*7*r+r*.5,q=Math.sqrt(1-c*c)
     add(a.at[0]+far*q*Math.cos(b),a.at[1]+far*q*Math.sin(b),a.at[2]+far*c,r*.24*(.4+f),1,power*smooth(0,.3,f),halo(tint))
    }
   }else if(a.kind==='beam'||a.kind==='trail'){
    const {from,to}=a,d=to.map((v,i)=>v-from[i]),long=Math.hypot(...d),thin=a.kind==='trail',step=(light?1.1:.62)*r,rest=[]
    const n=Math.min(light?90:260,Math.max(2,Math.ceil(long/step)))
    for(let i=0;i<=n;i++){
     // Pulses run along it, and it swells where it starts.
     const f=i/n,s=f*long,wave=1+.16*Math.sin(s/r*1.3-t*26+seed)+.10*Math.sin(s/r*2.9-t*41),at=from.map((v,j)=>v+d[j]*f)
     const sway=thin?0:.10*r*Math.sin(s/r*.7-t*19)
     const fade=thin?f*f:1,w=r*wave*(thin?.4+.6*f:mix(1.35,1,smooth(0,3*r/Math.max(long,3*r),f)))
     add(at[0],at[1],at[2]+sway,1.9*w,1,(thin?.34:.62)*power*fade,halo(tint),true)
     add(at[0],at[1],at[2]+sway,3*w,1,.16*power*fade,halo(tint))
     if(!thin)rest.push([at[0],at[1],at[2]+sway,.62*w])
    }
    for(const q of rest)add(...q,1,.9*power,core(),true)
    if(!thin){orb(...from,1.5*r,tint,.9*power,seed);orb(...to,(1.7+.3*Math.sin(t*37))*r,tint,power,seed+3)}
   }else if(a.kind==='burst'){
    const age=a.age,life=1.5+r/160
    if(age<0||age>life)continue
    const f=age/life,go=1-(1-f)**3,out=(1-f)**1.5
    add(...a.at,r*(1.1+2.0*go),1,.95*out,halo(tint),true);add(...a.at,r*(1.4+2.8*go),1,.8*out*out,halo(tint));add(...a.at,r*(.8+.7*go),1,smooth(.42,0,f),core(),true)
    // The front runs out as a ring, and sparks fall away in arcs.
    add(...a.at,r*(.5+3.3*go),1,.75*out,ring(tint))
    if(!a.air)add(a.at[0],a.at[1],a.at[2]+.05*r,r*(.6+4.4*go),.16,.8*out,ring(tint))
    for(let i=0,n=light?8:22;i<n;i++){
     const b=TAU*rand(seed+i),c=.15+.95*rand(seed+3*i+1),v=r*(1.5+2.6*rand(seed+5*i+2)),h=v*go
     add(a.at[0]+h*Math.cos(b)*c,a.at[1]+h*Math.sin(b)*c,a.at[2]+h*(1.1-c)-.5*9.8*age*age*4,r*.17*(1-.7*f),1,smooth(1,.55,f),halo(tint))
    }
   }else if(a.kind==='aura'){
    // Flames climb the body all around and part above its head.
    const n=light?14:52
    for(let i=0;i<n;i++){
     const speed=.75+.5*rand(i+seed),u=t*speed+rand(3*i+seed),f=u-Math.floor(u),s=seed+11*i+53*Math.floor(u),b=TAU*rand(s)
     const near=a.r*(1.02-.42*f*f)*(.82+.3*rand(s+1)),z=a.at[2]+a.h*(.03+1.02*f),size=a.r*(.50+.40*rand(s+2))*(1-.35*f)
     add(a.at[0]+near*Math.cos(b),a.at[1]+near*Math.sin(b),z,size,1.9,.60*power*smooth(0,.12,f)*smooth(1,.5,f),flame(tint),i%3>0)
    }
    add(a.at[0],a.at[1],a.at[2]+.5*a.h,a.r*2.1,1.35,.34*power*(1+.2*Math.sin(t*23)),halo(tint))
    add(a.at[0],a.at[1],a.at[2]+.02*a.h,a.r*2.3,.16,.5*power,ring(tint))
   }else if(a.kind==='shield'){
    add(...a.at,r*(1+.02*Math.sin(t*29)),1,.85*power,ring(tint));add(...a.at,r*.9,1,.22*power,halo(tint))
   }
  }
  return puffs
 }
 return {layer,tints}
})()
