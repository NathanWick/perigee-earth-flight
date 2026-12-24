// The rocks a graphics card draws must be the very rocks a boot stands on, at
// the same height, and their looks must follow from the date alone.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const LEVELS=5,shapes=m.boulderShapes(),bytes=m.boulderBytes(),spans=[...Array(LEVELS+1).keys()].map(l=>m.boulderSpan(l))
const corners=()=>new Uint16Array(m.memory.buffer,m.boulderFaces(),spans[LEVELS]).slice()
const model=s=>new Int16Array(m.memory.buffer,m.boulderModels()+s*bytes,(bytes-4)/2).slice()
const square=(layer,i,j)=>{const n=m.boulderFill(layer,i,j);return new Float32Array(m.memory.buffer,m.boulderSites(),n*16).slice()}
m.boulderOn(1);m.natureDate(0)

// Every shape is one closed skin, in every level of detail.
const order=corners()
for(let s=0;s<shapes;s++){
 const p=model(s)
 for(let l=0;l<LEVELS;l++){
  const seen=new Map();let volume=0
  for(let i=spans[l];i<spans[l+1];i+=3){
   const t=[order[i],order[i+1],order[i+2]],[a,b,c]=t.map(k=>[0,1,2].map(e=>p[k*12+e]/8192))
   volume+=(a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6
   for(let k=0;k<3;k++){const u=t[k],v=t[(k+1)%3],key=Math.min(u,v)*4096+Math.max(u,v);seen.set(key,(seen.get(key)||0)+(u<v?1:-1))}
  }
  assert([...seen.values()].every(v=>v===0),`shape ${s} has a hole in level ${l}`)
  assert(volume>.5&&volume<6,`shape ${s} is ${volume} m3 in level ${l}`)
 }
 // The finer points start on the edges of the coarser level, so no level pops.
 const known=[12,42,162,642,2562]
 for(let k=12;k<known[LEVELS-1];k++){assert(p[k*12+3]>0);assert(k>=known[p[k*12+3]-1]&&k<known[p[k*12+3]])}
}

// Stand on the drawn mesh: the highest triangle over a point is the tread.
const meshes=[...Array(shapes).keys()].map(model)
function top(r,x,y,z){
 const p=meshes[r[8]],c=Math.cos(r[5]),s=Math.sin(r[5]),u=x-r[0],v=y-r[1],a=(u*c+v*s)/r[3],b=(v*c-u*s)/r[3];let best=-9
 for(let i=spans[3];i<spans[4];i+=3){
  const [A,B,C]=[0,1,2].map(k=>{const o=order[i+k]*12;return [p[o]/8192,p[o+1]/8192,p[o+2]/8192]})
  const area=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);if(area<1e-6)continue
  const f=((B[0]-A[0])*(b-A[1])-(B[1]-A[1])*(a-A[0]))/area,e=((C[1]-A[1])*(a-A[0])-(C[0]-A[0])*(b-A[1]))/area
  if(f>=0&&e>=0&&f+e<=1)best=Math.max(best,A[2]+(B[2]-A[2])*e+(C[2]-A[2])*f)
 }
 return best<-8?best:r[2]+best*r[4]+r[6]*u+r[7]*v
}
let rocks=0,worst=0
for(const [cx,cy] of [[-203,1122],[260,-2295],[1916,700],[1202,-3810]])for(const layer of [0,1]){
 const side=m.boulderSquare(layer),i=Math.floor(cx/side),j=Math.floor(cy/side),d=square(layer,i,j),list=[]
 for(let o=0;o<d.length;o+=16){const r=[...d.subarray(o,o+16)];r[0]+=i*side;r[1]+=j*side;list.push(r)}
 let some=0
 for(const r of list){
  // Alone, not too tall to step on, and where the square knows its neighbours.
  if(r[3]<.2||r[4]>1.6||some>80||list.some(q=>q!==r&&Math.hypot(q[0]-r[0],q[1]-r[1])<q[3]*1.5))continue
  for(const [u,v] of [[0,0],[.37,.11],[-.2,.43],[.1,-.52]]){
   const x=r[0]+u*r[3],y=r[1]+v*r[3],want=top(r,x,y),got=m.rockTread(x,y,r[2]-.45)
   if(want<-8||got>want+.12)continue // a rock of the other layer lies on top
   some++;rocks++;worst=Math.max(worst,Math.abs(got-want))
  }
 }
}
assert(rocks>240,'too few rocks to compare: '+rocks)
assert(worst<.08,`a boot stands ${worst} m away from the drawn rock`)

// A date gives one look, however it was reached. Old rocks are smaller.
const wide=d=>{let s=0;for(let o=3;o<d.length;o+=16)s+=d[o];return s}
const looks=n=>{m.natureDate(n);return square(0,1,-16)}
const fresh=looks(0),old=looks(90000);for(let n=0;n<=90000;n+=9000)looks(n)
assert.deepEqual(looks(90000),old,'playing the years through changed the rocks')
assert.deepEqual(looks(0),fresh)
assert(old.length<=fresh.length&&wide(old)<wide(fresh),'stone wears away')
assert.notDeepEqual([...old.subarray(9,11)],[...fresh.subarray(9,11)],'stone changes colour with age')

// Chips are for the eye only: none may be higher than a sole.
const chips=square(2,-5,23);assert(chips.length>0)
for(let o=0;o<chips.length;o+=16)assert(chips[o+4]<.2)
console.log(`${shapes} shapes, ${rocks} places stood on, at most ${(worst*1000).toFixed(0)} mm off`)
