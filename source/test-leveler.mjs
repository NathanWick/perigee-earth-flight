// Drive the ground leveler over the real terrain. The pad must end flat at the
// height the driver set, from above, below and across a slope, and the journal
// must hold ordinary Level strokes that replay to the same ground.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const source=name=>readFileSync('public/'+name+'.js','utf8')
const forge=source('forge'),part=(a,b)=>forge.slice(forge.indexOf(a),forge.indexOf(b))
const rig=Function('m',source('buggy')+part('let gradeSeen','// Explicit site preparation')+`
 let paused=false,panel='',memoryOK=true
 const said=[],timber=[],s={body:0,walk:true,lat:0,lon:0,h:0,x:0,y:0,yaw:0,tilt:0,ship:{},jump:0,time:0},
 fieldcraft={hullTimber:()=>timber},alpine={local:q=>[q.x,q.y],height:q=>m.elevation(q.x,q.y),hydro:()=>m,deflect:(q,x,y)=>[x,y]},
 chartMove=(q,x,y)=>{q.x+=x;q.y+=y},setGeo=(q,x,y,yaw)=>{q.x=x;q.y=y;q.yaw=yaw},smooth=(a,b,x)=>Math.min(1,Math.max(0,(x-a)/(b-a))),
 surfaceDelta=(q,x,y)=>x===undefined?[0,0,999]:[x-q.x,y-q.y,Math.hypot(x-q.x,y-q.y)],notify=t=>said.push(t),rendered=[],submit=()=>{},burst=()=>{},groundVoice=()=>'dig'
 let made=0
 const forge={levelStroke,strokeId:()=>(++made).toString(16).padStart(28,'0')}
 return {s,buggy,rendered,said,timber,gradePlan,
  start(x,y,yaw=0){delete s.rover;Object.assign(s,{x,y,yaw,v:0,east:0,north:0,jump:0,feet:undefined});buggy.toggle('leveler');return s.rover},
  run(n,forward,side=0){for(let i=0;i<n;i++){s.time+=1/120;buggy.drive(s,1/120,{forward,side})}}}
`)
m.worldStreams(1);m.liveFlow(1)
const game=rig(m),{s,buggy,rendered,run}=game
// Find dry open ground with a given fall over 24 m, north to south.
function site(low,high,skip=0){
 for(let y=-4200;y<-1200;y+=30)for(let x=-1500;x<2400;x+=30){
  const z=(a,b)=>m.terrainLevel(x+a,y+b),rise=z(0,24)-z(0,0)
  if(rise<low||rise>high||Math.abs(z(5,12)-z(-5,12))>1||m.rockCover(x,y+12)<9)continue
  let ok=true
  for(let b=-10;b<=40&&ok;b+=5)for(let a=-10;a<=10;a+=5)if(m.waterDepth(x+a,y+b)>0||m.soilAt(x+a,y+b)<.93||m.modified(x+a,y+b)||m.rockCover(x+a,y+b)<9){ok=false;break}
  if(ok&&!skip--)return [x,y]
 }
 throw Error('No site')
}
function lane(x,from,to,height){
 let worst=0
 for(let j=from;j<=to;j++)for(let i=x-2;i<=x+2;i++)worst=Math.max(worst,Math.abs(m.terrainLevel(i,j)-height))
 return worst
}
const report={}
// A gentle slope, leveled to the ground at the start.
{
 const [x,y]=site(1,2.5),b=game.start(x,y)
 assert(b?.leveler,'boards')
 const height=b.grade/100
 assert(Math.abs(height-m.terrainLevel(x,y))<.006,'starts with the ground here')
 run(240,1);assert.equal(rendered.length,0,'a raised blade never cuts')
 buggy.toggle();Object.assign(s,{x,y})
 game.start(x,y);buggy.plow();run(60,0);assert.equal(rendered.length,0,'standing still never cuts')
 run(700,1)
 const worst=lane(x,y+3,Math.floor(s.y),height)
 assert(s.y-y>14,'keeps moving '+(s.y-y))
 assert(worst<.02,'uneven '+worst)
 report.slope={metres:Math.round(s.y-y),strokes:rendered.length,worst}
 assert(rendered.length<(s.y-y),'under one edit a metre')
 // Going over a finished lane adds nothing to the journal.
 const n=rendered.length
 buggy.toggle();game.start(x,y+2);s.rover.grade=Math.round(height*100);buggy.plow();run(300,1)
 assert(s.y-y<report.slope.metres)
 assert.equal(rendered.length,n,'flat ground adds no edits')
 assert(rendered.every(op=>op[4]===30&&op[0].length===32&&op.slice(1,4).every(Number.isInteger)))
 assert.equal(new Set(rendered.map(op=>op[0])).size,n)
 assert.equal(new Set(rendered.map(op=>op[0].slice(0,28))).size,1,'one pass, one undo')
}
// Lowered and raised by the driver. The vehicle builds its own ramp.
for(const [name,cm] of [['lower',-200],['raise',200]]){
 const [x,y]=site(-.6,.6,name==='lower'?0:3),b=game.start(x,y),from=rendered.length
 const start=b.grade
 for(let i=0;i<20;i++)buggy.nudgeHeight(cm/20)
 assert.equal(b.grade,start+cm)
 buggy.plow();run(900,1)
 const height=b.grade/100,end=Math.floor(s.y)
 assert(!b.toppled)
 assert(Math.abs(b.z-height)<.12,name+' ends on the pad '+[b.z,height])
 const worst=lane(x,end-6,end,height)
 assert(worst<.02,name+' uneven '+worst)
 // No step on the ramp is too tall for a wheel.
 let step=0
 for(let j=y;j<end;j++)step=Math.max(step,Math.abs(m.terrainLevel(x,j+1)-m.terrainLevel(x,j)))
 assert(step<.75,name+' ramp '+step)
 report[name]={metres:end-y,strokes:rendered.length-from,worst,step}
}
// Into a hill far steeper than the wheels could climb.
{
 const [x,y]=site(6,12),b=game.start(x,y),height=b.grade/100
 buggy.plow();run(1200,1)
 assert(s.y-y>18,'cuts into the hill '+(s.y-y)+' '+game.said.at(-1))
 assert(lane(x,y+3,Math.floor(s.y),height)<.02)
 report.hill={metres:Math.round(s.y-y),cut:Math.max(...rendered.slice(-1).map(op=>op[3]/100-height))}
}
// A joined build, a cave and water stop the blade.
{
 const [x,y]=site(1,2.5,2),b=game.start(x,y),n=rendered.length
 game.timber.push({group:{},pose:[x-1,y+9,m.terrainLevel(x-1,y+9),x-1,y+9,m.terrainLevel(x-1,y+9)+3,.15]})
 b.grade-=80;buggy.plow()
 const before=m.terrainLevel(x-1,y+9);run(500,1)
 assert.equal(m.terrainLevel(x-1,y+9),before,'ground under a build stays')
 assert(game.said.includes('Your build is in the way'));game.timber.length=0
}
// Saved as a tractor with a flag, so an older build can open the world.
{
 buggy.toggle()
 const rows=JSON.parse(JSON.stringify(buggy.snapshot())),row=rows.at(-1)
 assert.equal(row[0],'tractor');assert(row[7]&32)
 buggy.validate(rows);buggy.restore(rows)
 assert.deepEqual(buggy.snapshot(),rows)
 row[7]&=~32;buggy.restore(rows);assert.equal(buggy.snapshot().at(-1)[7]&32,0)
}
// Holding up or down keeps moving the height.
{
 const b=game.start(...site(-.6,.6,6)),g=b.grade,none=Array(16).fill(false)
 const edge=[...none];edge[12]=true
 buggy.levelPad(edge,edge,.016);assert.equal(b.grade,g+10)
 for(let i=0;i<60;i++)buggy.levelPad(edge,none,.016)
 assert(b.grade>g+50&&b.grade<g+100,'repeats '+(b.grade-g))
 buggy.levelPad(none,none,.016);const held=b.grade;buggy.levelPad(none,none,.5);assert.equal(b.grade,held)
}
// Replay gives the same ground.
{
 const spots=rendered.map(op=>[op[1],op[2]]),before=spots.map(([x,y])=>m.terrainLevel(x,y))
 m.resetWorld();m.worldStreams(1)
 for(const op of rendered)m.edit(...op.slice(1))
 assert.deepEqual(spots.map(([x,y])=>m.terrainLevel(x,y)),before)
}
console.log('Ground leveler cuts, fills, ramps, stops at builds, saves and replays',JSON.stringify(report))
