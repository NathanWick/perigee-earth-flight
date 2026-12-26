// Tamarack Hollow: ground, streets, houses, trees, people, the giant's walk,
// and the choice of land in worlds that already have builds.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const file=n=>read('public/'+n+'.js','utf8')
const source=['makings','wild','lives','weighing','natures','decide','habitat','joinery','metro','aiming','farmland','townland','characters','townsfolk','tamarack','commons'].map(file).join('\n;')
const load=vault=>{globalThis.worldVault=vault;return Function('$',source+';return {civic,farmland,townland,tamarack,characters}')(()=>({}))}
const lodged=new Map();globalThis.giants={lodge:(id,at)=>at?lodged.set(id,at):lodged.delete(id)}
const {civic,townland,tamarack,characters}=load()
m.seedPark()
const c=new Float32Array(m.memory.buffer,m.config(),256)
// Everything beyond the slope keeps its ground, on both recipes of land.
const elsewhere=[[0,0],[-2560,-2690],[3600,3594],[6150,5330],[5900,5550],[6400,5760],[7200,0]]
for(const land of [1,0]){
 m.worldLand?.(land)
 const before=elsewhere.map(p=>m.terrainLevel(...p))
 civic.install(Object.create(m),[])
 elsewhere.forEach((p,i)=>i===1||assert(Math.abs(m.terrainLevel(...p)-before[i])<.001,'unchanged ground '+p))
 check('land '+land)
 globalThis.worldVault=undefined
}
function check(what){
 const {lot,half}=tamarack,at=(u,v)=>[lot.x+v,lot.y+u]
 assert.equal(lot,tamarack.lots[0])
 function walk(a,b,name){
  const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.5);let last
  for(let i=0;i<=n;i++){
   const [x,y]=at(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n),z=m.terrainLevel(x,y),foot=m.footing(x,y,Math.max(z,last??z)+.6)
   assert(foot-z<1.1&&m.ceiling(x,y,foot+.3)>foot+2,what+' '+name+' is clear at '+i/2+' '+(foot-z))
   if(last!=null)assert(Math.abs(foot-last)<.62,name+' is gentle at '+i/2+' '+(foot-last))
   last=foot
  }
 }
 walk([0,-102],[0,102],'the street');walk([4,6],[48,6],'the climb');walk([49,-84],[49,84],'the upper lane');walk([-3,-78],[-92,-78],'the covered bridge')
 let wet=0
 for(let u=-half;u<half;u+=2)for(let v=-half;v<half;v+=2)if(m.waterDepth(...at(u,v))>.05){wet++;assert(Math.abs(u+62)<15&&Math.abs(v+58)<39,'water at '+[u,v])}
 assert(wet>150,'pond '+wet)
 const found=new Map()
 for(let u=-half;u<half;u+=3)for(let v=-half;v<half;v+=3){
  const [x,y]=at(u,v)
  for(const a of [0,1.6,3.1,4.7])if(m.findTree(x,y,a,m.terrainLevel(x,y),0)&&Math.abs(c[162]-lot.x)<half&&Math.abs(c[163]-lot.y)<half)found.set(Math.floor(c[162])+','+Math.floor(c[163]),[c[162],c[163]])
 }
 assert(found.size>120,'only '+found.size+' trees')
 for(const [x,y] of found.values()){
  const z=m.terrainLevel(x,y);assert(m.waterDepth(x,y)<.01,'a tree in the water')
  for(const [i,j] of [[.9,0],[-.9,0],[0,.9],[0,-.9]])assert(m.footing(x+i,y+j,z+3)<z+2.4,'a tree through a building '+[(y-lot.y).toFixed(),(x-lot.x).toFixed()])
 }
 const folk=characters.list.filter(p=>p.place==='Tamarack Hollow'&&p.there())
 assert.equal(folk.length,8)
 for(const p of folk){
  assert.equal(tamarack.name(p.x,p.y),'Tamarack Hollow')
  for(const [i,j] of [[0,0],[.4,0],[-.4,0],[0,.4],[0,-.4]]){const z=m.terrainLevel(p.x+i,p.y+j);assert(m.footing(p.x+i,p.y+j,z+2)<z+.7&&m.ceiling(p.x+i,p.y+j,z+.1)>z+1.7&&m.waterDepth(p.x+i,p.y+j)<.01,p.name+' stands in something')}
 }
 // The giant's walk passes no wall, roof or water, and stays off trunks.
 const row=lodged.get(tamarack.giant[0]);assert(row&&!lodged.has(tamarack.giant[1]));assert.equal(row[4],3)
 for(const [b,a] of tamarack.ring)for(const i of [-5,0,5])for(const j of [-5,0,5]){
  const [x,y]=at(a+i,b+j),z=m.terrainLevel(x,y)
  assert(m.footing(x,y,z+30)<z+1.6,what+' something stands on the walk at '+[a+i,b+j].map(Math.round));assert(m.waterDepth(x,y)<.05,'the walk is dry')
 }
 console.log(what,found.size,'trees,',folk.length,'people')
}
// Rooms. Old keys keep their ground, new ones carry it, land digits agree.
const key='0123456789ab4def8123456789abcdef',z=k=>{civic.sync(k);return m.terrainLevel(6150,5550-94)}
const solo=z('');for(const [a,b] of Object.entries({4:'5',8:'6',9:'7',a:'d',b:'e',c:'f'}))assert.equal(civic.invite(key.slice(0,12)+a+key.slice(13))[12],b)
assert.equal(z(civic.invite(key)),solo);assert(Math.abs(z(key)-solo)>.5,'an older room keeps its ground');assert(!lodged.size)
const open='6e6d63776f72a0000000000000000001'
civic.sync(open);assert.equal(tamarack.lot,tamarack.lots[0]);assert(lodged.has(tamarack.giant[0]))
assert.equal(civic.heed(open,[],[],[['a',6150,5550,2,4]]),true);civic.sync(open);assert.equal(tamarack.lot,tamarack.lots[1]);assert(lodged.has(tamarack.giant[1]))
civic.sync('')
const vault=(values={})=>({current:{},getItem:k=>values[k]??null,setItem:(k,v)=>values[k]=v,values})
const pick=log=>{const v=vault(),r=load(v).tamarack.choose(log);assert.equal(v.values['perigee.hollowLot'],String(r));return r}
assert.equal(pick([]),0);assert.equal(pick([['a',6150,5550+half()+40,2,4]]),1);assert.equal(pick([['a',6150,5550,2,4],['b',6600,3900,2,4]]),2)
function half(){return tamarack.half}
const other=load(vault({'perigee.hollowLot':'1'}));other.civic.install(Object.create(m),[]);assert.equal(other.tamarack.lot,other.tamarack.lots[1])
for(const p of other.characters.list.filter(p=>p.place==='Tamarack Hollow'&&p.there()))assert(m.waterDepth(p.x,p.y)<.01)
console.log('tamarack: ok')
