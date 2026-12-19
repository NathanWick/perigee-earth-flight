// Replay the actual game systems against isolated local storage.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const wasm=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
wasm.prepare();wasm.bake()
const c=new Float32Array(wasm.memory.buffer,wasm.config(),256)
const data=new Map(),storage={setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)}
const stub=()=>({children:[],style:{},dataset:{},classList:{add(){},remove(){}},append(b){this.children.push(b)},firstChild:{},setAttribute(){},addEventListener(){},showModal(){this.open=true},close(){this.open=false}})
const code=['physics','universe','alpine','forge','camp'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const run=()=>{
 const el={},$=id=>el[id]??=stub()
 $('toolTabs').children=[stub(),stub(),stub()]
 return Function('wasm','c','$','document','window','canvas','localStorage','handlers',`
 const trials={timber:true};let audio=false,panel='',paused=false,joined=false,festive=true,pad={using:false},s,notice
 function notify(t){notice=t}
 function menu(v){paused=v}
 `+code.replace('let m,config,nHull','let m=wasm,config=c,nHull')+`
 campTimeShift=8*3600;s=home();fieldcraft.attach(wasm,c);forge.attach(wasm)
 function frame(dt=0){
  s.time+=dt
  const p=view(s),[x,y]=alpine.local(s)
  c.set([x,y,p.h,p.time,0,0,p.fov,...p.basis.flat(),0])
  c[20]=1;c[21]=wasm.elevation(x,y);c[128]=1
  c.set([1,...p.sun,smooth(-.155,.235,p.sun[2]),(p.solar.days%1)*TAU,-.62,-.55,.56,0],170)
  fieldcraft.frame(p,x,y)
  return p
 }
 function at(x,y){setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0);s.tilt=.38;return frame()}
 return {s,kit:fieldcraft,forge,at,frame,$,step:(ctrl={})=>run(s,1/120,ctrl),get notice(){return notice}}
 `)(wasm,c,$,{...stub(),body:stub(),createElement:stub},stub(),stub(),storage,{})
}
let game=run()
const cut=()=>game.kit.chop()
const key=k=>game.kit.key('Key'+k)
const frame=t=>game.frame(t)
function draw(gpu=1){
 let v=wasm.render(420,280,gpu,0)
 assert(wasm.triangles()<333334)
 return v
}
const stems=new Float32Array(wasm.memory.buffer,wasm.stemData(),256*16)
function restore(snapshot){
 data.clear();for(const entry of snapshot)data.set(...entry)
 wasm.clearGrove();wasm.clearNotches();game=run()
}
game.at(-10,5.8)
for(let i=0;i<5;i++){assert(cut());frame(.25);frame(.32)}
assert.equal(c[188],2);assert.equal(c[190],0)
frame(2);draw()
assert.equal(JSON.parse(data.get('perigee.pack.v1')??'{}').drops?.length??0,0)
assert.equal(stems[8],0)
const [a,b,z,u,v,w]=stems
const length=Math.hypot(u-a,v-b,w-z)
console.log('rest axis',a,b,z,u,v,w,'length',length)
assert(Math.abs(length-(14-wasm.cutHeight(-10,8)))<.05)
function approach(){
 const x=a+.61*(u-a),y=b+.61*(v-b)
 game.at(x-1.9,y);game.s.yaw=Math.PI/2;game.s.tilt=.54;frame(.02);draw()
}
for(let i=1;i<=3;i++){
 approach();assert(game.kit.target?.wood)
 assert(cut());frame(.24);frame(.32);draw()
 assert.equal(stems[8],i);assert.equal(game.kit.goods.kindling,i)
 if(i===1){restore(new Map(data));approach();assert.equal(stems[8],1)}
}
const cleared=new Map(data)
assert(cut());frame(.24);frame(.32);draw()
const pile=JSON.parse(data.get('perigee.pack.v1')).drops
assert.equal(pile.length,4);assert(!game.kit.target?.wood)
for(const {pose:[x,y]} of pile){game.at(x,y);frame(.6);frame(.6)}
assert.equal(game.kit.logs,4)
game.at(0,0);key('V');assert.equal(game.kit.logs,2);assert.equal(game.kit.goods.kindling,2)
for(const post of [false,true]){
 restore(cleared);approach()
 assert(game.kit.beamKey('KeyF'));assert(game.kit.goods.beam)
 restore(new Map(data));game.at(0,0);frame(.05);draw();assert.equal(stems[8],5)
 if(post)assert(game.kit.beamKey('Slash'))
 assert(game.kit.chop());assert(!game.kit.goods.beam)
 restore(new Map(data));game.at(0,0);frame(.05);draw()
 assert.equal(stems[8],4)
 assert.equal(stems[5]>stems[2],post)
 const [dx,dy]=game.kit.timberBlock(game.s,stems[0],stems[1]-.7,0,.44)
 assert(dy<.44)
}
console.log('Trim, reload, split, kindle, carry, place, collision and replay OK')
