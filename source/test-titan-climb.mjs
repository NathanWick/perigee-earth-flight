// From the open hand of a Titan over its arm and shoulder onto its head, on
// foot, and from there to its reins and back.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const stub=()=>({append(){},classList:{toggle(){},remove(){},add(){}},querySelector:()=>stub(),setAttribute(){},addEventListener(){}})
const el={},$=id=>el[id]??=stub()
const code=['blast','physics','universe','mirror','helios','session','kinds','things','frames','weighing','natures','decide','titan-kinds','titan-moves','giants','mounts'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 .replace('return {frame,draw,attach,hide,equip','return {actors,actor,pose,handPose,roadOf,spotOn,near:()=>near,frame,draw,attach,hide,equip')
Function('m','c','$','document','window','assert','performance','process','const handlers={};'+code+`
const ambientLoad={level:0}
let alpine={deflect:(q,u,v)=>[u,v],local:q=>[(q.lon-HOME_LON)*R*Math.cos(HOME_LAT),(q.lat-HOME_LAT)*R],height:q=>q.feet??m.terrainLevel(...alpine.local(q)),hydro:()=>m},flightDeck={hit(){}},firstPerson=true,s=home(),room='',pilotId='test',panel='',paused=false,joined=false,audio=false,forge={enabled:false,active:()=>false},hurt=0,keys={},drag,joyX,joyY,W=680,H=410
const keygen=()=>'',trail={rifle:false,blast(){},claim(){}},said=[],notify=a=>said.push(a),waitForMaps=()=>false,openPanel=()=>{}
const skyTime={available:true,frame(){return {sun:[1,0,0],days:0,toSky:x=>x}}}
liveWorld.attach(m);giants.attach(m,c)
c[20]=c[128]=c[170]=c[174]=1;c[173]=.44;c[177]=.6;c[178]=.8
let x=0,y=0
function frame(t){
 s.time=t;[x,y]=alpine.local(s);const p=view(s)
 c.set([x,y,1.72,t,0,0,1.235,...p.basis.flat(),0]);c[21]=m.terrainLevel(x,y)
 giants.frame(p,x,y)
}
let era=1000,spent=0,steps=0,worst=0
for(let kind=0;kind<4;kind++){
 if(process.env.ONLY&&+process.env.ONLY!==kind)continue
 s=home();const at=s.time=era+=2000;giants.actors.clear();setGeo(s,HOME_LAT,HOME_LON,s.yaw,0)
 const o=giants.actor(1,[-600,1500,1.04,-1.2,kind,at]);o.met=o.fought=o.spent=1e9;frame(at+.1)
 o.palm={lower:at-100,rise:at-60,off:Infinity,rose:at-60,next:Infinity,tip:[0,0],bed:{z:0,ahead:0,side:0}}
 s.climb={id:1,a:20,b:0,up:0,rise:0,yaw:o.yaw,since:at,stay:0,low:0};frame(at+.2)
 // Look along the way, there or back, and walk. Up the neck that is at the neck.
 const steer=back=>{
  const r=s.climb;let go=[-1,0]
  if(r.road){
   const road=giants.roadOf(o),a=giants.spotOn(road,r.u,r.turn,r.far),b=giants.spotOn(road,Math.max(0,Math.min(7.98,r.u+(back?-.12:.12))),0,r.far);go=[b[0]-a[0],b[1]-a[1]]
   if(r.u>4.6&&Math.abs(b[2]-a[2])>1.2*Math.hypot(...go))go=[back?-1:1,-r.turn]
  }
  s.yaw=Math.atan2(go[0],go[1])-o.yaw
 }
 const walk=(back,there,limit)=>{
  let last=null,secs=0
  for(;secs<limit&&!there(s.climb);secs+=1/30){
   steer(back);const t0=performance.now();fly(s,1/30,{forward:1,boost:true,runBoost:2});spent+=performance.now()-t0;steps++;frame(s.time)
   assert(s.climb,o.name+' lets go of nobody')
   const cs=Math.cos(o.yaw),sn=Math.sin(o.yaw),[u,v]=alpine.local(s),now=[((u-o.x)*cs+(v-o.y)*sn)/o.k,((v-o.y)*cs-(u-o.x)*sn)/o.k,(s.feet-o.z)/o.k]
   assert(now.every(Number.isFinite));if(last)worst=Math.max(worst,Math.hypot(...now.map((v,j)=>v-last[j])));last=now
  }
  assert(there(s.climb),o.name+' takes too long '+(back?'back ':'up ')+JSON.stringify(s.climb));return secs
 }
 const up=walk(false,r=>r.road&&r.u>7.3,75)
 assert(s.feet-o.z>840*o.k,'on top of its head: '+(s.feet-o.z)/o.k)
 const host=()=>giants.hosts().find(h=>h.id===1);assert(host().on&&!host().far&&host().ask.label==='Jump off')
 // The same height for whoever asks what is underfoot, and none of it runs away.
 assert(Math.abs(giants.palm(...alpine.local(s))-s.feet)<.01)
 {const r=s.climb,at=[r.u,r.turn];for(let i=0;i<30;i++){fly(s,1/30,{});frame(s.time)}assert(r.u===at[0]&&r.turn===at[1]&&s.v===0,'stands still')}
 // Back over the shoulder and the arm, onto the hand.
 if(kind%2===0){walk(true,r=>!r.road,75);assert(giants.handPose(o,s.time));s.climb={id:1,road:true,u:7.5,turn:0,far:null,up:0,rise:0,yaw:o.yaw,since:s.time,stay:0,low:0};fly(s,1/30,{});frame(s.time)}
 // Take the reins, let go of them, and stand on its head again.
 assert(mounts.press()&&mounts.driving,'driven from up there');for(let i=0;i<150;i++){fly(s,1/30,{});frame(s.time)}
 mounts.off();assert(s.climb?.road&&!mounts.active);for(let i=0;i<60;i++){fly(s,1/30,{});frame(s.time)}
 assert(s.climb&&s.feet-o.z>800*o.k,'back on its head '+(s.feet-o.z)/o.k)
 host().ask.do();assert(!s.climb&&s.wings&&s.jump>400,'off on its own wings')
 console.log(o.name,'hand to head in',up.toFixed(0)+' s')
}
assert(worst<14,'one step '+worst)
console.log('worst step',worst.toFixed(2),'ms a step',(spent/steps).toFixed(2))
`)(m,c,$,{body:stub(),createElement:stub},stub(),assert,performance,process)
