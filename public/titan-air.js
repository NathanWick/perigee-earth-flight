'use strict'
// The weather around a Titan. A body this tall wears cloud the way a mountain
// does: banks that catch under its shoulders and stream away on the lee side,
// and haze that lies around its feet. Every bank is a soft sprite of
// puffs.js, so the body stands in it and no edge shows where they meet.
globalThis.titanAir=(()=>{
 const TAU=2*Math.PI,SIDE=128
 const sat=v=>Math.max(0,Math.min(1,v)),smooth=(a,b,v)=>{const u=sat((v-a)/(b-a));return u*u*(3-2*u)}
 const mix=(a,b,u)=>a+(b-a)*u
 const rand=i=>{const v=Math.sin(i*127.1+11.7)*43758.55;return v-Math.floor(v)}
 function noise(x,y,seed){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,f=u*u*(3-2*u),g=v*v*(3-2*v),at=(a,b)=>rand(a*7.13+b*57.31+seed*131.7)
  return mix(mix(at(i,j),at(i+1,j),f),mix(at(i,j+1),at(i+1,j+1),f),g)
 }
 // How much cloud stands at a place on the sprite: billows on top, a frayed
 // and flatter underside, and nothing at all at the rim.
 function shape(seed){
  const d=new Float32Array(SIDE*SIDE)
  for(let j=0;j<SIDE;j++)for(let i=0;i<SIDE;i++){
   const x=(i+.5)/SIDE*2-1,y=(j+.5)/SIDE*2-1
   const wx=x+.22*(noise(x*2.1+9,y*2.1,seed)-.5),wy=y+.22*(noise(x*2.1,y*2.1+5,seed)-.5)
   const n=.5*noise(wx*2.6+3,wy*2.6+3,seed)+.27*noise(wx*5.4,wy*5.4,seed+1)+.15*noise(wx*11,wy*11,seed+2)+.08*noise(wx*23,wy*23,seed+3)
   const r=Math.hypot(wx*1.02,wy*(wy>0?1.18:1.04))
   d[j*SIDE+i]=smooth(.30,.78,n+.62*(1-r)-.16)*smooth(1,.62,Math.hypot(x,y))
  }
  return d
 }
 // Light falls in from above and one side and is lost on its way through.
 const looks={
  day:{lit:[255,252,246],shade:[156,174,198]},
  low:{lit:[255,214,168],shade:[132,124,150]},
  night:{lit:[84,99,128],shade:[24,31,46]},
  // Smoke of an explosion, brown with earth.
  smokeday:{lit:[226,211,190],shade:[104,90,80]},
  smokelow:{lit:[238,186,140],shade:[92,76,78]},
  smokenight:{lit:[74,74,86],shade:[22,23,30]},
  // Water in the air.
  sprayday:{lit:[246,250,252],shade:[176,192,204]},
  spraylow:{lit:[255,226,200],shade:[140,142,160]},
  spraynight:{lit:[70,80,100],shade:[30,36,48]},
  // Burning oil: black, with a brown edge.
  oilday:{lit:[92,82,72],shade:[20,18,18]},
  oillow:{lit:[112,78,58],shade:[20,16,18]},
  oilnight:{lit:[34,32,36],shade:[8,8,11]},
  fire:{lit:[255,240,196],shade:[255,122,28]}
 }
 const shapes=[],art=new Map()
 function sprite(kind,side,look){
  const key=kind+look+side
  if(art.has(key))return art.get(key)
  const d=shapes[kind]??=shape(3+17*kind),{lit,shade}=looks[look]
  const canvas=document.createElement('canvas');canvas.width=canvas.height=SIDE
  const pen=canvas.getContext('2d'),image=pen.createImageData(SIDE,SIDE),out=image.data
  for(let j=0;j<SIDE;j++)for(let i=0;i<SIDE;i++){
   const n=j*SIDE+i,a=d[n]
   if(!a)continue
   let through=0
   for(let q=1;q<=9;q++){const u=Math.round(i+side*q*2.1),v=Math.round(j-q*3.6);if(v<0||u<0||u>=SIDE)break;through+=d[v*SIDE+u]}
   // A thin edge lets the light through and glows.
   const light=.16+.84*Math.exp(-.30*through)*(.8+.2*(1-a))
   for(let c=0;c<3;c++)out[4*n+c]=mix(shade[c],lit[c],light)
   out[4*n+3]=255*a
  }
  pen.putImageData(image,0,0)
  art.set(key,canvas)
  return canvas
 }
 // Two looks share dawn and dusk, so nothing switches.
 function lights(up){
  if(up>.32)return [['day',1]]
  if(up>.10){const f=smooth(.10,.32,up);return [['low',1-f],['day',f]]}
  if(up>.02)return [['low',1]]
  if(up>-.12){const f=smooth(.02,-.12,up);return [['low',1-f],['night',f]]}
  return [['night',1]]
 }
 // From a place on the chart and a size to a place in the picture: distance,
 // across, down, and half the width and height. Null when it is out of view.
 // `nearest` is how close to the lens something may still be drawn.
 function lens(p,w,h,eye,nearest=12){
  const d0=p.shoulder||[0,0,0],g=p.basis,span=h/(w*p.fov)
  return (x,y,z,r,tall=1)=>{
   const a=x-eye.x-d0[0],b=y-eye.y-d0[1],c=z-eye.z-d0[2],d=g[2][0]*a+g[2][1]*b+g[2][2]*c
   if(d<nearest)return null
   const rx=r*span/d,ry=r*tall/(p.fov*d),u=.5+(g[0][0]*a+g[0][1]*b+g[0][2]*c)*span/d,v=.5-(g[1][0]*a+g[1][1]*b+g[1][2]*c)/(p.fov*d)
   return u+rx<0||u-rx>1||v+ry<0||v-ry>1?null:[d,u,v,rx,ry]
  }
 }
 // p: the view. eye: where it stands on the chart. titans: what giants.js
 // keeps about each, nearest first. lean: how the wind blows, [east, north].
 function layer(p,w,h,titans,eye,t,{hidden,wet=0,wind=[1,.3],light=false}={}){
  const puffs=[],tints=lights(p.sun?.[2]??.6),d0=p.shoulder||[0,0,0],put=lens(p,w,h,eye)
  const view=(x,y,z)=>{
   const a=x-eye.x-d0[0],b=y-eye.y-d0[1],c=z-eye.z-d0[2],g=p.basis
   return [0,1,2].map(i=>g[i][0]*a+g[i][1]*b+g[i][2]*c)
  }
  const span=h/(w*p.fov)
  // The light comes from the side of the picture where the sun stands.
  const side=p.sun&&p.basis[0][0]*p.sun[0]+p.basis[0][1]*p.sun[1]<0?-1:1
  const speed=Math.hypot(...wind)||1,wx=wind[0]/speed,wy=wind[1]/speed
  titans.slice(0,3).forEach((o,rank)=>{
   if(!(o.k>=.5)||!o.row)return
   const far=Math.hypot(o.x-eye.x,o.y-eye.y),there=sat(o.row[12])*(o.hp?1:smooth(3,0,t-o.dead))*(1-hidden(p.h,far))*smooth(2600,1500,eye.z-o.z-1200*o.k)
   if(there<.02)return
   const k=o.k,seed=1+(Number.isFinite(+o.id)?+o.id%977:[...String(o.id)].reduce((a,c)=>(a*31+c.charCodeAt(0))%977,7))
   const top=Math.max(480*k,o.face?o.face[2]-o.z:980*k),face=o.face&&view(...o.face)
   const few=light?.4:rank?.55:smooth(9000,3500,far)*.4+.6
   const add=(i,x,y,z,r,flat,thick,breath)=>{
    const seen=put(x,y,z,r,flat);if(!seen)return
    const [d,u,v,rx,ry]=seen
    // Close by a bank opens up, and it never hides the eyes.
    let shade=thick*there*smooth(.12,.95,d/r)
    if(!breath&&face&&face[2]>d*.96){
     const fu=.5+face[0]*span/face[2],fv=.5-face[1]/(p.fov*face[2]),wide=150*k*span/face[2]
     shade*=mix(.1,1,smooth(.55,1.25,Math.hypot((u-fu)/(rx+wide),(v-fv)/(ry+wide*w/h))))
    }
    if(shade>.012)for(const [look,share] of tints)if(share>.02)puffs.push([d,u,v,rx,ry,shade*share,sprite(i%2,side,look),0])
   }
   const every=(n,put)=>{for(let i=0;i<n;i++){const f=sat(few*n-i);if(f)put(i,f)}}
   // Banks form, drift around the body and dissolve again, each in its time.
   const life=(i,long)=>{const u=t/long+rand(seed+i*3.7);const at=u-Math.floor(u);return {at,seed:seed+i*13+97*(Math.floor(u)%50),on:smooth(0,.28,at)*smooth(1,.66,at)}}
   const cover=.86+.1*wet
   // Under the shoulders, and streaming off them.
   every(20,(i,f)=>{
    const l=life(i,70+40*rand(i+5)),a=TAU*rand(l.seed+1),g=rand(l.seed+2),ring=(230+150*g)*k,go=(l.at-.35)*(520+260*g)*k
    add(i,o.x+Math.cos(a)*ring+wx*go,o.y+Math.sin(a)*ring+wy*go,o.z+top*(.60+.17*rand(l.seed+3))+26*k*Math.sin(t*.05+i),(175+135*rand(l.seed+4))*k*(.8+.5*l.at),.5,cover*f*l.on*(.55+.45*g))
   })
   // A long thin plume on the lee side, from the back of the head.
   every(9,(i,f)=>{
    const l=life(i+40,46),out=(160+1150*l.at)*k
    add(i,o.x+wx*out-wy*(rand(l.seed)-.5)*190*k,o.y+wy*out+wx*(rand(l.seed)-.5)*190*k,o.z+top*(.90+.05*rand(l.seed+1))+70*k*l.at,(90+230*l.at)*k,.34,.6*cover*f*l.on)
   })
   // Around the hips, thinner.
   every(9,(i,f)=>{
    const l=life(i+80,95),a=TAU*rand(l.seed+1)+t*.004,ring=(330+170*rand(l.seed+2))*k
    add(i,o.x+Math.cos(a)*ring,o.y+Math.sin(a)*ring,o.z+top*(.30+.12*rand(l.seed+3)),(170+100*rand(l.seed+4))*k,.36,.5*cover*f*l.on)
   })
   // Haze on the ground, wide and low.
   every(10,(i,f)=>{
    const l=life(i+120,120),a=TAU*(i/10)+.5*rand(l.seed),ring=(260+330*rand(l.seed+2))*k
    add(i,o.x+Math.cos(a)*ring,o.y+Math.sin(a)*ring,o.z+(40+34*rand(l.seed+3))*k,(270+140*rand(l.seed+4))*k,.26,(.44+.2*wet)*f*l.on)
   })
   // It breathes, slowly. Up close you stand in it.
   if(o.hp&&o.face&&far<2600*k&&!light){
    const ax=o.face[0]-o.x,ay=o.face[1]-o.y,n=Math.hypot(ax,ay)||1,breath=(t/8.5+rand(seed))%1*8.5
    for(let i=0;i<9;i++){
     const age=breath-.24*i;if(age<0||age>5)continue
     const f=rand(i+seed),g=rand(i+seed+30),go=1-(1-age/5)**2,out=(30+230*go)*k,off=(f-.5)*(30+110*go)*k
     add(i,o.face[0]+ax/n*out-ay/n*off,o.face[1]+ay/n*out+ax/n*off,o.face[2]+((g-.6)*50*go-46-60*go)*k,(14+(48+26*f)*go)*k,.8,.6*smooth(0,.5,age)*matter.gas.seen(6,14,14+(48+26*f)*go,1-(age/5)**3),true)
    }
   }
  })
  return puffs.length?puffs:null
 }
 // The cloud of a Titan that blew up, for screens without the volume pass:
 // the same sizes as in blast.js, drawn with soft banks.
 function smoke(p,w,h,blasts,eye,nearest=12){
  const puffs=[],tints=lights(p.sun?.[2]??.6),put=lens(p,w,h,eye,nearest)
  const side=p.sun&&p.basis[0][0]*p.sun[0]+p.basis[0][1]*p.sun[1]<0?-1:1
  for(const q of blasts){
   const b=blastModel.shape(q),seed=q.x*.013+q.y*.007,grow=Math.log1p(b.t/3)
   if(b.fade<.01)continue
   const drift=.55*b.t*sat(b.rise/b.size),lean=(q.wind||[0,0]).map((v,i)=>v*drift+((i?q.sway?.y:q.sway?.x)||0))
   const add=(i,x,y,z,r,tall,thick,hot=0)=>{
    const seen=put(q.x+x,q.y+y,q.z+z,r,tall);if(!seen)return
    const shade=thick*b.fade*smooth(.05,.8,seen[0]/r)
    for(const [look,share] of tints)if(share*(1-hot)*shade>.012)puffs.push([...seen,shade*share*(1-hot),sprite(i%2,side,'smoke'+look),0])
    if(hot*shade>.012)puffs.push([Math.max(nearest,seen[0]*.995),...seen.slice(1),hot*shade,sprite(i%2,side,'fire'),0])
   }
   const hot=smooth(.04,.55,b.heat),up=b.burst?ramp01(b.t,3):1
   // Dust along the ground, then the stem, then the rolling cap.
   for(let i=0;i<18;i++){const a=TAU*i/18+rand(seed+i),r=b.skirt*(.45+.5*rand(seed+i+20));add(i,Math.cos(a)*r,Math.sin(a)*r,b.skirtHeight*(.4+.4*rand(seed+i+40)),b.size*(.35+.3*rand(seed+i+60))+.16*b.skirt,.45,.8)}
   for(let i=0;i<9;i++){const k=(i+.5)/9;add(i,lean[0]*k*k+b.size*.12*(rand(seed+i+80)-.5),lean[1]*k*k,b.rise*k,b.size*(.30+.22*(1-k)**2)+.12*b.cap*k,1.25,.85*up,hot*k*.5)}
   for(let i=0;i<26;i++){
    const a=i*2.4+.1*grow,out=b.cap*(i<6?.2:.62)*(.75+.35*rand(seed+i+100)),roll=TAU*rand(seed+i+120)+.5*grow
    add(i,lean[0]+Math.cos(a)*out,lean[1]+Math.sin(a)*out,b.rise+b.cap*.34*Math.sin(roll),b.cap*(.40+.2*rand(seed+i+140)),.85,.92,hot)
   }
  }
  return puffs.length?puffs:null
 }
 // What a fight knocks loose. `hits`: blows that landed, {t,x,y,z,a,k,air},
 // struck toward heading `a`. Each one throws a burst of dust that opens fast,
 // hangs, sinks and drifts off. `sore`: how battered each Titan is, 0 to 1:
 // smoke streams from its shoulders until it has settled.
 function dust(p,w,h,hits,titans,eye,t,{wind=[1,.3],light=false}={}){
  const puffs=[],tints=lights(p.sun?.[2]??.6),put=lens(p,w,h,eye),speed=Math.hypot(...wind)||1,wx=wind[0]/speed,wy=wind[1]/speed
  const side=p.sun&&p.basis[0][0]*p.sun[0]+p.basis[0][1]*p.sun[1]<0?-1:1
  const add=(i,x,y,z,r,tall,thick)=>{
   const seen=put(x,y,z,r,tall);if(!seen)return
   const shade=thick*smooth(.12,.95,seen[0]/r)
   if(shade>.012)for(const [look,share] of tints)if(share>.02)puffs.push([...seen,shade*share,sprite(i%2,side,'smoke'+look),0])
  }
  for(const q of hits.slice(-(light?4:9))){
   const age=t-q.t,long=q.air?9:7;if(age<0||age>long||q.k<.45)continue
   const k=Math.min(1.7,q.k),seed=q.t*7.31%997,open=1-Math.exp(-age*1.5),fade=.95*smooth(0,.12,age),still=1-(age/long)**2,go=age*age/(age+4),n=light?4:q.air?11:9
   for(let i=0;i<n;i++){
    const f=rand(seed+i),g=rand(seed+i+31),l=rand(seed+i+67)
    // On the skin it sprays back and to the sides. On the ground it rolls out.
    const a=q.air?q.a+Math.PI+(f-.5)*4.4:TAU*(i+.6*f)/n,out=(q.air?50+210*g:q.r+150*g)*open*k,drop=q.air?(90*l-30)*open-9*go*(.5+l):20+30*l
    const wide=44+(82+80*l)*open+9*go
    add(i,q.x+Math.cos(a)*out+wx*22*go,q.y+Math.sin(a)*out+wy*22*go,q.z+drop*k,wide*k,q.air?.86:.5,fade*matter.gas.seen(6+5*g,44,wide,still))
   }
  }
  for(const o of titans){
   const sore=sat(o.sore?.(t)||0);if(sore<.05||!(o.k>=.5)||!o.hp)continue
   const k=o.k,top=Math.max(480*k,o.face?o.face[2]-o.z:980*k),n=light?5:14
   for(let i=0;i<n;i++){
    const u=t/11+rand(i*3.1),at=u-Math.floor(u),s=i*13+97*(Math.floor(u)%50),a=TAU*rand(s+1),ring=(70+170*rand(s+2))*k,go=360*at**1.3*k
    add(i,o.x+Math.cos(a)*ring+wx*go,o.y+Math.sin(a)*ring+wy*go,o.z+top*(.62+.2*rand(s+3))+230*at*k,(44+170*at)*k,.95,sore*(.5+.45*rand(s+4))*smooth(0,.12,at)*matter.gas.seen(12,44,44+170*at,1-at*at))
   }
  }
  return puffs.length?puffs:null
 }
 const ramp01=(t,over)=>smooth(0,over,t)
 return {layer,smoke,dust,sprite,lights,lens}
})()
