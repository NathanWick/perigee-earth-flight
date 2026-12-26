// Places by the way (public/wayside.js): each kind can be built and walked
// through, only its own ground changes, a world keeps its places when it opens
// again, and nothing a player made is ever in one.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const file=n=>read('public/'+n+'.js','utf8')
const source=['makings','wild','lives','weighing','natures','decide','habitat','joinery','metro','aiming','ponds','farmland','townland','characters','townsfolk','tamarack','wayside','commons'].map(file).join('\n;')
const open=(values={},log=[])=>{
 globalThis.worldVault={values,current:{},getItem:k=>values[k]??null,setItem:(k,v)=>{values[k]=v}}
 const o=Function('$',source+';return {civic,wayside,ponds}')(()=>({}))
 m.seedPark();m.worldLand?.(1);o.civic.install(Object.create(m),log);o.ponds.lay(m,{shared:'',log});return {...o,values}
}
const home={x:-8,y:-30},toward=k=>({x:1500*Math.sin(k*.55),y:1500*Math.cos(k*.55)})
let world=open()
assert.equal(world.wayside.places.length,0,'a world starts without any');assert(!('perigee.wayside' in world.values))
const probe=[];for(let x=-900;x<=900;x+=30)for(let y=-900;y<=900;y+=30)probe.push([x+.5,y+.5])
const heights=()=>probe.map(p=>m.terrainLevel(...p)),before=heights()
const pondsBefore=probe.map(([x,y])=>m.waterDepth(x,y))
const raise=(w,kind,log=[])=>{for(let k=0;k<12;k++){const p=w.wayside.raise(home,toward(k),{kind,log});if(p)return p}}
const {half,slope,kinds}=world.wayside
for(const kind of Object.keys(kinds)){
 const p=raise(world,kind);assert(p,'room for '+kind)
 assert.equal(world.civic.name(p.x,p.y),kinds[kind].name)
 // Open at the south (wild rocks may lie on the slope before it), and wide enough to walk up to the middle of the pad.
 const lane=kind==='tower'?1:0,end={mill:-2,stones:-4,camp:-3,tower:-2}[kind];let last
 for(let u=-half;u<=end;u+=.5){
  const x=p.x+lane,y=p.y+u,z=m.terrainLevel(x,y),foot=m.footing(x,y,Math.max(z,last??z)+.6)
  assert(foot-z<1.1&&m.ceiling(x,y,foot+.3)>foot+2,kind+' is open at '+u);if(last!=null)assert(Math.abs(foot-last)<.62,kind+' is gentle at '+u+' '+(foot-last));last=foot
 }
 for(let i=-half;i<=half;i+=6)for(let j=-half;j<=half;j+=6)assert(m.waterDepth(p.x+i,p.y+j)<.01,kind+' is dry')
}
assert.equal(world.wayside.places.length,4)
const inside=([x,y])=>world.wayside.places.some(p=>Math.max(Math.abs(p.x-x),Math.abs(p.y-y))<half+slope+1)
const after=heights()
probe.forEach((p,i)=>{if(!inside(p)){assert(Math.abs(after[i]-before[i])<.001,'the land moved at '+p);assert(Math.abs(m.waterDepth(...p)-pondsBefore[i])<.001,'the water moved at '+p)}})
for(const a of world.wayside.places)for(const b of world.wayside.places)assert(a===b||Math.hypot(a.x-b.x,a.y-b.y)>400,'they keep apart')
// Six at most.
while(raise(world));assert(world.wayside.places.length<=6)
// Opened again, the same world is the same to the millimetre.
const kept=heights(),was=world.wayside.places.map(p=>[p.kind,p.x,p.y]),parts=m.groundsSize()
world=open({...world.values})
assert.deepEqual(world.wayside.places.map(p=>[p.kind,p.x,p.y]),was);assert.equal(m.groundsSize(),parts)
heights().forEach((z,i)=>assert(Math.abs(z-kept[i])<.001,'the land after loading at '+probe[i]))
assert(world.wayside.valid(JSON.parse(world.values['perigee.wayside'])))
for(const bad of [[['castle',0,0,0]],[['mill',0,0]],[['mill',0,0,null]],{},Array(7).fill(['mill',0,0,0])])assert(!world.wayside.valid(bad))
// Where somebody has built or dug, no place comes near.
const spots=was.map(([,x,y])=>[x,y]),log=spots.map(([x,y],i)=>['e'+i,x+half+slope-2,y,30,3])
world=open({},log)
for(let i=0;i<6;i++)raise(world,undefined,log)
for(const p of world.wayside.places)for(const [,x,y] of log)assert(Math.max(Math.abs(p.x-x),Math.abs(p.y-y))>half+slope,'a place on somebody’s ground')
// Rooms have none.
globalThis.room='room';assert.equal(world.wayside.raise(home,toward(1),{log:[]}),null);delete globalThis.room
console.log('Places by the way stand clear, stay put and are kept · '+was.length+' in one world')
