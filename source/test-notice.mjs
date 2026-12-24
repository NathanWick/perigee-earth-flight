// The one rule for how often a thing is worked on (source/notice.h), and that
// waiting never shows: held bodies keep gliding, turn with the camera and stand
// where a fresh drawing would put them.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
m.terrainBands();m.detailRange(1.8);m.enableWalkTrees()
c[20]=c[131]=1;c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
let clock=40
function frame(x,y,yaw=0,{dt=1/60,fov=1.235,people=0}={}){
 const f=Math.cos(yaw),g=Math.sin(yaw)
 clock+=dt
 c.set([x,y,1.72,clock,0,-1,fov,f,-g,0,0,0,1,g,f,0,0])
 c[128]=1;c[21]=m.walkHeight(x,y);c[22]=1.72;c[247]=people;c[254]=0
 m.prepareFrame(960,540,2,0)
 for(let j=0;j<10;j++)m.visualPass(j)
 m.finishFrame()
}
// Every drawn animal with its triangles, in metres around the eye.
function animals(yaw){
 const n=m.itemCount(),at=m.itemBuffer(),I=new Int32Array(m.memory.buffer,at,n*8),F=new Float32Array(m.memory.buffer,at,n*8),O=new Float32Array(m.memory.buffer,m.itemOffsets(),n*2),V=new Float32Array(m.memory.buffer,m.geometry(),4*2540000)
 const f=Math.cos(yaw),g=Math.sin(yaw),out=new Map()
 for(let i=0;i<n;i++){
  const a=I[8*i+6],b=I[8*i+7];if(b-a<60)continue
  let e=0,no=0,z=0
  for(let j=a;j<b;j++){const u=V[4*j],w=V[4*j+2];e+=u*f+w*g;no+=w*f-u*g;z+=V[4*j+1]}
  out.set(I[8*i]>>>0,{type:I[8*i+1],k:F[8*i+4],x:F[8*i+2]+O[2*i],y:F[8*i+3]+O[2*i+1],size:b-a,mid:[e/(b-a),no/(b-a),z/(b-a)]})
 }
 return out
}
// 1. The rule itself.
frame(0,-3600)
const wait=(v,d,near=8,most=.1)=>m.noticeWait(v,d,near,most)
assert.equal(wait(1,7.9),0,'something close waits')
assert(wait(4,30)<wait(4,60)&&wait(4,60)<wait(4,90),'farther things wait longer')
assert(wait(6,60)<wait(1,60),'faster things wait less')
assert(Math.abs(wait(1.2,200)-.1)<1e-6,'an animal at 200 m is looked at ten times a second')
assert(wait(6.8,100)<1/25,'a galloping animal at 100 m stays smooth')
assert.equal(wait(2.6,600,600,4),0);assert(wait(2.6,4700,600,4)>3.9,'a far flood follows every few seconds')
const wide=wait(4,60);frame(0,-3600,0,{fov:.08});assert(wait(4,60)<wide/10,'a sight must make far things update faster')
// 2. Turning the head: a held body lies where a fresh one would.
let compared=0
for(const [x,y] of [[0,-3600],[3600,0]]){
 for(let i=0;i<120;i++)frame(x,y)
 const held=m.noticeCount(1)
 frame(x,y,.3,{dt:0});const kept=animals(.3)
 assert(m.noticeCount(1)>held,'nothing was held')
 m.noticeEnable(0);frame(x,y,.3,{dt:0});const fresh=animals(.3);m.noticeEnable(1)
 for(const [id,a] of kept){
  const b=fresh.get(id);if(!b)continue
  const d=Math.hypot(b.x-x,b.y-y),px=Math.hypot(a.x-b.x,a.y-b.y)*874/d
  assert(px<3,'an animal stands '+px.toFixed(1)+' pixels off')
  // The two may differ by a pose, never by more than a few pixels.
  if(d>12&&a.size>.8*b.size&&a.size<1.25*b.size){const off=Math.hypot(...a.mid.map((q,i)=>q-b.mid[i]))*874/d;assert(off<8,'a held body is '+off.toFixed(1)+' pixels off, type '+a.type+' at '+d.toFixed(0)+' m');compared++}
 }
}
assert(compared>10,'too few animals to compare: '+compared)
// 3. Gliding: the path of every animal advances evenly, held or not.
function jumps(on){
 m.noticeEnable(on);for(let i=0;i<60;i++)frame(3600,0)
 let before=animals(0),worst=0,moved=0
 const last=new Map()
 for(let i=0;i<240;i++){
  frame(3600,0);const now=animals(0)
  for(const [id,a] of now){
   const b=before.get(id);if(!b){last.delete(id);continue}
   const v=[a.x-b.x,a.y-b.y],u=last.get(id);last.set(id,v)
   if(!u)continue
   const d=Math.hypot(a.x-3600,a.y);moved+=Math.hypot(...v)
   if(d>8)worst=Math.max(worst,Math.hypot(v[0]-u[0],v[1]-u[1])*874/d)
  }
  before=now
 }
 return {worst,moved}
}
const always=jumps(0),rule=jumps(1)
console.log('largest change of pace between two frames, in pixels: every frame',always.worst.toFixed(2),'· by the rule',rule.worst.toFixed(2))
assert(rule.moved>.2*always.moved,'animals stopped moving')
assert(rule.worst<Math.max(6,3*always.worst),'an animal jumped')
// 4. People keep the same rule. Twelve at rest or walking, 20 to 60 m off.
const rows=new Float32Array(m.memory.buffer,m.trailObjects(),512),keys=new Uint32Array(m.memory.buffer,m.actorKeys(),64)
const crowd=t=>{for(let i=0;i<12;i++){const x=-12+2*i,y=20+3*i+(i%2)*1.4*t;rows.set([3+i%4,x,y,m.walkHeight(x,y),Math.PI/2,i%2?.6:0,0,0],8*i);keys[i]=9000+i}}
crowd(0);for(let i=0;i<30;i++)frame(0,0,0,{people:12})
let b0=m.noticeCount(0),h0=m.noticeCount(1),t=0
for(let i=0;i<120;i++){crowd(t+=1/60);frame(0,0,0,{people:12})}
const built=m.noticeCount(0)-b0,held=m.noticeCount(1)-h0
console.log('people and animals near them: drawn anew',built,'· carried on',held)
assert(held>built,'people are drawn anew too often')
console.log('One rule for every update: passed')
