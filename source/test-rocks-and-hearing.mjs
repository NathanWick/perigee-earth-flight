// A rock breaks into smaller rocks, and everything with ears hears a loud thing.
import {aimingCode} from './aiming-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {game as g,wasm as fm,frame as step,data} from './timber-fixture.mjs'
const source=n=>read('public/'+n+'.js','utf8')
{
 let notice
 const storage={setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)}
 g.at(0,-36);Object.assign(g.s,{yaw:0,feet:0,tilt:.94,jump:0});step()
 const boot=room=>Function('s','fieldcraft','$','localStorage','trail','alpine','notify','room',`
 const species=['Red deer'],panel='',earthBoot={state:{}};let paused=false
 const menu=v=>paused=v,view=p=>p
 `+aimingCode+source('makings')+source('field-items')+';return globalThis.fieldItems')(g.s,g.kit,g.$,storage,{},{local:()=>[0,-36],hydro:()=>fm},t=>notice=t,room)
 const items=boot(''),rows=()=>JSON.parse(data.get('perigee.loose.v1')||'{"items":[]}').items
 const kg=list=>list.reduce((n,o)=>n+globalThis.things.mass('rock',o),0)
 const layer=2*2**32,big={x:0,y:-33,z:0,scale:4.1,id:77+layer}
 assert.equal(items.split(big),3)
 const first=rows();assert.equal(first.length,3)
 assert(first.every(o=>o.kind===2&&o.scale>1&&o.scale<4.1&&Math.floor(o.id/2**32)===2),'three smaller rocks of the same stone')
 const share=kg(first)/kg([big]);assert(share>.85&&share<=1,'some is lost as chips, none is gained')
 assert(first.every(o=>Math.abs(o.z-fm.footing(o.x,o.y,.5))<.05&&Math.hypot(o.x,o.y+33)<1.6),'they lie on the ground around it')
 // Break on until only hand stones would be left. It always ends.
 let blows=0
 const queue=[big];while(queue.length){const o=queue.pop();blows++;queue.push(...globalThis.things.split(o).map(scale=>({scale})));assert(blows<100)}
 assert(blows>5&&blows<60,blows+' blows')
 assert.equal(boot('CREW').split(big),0,'a shared world keeps its rocks as they were')
}
// Hearing.
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256),els={}
const stub=()=>({children:[],setAttribute(){},after(){},append(b){this.children.push(b);els[b.id]=b},querySelector(){return stub()},showModal(){},close(){},style:{},firstChild:{style:{}},lastChild:{}})
const store=new Map(),lib=['effects','physics','universe','wild','lives','weighing','natures','decide','kinds','things','herd','traffic','marksman','characters','jobs','trail'].map(source).join('\n')
const out=Function('m','c','$','document','localStorage','const trials={sound:true};'+source('reserves').split('function reservePoint')[0]+lib+`
let s=home(),panel='',joined=false,forge={enabled:false},audio=false,paused=false
const fieldcraft={lit:false,reward(){},swish(){}}
function notify(){}
function menu(){}
const alpine={local:p=>[(p.lon-HOME_LON)*R*Math.cos(HOME_LAT),(p.lat-HOME_LAT)*R],scout(i,t){m.scout(i,t);return c.slice(150,162)}}
trail.attach(m,c)
function frame(x,y,dt=.1){
 s.time+=dt;s.lat=HOME_LAT+y/R;s.lon=HOME_LON+x/(R*Math.cos(HOME_LAT))
 const p=view(s);c.set([x,y,1.72,s.time,0,0,p.fov,...p.basis.flat()]);c[20]=1;c[21]=m.terrainLevel(x,y);c[128]=0
 trail.frame(p,x,y);m.render(480,272,1,0)
}
const running=()=>trail.nearby().filter(o=>!o.ref).filter(o=>{const p=m.wildMotives(o.id);return p&&new Float64Array(m.memory.buffer,p,2)[1]===4})
function group(type){
 m.territory(type);const x=c[150],y=c[151];s.time+=40;for(let i=0;i<30;i++)frame(x,y)
 return trail.nearby().filter(o=>o.type===type&&!o.ref)
}
const bison=species.indexOf('Bison'),lion=species.indexOf('Lion'),out={}
const at=(o,d)=>[o.x+d,o.y,o.z]
const count=(type,d,reach)=>{
 const all=group(type),o=all[0],before=new Set(running().map(o=>o.id))
 trail.noise(at(o,d),reach)
 const heard=all.filter(q=>Math.hypot(q.x-o.x-d,q.y-o.y)<reach).length
 frame(c[0],c[1]);return [running().filter(o=>o.type===type&&!before.has(o.id)).length,heard,all.length]
}
out.axeNear=count(bison,8,18);out.axeFar=count(bison,60,18);out.crash=count(bison,60,110)
out.lionAxe=count(lion,14,18);out.lionCrash=count(lion,14,110)
const people=trail.people();out.people=people.length
return out`)(m,c,id=>els[id]??=stub(),{createElement:stub,body:stub(),addEventListener(){}},{setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)})
console.log(out)
assert(out.axeNear[0]>0,'an axe near a herd is heard');assert.equal(out.axeFar[0],0,'and not from afar')
assert(out.crash[0]>=out.axeNear[0]&&out.crash[0]>0,'a crash carries much farther')
assert.equal(out.lionAxe[0],0,'lions ignore an axe at 14 m');assert(out.lionCrash[0]>0,'but not a crash')
console.log('Rocks break into smaller rocks and stop at hand stones, and one sense of hearing serves every loud thing')
