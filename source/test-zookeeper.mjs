// Verify profile coverage and actual baked portraits, then replay a world
// with more removals and painted eggs than a single live cache can hold.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {records} from './records.mjs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.mythicalEnabled(1);m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const {species,lifeProfiles}=Function(read('public/wild.js','utf8')+read('public/lives.js','utf8')+';return {species,lifeProfiles}')()
assert.equal(lifeProfiles.length,species.length)
const kinds=records(species)
const {data:pixels,info}=await sharp('public/animals.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true})
assert.equal(info.width,12*184)
assert.equal(info.height,Math.ceil(species.length/12)*122)
const portraits=new Map()
for(const [i,name] of species.entries()){
 const p=lifeProfiles[i]
 assert.deepEqual([name,p.habitat,p.tracks],[kinds[i].wild,kinds[i].life.habitat,kinds[i].life.tracks])
 assert(p.form&&p.response&&p.habitat&&p.tracks,name)
 assert.equal(m.territory(i),1)
 assert(Math.abs(c[152]-p.scale)<.001&&Math.abs(c[153]-p.radius)<.001,name)
 // Outside the reserves groups are smaller than the full herds of p.lo to p.hi.
 assert(c[154]>=(p.area?p.lo:1)&&c[154]<=p.hi,name)
 const left=i%12*184,top=Math.floor(i/12)*122
 let opaque=0,margin=122,signature=0
 for(let y=top;y<top+122;y++)for(let x=left;x<left+184;x++){
  const offset=4*(x+y*info.width)
  if(pixels[offset+3]<=125)continue
  opaque++
  margin=Math.min(margin,x-left,y-top,left+183-x,top+121-y)
  signature=Math.imul(signature^pixels.readUInt32LE(offset),16777619)
 }
 assert(opaque>500&&opaque<184*122*.87,name+' empty or full portrait '+opaque)
 assert(margin>=3,name+' portrait is clipped')
 assert(!portraits.has(signature),name+' portrait duplicates '+portraits.get(signature))
 portraits.set(signature,name)
}
assert.equal(lifeProfiles[4].form,'pack')
assert.equal(lifeProfiles[16].form,'pride')
assert.equal(lifeProfiles[36].form,'school')
assert.equal(lifeProfiles[48].form,'pod')
assert.equal(lifeProfiles[107].form,'solo')
assert.match(lifeProfiles[12].tracks,/No footprints/)
console.log(species.length,'named habitats, tracks, social profiles, live home ranges and portraits')
const data=new Map(),el={}
const $=id=>el[id]??={children:[],append(e){this.children.push(e)},replaceChildren(...e){this.children=e},setAttribute(){},style:{setProperty(){}},classList:{toggle(){}}}
const doc={createElement:()=>({...$('stub')}),body:$('body')}
const code=['physics','universe','alpine','wild','reserves','lives','kinds','things','herd','aiming','companions'].map(name=>read('public/'+name+'.js','utf8')).join('\n').replace('let m,config,nHull','let m=wasm,config=values,nHull')
const run=()=>Function('wasm','values','$','document','window','localStorage',`
 let handlers={},keys={},panel='',s
 function notify(){}
 function lineElement(){return {...$('stub')}}
 `+code+`
 s=home();companions.attach(wasm)
 return {companions,move(x,y){setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0);companions.prepare(view(s),values,[])}} `)(m,c,$,doc,{addEventListener(){}},{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)})
const ids=(i,j)=>new Uint32Array(m.memory.buffer,m.wildKeys(),m.wildPage(i,j)).slice()
const home=ids(0,0),away=ids(90,0)
const there=away.find(id=>!home.includes(id)),here=home.find(id=>!away.includes(id))
assert(there&&here)
const eggs=new Uint32Array(m.memory.buffer,m.eggBuffer(),m.eggPage(0,0))
const egg=eggs[0]
const archive=[egg,...Array.from({length:18200},(_,i)=>2*i+2)]
data.set('perigee.bonds.v1',JSON.stringify({eggs:archive,pets:[]}))
const game=run()
game.companions.clearErased()
for(let i=1;i<=75000;i++)game.companions.eraseAnimal(i*2)
game.companions.eraseAnimal(here)
game.companions.eraseAnimal(there)
game.move(0,0)
assert(m.isErased(here)&&!m.isErased(there)&&!m.isErased(home[0]))
assert.equal(eggs[0],egg)
assert.equal($('eggCount').textContent,archive.length)
game.move(3690,0)
assert(m.isErased(there)&&!m.isErased(here))
game.move(0,0)
assert(m.isErased(here)&&!m.isErased(there))
game.companions.clearErased()
assert(!m.isErased(here)&&!m.isErased(there))
console.log('75,002 animal removals and 18,201 collected eggs survived local cache paging')
