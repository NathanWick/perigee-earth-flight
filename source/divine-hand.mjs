// Writes public/divine-hand.bin, the pair of hands that God mode draws. They
// are the player's own (source/human-hand.mjs) with finer skin, and wear the
// same cuff and sleeve, so one can become the other without a visible change.
// Run after any change there: node source/divine-hand.mjs
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {digits,flesh,gradient,skin,reduce,plate,weigh,occlusion,flush,under,sleeve} from './human-hand.mjs'

// Centimetres of a first-person hand for one of the sculpture: the size of a
// bare hand in gloves() times the lens factor in handGeometry(), camp.h.
const SIZE=1.04*1.1
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const vertices=[],triangles=[]
// Bones are 0 forearm, 1 palm, then three for each digit. The pivot is the
// joint a vertex bends around: 0 the wrist, then the three of each digit.
function put(p,n,ao,mat,aux,pairs,pivot){
 const sum=new Map();for(const [b,w] of pairs)if(w>0)sum.set(b,(sum.get(b)||0)+w)
 const order=[...sum].sort((a,b)=>b[1]-a[1]).slice(0,4),total=order.reduce((s,b)=>s+b[1],0)
 while(order.length<4)order.push([0,0])
 const q=order.map(b=>Math.round(255*b[1]/total));q[0]+=255-q.reduce((a,b)=>a+b)
 vertices.push({p,n,ao,mat,aux,pivot,bones:order.map(b=>b[0]),weights:q});return vertices.length-1
}

// 1. Skin.
{
 const {pos,faces}=reduce(skin(.15),+process.argv[2]||15000)
 for(const p of pos){
  const n=gradient(p),w=weigh(p),bone=(a,k)=>a>4?1:k<0?1:2+a*3+k,rest=1-w.m
  const pairs=w.a>4?[[0,1-w.t],[1,w.t]]:[[bone(w.a,w.k-1),(1-w.t)*rest],[bone(w.a,w.k),w.t*rest],[1,(1-w.s)*w.m],[bone(w.b,0),w.s*w.m]]
  put(p.map(v=>v*SIZE),n,occlusion(p,n),0,[flush(p),clamp(plate(p)*1.6+.5),under(p,n)],pairs,w.a>4?0:1+w.a*3+w.k)
 }
 for(const f of faces)triangles.push(...f)
}
// 2. The sleeve, down past the lower edge of any view.
{
 // Two colours meet on a doubled ring, so neither bleeds into the other.
 const around=40,base=vertices.length,rows=[[-.62,.072,.068,1],...sleeve].flatMap((r,j,all)=>j&&r[3]!==all[j-1][3]?[[...r.slice(0,3),all[j-1][3]],r]:[r])
 rows.forEach(([at,w,d,suit],j)=>{
  let lo=j,hi=j
  while(lo>0&&(lo===j||at-rows[lo][0]<.0005))lo--
  while(hi<rows.length-1&&(hi===j||rows[hi][0]-at<.0005))hi++
  const span=rows[hi][0]-rows[lo][0],dw=(rows[hi][1]-rows[lo][1])/span,dd=(rows[hi][2]-rows[lo][2])/span
  for(let i=0;i<=around;i++){
   const a=i/around*Math.PI*2,c=Math.cos(a),s=Math.sin(a),n=[c*d,-(dw*c*c*d+dd*s*s*w),s*w],k=Math.hypot(...n)
   put([c*w*100,at*100,s*d*100],n.map(v=>v/k),j===rows.length-1?.35:1,1+suit,[0,0,0],[[0,1]],0)
  }
 })
 for(let j=1;j<rows.length;j++)for(let i=0;i<around;i++){
  const a=base+(j-1)*(around+1)+i,b=a+around+1
  triangles.push(a,b,a+1,a+1,b,b+1)
 }
}

// 28 bytes a vertex: position and material, normal and occlusion, two spare
// numbers, blood, nail, palm side and pivot, then four bones and weights.
if(vertices.length>65535)throw Error('Too many vertices for 16-bit indices: '+vertices.length)
// The header carries each finger joint and the axis it folds around.
const joints=digits.flatMap(d=>d.ends.slice(0,3).flatMap(u=>[...d.at.map((v,i)=>(v+d.axis[i]*u)*SIZE),...d.side,...d.up]))
const head=8+joints.length*4,body=Buffer.alloc(head+vertices.length*28+triangles.length*2)
body.writeUInt32LE(vertices.length,0);body.writeUInt32LE(triangles.length,4)
joints.forEach((v,i)=>body.writeFloatLE(v,8+i*4))
const rows=vertices.map(v=>{
 const o=Buffer.alloc(28)
 v.p.forEach((x,k)=>o.writeInt16LE(Math.round(x*500),k*2));o.writeInt16LE(v.mat,6)
 v.n.forEach((x,k)=>o.writeInt8(Math.round(clamp(x,-1,1)*127),8+k));o.writeInt8(Math.round(v.ao*127),11)
 v.aux.forEach((x,k)=>o.writeUInt8(Math.round(clamp(x)*255),16+k));o.writeUInt8(v.pivot,19)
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
console.log(count+' vertices, '+triangles.length/3+' triangles, '+Math.round(packed.length/1024)+' KB packed')
