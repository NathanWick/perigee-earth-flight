import {readFileSync as read,mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
const district=["canal","dig","ore"].includes(process.argv[3])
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
 c.set([x,y,z,5+i/24,scene==='storm'?.42:0,scene==='storm'?.87:-1,f,r,-s,0,s*v,r*v,u,s*u,r*u,-v,0])
 m.render(W,H,0,0)
 await sharp(Buffer.from(m.memory.buffer,m.framebuffer(),W*H*4),{raw:{width:W,height:H,channels:4}}).jpeg({quality:96}).toFile(out+'/'+String(i).padStart(4,'0')+'.jpg')
}
const x=-3600,h=m.terrainLevel(x,0),l=m.terrainLevel(700,0)
console.log({h,l})
const scene=process.argv[3],demo=process.argv.includes('--test')
const keep=i=>!demo||i%24===0||i%24===23
if(scene==='distance'){
 const channel=y=>x+62*Math.sin(.007*y)+20*Math.sin(.016*y)
 for(let i=0;i<120;i++){
  if(i===12)for(let a=-40;a<=40;a+=2)for(let k=0;k<16;k++)m.edit(x+a,0,0,20)
  for(let k=0;k<3;k++)m.flowStep(.125)
  if(!keep(i))continue
  const u=i/120,y=-86-u*88
  c[21]=145
  console.log(i,...[-30,-100,-200,-300].map(y=>m.waterDepth(channel(y),y).toFixed(2)))
  await shot(i,x+99,y-16,110,x-39,y,16,.76)
 }
}
if(scene==='canal'){
 m.worldStreams(1)
 c[21]=17;const model=Function(read('public/garden.js','utf8').split('globalThis.garden=')[0]+';return gardenModel')()(m)
 for(let i=0;i<168;i++){
  if(i<33&&i%3===0)m.edit(x+38-i/3*2,0,1450,29)
  if(i<96)for(let k=0;k<5;k++)m.flowStep(1/30)
  if(i===96){
   for(const side of [-1,1])for(let u=23;u<39;u++)for(let j=4;j<=9;j++){
    const b=side*j
    m.edit(x+u,b,-51200001,19)
    model.plant(x+u,b,j%2?2:5)
   }
  }
  if(i>=96)model.advance(1)
  if(!keep(i))continue
  const g=view(m.cropData(),5000)
  g[0]=0
  for(const p of model.plots)g.set([p.x,p.y,p.z,p.wet,p.g,p.type,p.issue,Math.sin(p.x+p.y)],1+8*g[0]++)
  console.log(i,m.waterDepth(x+36,0),g[0],model.plots.filter(p=>p.g>.5).length,m.terrainLevel(x+33,6))
  if(i<96)await shot(i,x+28+i*.055,-16,42-i*.12,x+22,0,17,.78)
  else{const u=(i-96)/72;await shot(i,x+41,-8+u*5,16-u*9,x+29,0,17.9,.76)}
 }
}
if(scene==='fight'||scene==='town'){
 m.seedVillage()
 const actors=view(m.trailObjects(),128),g=view(m.trailGestures(),48),phase=view(m.trailPhases(),16)
 const fight=scene==='fight'
 c[247]=fight?1:4;c[128]=+fight;c[248]=fight?2:0
 for(let i=0;i<(fight?96:72);i++){
  if(!keep(i))continue
  const t=i/24,px=Math.sin(t*2)*.55
  for(let j=0;j<c[247];j++){
   const a=fight?px*.4:(j-1.5)*1.58,b=fight?-14-.62*Math.sin(t*5-1):-22+j%2*.83-t*.26
   actors.set([j+3,a,b,m.walkHeight(a,b),-Math.PI/2,fight?.96:.38,0,0],8*j)
   phase[j]=t*10+j
   g.set([0,fight?Math.max(0,Math.sin(t*5-1)):j===2?.93:0,fight?.21*Math.max(0,Math.sin(t*5-2)):0],j*3)
  }
  c[249]=Math.min(1,((i+1)%30)/15)
  if(fight)await shot(i,px,-16.33,1.57,px*.4,-14,1.21,1.05)
  else await shot(i,-2+t*.95,-29+t,1.54,.05,-22,1.23,.74)
 }
}
if(scene==='craft'){
 const geo=Function(read('public/joinery.js','utf8')+';return createJoinery()')()
 const timber=view(m.stemData(),m.stemCapacity()*16)
 for(let j=0;j<3;j++){
  const key=['rocker','cart','well'][j]
  const parts=geo.pattern(geo.recipes.findIndex(p=>p[0]===key)+1,3,.16,0xb36332)
  console.log(key,parts.length)
  timber.fill(0)
  parts.forEach((p,k)=>{for(const t of [0,3]){p[t]+=700;p[t+2]+=l}timber.set(p,k*16)})
  for(let i=0;i<40;i++){
   const n=Math.min(parts.length,Math.ceil((i+1)*parts.length/28))
   m.stemSize(n,1)
   const a=i*.03-.42,d=[2.9,4.8,7][j]
   await shot(40*j+i,700+d*Math.sin(a),-d*Math.cos(a),l+d*.44,700,0,l+d*.18,.66)
  }
 }
}
if(scene==='dig'){
 c[128]=1;c[180]=1.32;c[248]=10;c[21]=-24
 const hole=y=>{for(let j=0;j<3;j++)m.edit(700,y,14500000-2400+245*j,34)}
 for(let i=-6;i<=4;i+=5)hole(i)
 for(let i=0;i<120;i++){
  if(i%9===4)hole(8+Math.floor(i/9)*5)
  if(!keep(i))continue
  await shot(i,700+.54*Math.sin(i*.07),i*.434,2.1+.07*Math.sin(i*.59),700,80,-21,1.12)
 }
}
if(scene==='storm'){
 m.seedVillage();c[134]=6;c[244]=5;c[137]=154
 for(let i=0;i<84;i++)if(keep(i)){
  c[136]=-56+i*1.38;c[251]=8+i/16
  await shot(i,42-i*.85,-95,32,c[136]*.25,140,79,.96)
 }
}
if(scene==='look'){
 const g=view(m.cropData(),6000)
 for(let j=0;j<11;j++)for(let a=-5;a<=5;a++)g.set([700+a,j,l,.86,1,a%2?5:2,0,Math.sin(a+j)],1+8*g[0]++)
 c[128]=1;c[248]=7;c[21]=l
 for(let i=0;i<120;i++)if(keep(i)){
  c[249]=i<34?i%17/17:0
  const u=Math.min(1,Math.max(0,(i-29)/27)),t=i/24
  for(let j=0;j<8;j++){
   const age=t-5.25-j*.244,travel=-age*(56+11*(j%3))
   const args=[699+Math.sin(j*37)*86,60+j*11,l,-.44,.13,.89,42+j*3,age,travel,0]
   if(j)m.showerPose(...args,1);else m.eventPose(1,...args)
  }
  const pitch=-.41+u*u*(3-2*u)*(1.31-.36*Math.max(0,t-3))
  await shot(i,700,-2+t*.3,1.62,700-4*u,9+t*.3,l+1.62+12*Math.tan(pitch),1.06)
 }
}
if(scene==='titan'){
 m.seedVillage()
 const src=read('public/giants.js','utf8')
 const create=Function('m',read('public/physics.js','utf8')+'\nreturn (()=>{const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v)),s={},actors=new Map(),names=["Cairn"],hp=4,windup=2.4,falling=13,settle=9;'+src.slice(src.indexOf('function actor('),src.indexOf('function tread('))+';return {actor,pose}})()')
 const {actor,pose}=create(m)
 const o=actor(70000001,[0,1670,.89,-1.4,0,0]);o.d=1600;c[252]=1
 for(let i=0;i<96;i++)if(keep(i)){
  pose(o,3+i/24)
  for(const [f,a] of [['giantBuffer',o.row],['ridgeData',o.spine],['crossData',o.rig.cross],['soleData',o.rig.soles],['footData',o.rig.feet]])view(m[f](),a.length).set(a)
  await shot(i,-14+i*.22,-84+i*.35,12+i*.15,o.x,1660,860,1.06)
 }
}
if(scene==='wheel'||scene==='duck'){
 const geo=Function(read('public/joinery.js','utf8')+';return createJoinery()')()
 const wheel=scene==='wheel'
 const parts=geo.pattern(geo.recipes.findIndex(p=>p[0]===(wheel?'wheel':'craftTable'))+1,3,.16,0xa95529)
 const timber=view(m.stemData(),m.stemCapacity()*16)
 const ox=wheel?x+13:700,level=wheel?m.terrainLevel(ox,0):l
 const vel=view(m.waterMotion(ox,0,level-.3),4)[3]
 console.log(vel,level)
 c[21]=level;c[128]=+!wheel;c[182]=+!wheel;c[248]=+!wheel
 for(let i=0;i<72;i++)if(keep(i)){
  const angle=vel*i/24/1.16,R=Math.cos(angle),S=Math.sin(angle)
  const rot=([a,b,d])=>[a,b*R-d*S,b*S+d*R]
  parts.forEach((p,k)=>{
   const v=wheel&&![0,1,20,21,40].includes(k)?geo.transform([p],[0,0,1.42],[0,0,1.42],rot)[0]:p.slice()
   for(const j of [0,3]){v[j]+=ox;v[j+2]+=level-(wheel?.59:0)}
   timber.set(v,k*16)
  })
  m.stemSize(parts.length,1)
  if(wheel)await shot(i,ox+4.75,-3.25+i*.068,1.72,ox,0,level+.74,.73)
  else{
   const u=Math.min(1,Math.max(0,(i-31)/13)),f=Math.max(0,(i-44)/27)
   c[181]=Math.min(1,Math.max(0,(i-33)/14))
   view(m.petBuffer(),16).set([0,0,124,700-.12-u*.62-f*1.33,0,3.14,1.28,i*.29,u*.28,0,-3,0,.14,l+.84+.44*Math.sin(Math.PI*u)-.84*Math.min(1,f*2),-1,0])
   await shot(i,700.38,-2.07,1.52,700-f*1.82,0,l+1.08-.77*f,.84)
  }
 }
}
if(scene==='buggy'||scene==='fly'){
 m.seedVillage()
 const rig=view(m.parkedRigs(),28),pilot=view(m.playerPose(),48)
 for(let i=0;i<72;i++)if(keep(i)){
  const t=i/24
  if(scene==='buggy'){
   const a=700,b=9*t,z=m.terrainLevel(a,b)
   rig.set([1,2,a,b,z,1,0,0,0,0,b*2,.52,.52,.52,.52,9,0,0,1,0,0,0,0,0,0])
   const turn=.46+t*1.35
   await shot(i,a+8*Math.sin(turn),b+8*Math.cos(turn),z+2.5+Math.sin(t*3),a,b,z+1,.72)
  }else{
   c[128]=1
   pilot.set([1,0,-5,1.7,1,t,34,1,0,0,1,.15*Math.sin(t*3),1.36])
   pilot[41]=1
   const z=23+8*Math.sin(t*1.8),b=-75+t*36
   await shot(i,0,b,z,0,b+5,z-1.35,1.04)
  }
 }
}
if(scene==='ore'){
 const path=y=>m.tubePath(-131072,y,0)
 c[128]=1;c[248]=7;c[180]=1.33
 const b=100,a=path(b),z=m.tubeBed(a,b)
 c[21]=z
 await shot(0,a,b,1.65,a,b+8,z+1.6,1.19)
 const ore=new DataView(m.memory.buffer,m.oreList(),4096)
 const veins=Array.from({length:m.oreCount()},(_,j)=>[ore.getInt32(j*16,true)+.5,ore.getInt32(j*16+4,true)+.5,ore.getFloat32(j*16+12,true)]).filter(p=>p[1]>b).sort((p,q)=>p[1]-q[1])
 const [u,v,d]=veins[0],sign=Math.sign(path(v)-u)
 console.log(u,v,d,sign,path(v),m.tubeBed(path(v),v))
 for(let i=0;i<72;i++){
  if(i===36||i===54)m.fieldEdit(Math.floor(u),Math.floor(v),i===36?58:55)
  if(!keep(i))continue
  c[249]=Math.max(0,Math.min(1,(i<46?i-32:i-50)/12))
  let r=2.48+3*(Math.max(0,1-i/30)**2)+.18*Math.sin(i*.35)
  c[21]=d-1.4
  await shot(i,u+sign*r,v-1.14,1.82,u,v,d,1.02)
 }
}
if(scene==='walk'){
 m.seedVillage();c[128]=1
 const pilot=view(m.playerPose(),48)
 for(let i=0;i<96;i++)if(keep(i)){
  const t=i/24,b=782-2.5*t,z=m.terrainLevel(0,b),a=1.45-.59*t
  c[21]=z
  pilot.set([1,a,4.4,2.68,1,t*7.8,2.5,0,1,1,0,Math.atan2(a,4.4)])
  await shot(i,a,b+4.4,4.4,0,b,z+1.43,.96)
 }
}
if(scene==='sculpt'){
 c[128]=1;c[180]=1.32;c[248]=10;c[21]=l
 for(let i=0;i<48;i++){
  const y=5+i*.48
  if(i%3===0)m.edit(700,y,Math.round((l-7)*100),29)
  if(keep(i))await shot(i,703,-2+i*.37,6,700,y,l-1,1.12)
 }
}
