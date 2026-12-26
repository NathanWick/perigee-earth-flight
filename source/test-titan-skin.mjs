// The marks on the skin of a Titan stay where they are while it moves, and
// whoever walks on its hand stands on that skin and never in it.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const stub=()=>({append(){},classList:{toggle(){},remove(){},add(){}},querySelector:()=>stub(),setAttribute(){},addEventListener(){}})
const el={},$=id=>el[id]??=stub()
const code=['blast','physics','universe','mirror','helios','session','kinds','things','weighing','natures','decide','titan-kinds','titan-moves','giants','mounts'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 .replace('return {frame,draw,attach,hide,equip','return {under,actors,actor,near:()=>near,frame,draw,attach,hide,equip')
Function('m','c','$','document','window','assert','performance','process','const handlers={};'+code+`
const ambientLoad={level:0}
let alpine={deflect:(q,u,v)=>[u,v],local:q=>[(q.lon-HOME_LON)*R*Math.cos(HOME_LAT),(q.lat-HOME_LAT)*R],height:q=>q.feet??m.terrainLevel(...alpine.local(q)),hydro:()=>m},flightDeck={hit(){}},firstPerson=true,s=home(),room='',offset=0,away=0,pilotId='test',panel='',paused=false,joined=false,audio=false,forge={enabled:false,active:()=>false},hurt=0,keys={},drag,joyX,joyY,W=680,H=410
const roomSky={now:()=>1000*(s.time+offset)+away};const keygen=()=>'',trail={rifle:false,blast(){},claim(){}},said=[],notify=a=>said.push(a),waitForMaps=()=>false,openPanel=()=>{}
const skyTime={available:true,frame(){return {sun:[1,0,0],days:0,toSky:x=>x}}}
liveWorld.attach(m);giants.attach(m,c)
c[20]=c[128]=c[170]=c[174]=1;c[173]=.44;c[177]=.6;c[178]=.8
let x=0,y=0
function frame(t,lens=[0,0,0]){
 s.time=t;[x,y]=alpine.local(s);const p=view(s)
 c.set([x+lens[0],y+lens[1],1.72,t,0,0,1.235,...p.basis.flat(),0]);c[21]=lens[2]||m.terrainLevel(x,y)
 giants.frame(p,x,y)
}
const JOINTS=m.boneCount(),bones=new Float32Array(m.memory.buffer,m.boneData(),64*JOINTS)
// Every corner of the first Titan where the surface shader sees it: its joint,
// and its place on the skin (alpine.js, titanBone).
function skin(basis){
 m.prepareFrame(960,600,1,0);m.visualPass(3)
 const at=m.geometry(),f=new Float32Array(m.memory.buffer),u=new Uint32Array(m.memory.buffer),out=new Map()
 for(let i=m.titanFirst();i<m.titanLimit();i++){
  const w=at/4+4*i,k=u[w+3];if(k>>>24!==66)continue
  const j=(k&3)+4*(k>>8&3)+16*(k>>16&3),v=[f[w],f[w+1],f[w+2]]
  const g=[0,1,2].map(n=>basis[0][n]*v[0]+basis[1][n]*v[1]+basis[2][n]*v[2]),b=bones.subarray(16*j)
  if(!out.has(j))out.set(j,new Map())
  const q=[0,1,2].map(r=>b[4*r]*g[0]+b[4*r+1]*g[1]+b[4*r+2]*g[2]+b[4*r+3])
  out.get(j).set(q.map(v=>Math.round(v)).join(),q)
 }
 return out
}
const names=['trunk','right thigh','right shin','right foot','left thigh','left shin','left foot','left arm','left forearm','right arm','right forearm','head','neck','left hand','right hand','back','hind right thigh','hind right shin','hind right foot','hind left thigh','hind left shin','hind left foot']
let era=1000
for(const kind of [0,1,2,3]){
 s=home();room='';const at=s.time=era+=2000;giants.actors.clear();setGeo(s,HOME_LAT,HOME_LON,s.yaw,0)
 const o=giants.actor(1,[-600,1500,1.04,-1.2,kind,at]);o.met=o.fought=o.spent=1e9;frame(at+.1)
 o.palm={lower:at-100,rise:at-60,off:Infinity,rose:at-60,next:Infinity,tip:[0,0],bed:{z:0,ahead:0,side:0}}
 s.climb={id:1,a:20,b:0,up:0,rise:0,yaw:o.yaw,since:at,stay:0,low:0}
 for(let i=0;i<120;i++){fly(s,1/20,{});frame(s.time)}
 // From a place that goes along with it, a moment apart while it walks.
 const looks=[]
 for(let n=0;n<3;n++){
  for(let i=0;i<27;i++)fly(s,1/30,{})
  frame(s.time);const n=.6,e=[o.x+2300*Math.cos(o.yaw+n),o.y+2300*Math.sin(o.yaw+n)],F=[-Math.cos(o.yaw+n),-Math.sin(o.yaw+n),0]
  c.set(e,0);c[2]=700;c[21]=o.z;c[6]=1.235;c.set([-F[1]*-1,-F[0],0,0,0,1,...F],7)
  looks.push(skin([c.slice(7,10),c.slice(10,13),c.slice(13,16)]))
 }
 const shift=(j,later,share)=>{
  const off=[],near=new Map(),key=q=>q.map(v=>Math.floor(v/8))
  for(const w of later.get(j).values()){const k=key(w).join();near.get(k)?.push(w)||near.set(k,[w])}
  let n=0;const all=looks[0].get(j),step=Math.ceil(all.size/400)
  for(const q of all.values()){
   if(n++%step)continue
   let least=99;const [i,j,k]=key(q)
   for(const a of [0,-1,1])for(const b of [0,-1,1])for(const d of [0,-1,1])for(const w of near.get([i+a,j+b,k+d].join())||[])least=Math.min(least,Math.hypot(w[0]-q[0],w[1]-q[1],w[2]-q[2]))
   off.push(least)
  }
  return off.sort((a,b)=>a-b)[Math.floor(off.length*share)]
 }
 const parts=[...looks[0].keys()].filter(j=>j<JOINTS&&looks[0].get(j).size>40)
 assert(parts.length>=(kind===1?22:15),o.name+': every part has a joint of its own, and '+parts.length+' were seen')
 let most=0,rider=0
 for(const later of looks.slice(1)){
  rider=Math.max(rider,shift(14,later,.9))
  // Knees and shoulders do stretch the skin over them, by metres on a body
  // of 1,300. It used to slide by 20 to 80.
  for(const j of parts){const v=shift(j,later,.5);if(process.env.SHOW)console.log(o.name,names[j],v.toFixed(3));most=Math.max(most,v)}
 }
 assert(rider<.05,o.name+': the marks on the open hand moved by '+rider)
 assert(most<13,o.name+': the marks on some part moved by '+most)
 // It walks about on the hand, over the fingers and the thumb.
 const gap=[],T=[[80,30],[-10,-30],[110,-30],[30,45],[60,0],[150,14]]
 for(let i=0;i<900;i++){
  const r=s.climb,to=T[Math.floor(i/150)];s.yaw=Math.atan2(to[0]-r.a,to[1]-r.b)-o.yaw
  fly(s,1/30,Math.hypot(to[0]-r.a,to[1]-r.b)<2?{}:{forward:1,boost:i%300>150});frame(s.time)
  if(!s.climb||s.climb.road)break
  const [x,y]=alpine.local(s),p=[x-o.x,y-o.y],C=Math.cos(o.yaw),S=Math.sin(o.yaw)
  const t=m.titanProbe(giants.near().indexOf(o),(p[0]*C+p[1]*S)/o.k,(p[1]*C-p[0]*S)/o.k,(s.feet-o.z)/o.k-40,0,0,1,80,1)
  if(t>=0)gap.push((40-t)*o.k)
 }
 gap.sort((a,b)=>a-b)
 assert(gap.length>800,'it stays on the hand');assert(gap[0]>.03,o.name+': boots in the skin, '+gap[0])
 assert(gap[gap.length>>1]<.35,'nor does it float')
 console.log(o.name,parts.length,'parts, marks on the hand moved',(100*rider).toFixed(1)+' cm, elsewhere at most',most.toFixed(1)+' m; boots over the skin from',(100*gap[0]).toFixed(0),'cm, mostly',(100*gap[gap.length>>1]).toFixed(0))
}
`)(m,c,$,{body:stub(),createElement:stub},stub(),assert,performance,process)
console.log('The skin of a Titan stays where it is, and whoever rides its hand stands on top of it')
