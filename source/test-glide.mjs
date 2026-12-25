// Even motion through uneven frames, a ship that glides between fixed ticks,
// jumps that forgive the player's timing and pad taps shorter than a frame.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const js=name=>read('public/'+name+'.js','utf8')
const game=Function(js('physics')+'\n'+js('universe')+`
 const flightDeck={advance(){},settings:{level:true}}
 return {home,fly,framePace,walkingView,flyingView,mountView,askJump,jumpSpeed,jumpEarly,jumpLate,board,liftOff,setGeo,airborne,cameraArm,gapFader,R,HOME_LON,DT}`)()
const {home,fly,framePace,flyingView,mountView,askJump,jumpSpeed}=game
{
 // How far the view moves for each millisecond the last frame stayed up.
 const worst=(frames,pace)=>{let w=0,total=0;frames.forEach((dt,i)=>{const d=pace?pace.take(dt):dt;total+=d;if(i>30&&frames[i+1])w=Math.max(w,d/frames[i+1])});return [w,total]}
 const even=Array(60).fill(1/60),hitch=[...even,.09,...even]
 assert(worst(hitch)[0]>5)
 const pace=framePace(),[leap,total]=worst(hitch,pace)
 assert(leap<2.05,'the view leaps '+leap+' times its speed')
 assert(Math.abs(total+pace.owed-hitch.reduce((a,b)=>a+b))<1e-9,'time was lost')
 assert(pace.owed<.001,'the world caught up')
 const steady=framePace()
 for(const dt of even)assert(Math.abs(steady.take(dt)-dt)<1e-9,'a steady game is untouched')
 // Never more than 0.12 s behind, however bad it gets.
 const rough=framePace()
 for(let i=0;i<500;i++){rough.take([.016,.2,.05,1.5,.033][i%5]);assert(rough.owed<=.12+1e-9)}
 assert.equal(rough.take(0),0)
 console.log('A 90 ms hitch: the view moves at most '+leap.toFixed(1)+' times its speed, and no time is lost')
}
for(const hz of [60,75,120,144,165,240]){
 const s=home();game.board(s);s.landed=false
 game.setGeo(s,.3,.3,.4,3000)
 const q={forward:1,turn:.3}
 for(let i=0;i<4*hz;i++)fly(s,1/hz,q)
 const eye=()=>{const p=mountView(flyingView(s),true,1.6);return [p.lat*game.R,p.yaw]}
 let a=eye(),b,uneven=0,turn=0
 const seen=[]
 for(let i=0;i<hz/2;i++){fly(s,1/hz,q);b=eye();seen.push([(b[0]-a[0])*hz,(b[1]-a[1])*hz]);a=b}
 for(let i=1;i<seen.length;i++){uneven=Math.max(uneven,Math.abs(seen[i][0]-seen[i-1][0]));turn=Math.max(turn,Math.abs(seen[i][1]-seen[i-1][1]))}
 const speed=Math.max(...seen.map(v=>Math.abs(v[0])))
 assert(speed>20&&uneven<.05*speed,'the ship judders at '+hz+' Hz by '+uneven+' of '+speed)
 assert(turn<.01,'the ship turns unevenly at '+hz+' Hz by '+turn)
 // A mouse turn between ticks shows whole, and a new place shows at once.
 const before=flyingView(s).yaw
 s.yaw+=.2;assert(Math.abs(flyingView(s).yaw-before-.2)<1e-12)
 game.setGeo(s,.5,.5,0,3000)
 assert.equal(flyingView(s).lat,s.lat)
}
console.log('The ship glides evenly at six display cadences')
// The picture shows this moment, not the tick before it, whatever part of a
// tick is left over. Letting go of a turn never swings the view back.
for(const hz of [50,60,120,144,240]){
 for(const left of [0,.4,.9]){
  // Third person, where no footfall or bent knee moves the view as well.
  const s=home();s.third=true;fly(s,.5,{});fly(s,left/120,{})
  let time=0;const from=s.yaw
  for(let i=0;i<hz/2;i++){fly(s,1/hz,{look:1});time+=1/hz;assert(Math.abs(game.walkingView(s).yaw-from-2.15*time)<1e-9,'a turn shows whole at '+hz+' Hz')}
  const held=game.walkingView(s).yaw
  for(let i=0;i<9;i++){fly(s,1/hz,{});assert.equal(game.walkingView(s).yaw,held)}
  for(let i=0;i<hz;i++)fly(s,1/hz,{forward:1})
  const p=game.walkingView(s)
  assert(Math.abs((p.lat-s.lat)*game.R-s.north*s.accumulator)<1e-6,'walking trails at '+hz+' Hz')
  // A jump shows on the very first picture, and lands on the ground.
  for(let i=0;i<hz;i++)fly(s,1/hz,{})
  const h=game.walkingView(s).h,ticks=Math.floor((s.accumulator+1/hz)*120+1e-6);askJump(s,jumpSpeed);fly(s,1/hz,{})
  assert(game.walkingView(s).h-h>=.9*jumpSpeed*ticks/120,'the first picture of a jump at '+hz+' Hz')
  while(game.airborne(s)){fly(s,1/hz,{});assert(game.walkingView(s).h>=h-1e-9,'below the ground')}
 }
}
console.log('Turns, steps and jumps show at once, and nothing swings back')
{
 const rise=(drop,wait,power=jumpSpeed)=>{
  const s=home()
  for(let i=0;i<30;i++)fly(s,1/60,{})
  if(drop){s.jump=drop;s.falling=true}
  for(let t=0;t<wait-1e-9;t+=game.DT)fly(s,game.DT,{})
  askJump(s,power)
  return s
 }
 // Just after the edge, and too late.
 assert(rise(3,game.jumpLate-.03).jv>4)
 assert(rise(3,game.jumpLate+.05).jv<=0)
 // The same jump cannot be used twice in the air.
 const twice=rise(0,0);fly(twice,game.DT,{});const v=twice.jv;askJump(twice,jumpSpeed);assert.equal(twice.jv,v)
 // Pressed shortly before landing: it goes off by itself on the ground.
 const land=(ahead)=>{
  const s=rise(0,0);let air=0
  while(game.airborne(s)){fly(s,game.DT,{});air+=game.DT;assert(air<3)}
  const q=rise(0,0)
  for(let t=0;t<air-ahead;t+=game.DT)fly(q,game.DT,{})
  assert.equal(askJump(q,jumpSpeed),false)
  let up=false
  for(let t=0;t<ahead+.05;t+=game.DT){fly(q,game.DT,{});up||=q.jv>4}
  return up
 }
 assert(land(.03));assert(land(.12));assert(!land(.24))
 // A wish is forgotten when a flight begins.
 const s=rise(3,.3);s.wings=true;fly(s,game.DT,{});s.wings=false;s.jump=0;s.falling=false;s.jv=0
 for(let i=0;i<20;i++){fly(s,game.DT,{});assert(!(s.jv>0))}
 console.log('A jump counts '+game.jumpEarly*1000+' ms early and '+game.jumpLate*1000+' ms late')
}

// The third-person arm closes in and eases out without a jump, and starts
// afresh after a cut. A gap that was told of fades instead of showing.
for(const hz of [30,60,144]){
 const arm=game.cameraArm(),fast=.45*60/hz;let t=1,last=arm(1,t,'foot'),speed=0
 for(let i=0;i<4*hz;i++){
  t+=1/hz;const now=arm(i<2*hz?.3:1,t,'foot');speed=Math.max(speed,Math.abs(now-last));last=now
  assert(now>.299&&now<=1.0001)
  if(i===Math.round(hz*.6))assert(now<.32,'close enough '+now)
 }
 assert(last>.99&&speed<fast*.3,[hz,last,speed])
 assert.equal(arm(.4,t+2,'foot'),.4);assert.equal(arm(.9,t+2.01,'drive'),.9)
 const gap=game.gapFader(9);gap.shift(.5);let g=gap.step(1/hz);assert(g>.4)
 for(let i=0;i<hz;i++){const n=gap.step(1/hz);assert(n<g&&n>=0);g=n}
 assert(g<.002)
}
console.log('The third-person arm moves without a jump at three frame rates')
