// A small articulated hand rig in camera space, seen from the back of the
// hand. The palm frame mirrors left and right. Each knuckle rotates the
// remaining chain in depth, so a closing finger folds behind the palm.
globalThis.divine=(()=>{
 const toggle=$('divineHands')
 try{toggle.checked=localStorage.getItem('perigee.hands')!=='off'}catch{}
 toggle.onchange=()=>{try{localStorage.setItem('perigee.hands',toggle.checked?'on':'off')}catch{}}
 const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
 let start=-20,action='',dx=0,dy=0,lastInput=-10,last=0
 // The pose each hand is easing from, so changing power never snaps.
 const held={}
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
  const ease=quiet?1:1-Math.exp(-Math.min(.1,Math.max(0,t-last))*14);last=t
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
   const pose=held[side]||={curl,reach,roll,lift,spread,pinch,point:+point}
   const goal={curl,reach,roll,lift,spread,pinch,point:+point}
   for(const k in goal)pose[k]+=(goal[k]-pose[k])*ease
   ;({curl,reach,roll,lift,spread,pinch}=pose)
   const x=W*.5+side*(W*.5-margin-scale*reach)+dx*shift*18*scale
   ctx.save()
   ctx.translate(x,H-scale*(38+lift+3*sway+13*tilt-18*dy*shift))
   ctx.scale(-side*scale*strength,scale*strength);ctx.rotate(roll+side*shift*dx*.12)
   const tone=(night,day)=>'rgb('+day.map((v,i)=>Math.round(night[i]+(v-night[i])*Math.min(1,light*1.6)))+')'
   const edge=tone([54,30,40],[96,50,42]),shade=tone([108,66,66],[158,92,66])
   const skin=tone([160,106,92],[212,146,108]),lit=tone([202,146,120],[243,194,150])
   function spark(a,r,color){
    const g=ctx.createRadialGradient(...a,0,...a,r)
    g.addColorStop(0,color);g.addColorStop(1,color+'00')
    ctx.fillStyle=g;ctx.fillRect(a[0]-r,a[1]-r,r*2,r*2)
   }
   function blush(a,r,color){
    const g=ctx.createRadialGradient(...a,0,...a,r)
    g.addColorStop(0,color);g.addColorStop(1,color.replace('rgb(','rgba(').replace(')',',0)'))
    ctx.fillStyle=g;ctx.fillRect(a[0]-r,a[1]-r,r*2,r*2)
   }
   // Round a limb across its width: shaded edge, body, light, soft far edge.
   function round(a,nx,ny,w){
    const g=ctx.createLinearGradient(a[0]-nx*w,a[1]-ny*w,a[0]+nx*w,a[1]+ny*w)
    g.addColorStop(0,shade);g.addColorStop(.36,skin);g.addColorStop(.7,lit);g.addColorStop(1,skin)
    return g
   }
   // One tapered outline through every joint, with no seam between bones.
   function limb(pts,widths,angle){
    const nx=Math.cos(angle),ny=Math.sin(angle),n=pts.length-1
    // Bones that fold back wind the other way, so each piece fills alone.
    const pieces=[]
    for(let i=0;i<n;i++){
     const [a,b]=[pts[i],pts[i+1]],[v,w]=[widths[i],widths[i+1]],piece=new Path2D()
     piece.moveTo(a[0]-nx*v,a[1]-ny*v);piece.lineTo(b[0]-nx*w,b[1]-ny*w)
     piece.lineTo(b[0]+nx*w,b[1]+ny*w);piece.lineTo(a[0]+nx*v,a[1]+ny*v);piece.closePath()
     const ends=new Path2D()
     if(!i)ends.arc(a[0],a[1],v,0,7)
     ends.moveTo(b[0]+w,b[1]);ends.arc(b[0],b[1],w,0,7)
     pieces.push(piece,ends)
    }
    ctx.strokeStyle=edge;ctx.lineWidth=2.2;for(const piece of pieces)ctx.stroke(piece)
    ctx.fillStyle=round(pts[0],nx,ny,widths[0]);for(const piece of pieces)ctx.fill(piece)
   }
   function nail(b,angle,squash,w){
    ctx.save();ctx.translate(...b);ctx.rotate(angle);ctx.scale(1,squash)
    ctx.beginPath();ctx.moveTo(-w,2);ctx.bezierCurveTo(-w,-w*1.5,w,-w*1.5,w,2);ctx.quadraticCurveTo(0,w*1.25,-w,2)
    ctx.fillStyle=tone([212,162,146],[250,214,190]);ctx.fill()
    ctx.strokeStyle=shade;ctx.lineWidth=.7;ctx.stroke()
    ctx.restore()
   }
   function crease(a,angle,w,alpha){
    ctx.save();ctx.translate(...a);ctx.rotate(angle);ctx.globalAlpha=alpha
    ctx.strokeStyle=shade;ctx.lineWidth=1.1
    for(const y of [-1.8,1.6]){ctx.beginPath();ctx.moveTo(-w,y);ctx.quadraticCurveTo(0,y-1.8,w,y);ctx.stroke()}
    ctx.restore()
   }
   ctx.lineCap='round';ctx.lineJoin='round'
   ctx.globalAlpha=(.12+.2*wave);spark([4,-46],112,glow);ctx.globalAlpha=1
   // Fingers and thumb sit behind the back of the hand.
   const tips=[],roots=[],open=[]
   for(let j=0;j<4;j++){
    let a=[[-31,-44],[-11,-55],[10,-57],[29,-50]][j]
    roots.push(a)
    const f=curl+(pose.point*((j===3?.02:.97)-curl))+.05*Math.sin(t*1.5+j)
    const splay=(j-1.6)*spread+.08*shift*dx,pts=[a],bends=[]
    let z=0
    for(let k=0;k<3;k++){
     const angle=f*[.68,1.84,2.58][k],length=[.8,.96,1.04,.95][j]*[36,23,18][k]
     z+=Math.sin(angle)*length
     a=[a[0]+Math.sin(splay)*length*Math.cos(Math.min(angle,2.2))-z*.028,a[1]-Math.cos(angle)*length+.055*z]
     pts.push(a);bends.push(angle)
    }
    const thick=j?1:.86,widths=[10.4,9.5,8.5,7.1].map(v=>v*thick)
    limb(pts,widths,splay)
    if(bends[1]<1.3)crease(pts[1],splay,widths[1]*.6,.5)
    if(bends[2]<1.3)crease(pts[2],splay,widths[2]*.55,.4)
    if(bends[2]<1.35)nail([pts[3][0]+Math.sin(splay)*1.5,pts[3][1]-1.5],splay,Math.max(.25,Math.cos(bends[2])),4.7*thick)
    tips.push(pts[3]);open.push(bends[2]<1.6)
   }
   const joint=[50-pinch*13,-29-pinch*9],tip=[63-pinch*34,-59+curl*16-pinch*5]
   const bend=Math.atan2(tip[0]-joint[0],joint[1]-tip[1])
   limb([[20,0],[37,-15],joint,tip],[17,13.4,10.8,8.4],.72)
   crease(joint,bend,6,.45);nail([tip[0]+Math.sin(bend)*1.5,tip[1]-1.5],bend,.95,5.4)
   // The back of the hand and the forearm are one shape.
   const back=()=>{
    ctx.beginPath();ctx.moveTo(-42,300);ctx.lineTo(-31,128)
    ctx.bezierCurveTo(-27,70,-21,42,-23,20);ctx.bezierCurveTo(-26,-4,-40,-20,-41,-42)
    ctx.quadraticCurveTo(-39,-54,-28,-53);ctx.quadraticCurveTo(-20,-55,-15,-63)
    ctx.quadraticCurveTo(-8,-67,0,-62);ctx.quadraticCurveTo(8,-69,17,-63)
    ctx.quadraticCurveTo(23,-57,31,-59);ctx.quadraticCurveTo(41,-55,39,-42)
    ctx.quadraticCurveTo(38,-31,47,-22);ctx.bezierCurveTo(38,-6,25,8,24,22)
    ctx.bezierCurveTo(23,44,29,70,35,128);ctx.lineTo(46,300)
   }
   back();ctx.fillStyle=round([0,0],1,.12,44);ctx.fill()
   ctx.save();back();ctx.clip()
   // Knuckles, the hollows between them and the tendons that feed them.
   for(let j=0;j<4;j++){
    const [u,v]=roots[j]
    if(j<3){
     const [m,n]=roots[j+1]
     ctx.globalAlpha=.42;blush([(u+m)/2,(v+n)/2-3],13,shade)
    }
    ctx.globalAlpha=.75;blush([u+1,v+2],12,lit)
    ctx.globalAlpha=.3;ctx.strokeStyle=lit;ctx.lineWidth=3.2
    ctx.beginPath();ctx.moveTo(u,v+9);ctx.quadraticCurveTo(u*.62,v*.4,u*.3,8);ctx.stroke()
   }
   ctx.globalAlpha=.4;blush([33,-16],22,shade)
   ctx.globalAlpha=1
   ctx.restore()
   // A curved gold cuff finishes the wrist.
   const gold=ctx.createLinearGradient(-26,0,27,0)
   for(const [at,night,day] of [[0,[70,44,26],[128,82,32]],[.4,[150,108,56],[222,170,78]],[.68,[204,166,104],[255,236,172]],[1,[96,62,34],[164,110,44]]])gold.addColorStop(at,tone(night,day))
   ctx.beginPath();ctx.moveTo(-25,28);ctx.quadraticCurveTo(0,40,26,28);ctx.lineTo(28,46);ctx.quadraticCurveTo(0,59,-26,46);ctx.closePath()
   ctx.fillStyle=gold;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=1.4;ctx.stroke()
   ctx.globalAlpha=.4+.6*wave;ctx.strokeStyle=glow;ctx.lineWidth=1.8
   ctx.beginPath();ctx.moveTo(-24,37);ctx.quadraticCurveTo(0,49,26,37);ctx.stroke();ctx.globalAlpha=1
   // Power gathers at the fingertips while a cast plays.
   if(wave>.02){ctx.globalAlpha=wave*.7;tips.forEach((a,j)=>open[j]&&spark(a,13,glow));ctx.globalAlpha=1}
   if(pose.point>.5)spark(tips[3],11,glow)
   if(pinch>.05)spark([(tip[0]+tips[3][0])/2,(tip[1]+tips[3][1])/2],15+13*pulse,glow)
   for(let j=0;j<14;j++){
    const v=(t*.67+j*.618)%1
    ctx.globalAlpha=Math.sin(v*Math.PI)*.84
    const a=dust?[31+Math.cos(j*7)*52,-81+dust*v*(60+wave*76)]:[Math.cos(14*j+v)*49,49-98*v]
    ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(a[0],a[1]+(dust?4:1));ctx.strokeStyle=glow;ctx.lineWidth=dust?3:1.8;ctx.stroke()
   }
   ctx.restore()
  }
 }
 return {cast,move,draw}
})()
