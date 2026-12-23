// Sculpts the God mode hand and forearm, then writes public/divine-hand.bin.
// Units are centimetres in the hand's rest pose: +x is the thumb side, +y
// runs to the fingertips and +z leaves the back of the hand. Run again after
// any change here: node source/divine-hand.mjs
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'

const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n)}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25}
const bell=(v,w)=>Math.exp(-v*v/(w*w))

// Fingers from the index outward, then the thumb. Bones are numbered
// 0 forearm, 1 palm, then three for each digit.
function digit(root,splay,lengths,radii,bends,normal=null){
 let axis=unit([Math.sin(splay),Math.cos(splay),0]),up=normal||[0,0,1]
 if(Array.isArray(splay))axis=unit(splay)
 up=unit(add(up,axis,-dot(up,axis)))
 const side=unit(cross(axis,up)),bones=[]
 let at=root,along=0
 lengths.forEach((length,k)=>{
  const c=Math.cos(bends[k]),s=Math.sin(bends[k])
  const a=add(axis.map(v=>v*c),up,-s),n=add(up.map(v=>v*c),axis,s)
  axis=a;up=n
  const end=add(at,axis,length)
  bones.push({at,end,axis,up,side,length,along,r:[radii[k],radii[k+1]]})
  at=end;along+=length
 })
 return bones
}
const deg=Math.PI/180
export const digits=[
 digit([3.35,9.1,.25],.12,[4.5,2.8,2.15],[1.2,1.05,.95,.8],[12*deg,16*deg,9*deg]),
 digit([1.05,9.65,.5],.015,[5,3.2,2.25],[1.24,1.09,.98,.83],[13*deg,18*deg,10*deg]),
 digit([-1.25,9.15,.35],-.1,[4.6,3,2.2],[1.18,1.03,.93,.79],[14*deg,20*deg,11*deg]),
 digit([-3.35,8.05,-.05],-.23,[3.6,2.2,1.95],[1.05,.91,.83,.71],[15*deg,22*deg,12*deg]),
 digit([2.5,1.2,-.7],[.66,.72,-.2],[4.4,3.5,2.35],[1.5,1.22,1.06,.84],[0,4*deg,8*deg],[.5,-.3,.8])
]
const cone=(p,a,b,ra,rb)=>{
 const ba=sub(b,a),pa=sub(p,a),h=clamp(dot(pa,ba)/dot(ba,ba))
 return Math.hypot(pa[0]-ba[0]*h,pa[1]-ba[1]*h,pa[2]-ba[2]*h)-mix(ra,rb,h)
}
const blob=(p,c,r)=>{
 const q=sub(p,c),k=Math.hypot(q[0]/r[0],q[1]/r[1],q[2]/r[2]),g=Math.hypot(q[0]/r[0]**2,q[1]/r[1]**2,q[2]/r[2]**2)
 return g<1e-6?-Math.min(...r):k*(k-1)/g
}
// y, half width and half depth of the arm.
const arm=[[3,2.9,1.55],[1,2.95,1.85],[-2,2.95,2.1],[-6,3.5,2.7],[-11,4.7,3.7],[-17,5.7,4.6],[-24,5.9,5],[-32,5.4,4.9]]
function armSize(y){
 let i=0
 while(i<arm.length-2&&y<arm[i+1][0])i++
 const t=smooth(0,1,(y-arm[i][0])/(arm[i+1][0]-arm[i][0])),u=clamp((y-arm[i][0])/(arm[i+1][0]-arm[i][0]))
 const k=mix(t,u,.6)
 return [mix(arm[i][1],arm[i+1][1],k),mix(arm[i][2],arm[i+1][2],k)]
}
function forearm(p){
 const [x,y,z]=p,[rx,rz]=armSize(y),bulk=smooth(-3,-13,y),a=Math.atan2(z/rz,x/rx)
 // Extensors, brachioradialis and flexors, divided by shallow grooves.
 const swell=bulk*(.42*bell(a-.35,.42)+.34*bell(a-1.35,.4)+.3*bell(a-2.35,.4)-.3*bell(a-.86,.12)-.3*bell(a-1.86,.12)-.2*bell(a-2.8,.14))
 const q=Math.hypot(x/rx,z/rz),d=(q-1)*Math.min(rx,rz)/mix(1,Math.hypot(x/rx**2,z/rz**2)/(q||1)*Math.min(rx,rz),.75)-swell
 return Math.max(d*.9,y-2.6)
}
const tendon=(p,i)=>{const m=digits[i][0].at;return cone(p,[m[0]*.32,.4,1.62],[m[0]*.97,m[1]-.5,m[2]+1.06],.24,.24)}
function palm(p){
 let d=9
 for(let i=0;i<4;i++){
  const m=digits[i][0].at
  d=smin(d,cone(p,[m[0]*.55,.8,-.05],[m[0],m[1]-.2,m[2]-.12],1.45,1.08),i?.9:.01)
 }
 d=smin(d,blob(p,[-.2,5,-.7],[3.5,4.6,1.35]),.8)
 d=smin(d,blob(p,[-2.7,3.5,-.95],[1.6,3.5,1.65]),.9)
 for(let i=0;i<4;i++)d=smin(d,cone(p,add(digits[i][0].at,[0,-.15,.32]),add(digits[i][0].at,[0,.1,.3]),i===3?.86:1.02,i===3?.84:1),.42)
 for(let i=0;i<4;i++)d=smin(d,tendon(p,i),.42)
 // The hollows between the metacarpals.
 if(p[2]>.2)for(let i=0;i<3;i++){
  const a=digits[i][0].at,b=digits[i+1][0].at,x=mix((a[0]+b[0])*.22,(a[0]+b[0])*.5,clamp(p[1]/9))
  d+=.26*bell(p[0]-x,.42)*smooth(3,7.5,p[1])*smooth(10.2,8.6,p[1])
 }
 return d
}
function finger(p,b,i){
 let d=9
 b.forEach((s,k)=>{
  const q=sub(p,s.at),u=dot(q,s.axis),n=dot(q,s.up),l=dot(q,s.side)
  // Fingers are a little wider than they are deep.
  const h=clamp(u/s.length),r=mix(s.r[0],s.r[1],h),over=Math.max(-u,u-s.length,0)
  let e=Math.hypot(l*.96,n*1.05,over)-r
  // The shaft narrows between joints and the pulp fills the underside.
  e+=.03*bell(h-.5,.26)*smooth(-.4,.6,n)
  if(k<2)e-=.16*bell(h-.48,.3)*smooth(.1,-.8,n)
  else{
   e-=.13*bell(h-.55,.42)*smooth(.1,-.7,n)
   const v=nail(p,b,i)
   e+=-.05*smooth(-.05,.08,v)+.075*bell(v,.075)*smooth(.1,.4,n)
  }
  d=smin(d,e,.35)
 })
 d=smin(d,talon(p,b,i),.1)
 for(const k of [1,2]){
  const s=b[k],w=s.r[0]
  d=smin(d,cone(p,add(add(s.at,s.up,w*.16),s.side,-w*.22),add(add(s.at,s.up,w*.16),s.side,w*.22),w*.95,w*.95),.3)
 }
 return d
}
// Positive on the nail, zero at its edge.
function nail(p,b,i){
 const s=b[2],q=sub(p,s.at),u=dot(q,s.axis),n=dot(q,s.up),l=dot(q,s.side),r=s.r[1]
 if(n<.1)return -.5
 const w=r*(i===4?.86:.8),a=s.length*.34,z=s.length+r*.62,m=(a+z)/2,t=(z-a)/2
 const x=Math.abs(l)-w+.32,y=Math.abs(u-m)-t+.32
 return clamp(.32-Math.hypot(Math.max(x,0),Math.max(y,0))-Math.min(Math.max(x,y),0),-.5,.5)
}
// A god's nail outgrows the fingertip into a curved, tapering talon.
function talon(p,b,i){
 const s=b[2],q=sub(p,s.at),r=s.r[1],from=s.length*.62,to=s.length+r*(i===4?2:2.35),u=dot(q,s.axis)
 const t=clamp((u-from)/(to-from)),wide=mix(r*(i===4?.8:.74),.1,t**1.7),thick=mix(.2,.13,t)
 const n=dot(q,s.up)-r*(.8-.95*t*t),l=dot(q,s.side),over=Math.max(from-u,u-to,0)
 return Math.hypot((Math.hypot(l/wide,n/thick)-1)*thick*(Math.abs(l)>wide?1.6:1),over)*(Math.hypot(l/wide,n/thick)<1&&!over?-1:1)
}
const veins=[
 [[-2.5,-1],[-2.2,2.2],[-2.5,4.6],[-2.2,6.6],[-2.35,8]],
 [[-2.2,2.2],[-.6,3.9],[-.1,5.7],[.1,7.6],[-.1,8.9]],
 [[2.2,-1.5],[1.8,1.6],[2.2,3.5],[1.7,5.4],[2.3,7.2],[2.2,8.6]],
 [[2.2,3.5],[3.3,5],[3.5,6.9]],
 [[-.1,5.7],[1.1,5],[1.7,5.4]],
 [[3,-34],[2.1,-26],[3.2,-21],[2.4,-17],[2.8,-9],[2.2,-1.5]],
 [[-2.6,-34],[-1.2,-27],[-2.6,-22],[-1.6,-16],[-2.5,-8],[-2.5,-1]],
 [[2.1,-26],[.4,-23],[-1.2,-20],[-2.6,-22]]
]
function vein(p){
 if(p[2]<-.2)return 0
 let best=9
 for(const v of veins)for(let i=1;i<v.length;i++){
  const [a,b]=[v[i-1],v[i]],x=b[0]-a[0],y=b[1]-a[1],h=clamp(((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y))
  best=Math.min(best,Math.hypot(p[0]-a[0]-x*h+.13*Math.sin(p[1]*2.1),p[1]-a[1]-y*h))
 }
 return bell(best,p[1]<-3?.34:.24)*smooth(-.2,.7,p[2])
}
export function flesh(p){
 let d=forearm(p)
 if(p[1]>-3){
  d=smin(d,palm(p),1.5)
  let f=9
  for(let i=0;i<4;i++)f=Math.min(f,finger(p,digits[i],i))
  d=smin(d,f,.55)
  const t=digits[4]
  let thumb=finger(p,t,4)
  thumb=smin(thumb,blob(p,[3.2,3.3,-1.25],[1.75,3.1,1.65]),1)
  // Web of the thumb and the muscle that bulges beside the index.
  thumb=smin(thumb,cone(p,[3.1,6.7,-.45],[4.5,4.4,-.9],.75,1),1.1)
  thumb=smin(thumb,blob(p,[3.5,5.3,-.15],[1.15,2.5,1]),.7)
  d=smin(d,thumb,.9)
 }
 return d-.2*vein(p)
}
const gradient=(f,p,e=.035)=>unit([0,1,2].map(i=>{const a=[...p],b=[...p];a[i]+=e;b[i]-=e;return f(a)-f(b)}))

// Surface nets over the distance field. Blocks far from the skin are skipped.
function skin(cell,hide){
 const lo=[-7.5,-32,-6.5],hi=[11,23,6.8],n=lo.map((v,i)=>Math.ceil((hi[i]-v)/cell/8)*8+1)
 const at=(i,j,k)=>i+n[0]*(j+n[1]*k),field=new Float32Array(n[0]*n[1]*n[2]).fill(5)
 for(let k=0;k<n[2]-1;k+=8)for(let j=0;j<n[1]-1;j+=8)for(let i=0;i<n[0]-1;i+=8){
  const mid=[i+4,j+4,k+4].map((v,a)=>lo[a]+v*cell)
  const middle=flesh(mid)
  if(middle>cell*15)continue
  for(let c=0;c<=8;c++)for(let b=0;b<=8;b++)for(let a=0;a<=8;a++){
   const o=at(i+a,j+b,k+c)
   if(Math.abs(field[o])===5)field[o]=flesh([lo[0]+(i+a)*cell,lo[1]+(j+b)*cell,lo[2]+(k+c)*cell])
  }
 }
 const id=new Map(),pos=[],faces=[]
 const corners=[];for(let c=0;c<8;c++)corners.push([c&1,c>>1&1,c>>2])
 function vertex(i,j,k){
  const o=at(i,j,k);let v=id.get(o)
  if(v!==undefined)return v
  const sum=[0,0,0];let count=0
  for(let a=0;a<8;a++)for(const bit of [1,2,4])if(!(a&bit)){
   const u=corners[a],w=corners[a|bit],x=field[at(i+u[0],j+u[1],k+u[2])],y=field[at(i+w[0],j+w[1],k+w[2])]
   if(x<0===y<0)continue
   const t=x/(x-y);count++
   for(let q=0;q<3;q++)sum[q]+=mix(u[q],w[q],t)
  }
  let p=[i,j,k].map((v,q)=>lo[q]+(v+sum[q]/count)*cell)
  // Settle on the true surface so knuckles stay crisp.
  for(let q=0;q<2;q++)p=add(p,gradient(flesh,p),-clamp(flesh(p),-cell*.4,cell*.4)*.8)
  v=pos.length;pos.push(p);id.set(o,v);return v
 }
 for(let k=1;k<n[2]-1;k++)for(let j=1;j<n[1]-1;j++)for(let i=1;i<n[0]-1;i++){
  const a=field[at(i,j,k)]<0
  for(let q=0;q<3;q++){
   const e=[0,0,0];e[q]=1
   if(a===field[at(i+e[0],j+e[1],k+e[2])]<0)continue
   const u=[0,0,0],w=[0,0,0];u[(q+1)%3]=1;w[(q+2)%3]=1
   const y=lo[1]+j*cell
   if(hide(y))continue
   const quad=[vertex(i,j,k),vertex(i-u[0],j-u[1],k-u[2]),vertex(i-u[0]-w[0],j-u[1]-w[1],k-u[2]-w[2]),vertex(i-w[0],j-w[1],k-w[2])]
   if(!a)quad.reverse()
   faces.push(quad[0],quad[1],quad[2],quad[0],quad[2],quad[3])
  }
 }
 return {pos,faces}
}

const all=[{at:[0,-30,0],end:[0,-.5,0]},{at:[0,1,0],end:[0,8,0]},...digits.flat()]
function hardBone(p){
 let best=1e9,bone=0
 if(p[1]<.2)return 0
 digits.forEach((b,i)=>b.forEach((s,k)=>{
  const u=dot(sub(p,s.at),s.axis)
  if(k===0&&u<(i===4?.9:.1))return
  if(k<2&&dot(sub(p,s.end),unit(add(s.axis,b[k+1].axis)))>0||k&&dot(sub(p,s.at),unit(add(s.axis,b[k-1].axis)))<0)return
  const d=cone(p,s.at,s.end,0,0)-s.r[0]
  if(d<best&&d<(k===2?2.8:1.1)){best=d;bone=2+i*3+k}
 }))
 return bone||1
}
// Spread the hard labels along the skin so joints bend without a crease.
function weigh(pos,faces,passes){
 const near=pos.map(()=>new Set())
 for(let i=0;i<faces.length;i+=3){const [a,b,c]=faces.slice(i,i+3);near[a].add(b).add(c);near[b].add(a).add(c);near[c].add(a).add(b)}
 let w=pos.map(p=>{const v=new Float32Array(17);v[hardBone(p)]=1;return v})
 for(let n=0;n<passes;n++)w=w.map((v,i)=>{
  const out=new Float32Array(17),links=near[i]
  if(!links.size)return v
  for(const j of links)for(let b=0;b<17;b++)out[b]+=w[j][b]
  for(let b=0;b<17;b++)out[b]=v[b]*.4+out[b]/links.size*.6
  return out
 })
 return w
}
const occlusion=(f,p,n)=>{
 let shade=0,k=1
 for(const h of [.18,.45,.9,1.7,2.8]){shade+=k*Math.max(0,h-f(add(p,n,h)))/h;k*=.72}
 return clamp(1-shade*.36)
}

const vertices=[],triangles=[]
function put(p,n,ao,uv,mat,aux,w){
 const order=[...w.keys()].sort((a,b)=>w[b]-w[a]).slice(0,4),total=order.reduce((s,b)=>s+w[b],0)
 const q=order.map(b=>Math.round(255*w[b]/total));q[0]+=255-q.reduce((a,b)=>a+b)
 vertices.push({p,n,ao,uv,mat,aux,bones:order,weights:q});return vertices.length-1
}

// 1. Skin. Nothing is kept where leather or metal always covers it.
{
 const {pos,faces}=skin(.22,y=>y>-16&&y<.3),w=weigh(pos,faces,18)
 const base=vertices.length
 pos.forEach((p,i)=>{
  const n=gradient(flesh,p);let uv=[p[0],p[1]],crease=0,plate=-.5
  let near=1.6
  digits.forEach((b,f)=>b.forEach((s,k)=>{
   const q=sub(p,s.at),u=dot(q,s.axis),d=cone(p,s.at,s.end,0,0)-s.r[0]
   if(u<-.6&&!k||d>.45||d>near)return
   near=d;uv=[dot(q,s.side)/s.r[0],20+f*20+s.along+u]
   crease=0
   for(const j of [1,2])crease=Math.max(crease,bell(s.along+u-b[j].along,j===1?.75:.5)*smooth(.05,.7,dot(q,s.up)))
   for(const j of [1,2])crease=Math.max(crease,.7*bell(s.along+u-b[j].along,.3)*smooth(0,-.5,dot(q,s.up)))
  }))
  digits.forEach((b,f)=>{const v=nail(p,b,f);if(v>plate&&cone(p,b[2].at,b[2].end,0,0)<b[2].r[0]+.4)plate=v;if(talon(p,b,f)<.05)plate=.5})
  put(p,n,occlusion(flesh,p,n),uv,0,[crease,plate+.5,vein(p),0],w[i])
 })
 for(const v of faces)triangles.push(v+base)
}

// 2. Everything worn is a tube fitted around the flesh beneath it.
function reach(f,y,a){
 let r=9
 const c=Math.cos(a),s=Math.sin(a)
 for(let k=0;k<60;k++){const d=f([c*r,y,s*r]);r-=d*.7;if(Math.abs(d)<.002||r<.3)break}
 return r
}
// Leather pulls tight across hollows, so a taut ring follows its own hull.
function hull(radii,around){
 const pts=radii.slice(0,around).map((r,i)=>{const a=i/around*Math.PI*2;return [Math.cos(a)*r,Math.sin(a)*r]})
 const order=[...pts].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),turn=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
 const half=list=>{const h=[];for(const q of list){while(h.length>1&&turn(h.at(-2),h.at(-1),q)<=0)h.pop();h.push(q)}h.pop();return h}
 const ring=[...half(order),...half(order.toReversed())]
 return radii.map((r,i)=>{
  const c=Math.cos(i/around*Math.PI*2),s=Math.sin(i/around*Math.PI*2)
  let best=r
  for(let k=0;k<ring.length;k++){
   const a=ring[k],b=ring[(k+1)%ring.length],x=b[0]-a[0],y=b[1]-a[1],d=c*y-s*x
   if(Math.abs(d)<1e-6)continue
   const m=(a[0]*y-a[1]*x)/d,q=(a[0]*s-a[1]*c)/d
   if(m>0&&q>=-.001&&q<=1.001)best=Math.max(best,m)
  }
  return best
 })
}
function tube({flesh:f,rows,around,mat,height,bone,taut}){
 const base=vertices.length,grid=[]
 // Metals meet on a doubled ring, so neither bleeds into the other.
 rows=rows.flatMap((row,j)=>j&&row.mat!==rows[j-1].mat?[{...rows[j-1],...row,mat:rows[j-1].mat},row]:[row])
 rows.forEach(({y,lift,...row},j)=>{
  const line=[]
  let radii=Array.from({length:around+1},(_,i)=>{const a=i/around*Math.PI*2;return reach(f,y+(row.slope?.(a)||0),a)})
  if(taut)radii=hull(radii,around)
  for(let i=0;i<=around;i++){
   const a=i/around*Math.PI*2,at=y+(row.slope?.(a)||0),r=radii[i]+lift+(height?.(a,j,y)||0)
   line.push([Math.cos(a)*r,at,Math.sin(a)*r])
  }
  grid.push(line)
 })
 let v=0
 rows.forEach((row,j)=>{
  if(j)v+=Math.hypot(grid[j][0][1]-grid[j-1][0][1],Math.hypot(grid[j][0][0],grid[j][0][2])-Math.hypot(grid[j-1][0][0],grid[j-1][0][2]))
  let u=0,middle=0
  for(let i=1;i<=around/4;i++)middle+=Math.hypot(grid[j][i][0]-grid[j][i-1][0],grid[j][i][2]-grid[j][i-1][2])
  for(let i=0;i<=around;i++){
   const p=grid[j][i],l=grid[j][(i||around)-1],r=grid[j][i===around?1:i+1]
   const b=grid[Math.max(0,j-1)][i],t=grid[Math.min(rows.length-1,j+1)][i]
   const n=unit(cross(sub(t,b),sub(r,l)))
   if(i)u+=Math.hypot(p[0]-l[0],p[2]-l[2])
   const w=new Float32Array(17);bone(p,w)
   put(p,n,row.ao??1,[u-middle,v],row.mat??mat,[row.edge||0,0,0,0],w)
  }
 })
 for(let j=1;j<rows.length;j++)for(let i=0;i<around;i++){
  const a=base+(j-1)*(around+1)+i,b=a+around+1
  triangles.push(a,b,a+1,a+1,b,b+1)
 }
}
const wristBlend=(p,w)=>{const k=smooth(-1.6,1.6,p[1]);w[0]=1-k;w[1]=k}
const rand=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v)}
// Wrist wraps: overlapping turns of worn leather, each tilted its own way.
{
 const turns=4
 for(let t=0;t<turns;t++){
  const from=-3.9+t*1.16,tilt=.34*(rand(t+3)-.5),phase=rand(t)*6.3,lift=.14+.07*(t%2),rows=[]
  const slope=a=>tilt*Math.cos(a-phase)
  for(const [u,h,ao,edge] of [[0,-.12,.3,1],[0,.05,.6,1],[.06,.1,.9,.8],[.3,.13,1,0],[.6,.15,1,0],[.9,.15,1,0],[1.2,.14,1,0],[1.42,.1,.9,.8],[1.48,.03,.55,1],[1.48,-.14,.3,1]])
   rows.push({y:from+u,lift:lift+h,ao,edge,slope})
  tube({taut:true,flesh:p=>smin(forearm(p),palm(p),1.5),rows,around:72,mat:1,bone:wristBlend,height:a=>.035*Math.sin(a*5+t*2)+.02*Math.sin(a*11+t)})
 }
}
// One strap across the hand, under the knuckles.
{
 const rows=[],grip=p=>{
  let d=smin(palm(p),finger(p,digits[0],0),.55)
  d=smin(d,cone(p,[3.1,6.7,-.45],[3.6,5.6,-.6],.75,.9),1.1)
  return smin(d,blob(p,[3.5,5.3,-.15],[1.15,2.5,1]),.7)
 }
 for(const [u,h,ao,edge] of [[0,-.2,.3,1],[0,.03,.6,1],[.07,.1,.9,.8],[.3,.13,1,0],[.7,.14,1,0],[1.1,.14,1,0],[1.5,.13,1,0],[1.73,.1,.9,.8],[1.8,.03,.55,1],[1.8,-.2,.3,1]])
  rows.push({y:5.95+u,lift:.14+h,ao,edge,slope:a=>.24*Math.cos(a)})
 tube({taut:true,flesh:grip,rows,around:84,mat:1,bone:(p,w)=>{w[1]=1},height:a=>.03*Math.sin(a*7)})
}
// Forearm guard: a forged iron sleeve between two bronze rims.
{
 const rows=[],line=(y,lift,mat,ao=1,edge=0)=>rows.push({y,lift,mat,ao,edge})
 const rim=(y,dir)=>{
  const steps=[[0,-.1,.4],[0,.42,.8],[.1,.58,1],[.35,.68,1],[.6,.58,1],[.7,.42,.75],[.72,.3,.5]]
  for(const [u,h,ao] of dir>0?steps:steps.toReversed())line(y+dir*u,h,3,ao,u===.35?1:0)
 }
 rim(-18.2,1)
 for(let y=-17.4;y<-10.9;y+=.45)line(y,.32,2,y<-17?.7:1)
 for(const [u,h,ao,e] of [[0,.32,.7,0],[.02,.5,1,1],[.45,.56,1,1],[.88,.5,1,1],[.9,.34,.7,0]])line(-10.75+u,h,3,ao,e)
 for(let y=-9.75;y<-4;y+=.45)line(y,.32,2,y<-9.5||y>-4.5?.7:1)
 rim(-3.3,-1)
 // A raised central plate runs along the back of the arm.
 tube({flesh:forearm,rows,around:120,mat:2,bone:(p,w)=>{w[0]=1},
  height:(a,j,y)=>(y>-17.45&&y<-4.05&&!(y>-10.8&&y<-9.8)?.26:.12)*smooth(.62,.5,Math.abs(a-Math.PI/2))})
}

// 28 bytes a vertex: position and material, normal and occlusion, surface
// coordinates, detail masks, then four bones with their weights.
if(vertices.length>65535)throw Error('Too many vertices for 16-bit indices: '+vertices.length)
// The header carries each finger joint and the axis it folds around.
const joints=digits.flat().flatMap(s=>[...s.at,...s.side,...s.up])
const head=8+joints.length*4,body=Buffer.alloc(head+vertices.length*28+triangles.length*2)
body.writeUInt32LE(vertices.length,0);body.writeUInt32LE(triangles.length,4)
joints.forEach((v,i)=>body.writeFloatLE(v,8+i*4))
const i16=v=>clamp(Math.round(v),-32768,32767)
const rows=vertices.map(v=>{
 const o=Buffer.alloc(28)
 v.p.forEach((x,k)=>o.writeInt16LE(i16(x*1000),k*2));o.writeInt16LE(v.mat,6)
 v.n.forEach((x,k)=>o.writeInt8(Math.round(clamp(x,-1,1)*127),8+k));o.writeInt8(Math.round(v.ao*127),11)
 v.uv.forEach((x,k)=>o.writeInt16LE(i16(x*200),12+k*2))
 v.aux.forEach((x,k)=>o.writeUInt8(Math.round(clamp(x)*255),16+k))
 v.bones.forEach((x,k)=>o.writeUInt8(v.weights[k]?x:0,20+k));v.weights.forEach((x,k)=>o.writeUInt8(x,24+k))
 return o
})
// Each byte of a vertex is stored as its own run of differences, and so are
// the indices. That halves the download. divine.js adds them back up.
const count=vertices.length
rows.forEach((o,i)=>{for(let k=0;k<28;k++)body[head+k*count+i]=o[k]-(i?rows[i-1][k]:0)&255})
let previous=0
triangles.forEach((v,i)=>{const d=v-previous&65535;previous=v;body[head+count*28+i]=d&255;body[head+count*28+triangles.length+i]=d>>8})
const packed=gzipSync(body,{level:9})
writeFileSync(fileURLToPath(new URL('../public/divine-hand.bin',import.meta.url)),packed)
console.log(vertices.length+' vertices, '+triangles.length/3+' triangles, '+Math.round(packed.length/1024)+' KB packed')
