// One rig on its walking circuit. Measure pose + geometry separately
// from full-scene rendering, after shader-independent warmup.
import {readFileSync as read} from 'node:fs'
import {performance} from 'node:perf_hooks'
const m=new WebAssembly.Instance(new WebAssembly.Module(read(process.argv[2]||'public/earth3d.wasm'))).exports
m.prepare();m.bake()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const stub=()=>({append(){},classList:{toggle(){},remove(){},add(){}},querySelector:()=>stub(),setAttribute(){},addEventListener(){}})
const el={},$=id=>el[id]??=stub()
const js=['physics','universe','session','kinds','things','titan-kinds','titan-worm','titan-wings','titan-moves','giants'].map(n=>read(n==='giants'&&process.argv[3]?process.argv[3]:'public/'+n+'.js','utf8')).join('\n')
 .replace('return {frame,draw,attach,hide,equip','return {actor,pose,near:()=>near,frame,draw,attach,hide,equip')
Function('m','c','$','document','window','performance','process','const handlers={};'+js+`
let firstPerson=true,s=home(),room='',pilotId='test',panel='',paused=false,joined=false,audio=false,forge={enabled:false,active:()=>false},keys={},drag,joyX,joyY
const trail={rifle:false},notify=()=>{},W=680,H=410,alpine={local:()=>[0,0],height:()=>0}
liveWorld.attach(m);giants.attach(m,c)
const o=giants.actor(1,[0,0,1,1.57,+(process.env.KIND||0),0])
c[20]=c[128]=c[170]=c[174]=1;c[173]=.44;c[177]=.6;c[178]=.8
const p=view(s)
for(const d of [5200,2200,1370]){
 let cpu=0,mesh=0,tri=0
 for(let j=0;j<300;j++){
  s.time=18+[5200,2200,1370].indexOf(d)*5+j/60
  const a=performance.now();giants.frame(p,0,-d);const b=performance.now()
  c.set([0,-d,1.72,s.time,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
  const start=m.prepareFrame(480,270,2,0)
  const t=performance.now(),n=m.visualPass(3)
  if(j>=60){mesh+=performance.now()-t;cpu+=b-a;tri+=n-start}
 }
 console.log(d,'pose us',Math.round(cpu*1000/240),'mesh us',Math.round(mesh*1000/240),'triangles',Math.round(tri/720))
}
if(o.rig){
 // Measure stance drift and interpolation over an entire circuit.
 let last=[null,null],max=0,slip=0,plant=0,refresh=0,step,at
 for(let j=0;j<8000;j++){
  const t=40+j/60
  giants.pose(o,t)
  const r=o.rig
  if(at!==r.t0){refresh++;at=r.t0}
  const cs=Math.cos(o.yaw),sn=Math.sin(o.yaw)
  for(let i=0;i<2;i++){
   const dx=r.feet[i*2],dy=r.feet[i*2+1]
   const x=o.x+o.k*(cs*dx-sn*dy),y=o.y+o.k*(sn*dx+cs*dy)
   if(r.legs[i].lift>.001){last[i]=null;continue}
   if(last[i]){plant++;slip=Math.max(slip,Math.hypot(x-last[i][0],y-last[i][1]))}
   last[i]=[x,y]
  }
  const q=giants.tread(o,8.2,4)
  if(step)max=Math.max(max,Math.hypot(q[0]-step[0],q[1]-step[1]))
  step=q
 }
 if(!(plant>4000&&slip<.002&&max<7&&refresh<1800))throw Error(JSON.stringify({plant,slip,max,refresh}))
 console.log('8000 frames: support samples',plant,'max horizontal slip (m)',slip,'terrain refreshes',refresh,'max lateral climb step (m)',max)
}
`)(m,c,$,{body:stub(),createElement:stub},stub(),performance,process)
