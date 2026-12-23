// A small articulated hand rig in camera space. The palm frame mirrors
// left and right. Each knuckle rotates the remaining chain in depth.
globalThis.divine=(()=>{
 const toggle=$('divineHands')
 try{toggle.checked=localStorage.getItem('perigee.hands')!=='off'}catch{}
 toggle.onchange=()=>{try{localStorage.setItem('perigee.hands',toggle.checked?'on':'off')}catch{}}
 const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
 let start=-20,action='',dx=0,dy=0,lastInput=-10
 const now=()=>performance.now()/1000
 function cast(name){action=name;start=now();globalThis.instruments?.buzz('pump')}
 function move(x,y){dx=x;dy=y;lastInput=now()}
 function draw(p,name,r,tilt){
  if(!toggle.checked)return
  const quiet=still?.matches,t=quiet?0:now(),age=t-start
  const u=quiet||age<0?1:Math.min(1,age/.87),power=u<1?action:name
  const wave=Math.sin(Math.PI*u),pulse=Math.max(0,1-9*Math.abs(u-.58))
  const light=Math.min(1,Math.max(0,(p.sun?.[2]??.3)+.12)+(p.weather?.[3]||0)+(globalThis.worldEvents?.watchingBlast?.6:0))
  const shift=quiet?0:Math.max(0,1-3*(t-lastInput))
  // Reserve the lower corners occupied by the scale and power panels.
  const scale=Math.min(W/1320,H/810)
  const margin=Math.min(W*.41,Math.max(W*.17,Math.min(330*dpr,W*.31)+71*scale))
  const strength=1+Math.min(.22,Math.log1p(r||0)*.025)*wave
  for(const side of [-1,1]){
   const lead=side>0,sway=Math.sin(t*1.45+side*.8)
   let curl=.24,reach=0,roll=.42,lift=0,spread=.16,point=false,pinch=0,glow='#ffce77',dust=0
   switch(power){
    case 'Dig':curl+=wave*.92;lift=62*wave;roll+=.23*wave;break
    case 'Fill':curl=.08;lift=78*wave;spread=.26;break
    case 'Level':roll=1.1;lift=15+36*wave;curl=.06;reach=66*wave;break
    case 'Clear':reach=side*120*Math.sin(2*Math.PI*u);roll+=wave*.65;break
    case 'Scorch':curl=.56+.48*wave;glow='#ff7035';pinch=.4+wave*.55;break
    case 'River':point=lead;reach=54*Math.sin(2*Math.PI*u);glow='#79ebff';break
    case 'Garden':dust=1;glow='#baff85';roll+=.59;lift=48*wave;curl=.18;break
    case 'Meteor':if(lead){lift=117*Math.sin(2*Math.PI*u)+28*wave;curl+=.93*wave;reach=82*wave}break
    case 'Meteor shower':dust=-1;glow='#ff9147';lift=68*wave;spread+=.19*wave;curl=.55-.5*wave;break
    case 'Nuclear burst':if(lead){pinch=.52+wave*.45;curl=.64+pulse*.46;roll-=.45*pulse;lift=44*wave}break
    case 'Volcano':curl=1.12;lift=(lead?132:37)*wave;glow='#ff7236';break
    case 'Earthquake':curl=.59+wave*.62;lift=54*wave-70*pulse;reach=15*Math.sin(64*u)*pulse;break
    case 'Tornado':point=true;reach=36*Math.sin(4*Math.PI*u);lift=wave*(45+26*Math.cos(4*Math.PI*u));break
    case 'Tsunami':lift=58*wave;reach=78*wave;curl=.08;spread=.23;glow='#70c7ff';break
    case 'Forest fire':if(lead){pinch=.85-.8*wave;glow='#ff832a';dust=-1;lift=45*wave}break
    case 'Haboob':curl=.06;reach=side*Math.sin(2*Math.PI*u)*156;roll+=.6*wave;dust=1;break
   }
   const x=W*.5+side*(W*.5-margin-scale*reach)+dx*shift*18*scale
   ctx.save()
   ctx.translate(x,H-scale*(30+lift+3*sway+13*tilt-18*dy*shift))
   ctx.scale(-side*scale*strength,scale*strength);ctx.rotate(roll+side*shift*dx*.12)
   const shadow='#432633',mid=light>.42?'#be7852':'#945344',rim=light>.42?'#ffcf90':'#dea575'
   function stroke(a,b,width,color){
    ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
   }
   function bone(a,b,w){
    const len=Math.hypot(b[0]-a[0],b[1]-a[1])||1
    const nx=(a[1]-b[1])/len*w/2,ny=(b[0]-a[0])/len*w/2
    const g=ctx.createLinearGradient(a[0]-nx,a[1]-ny,a[0]+nx,a[1]+ny)
    g.addColorStop(0,shadow);g.addColorStop(.34,mid);g.addColorStop(.78,rim);g.addColorStop(1,'#ffe2a3')
    stroke(a,b,w+1.4,'#55312e');stroke(a,b,w,g)
   }
   function spark(a,r,color){
    const g=ctx.createRadialGradient(...a,0,...a,r)
    g.addColorStop(0,color);g.addColorStop(1,color+'00')
    ctx.fillStyle=g;ctx.fillRect(a[0]-r,a[1]-r,r*2,r*2)
   }
   ctx.lineCap='round'
   ctx.globalAlpha=.38;spark([0,-38],107,'#ffbb41');ctx.globalAlpha=1
   bone([-25,109],[0,-8],59)
   bone([0,-9],[-1,-46],75)
   for(let j=0;j<4;j++){
    let a=[(j-1.55)*19,-51-[0,10,13,9][j]]
    stroke([a[0]*.45,3],a,2,'#ffdf995e')
    const f=point?(j===3?.02:.97):curl+.05*Math.sin(t*1.5+j)
    const splay=(j-1.6)*spread+.08*shift*dx
    let z=0
    for(let k=0;k<3;k++){
     const angle=f*[.68,1.84,2.58][k],length=[.78,.96,1,.93][j]*[32,22,17][k]
     z+=Math.sin(angle)*length
     const b=[a[0]+Math.sin(splay)*length-z*.028,a[1]-Math.cos(angle)*length+.055*z]
     bone(a,b,(18-k*1.75)*(j?1:.86))
     if(k<2)stroke([b[0]-4,b[1]+2],[b[0]+3,b[1]+2],1,'#73363382')
     if(k===2&&angle<1.4)stroke(b,[b[0]-2*splay,b[1]+6],8,'#ffe0b29e')
     a=b
    }
    if(j===3&&point)spark(a,9,glow)
   }
   const thumb=[54-pinch*18,-42-pinch*10],tip=[60-pinch*35,-68+curl*19]
   bone([20,-9],thumb,24);bone(thumb,tip,19)
   if(pinch)spark(tip,15+13*pulse,glow)
   stroke([-25,9],[23,17],2,'#ffdf84')
   for(let j=0;j<14;j++){
    const v=(t*.67+j*.618)%1
    ctx.globalAlpha=Math.sin(v*Math.PI)*.84
    const a=dust?[31+Math.cos(j*7)*52,-81+dust*v*(60+wave*76)]:[Math.cos(14*j+v)*49,49-98*v]
    stroke(a,[a[0],a[1]+(dust?4:1)],dust?3:1.8,glow)
   }
   ctx.restore()
  }
 }
 return {cast,move,draw}
})()
