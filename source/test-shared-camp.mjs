// Replay axe motion in two independently allocated WASM worlds.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const code=['physics','universe','alpine','aiming','forge','session','kinds','makings','things','camp'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const module=new WebAssembly.Module(read('public/earth3d.wasm'))
function create(pilot){
 const wasm=new WebAssembly.Instance(module).exports
 wasm.prepare();wasm.bake()
 const c=new Float32Array(wasm.memory.buffer,wasm.config(),256)
 const state=new Map(),storage={setItem:(k,v)=>state.set(k,v),getItem:k=>state.get(k)}
 const stub=()=>({children:[],style:{},dataset:{},classList:{add(){},remove(){}},append(b){this.children.push(b)},firstChild:{},setAttribute(){},addEventListener(){},animate(){},showModal(){},close(){}})
 const el={},$=id=>el[id]??=stub()
 $('toolTabs').children=[stub(),stub(),stub()]
 return Function('wasm','c','$','document','window','canvas','localStorage','handlers','pilotId',`
 let audio=false,panel='',paused=false,joined=true,festive=true,pad={using:false},s,room='3'.repeat(32),stamp=0
 const roomSky={now:()=>stamp},keygen=()=>crypto.randomUUID().replaceAll('-',''),trail={kit:()=>[1,0,0,0,0,100]}
 function notify(){}function menu(v){paused=v}
 `+code.replace('let m,config,nHull','let m=wasm,config=c')+`
 s=home();fieldcraft.attach(wasm,c);forge.attach(wasm);liveWorld.attach(wasm);forge.world(room)
 setGeo(s,HOME_LAT+5.8/R,HOME_LON-10/(R*Math.cos(HOME_LAT)),0,0)
 function show(t){
  s.time=t;stamp=t*1000
  const p=view(s),[x,y]=alpine.local(s)
  c.set([x,y,p.h,t,0,0,p.fov,...p.basis.flat()])
  c[20]=c[128]=c[170]=c[174]=1;c[21]=wasm.elevation(x,y);c[177]=.6;c[178]=.8
  fieldcraft.frame(p,x,y);wasm.render(390,240,1,0)
 }
 return {show,drops:()=>JSON.parse(localStorage.getItem("perigee.pack.v1")).drops,kit:fieldcraft,forge,c,liveWorld,falls:new Float32Array(wasm.memory.buffer,wasm.timberData(),13)}
 `)(wasm,c,$,{...stub(),body:stub(),createElement:stub},stub(),stub(),storage,{},pilot)
}
const a=create('alice'),b=create('bob')
const need=3
for(let i=0;i<need;i++){
 const t=10+i*.9,pilot=i%2?b:a
 a.show(t);b.show(t)
 assert(pilot.kit.chop())
 a.show(t+.24);b.show(t+.24)
 const [[token,payload]]=pilot.liveWorld.packet().events
 const event={eventCursor:i+1,events:[[token,pilot===a?'alice':'bob',(t+.24)*1000,payload]]}
 for(const g of [a,b]){g.liveWorld.receive(event);g.show(t+.42)}
 if(i<need-1){assert.equal(a.kit.target.hits,i+1);assert.equal(b.kit.target.hits,i+1)}
}
assert.equal(a.c[188],2)
assert.equal(b.c[255],1)
assert.deepEqual([...a.c.slice(183,192)],[...b.falls.slice(0,9)])
assert.deepEqual(a.forge.payload().edits,b.forge.payload().edits)
for(const g of [a,b])g.show(14)
assert(b.falls[4]>1.46&&b.falls[4]<3.4)
for(const g of [a,b])g.show(18)
assert.equal(a.drops().length,4);assert.equal(a.kit.logs,0);assert.equal(b.kit.logs,0)
assert.equal(b.c[255],0)
console.log('Two clients shared alternating axe hits, one fall, identical angle, split timing and one log award')

