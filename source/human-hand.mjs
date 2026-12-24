// Sculpts the human hand that every person in the game wears, then writes
// source/hand-mesh.h. source/divine-hand.mjs makes God mode's hands from the
// same sculpture, so run that after this. Units are centimetres in the hand's rest pose: +x is
// the thumb side, +y runs to the fingertips and +z leaves the back of the
// hand. The wrist joint is the origin. source/figure.h bends the result.
// Run again after any change here: node source/human-hand.mjs
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n)}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25}
const bell=(v,w)=>Math.exp(-v*v/(w*w))

// Every digit rests straight, so its three bones share one axis. The fingers
// are spread a little wider than a relaxed hand, which keeps them separate.
const digit=(at,axis,up,lengths,radii)=>{
 axis=unit(axis);up=unit(add(up,axis,-dot(up,axis)))
 return {at,axis,up,side:unit(cross(axis,up)),lengths,radii,ends:[0,lengths[0],lengths[0]+lengths[1],lengths[0]+lengths[1]+lengths[2]]}
}
const fan=a=>[Math.sin(a),Math.cos(a),0]
export const digits=[
 digit([2.72,8.35,.10],fan(.15),[0,0,1],[3.75,2.25,1.55],[.93,.83,.75,.62]),
 digit([.88,8.65,.28],fan(.03),[0,0,1],[4.15,2.65,1.65],[.95,.85,.77,.64]),
 digit([-.93,8.30,.16],fan(-.10),[0,0,1],[3.80,2.50,1.60],[.90,.80,.72,.60]),
 digit([-2.58,7.65,-.10],fan(-.24),[0,0,1],[3.00,1.80,1.45],[.80,.69,.62,.52]),
 digit([1.75,1.25,-.55],[.70,.70,-.16],[.62,-.34,.72],[4.05,3.00,1.95],[1.25,.98,.94,.72])
]
const cone=(p,a,b,ra,rb)=>{
 const ba=sub(b,a),pa=sub(p,a),h=clamp(dot(pa,ba)/dot(ba,ba))
 return Math.hypot(pa[0]-ba[0]*h,pa[1]-ba[1]*h,pa[2]-ba[2]*h)-mix(ra,rb,h)
}
const blob=(p,c,r)=>{
 const q=sub(p,c),k=Math.hypot(q[0]/r[0],q[1]/r[1],q[2]/r[2]),g=Math.hypot(q[0]/r[0]**2,q[1]/r[1]**2,q[2]/r[2]**2)
 return g<1e-6?-Math.min(...r):k*(k-1)/g
}
const local=(p,d)=>{const q=sub(p,d.at);return [dot(q,d.axis),dot(q,d.side),dot(q,d.up)]}
const radius=(d,u)=>{let k=u<d.ends[1]?0:u<d.ends[2]?1:2;return mix(d.radii[k],d.radii[k+1],clamp((u-d.ends[k])/d.lengths[k]))}

function forearm(p){
 const y=clamp(p[1],-8,2),rx=mix(2.62,3.05,smooth(-1.5,-7,y)),rz=mix(1.72,2.25,smooth(-1,-7,y))
 const q=Math.hypot(p[0]/rx,p[2]/rz),g=Math.hypot(p[0]/rx**2,p[2]/rz**2)
 // The end of the ulna stands out beside the little finger.
 return smin(-smin(g<1e-6?rz:-q*(q-1)/g,2.6-p[1],2.4),blob(p,[-1.75,-1.9,.85],[.75,.85,.7]),.7)
}
function palm(p){
 let d=9
 digits.slice(0,4).forEach((f,i)=>{
  const m=f.at
  d=smin(d,cone(p,[m[0]*.55,.6,-.05],add(m,[0,-.15,-.22]),1.18,[.92,.98,.94,.84][i]),i?.95:.01)
 })
 d=smin(d,blob(p,[-.1,4.7,-.62],[3.2,4.3,1.12]),.8)
 // The heel below the little finger and the pads under the knuckles.
 d=smin(d,blob(p,[-2.2,3.0,-.85],[1.35,3.0,1.35]),.9)
 d=smin(d,blob(p,[.3,8.1,-.72],[3.1,1.15,.62]),.6)
 for(const f of digits.slice(0,4)){
  d=smin(d,blob(p,add(f.at,[0,.05,.38]),[.72,.8,.62]),.5)
  d=smin(d,cone(p,[f.at[0]*.38,1.2,.98],add(f.at,[0,-.5,.72]),.14,.13),.5)
 }
 if(p[2]>.1)for(let i=0;i<3;i++){
  const x=(digits[i].at[0]+digits[i+1].at[0])*mix(.24,.5,clamp(p[1]/8.5))
  d+=.17*bell(p[0]-x,.4)*smooth(3,7,p[1])*smooth(9.4,8.2,p[1])
 }
 // The two folds across the palm and the one around the thumb.
 if(p[2]<0){
  const line=(y,w)=>bell(p[1]-y,w)
  d+=.07*line(6.9+.10*p[0]+.05*p[0]*p[0],.2)*smooth(-3.2,-2.2,p[0])*smooth(1.9,1.1,p[0])
  d+=.07*line(5.7+.42*p[0],.2)*smooth(-2.6,-1.6,p[0])*smooth(3,2.3,p[0])
 }
 return d
}
function finger(p,f,i){
 const [u,l,n]=local(p,f),end=f.ends[3],r=radius(f,u),over=Math.max(-u,u-end,0),down=smooth(.1,-.6,n)
 // A little wider than deep, slimmer between the joints, full underneath.
 let d=Math.hypot(l*.97,n*1.05,over)-r
 for(let k=0;k<2;k++)d+=(.05-.12*down)*bell((u-(f.ends[k]+f.ends[k+1])/2)/f.lengths[k],.24)
 d-=.10*bell((u-f.ends[2])/f.lengths[2]-.62,.42)*down
 // Bent joints show as a soft bump on top and a fold below.
 for(const k of [1,2]){
  const v=u-f.ends[k],top=smooth(0,.5,n)
  d-=(k===1?.085:.05)*bell(v,.42)*top
  d+=.04*bell(v,.13)*down
  if(k===1)for(const w of [-.24,.02,.28])d+=.022*bell(v-w,.075)*top
 }
 const v=nail(p,f,i)
 d+=-.035*smooth(-.04,.07,v)+.05*bell(v,.06)*smooth(.1,.4,n)
 // The free edge reaches just past the fingertip.
 const tip=end+f.radii[3]*.72,q=clamp(u,f.ends[2]+f.lengths[2]*.5,tip),h=f.radii[3]*mix(.93,.72,smooth(end-.2,tip,u)),w=f.radii[3]*.74
 return smin(d,Math.hypot(Math.max(Math.abs(l)-w+.1,0),u-q,n-h+l*l*.45/f.radii[3])-.085,.07)
}
// Positive on the nail, zero at its edge.
function nail(p,f,i){
 const [u,l,n]=local(p,f),r=f.radii[3]
 if(n<.05)return -.5
 const w=r*(i===4?.90:.84),a=f.ends[2]+f.lengths[2]*(i===4?.50:.46),z=f.ends[3]+r*.95,m=(a+z)/2,t=(z-a)/2
 const x=Math.abs(l)-w+.3,y=Math.abs(u-m)-t+.3
 return clamp(.3-Math.hypot(Math.max(x,0),Math.max(y,0))-Math.min(Math.max(x,y),0),-.5,.5)
}
export function flesh(p){
 let d=forearm(p)
 if(p[1]>-3){
  d=smin(d,palm(p),2.2)
  let f=9
  // Neighbours share only the web at their base.
  for(let i=0;i<4;i++){const v=finger(p,digits[i],i);f=smin(f,v,.05+.6*smooth(11,9.4,p[1]))}
  d=smin(d,f,.5)
  let t=finger(p,digits[4],4)
  t=smin(t,blob(p,[2.35,3.2,-1.15],[1.45,2.7,1.35]),1)
  t=smin(t,cone(p,[2.55,6.3,-.45],[3.7,4.4,-.75],.55,.75),1.1)
  t=smin(t,blob(p,[2.75,4.9,-.1],[.95,2.2,.85]),.8)
  d=smin(d,t,.8)
 }
 return d
}
export const gradient=(p,e=.03)=>unit([0,1,2].map(i=>{const a=[...p],b=[...p];a[i]+=e;b[i]-=e;return flesh(a)-flesh(b)}))

// Surface nets over the distance field. Blocks far from the skin are skipped.
export function skin(cell){
 const lo=[-5.5,-5.2,-3.6],hi=[8,17.6,2.6],n=lo.map((v,i)=>Math.ceil((hi[i]-v)/cell/8)*8+1)
 const at=(i,j,k)=>i+n[0]*(j+n[1]*k),field=new Float32Array(n[0]*n[1]*n[2]).fill(5)
 for(let k=0;k<n[2]-1;k+=8)for(let j=0;j<n[1]-1;j+=8)for(let i=0;i<n[0]-1;i+=8){
  if(Math.abs(flesh([lo[0]+(i+4)*cell,lo[1]+(j+4)*cell,lo[2]+(k+4)*cell]))>cell*12)continue
  for(let c=0;c<=8;c++)for(let b=0;b<=8;b++)for(let a=0;a<=8;a++){
   const o=at(i+a,j+b,k+c)
   if(field[o]===5)field[o]=flesh([lo[0]+(i+a)*cell,lo[1]+(j+b)*cell,lo[2]+(k+c)*cell])
  }
 }
 const id=new Map(),pos=[],faces=[]
 function vertex(i,j,k){
  const o=at(i,j,k);let v=id.get(o)
  if(v!==undefined)return v
  const sum=[0,0,0];let count=0
  for(let a=0;a<8;a++)for(const bit of [1,2,4])if(!(a&bit)){
   const u=[a&1,a>>1&1,a>>2],w=[(a|bit)&1,(a|bit)>>1&1,(a|bit)>>2],x=field[at(i+u[0],j+u[1],k+u[2])],y=field[at(i+w[0],j+w[1],k+w[2])]
   if(x<0===y<0)continue
   const t=x/(x-y);count++
   for(let q=0;q<3;q++)sum[q]+=mix(u[q],w[q],t)
  }
  let p=[i,j,k].map((v,q)=>lo[q]+(v+sum[q]/count)*cell)
  for(let q=0;q<2;q++)p=add(p,gradient(p),-clamp(flesh(p),-cell*.4,cell*.4)*.8)
  v=pos.length;pos.push(p);id.set(o,v);return v
 }
 for(let k=1;k<n[2]-1;k++)for(let j=1;j<n[1]-1;j++)for(let i=1;i<n[0]-1;i++){
  const a=field[at(i,j,k)]<0
  for(let q=0;q<3;q++){
   const e=[0,0,0];e[q]=1
   if(a===field[at(i+e[0],j+e[1],k+e[2])]<0)continue
   const u=[0,0,0],w=[0,0,0];u[(q+1)%3]=1;w[(q+2)%3]=1
   // The arm stays open inside the sleeve.
   if(lo[1]+j*cell<-4.6)continue
   const quad=[vertex(i,j,k),vertex(i-u[0],j-u[1],k-u[2]),vertex(i-u[0]-w[0],j-u[1]-w[1],k-u[2]-w[2]),vertex(i-w[0],j-w[1],k-w[2])]
   if(!a)quad.reverse()
   faces.push([quad[0],quad[1],quad[2]],[quad[0],quad[2],quad[3]])
  }
 }
 return {pos,faces}
}

export const plate=p=>{let v=-.5;digits.forEach((f,i)=>{const [u,l,n]=local(p,f);if(u>f.ends[2]&&Math.hypot(l,n)<1.2&&u<f.ends[3]+1.4)v=Math.max(v,nail(p,f,i))});return v}

// Quadric edge collapse down to a given number of triangles. Nails keep their
// outline: an edge along the rim adds a wall that the vertices slide along.
export function reduce({pos,faces},target){
 pos=pos.map(p=>[...p]);faces=faces.map(f=>[...f])
 const Q=pos.map(()=>new Float64Array(10)),near=pos.map(()=>new Set()),live=faces.map(()=>true),nailed=pos.map(p=>plate(p)>0)
 const plane=(q,n,d,w)=>{const v=[n[0],n[1],n[2],d];let k=0;for(let i=0;i<4;i++)for(let j=i;j<4;j++)q[k++]+=v[i]*v[j]*w}
 const normal=f=>{const [a,b,c]=f.map(i=>pos[i]);return cross(sub(b,a),sub(c,a))}
 const edges=new Map()
 faces.forEach((f,i)=>{
  const n=normal(f),area=Math.hypot(...n)/2,u=unit(n),fine=1+3*smooth(8,11,pos[f[0]][1])+(plate(pos[f[0]])>-.15?12:0)
  f.forEach((v,k)=>{
   near[v].add(i);plane(Q[v],u,-dot(u,pos[v]),area*fine)
   const w=f[(k+1)%3],key=v<w?v+'_'+w:w+'_'+v,e=edges.get(key);if(e)e.push(i);else edges.set(key,[i])
  })
 })
 const wall=(a,b,u,w)=>{const side=unit(cross(sub(pos[b],pos[a]),u));for(const v of [a,b])plane(Q[v],side,-dot(side,pos[v]),w)}
 for(const [key,f] of edges){
  const [a,b]=key.split('_').map(Number)
  if(f.length===1)wall(a,b,unit(normal(faces[f[0]])),.4)
  else if(nailed[a]&&nailed[b]&&f.some(i=>faces[i].some(v=>!nailed[v])))wall(a,b,unit(normal(faces[f[0]])),.6)
 }
 const cost=(q,p)=>{const v=[...p,1];let s=0,k=0;for(let i=0;i<4;i++)for(let j=i;j<4;j++)s+=q[k++]*v[i]*v[j]*(i===j?1:2);return s}
 const stamp=pos.map(()=>0),heap=[]
 const push=e=>{let i=heap.length;heap.push(e);while(i){const p=i-1>>1;if(heap[p].c<=e.c)break;heap[i]=heap[p];i=p}heap[i]=e}
 const pop=()=>{const top=heap[0],e=heap.pop();if(heap.length){let i=0;for(;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1].c<heap[c].c)c++;if(heap[c].c>=e.c)break;heap[i]=heap[c];i=c}heap[i]=e}return top}
 const offer=(a,b)=>{
  const q=Q[a].map((v,i)=>v+Q[b][i]),m=pos[a].map((v,i)=>(v+pos[b][i])/2)
  let best=null
  for(const p of [m,pos[a],pos[b]]){const c=cost(q,p)+1e-5*dot(sub(pos[a],pos[b]),sub(pos[a],pos[b]));if(!best||c<best.c)best={c,p}}
  push({c:best.c+(nailed[a]!==nailed[b]?.02:0),p:best.p,a,b,s:stamp[a]+stamp[b]})
 }
 for(const key of edges.keys())offer(...key.split('_').map(Number))
 let count=faces.length;const gone=pos.map(()=>false)
 while(count>target&&heap.length){
  const {p,a,b,s}=pop()
  if(gone[a]||gone[b]||s!==stamp[a]+stamp[b])continue
  const ring=v=>new Set([...near[v]].flatMap(i=>faces[i]))
  const ra=ring(a),shared=[...ring(b)].filter(v=>ra.has(v)&&v!==a&&v!==b),both=[...near[a]].filter(i=>near[b].has(i))
  if(shared.length!==both.length)continue
  let flips=false
  for(const v of [a,b])for(const i of near[v])if(!both.includes(i)){
   const old=normal(faces[i]),t=faces[i].map(w=>w===v?p:pos[w]),now=cross(sub(t[1],t[0]),sub(t[2],t[0]))
   if(dot(unit(old),unit(now))<.35)flips=true
  }
  if(flips)continue
  for(const i of both){live[i]=false;count--;for(const v of faces[i])near[v].delete(i)}
  for(const i of near[b]){faces[i]=faces[i].map(v=>v===b?a:v);near[a].add(i)}
  pos[a]=p;Q[a]=Q[a].map((v,i)=>v+Q[b][i]);gone[b]=true;stamp[a]+=stamp[b]+1
  nailed[a]=plate(p)>0
  for(const v of ring(a))if(v!==a)offer(a,v)
 }
 const map=new Map(),out={pos:[],faces:[]}
 faces.forEach((f,i)=>{if(live[i])out.faces.push(f.map(v=>{if(!map.has(v)){map.set(v,out.pos.length);out.pos.push(pos[v])}return map.get(v)}))})
 return out
}

// How far each joint carries a point. Digit 5 is the wrist alone, bone 0 of
// a digit turns at its knuckle, and web skin follows two neighbours.
export function weigh(p){
 const reach=digits.map((f,i)=>{const [u,l,n]=local(p,f),h=clamp(u,i===4?0:-9,f.ends[3]);return Math.hypot(u-h,l,n)-radius(f,Math.max(0,h))})
 const joint=(i,k)=>{
  const f=digits[i],[u,,n]=local(p,f),r=f.radii[k]
  // The fold under a knuckle lies in front of the joint itself.
  if(i<4&&!k){const c=mix(.95,.05,smooth(-.8,.5,n));return smooth(c-1.15,c+1.0,u)}
  return smooth(-r*.95,r*.95,u-f.ends[k])
 }
 // The thumb's first bone moves the pad of muscle beside the palm.
 const [tu]=local(p,digits[4]),bed=Math.min(...digits.slice(0,4).map(f=>cone(p,[f.at[0]*.5,.6,0],f.at,1,1)))
 const meat=smooth(-1.2,1.6,bed-reach[4])*smooth(-1,1.4,tu)
 const fingers=[0,1,2,3].sort((a,b)=>reach[a]-reach[b]),a=fingers[0],b=fingers[1]
 if(meat>.02&&(reach[4]<reach[a]||p[1]<8)){
  const f=digits[4],[u]=local(p,f),k=u<f.ends[1]/2?0:u<(f.ends[1]+f.ends[2])/2?1:2
  return {a:4,k,t:k?joint(4,k):meat,b:a,s:0,m:0}
 }
 const f=digits[a],[u]=local(p,f)
 if(u<-1.3)return {a:5,k:0,t:smooth(-1.7,1.3,p[1]),b:0,s:0,m:0}
 const k=u<f.ends[1]/2?0:u<(f.ends[1]+f.ends[2])/2?1:2
 const m=k?0:.5*smooth(.75,0,reach[b]-reach[a])*smooth(f.ends[1]*.62,.5,u)
 return {a,k,t:joint(a,k),b,s:m?joint(b,0):0,m}
}
export const occlusion=(p,n)=>{
 let shade=0,k=1
 for(const h of [.12,.3,.65,1.2,2]){shade+=k*Math.max(0,h-flesh(add(p,n,h)))/h;k*=.72}
 return clamp(1-shade*.40)
}
// Blood shows at the knuckles, joints, fingertips and the pads of the palm.
export function flush(p){
 let v=0
 digits.forEach((f,i)=>{
  const [u,l,n]=local(p,f),off=Math.hypot(l,n)
  if(off>1.7||u<-1.2)return
  v=Math.max(v,.75*smooth(f.ends[2]+.4,f.ends[3]+.3,u))
  for(const k of i===4?[1,2]:[0,1,2])v=Math.max(v,(k?.62:.55)*bell(u-f.ends[k],.62)*smooth(0,.6,n))
 })
 return Math.max(v,.42*smooth(-.4,-1.4,p[2])*smooth(.5,2,p[1])*smooth(9,7.6,p[1]))
}

// How pale the palm side is.
export const under=(p,n)=>smooth(.2,-.7,n[2])*smooth(-1.5,1,p[1])
// The cuff of the suit in metres from the wrist: place, half width, half
// depth, and which suit colour it takes (cloth, shell, sole, trim).
export const sleeve=[[-.36,.070,.066,1],[-.17,.065,.060,1],[-.092,.057,.051,1],[-.0918,.060,.054,3],[-.074,.058,.052,3],[-.0738,.053,.047,2],
 [-.040,.048,.042,2],[-.0398,.051,.045,3],[-.030,.050,.044,3],[-.0298,.028,.022,2]]

if(process.argv[1]===fileURLToPath(import.meta.url)){
const rows=[],spans=[]
function store(name,mesh){
 const v=mesh.pos.map(p=>{
  const n=gradient(p),w=weigh(p),nailed=plate(p)
  return [...p.map(x=>Math.round(x*1000)),...n.map(x=>Math.round(x*127)),Math.round(occlusion(p,n)*255),Math.round(flush(p)*255),
   nailed>0?255:0,Math.round(255*under(p,n)),w.a*4+w.k,Math.round(w.t*255),w.b,Math.round(w.s*255),Math.round(w.m*255)]
 })
 rows.push(`constexpr Point ${name}Points[]={${v.map(r=>`{${r.join()}}`).join(',')}};`,
  `constexpr unsigned short ${name}Faces[]={${mesh.faces.flat().join()}};`)
 spans.push(`${name}: ${v.length} points, ${mesh.faces.length} triangles`)
}
const dense=skin(.17)
store('near',reduce(dense,+process.argv[2]||3000));store('far',reduce(dense,560))
const f=v=>{const s=String(Math.round(v*1e5)/1e5);return (/\./.test(s)?s:s+'.')+'f'}
writeFileSync(fileURLToPath(new URL('./hand-mesh.h',import.meta.url)),`// Generated by source/human-hand.mjs. Do not edit.
// Position in 0.01 mm, normal, shade, blood, nail, palm side, then the joints:
// digit * 4 + bone and how far it follows, a second digit, how far that one
// follows its knuckle, and the share of the second digit.
struct Point {short p[3];signed char n[3];unsigned char shade,blood,nail,under,joint,follow,other,trail,share;};
// Knuckle, direction and back of each digit in metres, bone lengths and radii.
struct Digit {V at,axis,up;float len[3],r[4];};
constexpr Digit digits[]={
${digits.map(d=>` {{${d.at.map(v=>f(v/100))}},{${d.axis.map(f)}},{${d.up.map(f)}},{${d.lengths.map(v=>f(v/100))}},{${d.radii.map(v=>f(v/100))}}}`).join(',\n')}
};
struct Cuff {float at,w,d;int suit;};
constexpr Cuff sleeve[]={${sleeve.map(r=>`{${r.slice(0,3).map(f)},${r[3]}}`).join(',')}};
${rows.join('\n')}
`)
console.log(spans.join('; '),'from',dense.faces.length)
}
