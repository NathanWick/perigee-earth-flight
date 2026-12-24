// A cave entrance must look the same from the air as from the ground. The
// terrain drawn around it has to follow the real metre surface, so that the
// rim of the rock shell meets it, and the opening has to stay cut on the way
// down. Checks several kinds of entrance and both ends of a cave.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
m.worldStreams(1);m.terrainBands()
let time=0
function look(x,y,h){
 // Face the entrance from outside and above.
 const dip=.7,r=Math.sqrt(1-dip*dip)
 for(let i=0;i<3;i++){
  c.set([x,y,h,time+=1,0,-1,1.235,1,0,0,0,dip,r,0,r,-dip,0])
  c[128]=c[20]=c[131]=1;c[21]=m.elevation(x,y)
  m.prepareFrame(1280,720,2,0)
 }
 return new Int32Array(m.memory.buffer,m.batches(),12)[3]
}
const mask=()=>new Uint8Array(m.memory.buffer,m.maskData(),512**2)
const mouths=[]
for(let i=-12;i<=12;i++)for(let j=-3;j<=3;j++)if(m.caveMouth(i,j))mouths.push([c[162],c[163]])
assert(mouths.length>3)
let worst=0
for(const [mx,my] of mouths)for(const end of [0,4224]){
 const turn=end?-1:1,x=mx+.5,y=my+end
 for(const [back,h] of [[45,30],[100,80],[160,300]]){
  look(x,y-turn*back,h)
  const cut=mask()
  let open=0
  const X=Math.floor(x),Y=Math.floor(y-turn*back)
  for(let j=-53;j<=40;j++)for(let i=-40;i<=40;i++){
   const u=Math.floor(x)+i,v=y+turn*j
   if(cut[256+u-X+512*(256+v-Y)])open++
   // Tilled, flooded and built ground has its own checks. Entrances are dry.
   const gap=Math.abs(m.drawHeight(u,v)-m.terrainLevel(u,v))
   if(m.tube(u-.5,v-.5)||m.tube(u+.5,v+.5)||m.tube(u-.5,v+.5)||m.tube(u+.5,v-.5))continue
   worst=Math.max(worst,gap)
   assert(gap<.12,`Ground is ${gap.toFixed(2)} m off the rock at ${[mx,my,end,back,h,i,j]}`)
  }
  assert(open>40,'Entrance closes up at '+[mx,my,end,back,h])
 }
 const size=look(x,y-turn*100,80)
 assert(size<240000,'Terrain grew to '+size)
}
// On the far side of the world a float skips every other metre. The rim must
// still follow the ground as it is drawn there, halfway points included.
// Nathan saw through a gap up to 14 m tall at the first of these.
let far=0,seen=0
for(const [i,j] of [[1392,218],...Array.from({length:60},(_,k)=>[1100+k,k%5*40])]){
 if(!m.caveMouth(i,j)||seen>5)continue
 seen++
 const x=c[162],y=c[163]
 for(const [back,h] of [[1,2],[45,30],[100,80]]){
  look(x+2,y-back,h)
  for(let b=-40;b<=30;b++)for(let a=-36;a<=36;a++){
   const u=x+a,v=y+b
   if(m.tube(u,v))continue // walkHeight answers with the cave floor there
   const gap=Math.abs(m.drawHeight(u,v)-m.walkHeight(u,v))
   far=Math.max(far,gap)
   assert(gap<.12,`Rim is ${gap.toFixed(2)} m off the drawn ground at ${[i,j,back,h,a,b]}`)
  }
 }
}
assert(seen>1)
// The rock lies on the hill until the last metre before the opening. It used to
// climb steep hills in steps, which stood around the mouth as a row of teeth.
let teeth=0,probes=0
for(const [x,y] of [...mouths.slice(0,8),[22806384,3572188]]){
 look(x+.5,y-24,40)
 const cut=mask(),row=y-24
 const rock=(i,j)=>cut[256+i-x+512*(256+j-row)]
 for(let j=y-30;j<y+30;j++)for(let i=x-40;i<x+40;i++){
  if(!rock(i,j))continue
  // Two metres to a float over there, so stay one metre further away.
  const wide=x>2**24?2:1
  let hill=true
  for(let b=-1;b<=1&&hill;b++)for(let a=-wide;a<=wide;a++)if(m.tube(i+a+.5,j+b+.5)){hill=false;break}
  if(!hill)continue
  // Right beside a corner of the mesh, which the hill itself holds.
  const u=i+.004,v=j+.004,z=m.drawHeight(u,v),face=m.digFace(u,v,z+20,0,0,-1,40)
  if(!face)continue
  const hit=new Float64Array(m.memory.buffer,face,13)
  probes++;teeth=Math.max(teeth,Math.abs(hit[2]-z))
 }
}
assert(probes>100,'only '+probes+' places to look at')
assert(teeth<.2,`The rim stands ${teeth.toFixed(2)} m off the hill`)
// Far from any cave nothing changes.
look(3600,-140,80)
assert(!mask().some(Boolean))
console.log(mouths.length*2,'cave entrances meet the ground from 30 to 300 m up, largest gap',worst.toFixed(3),'m; far away',far.toFixed(3),'m; rim',teeth.toFixed(2),'m off the hill at',probes,'places')
