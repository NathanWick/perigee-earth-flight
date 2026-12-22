import {readFileSync as read,mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
const district=["cave","dig","city"].includes(process.argv[3])
const m=district?(await import("../earth-fixture.mjs")).m:new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
if(!district){m.prepare();m.bake()}m.liveFlow(1)
const view=(a,n)=>new Float32Array(m.memory.buffer,a,n),c=view(m.config(),256)
c[20]=c[130]=c[131]=c[132]=c[134]=c[144]=1
c.set([1,.46,-.62,.64,1,.45,.46,-.62,.64],170)
const W=1536,H=672,out=process.argv[2]
mkdirSync(out,{recursive:true})
async function shot(i,x,y,z,a,b,d,f=.72){
 const yaw=Math.atan2(a-x,b-y),tilt=Math.atan2(z+c[21]-d,Math.hypot(x-a,y-b))
 const r=Math.cos(yaw),s=Math.sin(yaw),u=Math.cos(tilt),v=Math.sin(tilt)
 c.set([x,y,z,5+i/24,0,-1,f,r,-s,0,s*v,r*v,u,s*u,r*u,-v,0])
 m.render(W,H,0,0)
 await sharp(Buffer.from(m.memory.buffer,m.framebuffer(),W*H*4),{raw:{width:W,height:H,channels:4}}).jpeg({quality:96}).toFile(out+'/'+String(i).padStart(4,'0')+'.jpg')
}
const x=-3600,h=m.terrainLevel(x,0),l=m.terrainLevel(700,0)
console.log({h,l})
function bank(r,k){for(let i=-r;i<=r;i+=2)for(let j=0;j<3;j++)m.edit(x+i,0,0,k)}
const step=t=>{for(let i=0;i<t*8;i++)m.flowStep(.125)}
function farm(t,y){
 const p=view(m.parkedRigs(),28)
 p.set([1,2,700,y,l,1,0,0,0,0,y*2,.54,.54,.65,.65,4,0,0,1,0,0,0,0,2,0])
 const g=view(m.cropData(),10000)
 g[0]=0
 for(let j=0;j<15;j++)for(let k=-3;k<=3;k++)g.set([700+k,j,l,.8,t,[5,2,1,15,5,2,2][k+3],0,Math.sin(k+j)],1+8*g[0]++)
}
const scene=process.argv[3],test=process.argv.includes('--test')
const keep=i=>!test||i%24===0||i%24===23
if(scene==='water'){
 for(let i=0;i<216;i++){
  if(i===14)for(let j=0;j<3;j++)bank(24,20)
  if(i===132)for(let j=0;j<4;j++)bank(6,23)
  if(i>=14&&i%2===0)step(i<132?.375:.25)
  if(!keep(i))continue
  if(i<120)await shot(i,x-25-i*.22,-51-i*.29,106-i*.18,x-10-i*.19,-16-i*.27,h)
  else {let u=(i-120)/96;await shot(i,x-19+17*u,-42+7*u,h+26-12*u,x-4,-5,h+5)}
  if(i%24===0)console.log(i,m.waterDepth(x,-12),Date.now())
 }
}
if(scene==='farm'){
 for(let i=0;i<192;i++){
  let y=Math.min(19,i/4)
  if(i%4===0&&y>=3&&y<=19)m.edit(700,y-3,Math.round(l*100)*256,19)
  if(!keep(i))continue
  farm(Math.max(0,Math.min(1,(i-78)/80)),y)
  if(i<72)await shot(i,707-i*.18,y+8,l+4.6-i*.025,700,y-1,l+1.2)
  else if(i<144)await shot(i,691+(i-72)*.06,-5,l+5-(i-72)*.037,700,6,l+.65)
  else await shot(i,695+(i-144)*.055,1,l+1.45,701,5,l+.84,.58)
  if(i%24===0)console.log(i,Date.now())
 }
}
if(scene==='cave'){
 c[128]=1;c[180]=1.35;c[248]=2
 const a=-131072,path=y=>m.tubePath(a,y,0)
 for(let i=0;i<96;i++){
  if(!keep(i))continue
  let y=90+i*.38,b=path(y),z=m.tubeBed(b,y)
  c[21]=z
  console.log(i,b,y,z)
  await shot(i,b,y,2.1,path(y+7),y+7,z+2.35,1.02)
 }
}
if(scene==='dig'){
 c[128]=1;c[180]=1.4;c[248]=10;c[21]=-120
 for(let j=-3;j<=4;j+=2)for(let k=-2;k<=2;k+=2)m.edit(700+k,j,-12000,34)
 for(let i=0;i<72;i++){
  if(i%6===4)m.edit(700,5+Math.floor(i/6)*2,-12000,34)
  if(!keep(i))continue
  await shot(i,700.5,i*.235,1.68,700.5,40,-118.5,1.12)
 }
}
if(scene==='god'){
 let targets=[[-25,12,34,1.1],[36,36,31,1.65],[4,-32,29,2.18]].map(([a,b,r,t])=>[700+a,b,m.terrainLevel(700+a,b),r,t])
 for(let i=0;i<120;i++){
  let j=0
  for(const [a,b,z,r,t] of targets){
   const age=i/24-t
   if(i===Math.ceil(t*24))m.edit(a,b,r,44)
   const path=[a,b,z,-.45,.24,.86,r,age,Math.max(0,-age*120),0]
   if(j++)m.showerPose(...path,1);else m.eventPose(1,...path)
  }
  if(keep(i))await shot(i,625+i*.85,-135,109+i*.58,700,0,l+15,.72)
 }
}
if(scene==='build'){
 const timber=view(m.stemData(),m.stemCapacity()*16)
 let n=0
 function log(a,b,z,d,e,h,r=.18,col=0xa3582c){
  timber.set([700+a,b,l+z,700+d,e,l+h,r,col,4,0,0,0,0,0,0,0],16*n++)
 }
 for(const a of [-3.5,3.5])for(const b of [-3,3])log(a,b,-.12,a,b,3.6,.265,0x693716)
 for(const a of [-.85,.85])log(a,-3,-.12,a,-3,2.55,.21,0x693716)
 for(let i=0;i<10;i++){
  const z=.12+i*.335
  for(let k of [-1,1]){
   log(3.5*k,-3,z,3.5*k,3,z)
   log(k*3.5,-3,z,k*(i<7?.82:0),-3,z)
  }
  log(-3.5,3,z,3.5,3,z)
 }
 for(let i=0;i<6;i++){
  let a=3.5-i*.585
  for(let k of [-1,1])log(-a,k*3,3.47+i*.335,a,k*3,3.47+i*.335)
 }
 for(let i=0;i<14;i++)for(let k of [-1,1])log(k*(4.08-i*.305),-3.8,3.1+i*.176,k*(4.08-i*.305),3.8,3.1+i*.176,.21,0x364d5d)
 for(let i=0;i<144;i++)if(keep(i)){
  m.stemSize(Math.min(n,i<36?1+Math.floor(i/6):6+Math.floor((i-36)*1.04)),1)
  let a=.92-i*.010
  await shot(i,700+Math.sin(a)*14,-Math.cos(a)*14,l+6-i*.016,700,0,l+1.1+Math.min(1.32,i*.012),.63)
 }
}
if(scene==='tree'){
 const {game,cut,frame,stems,wasm,c:cc}=await import('../timber-fixture.mjs')
 game.at(-10,5.8)
 for(let i=0;i<144;i++){
  if(i%14===0&&i<70)console.log('axe',i,cut())
  frame(1/24)
  cc[144]=cc[131]=1
  if(i>=63){
   const u=(i-63)/81
   cc[128]=0
   const a=Math.atan2(15-u*4,9+u*4),v=.2+.42*u
   const r=Math.cos(a),s=Math.sin(a)
   cc.set([-25,0,10+u*3,cc[3],0,-1,.94,r,-s,0,s*Math.sin(v),r*Math.sin(v),Math.cos(v),s*Math.cos(v),r*Math.cos(v),-Math.sin(v),0])
   cc[21]=wasm.terrainLevel(-10,8)
  }
  if(i<63&&process.argv.includes("--fall"))continue
  if(!keep(i)&&i%14!==5&&i!==63)continue
  wasm.render(W,H,0,0)
  console.log(i,cc[188],cc[189],...stems.slice(0,6))
  await sharp(Buffer.from(wasm.memory.buffer,wasm.framebuffer(),W*H*4),{raw:{width:W,height:H,channels:4}}).jpeg({quality:96}).toFile(out+'/'+String(i).padStart(4,'0')+'.jpg')
 }
}
if(scene==='city'){
 const {cityFixture}=await import('../city-fixture.mjs')
 const {civic}=cityFixture()
 const js=read('public/world-events.js','utf8')
 const {formation,payload,planeAlong,canopyAt}=Function('const salvo=1,yields=[];'+js.slice(js.indexOf('const flyTime='),js.indexOf('const flashButton='))+js.slice(js.indexOf('const quantum='),js.indexOf('const meteor='))+';return {formation,payload,planeAlong,canopyAt}')()
 const q={x:0,y:-550,z:17,water:0,r:350,approach:1,kind:2,power:1}
 formation(q,m)
 console.log(q.height,q.duration,q.lead,civic.city.buildings.length)
 const cameras={}
 let released=false
 for(let i=0;i<240;i++){
  let t=i/24
  const age=t<2?-2+t*.4:t<4?t-3.2:t<5.5?.8+(q.duration-1.5)*(t-4)/1.5:q.duration+.08
  const drop=released?null:payload(q,m,age-q.age)
  if(!drop&&!released){
   console.log('impact',i,q.x,q.y,q.z)
   m.edit(Math.round(q.x),Math.round(q.y),q.r,44)
   released=true
  }
  if(process.argv.includes("--plume")&&(i<132||i>=216))continue
  if(!keep(i)&&i!==132&&i!==136&&i!==80)continue
  const time=drop?age-q.duration:(t-5.5)*3.2
  m.eventPose(2,q.x,q.y,q.z,...(drop||[0,0,0]),q.r,time,q.height,0)
  m.eventPlane(planeAlong(q)-(q.planeOffset||0),1,canopyAt(q.age))
  const [a,b,d]=[q.x,q.y+(drop?.[1]||0),q.z+(drop?.[2]||0)]
  let cam
  if(t>=9)cam=[-360+40*(t-9),-1150,475,0,-550,8,.75]
  else if(t<2)cam=[-164+(t%2)*46,-848,161,0,-550,26,.67]
  else if(t<4)cam=[a+66,b-46,d+13-(t-2)*10,a,b,d+Math.max(0,(t-3.2)*17),.57]
  else if(t<5.5)cam=[a+41+(t-4)*62,b-46-(t-4)*70,d+54+(t-4)*50,a,b,d+8,.68]
  else{
   let u=(t-5.5)/3.5
   cam=[-370+320*u,-1290-u*1120,438+420*u,0,-550,135+u*407,1.04]
   cameras[i]={cam,time,x:q.x,y:q.y,z:q.z}
  }
  c[21]=cam[2]-110
  await shot(i,cam[0],cam[1],110,...cam.slice(3))
 }
 writeFileSync(out+'/cameras.json',JSON.stringify(cameras))
}
