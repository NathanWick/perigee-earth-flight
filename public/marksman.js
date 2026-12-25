// Long shots. The round is a real object: it leaves along the sight line,
// slows in the air, falls, and strikes whatever stands there when it
// arrives. The marks in the sight come from the same flight as the round.
const marksman=globalThis.marksman=(()=>{
 const MUZZLE=700,DRAG=.00045,ZERO=100,STEP=1/120,REACH=1600
 // The opening stretch resolves with the trigger, so a close shot is instant.
 const OPENING=.08
 const powers=[4,6,10,16,25],rounds=[],marks=[]
 let power=1,shift={from:6,at:-1e4},owner,last=0,note=null
 let kick=null,aim=1,sight={range:0},sightAt=-1
 try{aim=Math.max(.5,Math.min(2.5,Number(localStorage.getItem('nmc.rifleAim'))/100||1))}catch{}
 const calm=[0,0,0]
 const gravity=()=>typeof localGravity==='function'?localGravity(typeof s==='object'&&s?.body||0,0):9.81
 // Air slows the round toward its own motion, so a wind across the shot
 // carries it sideways, more the longer it flies.
 function advance(o,dt,g,air){
  const [a,b,c]=air||calm,v=Math.hypot(o.vx-a,o.vy-b,o.vz-c),k=Math.exp(-DRAG*v*dt)
  o.vx=a+(o.vx-a)*k;o.vy=b+(o.vy-b)*k;o.vz=c+(o.vz-c)*k-g*dt
  o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt
 }
 // Metres below the bore for every 10 m of a level shot.
 let table,tableG
 function drops(g){
  if(table&&tableG===g)return table
  const o={x:0,y:0,z:0,vx:MUZZLE,vy:0,vz:0},out=[0];let n=1
  for(let i=0;i<4000&&n<=REACH/10;i++){
   const x=o.x,z=o.z;advance(o,STEP,g)
   while(n<=REACH/10&&n*10<=o.x){out[n]=-(z+(o.z-z)*(n*10-x)/(o.x-x));n++}
  }
  while(n<=REACH/10)out[n]=out[n++-1]
  tableG=g;return table=out
 }
 const fallAt=(r,g)=>{const t=drops(g),i=Math.max(0,Math.min(t.length-1.001,r/10)),j=Math.floor(i);return t[j]+(t[j+1]-t[j])*(i-j)}
 const zeroAngle=g=>fallAt(ZERO,g)/ZERO
 // How far over the target to aim, as a tangent, for a level shot. The marks
 // know the drop only. The wind is for the shooter to read from the trees.
 const hold=(r,g=gravity())=>r<=0?0:fallAt(r,g)/r-zeroAngle(g)
 function fire(x,y,z,ray,world){
  const g=gravity(),flat=Math.hypot(ray[0],ray[1]),a=zeroAngle(g)
  // Raise the bore by the zero, square to the sight line.
  const up=flat>1e-5?[-ray[2]*ray[0]/flat,-ray[2]*ray[1]/flat,flat]:[0,0,0]
  const v=ray.map((n,i)=>MUZZLE*(n+a*up[i]))
  const o={x,y,z,vx:v[0],vy:v[1],vz:v[2],g,world,owner:s,gone:0,left:0,trail:[[x,y,z]],near:null}
  rounds.push(o);if(rounds.length>8)rounds.shift()
  fly(o,OPENING)
  return !!o.struck
 }
 function fly(o,time){
  o.left+=time
  while(o.left>=STEP&&!o.done){
   // Check up to a few metres at once. Every check is a straight piece.
   const n=Math.min(2,Math.floor(o.left/STEP)),from=[o.x,o.y,o.z]
   const air=globalThis.breeze?.at(o.owner,...from)
   for(let i=0;i<n;i++)advance(o,STEP,o.g,air)
   o.left-=n*STEP
   const d=[o.x-from[0],o.y-from[1],o.z-from[2]],len=Math.hypot(...d),ray=d.map(n=>n/len)
   const hit=o.world.step(from,ray,len,o.gone,o)
   if(hit){
    o.done=true;o.end=s.time;o.gone+=hit.d
    const at=from.map((n,i)=>n+ray[i]*hit.d);o.trail.push(at)
    if(hit.victim){o.struck=true;note={text:'Hit · '+Math.round(o.gone)+' m',time:s.time}}
    else marks.push({at,time:s.time,size:.35+.0011*o.gone})
    if(marks.length>12)marks.shift()
    o.world.end(o,hit,at)
   }else{
    o.gone+=len;o.trail.push([o.x,o.y,o.z]);if(o.trail.length>240)o.trail.shift()
    if(o.gone>REACH){o.done=true;o.end=s.time;o.world.end(o,null,[o.x,o.y,o.z])}
   }
  }
 }
 // Which side of the closest animal the round passed, for the next try.
 function missText(o){
  const n=o.near
  if(!n||n.gap>7)return ''
  const side=Math.abs(n.side)>Math.abs(n.high)
  const by=Math.abs(side?n.side:n.high)
  return by.toFixed(1)+' m '+(side?n.side>0?'right':'left':n.high>0?'high':'low')+' at '+Math.round(n.d)+' m'
 }
 function watch(o,a,from,ray,len,gone,centre){
  const d=[a.x-from[0],a.y-from[1],centre-from[2]]
  const t=d[0]*ray[0]+d[1]*ray[1]+d[2]*ray[2]
  if(t<0||t>len)return
  const x=ray[0]*t-d[0],y=ray[1]*t-d[1],high=ray[2]*t-d[2],gap=Math.hypot(x,y,high)
  if(gap<(o.near?.gap??9)){
   const flat=Math.hypot(ray[0],ray[1])||1
   o.near={gap,high,side:(x*ray[1]-y*ray[0])/flat,d:gone+t}
  }
 }
 // The muzzle rises at once and settles most of the way back by itself.
 function recoil(){
  const zoom=s.scoped?magnification():1,steady=1-.4*Math.min(1,(s.crouch||0)/.6)
  const calm=typeof motionFx!=='undefined'&&motionFx.steady?.4:1
  const size=.034*zoom**-.7*steady*calm
  kick={size,side:size*.32*(Math.random()*2-1),time:s.time,done:0,owner:s}
 }
 function settle(){
  if(!kick)return
  const t=s.time-kick.time
  if(kick.owner!==s||t<0||t>1.6){kick=null;return}
  const shape=(1-Math.exp(-t/.028))*(.22+.78*Math.exp(-t/.2)),d=shape-kick.done
  kick.done=shape
  s.tilt=Math.max(-1.34,Math.min(1.54,s.tilt-d*kick.size))
  if(typeof turnWalker==='function')turnWalker(s,d*kick.side)
 }
 function frame(){
  if(owner!==s||s.time<last-.5){owner=s;rounds.length=marks.length=0;kick=note=null;last=s.time;sight={range:0}}
  const dt=Math.min(.25,Math.max(0,s.time-last));last=s.time
  settle()
  if(dt)for(const o of rounds)if(!o.done)fly(o,dt)
  for(let i=rounds.length-1;i>=0;i--)if(rounds[i].done&&s.time-rounds[i].end>.5)rounds.splice(i,1)
  while(marks.length&&s.time-marks[0].time>1.5)marks.shift()
 }
 const flying=()=>rounds.some(o=>!o.done)
 function magnification(){
  const u=Math.max(0,Math.min(1,(performance.now()-shift.at)/160)),k=u*u*(3-2*u)
  return shift.from+(powers[power]-shift.from)*k
 }
 function change(step){
  const next=Math.max(0,Math.min(powers.length-1,power+Math.sign(step)))
  if(next===power)return false
  shift={from:magnification(),at:performance.now()};power=next
  return true
 }
 // Turning slows as the view narrows, a little less than in proportion.
 const turn=()=>aim*1.25*(6/magnification())**.8
 const mouse=()=>aim*(6/magnification())**.9
 const hip=()=>aim*1.17
 // What the sight rests on. A few readings a second are plenty.
 function range(){
  const now=performance.now()
  if(now-sightAt>110){sightAt=now;sight=typeof trail!=='undefined'&&trail.sightRange?.(REACH)||{range:0}}
  return sight
 }
 function draw(p){
  if(!rounds.length&&!marks.length&&!note||typeof alpine==='undefined')return
  const [x,y]=alpine.local(s),eye=alpine.height(p)+p.h
  const show=a=>pointInView(p,a[0]-x,a[1]-y,a[2]-eye)
  ctx.save();ctx.lineCap='round'
  for(const o of rounds){
   const fade=o.done?Math.max(0,1-(s.time-o.end)/.5):1,n=o.trail.length
   let prev
   for(let i=Math.max(1,n-90);i<n;i++){
    const at=show(o.trail[i])
    if(prev&&at){
     ctx.strokeStyle='rgba(235,244,255,'+(.3*fade*(i-n+91)/90)+')'
     ctx.lineWidth=dpr*1.5;ctx.beginPath();ctx.moveTo(prev[0],prev[1]);ctx.lineTo(at[0],at[1]);ctx.stroke()
    }
    prev=at
   }
   if(!o.done&&prev){
    ctx.fillStyle='#fff3bd';ctx.beginPath();ctx.arc(prev[0],prev[1],Math.max(1.6*dpr,.05*prev[2]),0,Math.PI*2);ctx.fill()
   }
  }
  // Dust where a round struck the ground.
  for(const o of marks){
   const at=show(o.at),t=(s.time-o.time)/1.5
   if(!at||t<0||t>1)continue
   const wide=.35+1.5*Math.sqrt(t),r=Math.max(2.5*dpr,at[2]*o.size*wide)
   const puff=ctx.createRadialGradient(at[0],at[1]-r*.6,0,at[0],at[1]-r*.6,r)
   puff.addColorStop(0,'rgba(214,190,150,'+.85*matter.gas.seen(12,.35,wide,1-t*t)+')');puff.addColorStop(1,'rgba(190,165,128,0)')
   ctx.fillStyle=puff;ctx.beginPath();ctx.arc(at[0],at[1]-r*.6,r,0,Math.PI*2);ctx.fill()
  }
  ctx.restore()
 }
 // The lower post carries one mark for each range that has room.
 function reticle(p,R){
  const g=gravity(),scale=H/p.fov,out=[];let prior=0
  for(const r of [200,300,400,500,600,700,800,900,1000,1200,1400]){
   const y=hold(r,g)*scale
   if(y>R*.86)break
   if(y-prior<13*dpr)continue
   out.push({r,y});prior=y
  }
  return out
 }
 const slider=typeof document!=='undefined'&&document.getElementById?.('rifleAim')
 if(slider){
  const label=document.getElementById('rifleAimRead')
  const show=()=>{label.textContent=Math.round(aim*100)+'%';slider.setAttribute('aria-valuetext',Math.round(aim*100)+' percent')}
  slider.value=Math.round(aim*100);show()
  slider.oninput=()=>{aim=Number(slider.value)/100;show();try{localStorage.setItem('nmc.rifleAim',slider.value)}catch{}}
 }
 return {fire,frame,draw,recoil,range,reticle,hold,watch,missText,change,magnification,turn,mouse,hip,flying,
  get power(){return powers[power]},get note(){return note&&s.time-note.time<1.8&&s.time>=note.time?note.text:''},reach:REACH}
})()
