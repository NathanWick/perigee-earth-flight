// A picture of one animal in many poses, drawn from the shipping rig.
//   node source/fauna-sheet.mjs --body file.json#name [out.png]   a creature that is data
//   node source/fauna-sheet.mjs <number or name> [out.png] [--wasm file] [--part looks|moves|all]
import {readFileSync as read} from 'node:fs'
import sharp from 'sharp'
import {names} from './fauna-roster.mjs'
import '../public/cast-body.js'
const args=process.argv.slice(2),flag=(n,d)=>{const i=args.indexOf('--'+n);return i<0?d:args.splice(i,2)[1]}
const wasm=flag('wasm','public/earth3d.wasm'),part=flag('part','all')
const body=flag('body')
if(body)args.unshift(castBody.first)
const type=names.includes(args[0])?names.indexOf(args[0]):+args[0],out=args[1]||`/tmp/${body?.split('#')[1]||names[type]}.png`
const m=new WebAssembly.Instance(new WebAssembly.Module(read(wasm))).exports
if(body){
 const [file,name]=body.split('#'),all=JSON.parse(read(file)),one=(all.things?.find(q=>q.id===name)?.body)||all[name],wrong=castBody.check(one)
 if(wrong.length){console.error(wrong.join('\n'));process.exit(1)}
 new Float32Array(m.memory.buffer,m.castRecipe(0),castBody.size).set(castBody.encode(one))
}
m.prepare();m.bake();m.mythicalEnabled(1)
const f=(p,n)=>new Float32Array(m.memory.buffer,p,n),c=f(m.config(),256),p=f(m.petBuffer(),16)
const sun=[.40,-.55,.73]
c.set([0,-5,1.3,.65,0,0,1.6,1,0,0,0,0,1,0,1,0,0]);c[20]=c[128]=c[130]=c[131]=c[132]=c[134]=c[144]=1;c[145]=3
c.set([1,...sun,1,.45,...sun],170)
const size=+flag('scale',1)
// turn: 0 faces the camera's right. stride [cycle,speed over root of leg length].
function mesh({turn=-.6,tilt=.12,dist=5,stride,eat=0,drink=0,rest=0,sex=1,grown=1,time=.65,dead=0,gait=0}){
 m.poseSex(sex,grown)
 const wide=!body&&(type===12||type===24||type>=27&&type<=58||type>=140)
 const k=size*(grown<.4?.6:1)
 c[3]=time
 const a=tilt,D=dist
 c.set([0,-D*Math.cos(a),(wide?0:.55)+D*Math.sin(a)],0);c.set([1,0,0,0,Math.sin(a),Math.cos(a),0,Math.cos(a),-Math.sin(a)],7)
 if(m.poseStride)m.poseStride(1,stride?.[0]??0,stride?.[1]??0)
 p.set([0,0,type,0,0,turn,k,(stride?.[0]??.2)*1.933+(time*.8),stride?Math.min(1,stride[1]):gait,0,dead?-5:-3,dead?1:drink?2+drink:rest?-rest:eat,dead?1.5:0,0,-1,0])
 if(dead)p[0]=7
 m.render(320,240,0,0)
 const from=dead?0:0,v=f(m.geometry(),m.herdEnd()*4).slice()
 return v
}
const W=300,H=250,S=2
function picture(v,box){
 const w=W*S,h=H*S,u=new Uint32Array(v.buffer),px=Buffer.alloc(w*h*4),z=new Float32Array(w*h)
 const n=v.length/4,X=new Float32Array(n),Y=new Float32Array(n)
 for(let j=0;j<n;j++){X[j]=v[j*4]/v[j*4+2];Y[j]=-v[j*4+1]/v[j*4+2]}
 let l=9e9,r=-9e9,t=9e9,b=-9e9;for(let j=0;j<n;j++){l=Math.min(l,X[j]);r=Math.max(r,X[j]);t=Math.min(t,Y[j]);b=Math.max(b,Y[j])}
 const k=box?box:Math.min(.9*w/(r-l),.88*h/(b-t)),cx=(l+r)/2,cy=(t+b)/2
 for(let j=0;j<n;j++){X[j]=w/2+k*(X[j]-cx);Y[j]=h/2+k*(Y[j]-cy)}
 for(let a=0;a<n;a+=3){
  const x=X[a],y=Y[a],ux=X[a+1]-x,uy=Y[a+1]-y,vx=X[a+2]-x,vy=Y[a+2]-y,det=ux*vy-uy*vx
  if(Math.abs(det)<1e-5)continue
  const x0=Math.max(0,Math.floor(Math.min(x,X[a+1],X[a+2]))),x1=Math.min(w-1,Math.ceil(Math.max(x,X[a+1],X[a+2])))
  const y0=Math.max(0,Math.floor(Math.min(y,Y[a+1],Y[a+2]))),y1=Math.min(h-1,Math.ceil(Math.max(y,Y[a+1],Y[a+2])))
  const A=u[a*4+3],B=u[a*4+7],C=u[a*4+11],za=1/v[a*4+2],zb=1/v[a*4+6],zc=1/v[a*4+10]
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
   const d=((i-x)*vy-(j-y)*vx)/det,e=((j-y)*ux-(i-x)*uy)/det
   if(d<0||e<0||d+e>1)continue
   const q=j*w+i,g=(1-d-e)*za+d*zb+e*zc
   if(z[q]>=g)continue
   z[q]=g
   for(let s=0;s<3;s++)px[q*4+s]=(A>>>8*s&255)*(1-d-e)+(B>>>8*s&255)*d+(C>>>8*s&255)*e
   px[q*4+3]=255
  }
 }
 return sharp(px,{raw:{width:w,height:h,channels:4}}).resize(W,H).png().toBuffer()
}
const looks=[['side',{turn:0}],['three quarter',{turn:-.75}],['front',{turn:-1.45}],['behind',{turn:2.3}],
 ['female',{turn:-.6,sex:0}],['young',{turn:-.6,sex:0,grown:.1}],['eating',{turn:-.25,eat:1}],['drinking',{turn:-.25,drink:1}],
 ['lying',{turn:-.45,rest:1}],['14 m',{turn:-.6,dist:14}],['40 m',{turn:-.6,dist:40}],['dead',{turn:-.3,dead:1,tilt:.5}]]
const moves=[['walk',.5],['trot',2],['gallop',7]].flatMap(([n,v])=>[0,1,2,3].map(i=>[n+' '+i+'/4',{turn:0,stride:[i/4,v]}]))
const list=part==='looks'?looks:part==='moves'?moves:[...looks,...moves],cols=4
const tiles=[]
for(let i=0;i<list.length;i++){
 const [name,o]=list[i],v=mesh(o),left=i%cols*W,top=Math.floor(i/cols)*H
 if(v.length)tiles.push({input:await picture(v),left,top})
 tiles.push({input:Buffer.from(`<svg width="${W}" height="22"><text x="6" y="15" font-size="13" font-family="sans-serif" fill="#fff">${name} · ${v.length/4}</text></svg>`),left,top})
}
await sharp({create:{width:cols*W,height:Math.ceil(list.length/cols)*H,channels:3,background:'#6f8f9f'}}).composite(tiles).png().toFile(out)
console.log(out)
process.exit(0)
