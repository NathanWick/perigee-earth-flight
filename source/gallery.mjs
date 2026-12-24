// Bake the selector from the production meshes and storm renderer.
// No live preview cameras, extra WebGL contexts or network image services.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.mythicalEnabled(1)
const f=(ptr,n)=>new Float32Array(m.memory.buffer,ptr,n)
const c=f(m.config(),256),p=f(m.petBuffer(),16)
const count=Function(read('public/wild.js','utf8')+';return species.length')()
const basis=t=>[1,0,0,0,Math.sin(t),Math.cos(t),0,Math.cos(t),-Math.sin(t)]
const sun=[.46,-.62,.64]
c.set([0,-5,2.15,.65,0,0,1.6,...basis(.2),0])
c[20]=c[128]=c[130]=c[131]=c[132]=c[134]=c[144]=1
c[145]=3 // isolated portraits omit the floor shadow
c.set([1,...sun,1,.45,...sun],170)
const w=184,h=122,columns=12
const sheet=Buffer.alloc(w*h*columns*Math.ceil(count/columns)*4)
// Project one articulated rig in isolation. Normalizing the bounding box
// keeps an insect as legible as a whale. Use depth, not triangle order.
function specimen(i){
 // Face forward for a tail fan or spread wings. Sample an upstroke
 // rather than an edge-on membrane for insects and soaring birds.
 const spread=[10,11,21,22,23,33,34,79,80,81,82,83,84,85,86,130,132].includes(i)
 // Sample the open part of each idle cycle. This is a photograph of
 // the same rig at a different instant, with no portrait-only geometry.
 c[3]=[2,13,59,118,128].includes(i)?.28:.65
 const pose=[11,23].includes(i)?2.14:[10,21,22].includes(i)?1.44:
  i>=79&&i<=81?.314:i>=82&&i<=84?.065:i===85||i===86?.447:.78
 p.set([0,0,i,0,0,spread?-1.13:-.63,1,pose,.22,0,-3,0,0,0,-1,0])
 m.render(320,240,0,0)
 const v=f(m.geometry(),m.herdEnd()*4)
 assert(v.length>0,'missing model '+i)
 return portrait(v,w,h,i)
}
function portrait(v,w,h,i){
 const u=new Uint32Array(v.buffer,v.byteOffset,v.length)
 const X=[],Y=[]
 for(let j=0;j<v.length;j+=4){X.push(v[j]/v[j+2]);Y.push(-v[j+1]/v[j+2])}
 const l=Math.min(...X),t=Math.min(...Y),r=Math.max(...X),b=Math.max(...Y)
 const W=w*3,H=h*3,k=Math.min(.84*W/(r-l),.82*H/(b-t))
 const pixels=Buffer.alloc(W*H*4),z=new Float32Array(W*H)
 for(let a=0;a<X.length;a++){X[a]=W/2+k*(X[a]-(r+l)*.5);Y[a]=H/2+k*(Y[a]-(t+b)*.5)}
 for(let a=0;a<X.length;a+=3){
  const B=a+1,C=a+2,x=X[a],y=Y[a],ux=X[B]-x,uy=Y[B]-y,vx=X[C]-x,vy=Y[C]-y,det=ux*vy-uy*vx
  if(Math.abs(det)<.0001)continue
  const minX=Math.floor(Math.min(x,X[B],X[C])),maxX=Math.ceil(Math.max(x,X[B],X[C]))
  const minY=Math.floor(Math.min(y,Y[B],Y[C])),maxY=Math.ceil(Math.max(y,Y[B],Y[C]))
  for(let j=minY;j<=maxY;j++)for(let n=minX;n<=maxX;n++){
   const d=((n-x)*vy-(j-y)*vx)/det,e=((j-y)*ux-(n-x)*uy)/det
   if(d<0||e<0||d+e>1)continue
   const id=j*W+n,depth=(1-d-e)/v[a*4+2]+d/v[B*4+2]+e/v[C*4+2]
   if(z[id]>=depth)continue
   z[id]=depth;let color=u[a*4+3]
   if(w>=220){
    let q=u[B*4+3],r=u[C*4+3]
    const blend=k=>Math.round((color>>>k&255)*(1-d-e)+(q>>>k&255)*d+(r>>>k&255)*e)
    color=blend(0)|(blend(8)<<8)|(blend(16)<<16)
   }
   pixels.writeUInt32LE((color|0xff000000)>>>0,id*4)
  }
 }
 assert(z.some(n=>n>0),'empty portrait '+i)
 return sharp(pixels,{raw:{width:W,height:H,channels:4}}).resize(w,h).raw().toBuffer()
}
if(process.argv.includes('--explorers')){
 const width=440,height=576
 const layers=[],hashes=new Set()
 c.fill(0);c.set([0,0,1.72,1.38,0,-1,1.235,...basis(0),0])
 c[20]=c[128]=c[170]=1
 c.set([1,.36,-.66,.65,1,.5,.46,-.55,.73],170)
 const pilot=f(m.playerPose(),41)
 for(let i=0;i<11;i++){
  pilot.fill(0)
  pilot.set([1,0,-4,.74,1,.2,0,0,0,0,0,Math.PI-.38]);pilot[40]=i
  c[128]=0
  m.prepareFrame(480,480,1,0)
  const start=m.visualPass(9)
  c[128]=1
  m.prepareFrame(480,480,1,0)
  const n=m.visualPass(9)-start,v=f(m.geometry()+start*16,n*4)
  assert(n>300&&n<42000,'bad vertex count '+n)
  const input=await portrait(v,width,height,i)
  hashes.add(input.toString('base64'))
  layers.push({input,raw:{width,height,channels:4},left:i*width,top:0})
 }
 assert.equal(hashes.size,11)
 await sharp({create:{width:width*11,height,channels:4,background:'#0000'}}).composite(layers).webp({quality:93}).toFile('public/explorers.webp')
 console.log('Baked eleven distinct explorers from production meshes')
 process.exit()
}
async function bake(){
 // The portrait shows a grown male, whose horns and colours name the species.
 m.poseSex(1,1)
 for(let i=0;i<count;i++){
  const pic=await specimen(i)
  for(let j=0;j<h;j++)pic.copy(sheet,4*w*((Math.floor(i/columns)*h+j)*columns+i%columns),4*w*j,4*w*(j+1))
 }
 await sharp(sheet,{raw:{width:w*columns,height:h*Math.ceil(count/columns),channels:4}}).webp({quality:91}).toFile('public/animals.webp')
 m.poseSex(-1,1)
}
if(!process.argv.includes('--sky'))await bake()
if(process.argv.includes('--animals')){console.log('Baked '+count+' animal portraits');process.exit(0)}
const F=384,G=216
const pictures=[]
for(let i=0;i<12;i++){
 const giant=i>=9,kind=giant?1:i
 const tilt=giant?-.36:i===6?-.39:i===4?-.33:i===5?-.12:-.19
 const wet=[0,0,0,.86,.68,0,.46,.95,.96][kind]
 c.set([0,0,1.72,2.85,wet,kind===1?-1:kind===0?0:kind===2?.24:.48,giant?.81:1.17,...basis(tilt),0])
 if(giant){
  const a=-.53,u=Math.cos(a),v=Math.sin(a),ct=Math.cos(tilt),st=Math.sin(tilt)
  c[2]=86;c.set([v,-u,0,u*st,v*st,ct,u*ct,v*ct,-st],7)
 }
 c[130]=0;c[144]=1;c[132]=+(kind===1)
 c.set([kind,95,i===4?-60:-4,148,0],134);c[244]=4;c[245]=+(kind===4)*.34;c[246]=4
 c[252]=+giant
 if(giant){
  f(m.giantBuffer(),16).set([1530,-896,m.terrainLevel(1530,-896)-25,1,2.24,i-9,1,10,-1,30,0,7,1,.2,0,0])
  const r=f(m.ridgeData(),100)
  for(let j=0;j<=24;j++)r.set([-1360+1330*j/24,0,26+955*j/24,8+76*Math.sin(Math.PI*j/26)],4*j)
 }
 m.render(F,G,0,0)
 const raw={width:F,height:G,channels:4}
 const frame=Buffer.from(new Uint8Array(m.memory.buffer,m.framebuffer(),F*G*4))
 pictures.push({input:frame,raw,left:i%3*F,top:Math.floor(i/3)*G})
}
// The bottom row holds photographs of the giants from the running game. The
// software renderer has none of their surface detail, so keep those pictures.
pictures.splice(9,3,{input:await sharp('public/forecasts.webp').extract({left:0,top:3*G,width:3*F,height:2*G}).toBuffer(),left:0,top:3*G})
await sharp({create:{width:F*3,height:G*5,channels:4,background:'#122133'}}).composite(pictures).webp({quality:94}).toFile('public/forecasts.webp')
console.log('Gallery baked for '+count+' animals and nine forecasts')
c.fill(0)
c.set([0,0,1.72,2,0,0,1.25,...basis(.42),0])
c[20]=c[128]=c[131]=c[132]=c[134]=c[144]=1
c.set([1,...sun,1,.45,...sun],170)
m.quake(1,2.16)
m.render(F,G,0,0)
await sharp(Buffer.from(new Uint8Array(m.memory.buffer,m.framebuffer(),F*G*4)),{raw:{width:F,height:G,channels:4}}).webp({quality:95}).toFile('public/tremor.webp')
