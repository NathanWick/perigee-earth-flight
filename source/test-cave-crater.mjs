// A wide crater can take the roof off a cave, and a bore can break out at the
// far edge of the loaded rock. Both used to show: the floor at the
// edge of the loaded rock was pulled up to the hill as one smeared sheet, a row of spikes stood on
// the rim after arriving from afar, and the bore opened a view of the sky.
import assert from 'node:assert/strict'
globalThis.naturalLand=true
const {m}=await import('./earth-fixture.mjs')
const c=new Float32Array(m.memory.buffer,m.config(),256)
// Nathan's lagoon cave, 13,189 km from the start.
const X=13189107,Y=-4636242,Z=m.footing(X,Y,m.terrainLevel(X,Y)-25)
assert(m.terrainLevel(X,Y)-Z>30&&m.ceiling(X,Y,Z+1)<9999,'the cave is gone')
m.batches();m.terrainBands()
let time=0
function look(x,y,z,yaw,dip,w=320,h=180){
 c.fill(0);c[20]=c[128]=c[131]=c[144]=1;c[21]=z
 const s=Math.sin(yaw),k=Math.cos(yaw),a=Math.sin(dip),b=Math.cos(dip)
 let image
 for(let i=0;i<3;i++){
  c.set([x,y,14.6,time+=.3,0,-1,1.19,k,-s,0,-s*a,-k*a,b,s*b,k*b,a],0)
  image=m.render(w,h,2,0)
 }
 return new Uint8Array(m.memory.buffer,image,w*h*4).slice()
}
const face=(x,y,z,u,v,w,reach)=>{const p=m.digFace(x,y,z,u,v,w,reach);return p?new Float64Array(m.memory.buffer,p,13).slice():null}

// 1. A crater over the cave. Arrive from 90 m away in the frame after it.
look(X-60,Y-69,m.terrainLevel(X-60,Y-69),0,-.3)
assert(m.edit(X+40,Y-40,60,44))
look(X,Y,Z,14.4,-.1)
assert(m.terrainLevel(X+20,Y-20)<Z+4,'the crater left the roof on')
let walls=0,sheets=0,teeth=0,rims=0
for(let a=0;a<6.28;a+=.02)for(const up of [6,10,14]){
 const dx=Math.sin(a),dy=Math.cos(a),hit=face(X+40,Y-40,Z+up,dx,dy,0,90)
 if(!hit||m.terrainLevel(hit[0]-dx*1.5,hit[1]-dy*1.5)>Z+8)continue
 // A floor tile that meets a level ray this high up stands on its edge.
 if(hit[7])sheets++;else walls++
}
assert(walls>200,'only '+walls+' looks at the wall around the pit')
assert(sheets<walls*.02,sheets+' of '+(walls+sheets)+' looks end on a floor pulled up as a wall')
for(let j=-58;j<=58;j++)for(let i=-58;i<=58;i++){
 const x=X+i,y=Y+j
 let open=false,whole=true
 for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const roofless=m.rockCover(x+a,y+b)<=0;open||=roofless;if(Math.abs(a+.5)<=1.5&&Math.abs(b+.5)<=1.5&&roofless)whole=false}
 if(!open||!whole)continue
 const z=m.drawHeight(x+.004,y+.004),hit=face(x+.004,y+.004,z+20,0,0,-1,40)
 if(!hit)continue
 rims++;teeth=Math.max(teeth,Math.abs(hit[2]-z))
}
assert(rims>40,'only '+rims+' places on the rim')
assert(teeth<.6,`the rim stands ${teeth.toFixed(2)} m off the hill`)

// The largest pit still fits the mesh. Past its limit faces go missing.
m.resetWorld();assert(m.edit(X+40,Y-40,200,44));look(X+30,Y-30,Z,0,-.1)
const faces=m.rockUsage(1),points=m.rockUsage(0)
assert(faces<90112&&points<81919,`the rock mesh is full: ${faces} faces, ${points} points`)

// 2. Bores toward the lagoon reach the edge of the loaded rock. The triangles
// for the graphics card must still close the cave in every direction.
m.resetWorld()
const strokes=[[58,-8,14531821,33],[60,-8,14531771,33],[61,-8,14531721,33],[53,-10,14531857,33],[59,-5,14531671,33],[67,18,14531419,34],[70,19,14531369,33],[67,11,14531511,33],[68,8,14531642,33],[73,16,14531415,34],[73,16,14531651,34],[67,5,14531494,34],[65,-2,14531562,34],[57,-2,14531502,34],[44,-6,14531867,33],[65,11,14534976,33]]
let cuts=0
for(const [u,v,value,op] of strokes)cuts+=!!m.edit(X+u,Y+v,value,op)
assert(cuts>10)
let behind=0
// Look in the frame of the dig, or `settled`, once the cave further off has
// taken it up as well.
function openings(yaw,settled){
 let first=-1,length=0,v
 for(let i=0;i<(settled?90:4);i++){
  c.fill(0);c[20]=c[128]=c[131]=c[144]=1;c[21]=Z
  c.set([X,Y,14.6,time+=.3,0,-1,1.19,Math.cos(yaw),-Math.sin(yaw),0,0,0,1,Math.sin(yaw),Math.cos(yaw),0],0)
  // A small cut behind the player has the rock drawn again for this view.
  if(!i)assert(m.edit(X-20,Y+20,14531867-100*++behind,33))
  m.prepareFrame(960,540,2,0)
  const range=new Int32Array(m.memory.buffer,m.batches(),12)
  if(range[4]>=0){[first,length]=[range[4],range[5]];v=new Float32Array(m.memory.buffer,m.geometry()+16*first,4*length).slice();if(!settled)break}
 }
 assert(first>=0&&length>300000,'no rock to look at')
 const rays=[]
 for(let i=-10;i<=10;i++)for(let j=-3;j<=5;j++)rays.push([i*.045,j*.045])
 const met=rays.map(()=>false)
 for(let k=0;k<4*length;k+=12){
  const [a,b,d]=[k,k+4,k+8].map(i=>[v[i]/v[i+2],v[i+1]/v[i+2],v[i+2]])
  if(!(a[2]>.05&&b[2]>.05&&d[2]>.05))continue
  const w=Math.min(a[0],b[0],d[0]),e=Math.max(a[0],b[0],d[0]);if(e<-.5||w>.5)continue
  for(let r=0;r<rays.length;r++){
   const [x,y]=rays[r];if(met[r]||x<w||x>e)continue
   const side=(p,q)=>(q[0]-p[0])*(y-p[1])-(q[1]-p[1])*(x-p[0]),f=side(a,b),g=side(b,d),h=side(d,a)
   if(f>=0&&g>=0&&h>=0||f<=0&&g<=0&&h<=0)met[r]=true
  }
 }
 return met.filter(q=>!q).length
}
const holes=[14.257,14.557,14.857].flatMap(yaw=>[openings(yaw),openings(yaw,true)])
assert(Math.max(...holes)<4,'looks out of a closed cave: '+holes)
console.log(faces+' faces. The wall around a pit is rock at',walls,'looks, its rim',teeth.toFixed(2),'m off the hill at',rims,'places, looks out of the closed cave',holes.join())
