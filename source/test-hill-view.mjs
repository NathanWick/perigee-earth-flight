// The view leads the last tick, so that a press shows at once. Hills must not
// pay for that: running over bumps with uneven frames, it moves about as
// evenly as a view that is a tick late and only blends between two ticks.
import assert from 'node:assert/strict'
const {game:g,wasm:m}=await import('./timber-fixture.mjs'),{s}=g,DT=1/120
let seed=11;const random=()=>(seed=seed*16807%2147483647)/2147483647
const hills=[]
while(hills.length<16){
 const x=(random()-.5)*8000,y=(random()-.5)*8000,yaw=random()*6.283
 const grade=(m.elevation(x+25*Math.sin(yaw),y+25*Math.cos(yaw))-m.elevation(x,y))/25
 if(grade>.12&&grade<.8)hills.push([x,y,yaw])
}
function start(x,y,yaw){
 Object.assign(s,{time:0,accumulator:0,walk:true,third:true,feet:undefined,jump:0,jv:0,skid:0,falling:false,wings:false,v:0,east:0,north:0,stride:0,walkOrbit:0,orbitReturn:0,ducking:false,crouch:0,dashTime:0})
 parkour.stop(s);g.at(x,y);Object.assign(s,{yaw,tilt:.2,feet:undefined,body:0})
}
const at=(list,f)=>list.sort((a,b)=>a-b)[Math.floor(f*(list.length-1))]
// The limits are what a view that only blends reached while hills still took
// speed (build 409).
for(const [name,input,even] of [['walk',{forward:1},.16],['run',{forward:1,boost:true,jog:true},1.59],['sprint',{forward:1,boost:true,quick:true},2.5]]){
 const led=[],late=[]
 for(const [x,y,yaw] of hills){
  start(x,y,yaw);let was=g.local(),now=was,seen=[null,null],pace=[null,null]
  for(let i=0;i<300;i++){
   const dt=[1,.8,1.3,.9,2,.5,1,.5][i%8]/100
   s.accumulator+=dt
   while(s.accumulator+1e-12>=DT){g.walkStep(s,input);s.accumulator-=DT;was=now;now=g.local()}
   if(s.scramble||s.jump>0){seen=[null,null];pace=[null,null];continue}
   const t=Math.max(0,s.accumulator/DT),eyes=[g.alpine.local(g.walkingView(s)),[0,1].map(j=>was[j]+(now[j]-was[j])*t)]
   for(const j of [0,1]){
    const go=seen[j]&&eyes[j].map((v,k)=>(v-seen[j][k])/dt)
    if(go&&pace[j]&&i>50)[led,late][j].push(Math.hypot(go[0]-pace[j][0],go[1]-pace[j][1]))
    seen[j]=eyes[j];pace[j]=go
   }
  }
 }
 const a=at(led,.99),b=at(late,.99)
 console.log(name+' uphill: speed changes between two pictures up to '+a.toFixed(2)+' m/s, blended '+b.toFixed(2))
 assert(a<even,name+': the view is rougher on hills, '+a+' and not '+even)
}
// At the fastest sprint on foot the height stays calm too. It once left the
// soft lens at 18 m/s and came back below it, on every hill.
{
 const jolts=[]
 for(const [x,y,yaw] of hills){
  start(x,y,yaw);let was,pace,top=0
  for(let i=0;i<300;i++){
   const dt=[1,.8,1.3,.9,2,.5,1,.5][i%8]/100
   s.accumulator+=dt
   while(s.accumulator+1e-12>=DT){g.walkStep(s,{forward:1,boost:true,quick:true,runBoost:2});s.accumulator-=DT}
   if(s.scramble||s.jump>0){was=pace=null;continue}
   const p=g.walkingView(s),h=g.alpine.height(p)+p.h,go=was==null?null:(h-was)/dt
   if(go!=null&&pace!=null&&i>50)jolts.push(Math.abs(go-pace))
   was=h;pace=go
  }
 }
 const worst=at(jolts,.99)
 console.log('full sprint uphill: the height changes speed by up to '+worst.toFixed(2)+' m/s between two pictures')
 assert(worst<5,'the view jolts at a full sprint, '+worst)
}
// And a press still shows whole, from the first tick on.
start(0,-60,1)
for(let i=0;i<30;i++)g.walkStep(s,{})
for(let i=0;i<40;i++){
 g.walkStep(s,{forward:1,boost:true});s.accumulator=0
 const p=g.alpine.local(g.walkingView(s)),q=g.local()
 assert(Math.hypot(p[0]-q[0],p[1]-q[1])<.002,'the first steps of a run show late')
}
console.log('A press still shows at once')
