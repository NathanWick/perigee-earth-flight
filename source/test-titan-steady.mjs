// The hand that carries somebody is steady, and so is their way over it, however
// the pictures fall between the ticks of the game.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const stub=()=>({append(){},classList:{toggle(){},remove(){},add(){}},querySelector:()=>stub(),setAttribute(){},addEventListener(){}})
const el={},$=id=>el[id]??=stub()
const code=['blast','physics','universe','mirror','helios','session','kinds','things','weighing','natures','decide','titan-kinds','titan-moves','giants','mounts'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 .replace('return {frame,draw,attach,hide,equip','return {actors,actor,pose,handPose,roadOf,spotOn,near:()=>near,frame,draw,attach,hide,equip')
Function('m','c','$','document','window','assert','performance','process','const handlers={};'+code+`
const ambientLoad={level:0}
let alpine={deflect:(q,u,v)=>[u,v],local:q=>[(q.lon-HOME_LON)*R*Math.cos(HOME_LAT),(q.lat-HOME_LAT)*R],height:q=>q.feet??m.terrainLevel(...alpine.local(q)),hydro:()=>m},flightDeck={hit(){}},firstPerson=true,s=home(),room='',offset=0,away=0,pilotId='test',panel='',paused=false,joined=false,audio=false,forge={enabled:false,active:()=>false},hurt=0,keys={},drag,joyX,joyY,W=680,H=410
const roomSky={now:()=>1000*(s.time+offset)+away};const keygen=()=>'',trail={rifle:false,blast(){},claim(){}},said=[],notify=a=>said.push(a),waitForMaps=()=>false,openPanel=()=>{}
const skyTime={available:true,frame(){return {sun:[1,0,0],days:0,toSky:x=>x}}}
liveWorld.attach(m);giants.attach(m,c)
c[20]=c[128]=c[170]=c[174]=1;c[173]=.44;c[177]=.6;c[178]=.8
let x=0,y=0
function frame(t){
 s.time=t;[x,y]=alpine.local(s);const p=view(s)
 c.set([x,y,1.72,t,0,0,1.235,...p.basis.flat(),0]);c[21]=m.terrainLevel(x,y)
 giants.frame(p,x,y)
}

const G=(x,y)=>Math.hypot(...x.map((v,j)=>v-y[j]))
let era=1000
for(const kind of [0,1,2,3])for(const hz of [57,143]){
 s=home();room='';const at=s.time=era+=2000;giants.actors.clear();setGeo(s,HOME_LAT,HOME_LON,s.yaw,0)
 const o=giants.actor(1,[-600,1500,1.04,-1.2,kind,at]);o.met=o.fought=o.spent=1e9;frame(at+.1)
 o.palm={lower:at-100,rise:at-60,off:Infinity,rose:at-60,next:Infinity,tip:[0,0],bed:{z:0,ahead:0,side:0}}
 s.climb={id:1,a:20,b:0,up:0,rise:0,yaw:o.yaw,since:at,stay:0,low:0}
 for(let i=0;i<120;i++){fly(s,1/20,{});frame(s.time)}
 // In a room the clock is the room's, read late in some pictures.
 if(kind===1){room='test';offset=5}
 const hand=[],on=[],up=[],turned=[],look=[];let leapt=0
 for(let i=0;i<4*hz;i++){
  away=room?6*Math.sin(i*2.7):0
  const r=s.climb;s.yaw=Math.atan2((i<2*hz?70:-10)-r.a,-30-r.b)-o.yaw
  const before=s.yaw+o.yaw;fly(s,1/hz,{forward:1,boost:true,runBoost:2,look:.6});frame(s.time)
  assert(s.climb,'it stays on the hand');leapt+=+!!o.air
  const h=giants.handPose(o,o.poseTime);hand.push([o.x+o.k*(h.p[0]*Math.cos(o.yaw)-h.p[1]*Math.sin(o.yaw)),o.y+o.k*(h.p[0]*Math.sin(o.yaw)+h.p[1]*Math.cos(o.yaw)),o.z+o.k*h.p[2]])
  on.push([r.a*o.k,r.b*o.k]);up.push(giants.footing());turned.push(s.yaw+o.yaw-before)
 }
 assert.equal(leapt,0,'nobody leaps with somebody in the hand')
 const shake=(list,skip)=>{let worst=0;for(let i=Math.max(12,2);i<list.length;i++)if(!skip||Math.abs(i-2*hz)>12)worst=Math.max(worst,G(list[i].map((v,j)=>v+list[i-2][j]),list[i-1].map(v=>2*v)));return worst}
 assert(G(on[0],on[hz])>5,'they get somewhere')
 // The hand itself went from side to side by up to 60 cm between two pictures.
 const a=shake(hand),b=shake(on.slice(0,2*hz)),c=Math.max(...turned.slice(5).map((v,i)=>Math.abs(v-turned[i+4])))
 console.log(o.name,hz+' Hz','hand',(100*a).toFixed(1)+' cm','walk',(100*b).toFixed(1)+' cm','turn',c.toFixed(4))
 assert(a<.06,'the hand is steady: '+a);assert(b<.06,'the way over it is steady: '+b);assert(c<.002,'so is turning: '+c)
 // Up and down it moves softly: metres a second gained in a quarter of one.
 const n=Math.round(hz/4);let heave=0;for(let i=2*n;i<hand.length;i++)heave=Math.max(heave,Math.abs(hand[i][2]-2*hand[i-n][2]+hand[i-2*n][2])*16)
 console.log('  heave',heave.toFixed(1));assert(heave<14,'it is carried softly: '+heave)
}
`)(m,c,$,{body:stub(),createElement:stub},stub(),assert,performance,process)
console.log('A Titan holds its hand steady for whoever walks on it, alone and in a room, at 57 and 143 pictures a second')
