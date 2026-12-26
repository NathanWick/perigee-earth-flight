// The rifle at range: distant animals stay in view and can be hit where they
// are drawn, a round falls and takes time, and the sight's marks match it.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
const stub=()=>({children:[],setAttribute(){},after(){},append(b){this.children.push(b);els[b.id]=b},querySelector(){return stub()},showModal(){},close(){},style:{},firstChild:{style:{}},lastChild:{}})
const els={},$=id=>els[id]??=stub()
const lib=['effects','physics','universe','wild','lives','weighing','natures','decide','kinds','things','herd','traffic','marksman','characters','jobs','trail'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 .replace('return {flush:save,attach','return {flush:save,hurt,bodies,readAnimals,attach')
const reserves=read('public/reserves.js','utf8').split('function reservePoint')[0]
Function('m','c','$','document','localStorage','assert','const trials={sound:true,fear:true,falls:true},heard={},room="",H=1080;const liveWorld={on(k,f){heard[k]=f},post(a){heard[a[0]]?.(a,{mine:true,age:0,time:s.time})},now:()=>s.time};'+reserves+lib+`
let s=home(),panel='',joined=false,forge={enabled:false},audio=false,paused=false,log=''
const fieldcraft={lit:false,reward(){},swish(){}}
function notify(v){log=v}
function menu(v){paused=v}
const alpine={local:p=>[(p.lon-HOME_LON)*R*Math.cos(HOME_LAT),(p.lat-HOME_LAT)*R],height:()=>c[21],scout(i){m.scout(i,s.time);return c.slice(150,162)}}
marksman.frame()
// Falling rounds, against a plain numeric flight.
const near=(a,b,e,t)=>assert(Math.abs(a-b)<e,t+': '+a+' is not '+b)
near(marksman.hold(100,9.81),0,1e-6,'zero')
assert(marksman.hold(300,9.81)>0&&marksman.hold(800,9.81)>2*marksman.hold(300,9.81),'far shots need more hold')
near(marksman.hold(600,1.62)/marksman.hold(600,9.81),1.62/9.81,.02,'low gravity')
for(const r of [200,500,1000]){
 let last,done=false
 const world={step(from,ray,len){const t=(r-from[0])/ray[0];if(t>=0&&t<=len)return {d:t}},end(o,hit,at){last=at;done=true}}
 const a=marksman.hold(r,9.81),k=Math.hypot(1,a)
 marksman.fire(0,0,100,[1/k,0,a/k],world)
 const from=s.time
 for(let i=0;i<400&&!done;i++){s.time+=1/60;marksman.frame()}
 near(last[2],100,.03+r*.0001,'the '+r+' m mark')
 console.log('Hold at',r,'m',(a*1000).toFixed(1),'mrad, flight',(s.time-from+.08).toFixed(2),'s')
}
// Recoil lifts the view, then gives most of it back.
{
 const start=s.tilt;let top=start
 marksman.recoil()
 for(let i=0;i<120;i++){s.time+=1/60;marksman.frame();top=Math.min(top,s.tilt)}
 assert(start-top>.01&&start-top<.05,'kick '+(start-top))
 assert(start-s.tilt>0&&start-s.tilt<.4*(start-top),'settles')
}
// A faster view for a wide lens, a slower one for a narrow lens.
trail.attach(m,c);trail.select(4)
m.terrainBands();m.enableWalkTrees()
let zoom=1
function frame(x,y,dt=1/30){
 s.time+=dt;s.lat=HOME_LAT+y/R;s.lon=HOME_LON+x/(R*Math.cos(HOME_LAT))
 const p=view(s)
 c.set([x,y,1.72,s.time,0,0,1.235/zoom,...p.basis.flat(),0])
 c[20]=c[128]=1;c[21]=m.walkHeight(x,y);c[254]=+(zoom>1)
 trail.frame(p,x,y);marksman.frame()
 m.prepareFrame(1920,1080,2,0);m.visualPass(1)
}
const where=o=>Math.hypot(o.x-px,o.y-py)
let px=0,py=0,checked=0,hits=0,flown=0
for(const [x,y] of [[0,0],[9000,14000],[0,-3600]]){
 px=x;py=y;s.tilt=0;let best
 for(let i=0;i<16&&!best;i++){
  s.yaw=i*Math.PI/8;zoom=6
  m.huntRange(0);for(let j=0;j<3;j++)frame(x,y)
  assert(trail.readAnimals().every(o=>where(o)<153),'normal play lists only close animals')
  m.huntRange(1500);for(let j=0;j<6;j++)frame(x,y)
  // Raise the sight to one that stands in the open, and settle there.
  for(const o of trail.readAnimals().filter(o=>where(o)>280&&where(o)<1100&&o.k>.9).slice(0,40)){
   const d=where(o),z=o.z-c[21]-1.72
   s.yaw=Math.atan2(o.x-x,o.y-y);s.tilt=-Math.atan2(z,d)
   frame(x,y)
   const seen=trail.sightRange(1600)
   if(seen.name&&Math.abs(seen.range-Math.hypot(d,z))<4){best=trail.readAnimals(o.id)[0];break}
  }
 }
 if(!best){console.log('No open line at',x,y);continue}
 checked++
 assert(m.huntReach()>280)
 // The sight shows the finished animal, not the far shape of a dozen faces.
 const span=()=>{const a=m.prepareFrame(1920,1080,2,0);return m.visualPass(1)-a}
 zoom=16;frame(x,y,1e-4);const close=span()
 m.huntRange(0);frame(x,y,1e-4);const plain=span()
 m.huntRange(1500);for(let j=0;j<6;j++)frame(x,y)
 assert(close>plain+300,'no finished animals at range: '+close+' against '+plain)
 best=trail.readAnimals(best.id)[0];assert(best,'the target left the list')
 // The round goes under without the hold, and home with it.
 const d=where(best)
 s.tilt=-Math.atan2(best.z-c[21]-1.72,d)-Math.atan(marksman.hold(d))
 frame(x,y,1e-4)
 const instant=trail.shoot(()=>{}),before=trail.bodies.length,start=s.time
 assert(!instant,'a round takes time to cross '+Math.round(d)+' m')
 assert(marksman.flying())
 while(marksman.flying()&&s.time-start<4)frame(x,y)
 assert(s.time-start>.25,'arrived too soon')
 flown=Math.max(flown,s.time-start)
 if(/HP|defeated/.test(log))hits++
 console.log(Math.round(d),'m',log,'after',(s.time-start).toFixed(2),'s')
 log=''
}
assert(checked>=2,'too few open lines');assert(hits>=2,'aimed shots should land')
// Leaving the rifle restores the usual neighbourhood at once.
m.huntRange(0);zoom=1;frame(px,py)
assert(trail.readAnimals().every(o=>where(o)<153))
`)(m,c,$,{createElement:stub,body:stub()},{getItem(){return null},setItem(){}},assert)
