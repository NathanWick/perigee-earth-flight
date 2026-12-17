import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const js=name=>read('public/'+name+'.js','utf8')
const game=Function('assert',['physics','universe','mirror'].map(js).join('\n')+`
 const s=home()
 const angle=HOME_LON
 const p=view(s)
 p.solar.sun=[Math.cos(angle),Math.sin(angle),0]
 const a=solarMirror.locate(p)
 assert(a.visible&&!a.shadow&&a.glint>.05&&a.v[2]>0)
 assert(dot(a.reflected,a.dir)<-.999999)
 p.solar.sun=mul(p.solar.sun,-1)
 const b=solarMirror.locate(p)
 assert(b.shadow&&!b.glint)
 p.lon+=Math.PI;assert(!solarMirror.locate(p).visible)
 for(let id=3;id<8;id++){
  let previous=0
  for(let level=1;level<=5;level++){
   const q=initial();q.climate=id;q.grades={[id]:level};q.landed=true;fly(q,12,{})
   assert.equal(stormLevel(q,id),level);assert.equal(stormKind(q),id)
   if(id===5){assert(q.rain===0);continue}
   assert(q.rain>previous);previous=q.rain
  }
 }
 console.log('Earth occultation, shadow and reflection, weather gradients passed')
`)(assert)
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const c=new Float32Array(m.memory.buffer,m.config(),256)
for(let id=3;id<8;id++){
 const frames=[]
 for(let level=1;level<=5;level++){
  c.set([0,0,1.72,4,id===5?0:.16*level,.45,1.235,1,0,0,0,-.14944,.98877,0,.98877,.14944])
  c[20]=1;c[128]=1;c.set([id,88,4,90,0],134);c[244]=level;c[245]=id===4?.84:0
  m.render(480,272,1,0)
  assert(m.triangles()<333332)
  frames.push(m.triangles())
 }
 assert(new Set(frames).size>=4)
 console.log(id,frames)
}
